"""Lifecycle and signal tests without a running router."""

from unittest.mock import Mock, call, patch

import numpy as np
from twisted.internet.defer import Deferred, fail, succeed
from twisted.trial import unittest

from ecg.control.controller import ControllerSession
from ecg.control.device import Replay
from ecg.control.session_manager import WINDOW, Snapshot
from ecg.pipeline import CLIENT_TOPICS, RAW
from ecg.processing.compression import CompressionSession
from ecg.processing.pvc_events import PvcEvents


class LifecycleTests(unittest.TestCase):
    def setUp(self):
        self.controller = ControllerSession()
        self.controller.register = Mock(return_value=succeed(None))
        self.controller.publish = Mock()
        with patch("ecg.control.controller.recordings", return_value={"1": None}):
            self.successResultOf(self.controller.onJoin(None))
        self.controller.components = {"a", "b"}
        self.links = [f"{topic}.1" for topic in CLIENT_TOPICS]

    def test_partial_activation_rolls_back(self):
        router = Mock(
            side_effect=[succeed([]), fail(RuntimeError("offline")), succeed([])]
        )
        self.controller.call = router
        self.failureResultOf(self.controller.switch_on("1"), RuntimeError)
        self.assertEqual(router.call_args, call("a", "1", 0))
        self.assertFalse(self.controller.devices)
        self.controller.publish.assert_not_called()

    def test_concurrent_switch_on_and_repeated_shutdown(self):
        ready = Deferred()
        self.controller.call = Mock(
            side_effect=[
                ready,
                succeed(self.links[::-1]),
                succeed(None),
                succeed([]),
                succeed([]),
            ]
        )
        first = self.controller.switch_on("1")
        second = self.controller.switch_on("1")
        self.assertNoResult(second)
        self.assertFalse(self.controller.devices)
        ready.callback([])
        for request in (first, second):
            self.assertEqual(self.successResultOf(request), "1")
        self.assertEqual(self.controller.call.call_count, 2)
        config = self.controller.publish.call_args.args[1]
        self.assertEqual(config[0], self.links)
        self.assertTrue(config[1])
        for _ in range(2):
            self.assertEqual(
                self.successResultOf(self.controller.switch_off("1")), "Success"
            )
        self.assertEqual(self.controller.call.call_count, 5)

    def test_sessions_do_not_share_processors(self):
        sessions = [CompressionSession(), CompressionSession()]
        for session in sessions:
            session.register = Mock(return_value=succeed(None))
            session.call = Mock(return_value=succeed(None))
            self.successResultOf(session.onJoin(None))
        subscription = Mock(active=True)
        subscription.unsubscribe.return_value = succeed(None)
        sessions[0].subscribe = Mock(return_value=succeed(subscription))
        self.successResultOf(sessions[0].configure("1", 1))
        self.assertFalse(sessions[1].instances)
        self.successResultOf(sessions[0].configure("1", 0))
        subscription.unsubscribe.assert_called_once()

    def test_subscription_failure_cleans_up(self):
        session = Mock()
        sub = Mock(active=True)
        sub.unsubscribe.return_value = succeed(None)
        session.subscribe.side_effect = [succeed(sub), fail(RuntimeError("offline"))]
        self.failureResultOf(Snapshot(session, "1").connect(), RuntimeError)
        sub.unsubscribe.assert_called_once()


class SignalTests(unittest.TestCase):
    def test_final_partial_chunk_precedes_completion(self):
        session = Mock(recordings={"1": np.arange(33).reshape(11, 3)})
        replay = Replay(session, "1")
        replay.running = True
        for serial in range(3):
            replay.tick(serial)
        self.assertEqual(session.publish.call_count, 2)
        self.assertEqual(
            session.publish.call_args, call(f"{RAW}.1", [30], [31], [32], 2)
        )
        self.assertEqual(
            session.mock_calls[-1], call.call("com.system.controller.inform", "1", 1)
        )
        self.assertFalse(replay.running)

    def test_snapshot_retains_only_display_window(self):
        state = Snapshot(Mock(), "1")
        state.on_waveform(range(WINDOW + 5), range(WINDOW + 5), 1)
        self.assertEqual(state.snapshot()["ecg"][0], list(range(5, WINDOW + 5)))

    def test_pvc_event_references_middle_interval(self):
        session = Mock()
        events = PvcEvents(session, "4")
        for serial, seconds in enumerate([1.0, 0.6, 1.0], 1):
            events.on_interval(0, seconds, serial, "")
        session.publish.assert_called_once_with("com.ecg.events.pvc.4", 0.6, 2, 1)

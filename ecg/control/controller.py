"""Coordinate the device lifecycle and preserve the dashboard's RPC contract."""

from dataclasses import dataclass

from autobahn.twisted.wamp import ApplicationSession
from autobahn.wamp.exception import ApplicationError
from twisted.internet.defer import DeferredLock, inlineCallbacks
from twisted.logger import Logger

from ecg.pipeline import ANNOUNCE, BEACON, CLIENT_TOPICS, SNAPSHOT, recordings


@dataclass
class Playback:
    components: tuple[str, ...]
    links: list[str]
    running: bool = False
    finished: bool = False


class ControllerSession(ApplicationSession):
    log = Logger()

    @inlineCallbacks
    def onJoin(self, details):
        self.components = set()
        self.devices = {}
        self.locks = {name: DeferredLock() for name in recordings()}
        procedures = {
            "com.ecg.switch.on.device": self.switch_on,
            "com.ecg.switch.off.device": self.switch_off,
            "com.ecg.start.device": self.start,
            "com.ecg.devices.list": self.list_devices,
            "com.system.controller.inform": self.finished,
            ANNOUNCE: self.announce,
        }
        for uri, handler in procedures.items():
            yield self.register(handler, uri)

    def announce(self, uri, name):
        if uri != "com.component.beacon":
            self.components.add(uri)

    def list_devices(self):
        return [
            {"name": name, "switched_on": name in self.devices} for name in self.locks
        ]

    def lock_for(self, device_id):
        if not isinstance(device_id, str) or device_id not in self.locks:
            raise ApplicationError("com.ecg.error.unknown_device")
        return self.locks[device_id]

    def switch_on(self, device_id):
        return self.lock_for(device_id).run(self._switch_on, device_id)

    @inlineCallbacks
    def _switch_on(self, device_id):
        existing = device_id in self.devices
        if not existing:
            activated = []
            links = []
            expected = [f"{topic}.{device_id}" for topic in CLIENT_TOPICS]
            try:
                for uri in sorted(self.components):
                    result = yield self.call(uri, device_id, 1)
                    activated.append(uri)
                    links.extend(result)
                if sorted(links) != sorted(expected):
                    raise ApplicationError("com.ecg.error.incomplete_pipeline")
            except Exception:
                yield self.release(device_id, activated)
                raise
            self.devices[device_id] = Playback(tuple(activated), expected)
        state = self.devices[device_id]
        self.publish(
            f"com.client.links.{device_id}",
            [
                state.links,
                existing,
                SNAPSHOT,
                BEACON,
                state.running,
                f"com.client.message.{device_id}",
                state.finished,
            ],
        )
        return device_id

    @inlineCallbacks
    def release(self, device_id, components):
        failures = []
        for uri in reversed(components):
            try:
                yield self.call(uri, device_id, 0)
            except Exception:
                self.log.failure(
                    "Failed to release {uri} for {device}", uri=uri, device=device_id
                )
                failures.append(uri)
        return failures

    def switch_off(self, device_id):
        return self.lock_for(device_id).run(self._switch_off, device_id)

    @inlineCallbacks
    def _switch_off(self, device_id):
        state = self.devices.get(device_id)
        if state:
            yield self.call("com.component.device.stop", device_id)
            state.running = False
            failures = yield self.release(device_id, state.components)
            if failures:
                raise ApplicationError("com.ecg.error.shutdown_failed", failures)
            del self.devices[device_id]
            self.publish(f"com.client.message.{device_id}", 2)
        return "Success"

    def start(self, device_id):
        return self.lock_for(device_id).run(self._start, device_id)

    @inlineCallbacks
    def _start(self, device_id):
        state = self.devices.get(device_id)
        if state is None or state.finished:
            raise ApplicationError("com.ecg.error.device_not_ready")
        if not state.running:
            yield self.call("com.component.device.start", device_id)
            state.running = True
        return "Success"

    def finished(self, device_id, mode):
        if mode == 1 and device_id in self.devices:
            state = self.devices[device_id]
            state.finished = True
            state.running = False
            self.publish(f"com.client.message.{device_id}", 1)

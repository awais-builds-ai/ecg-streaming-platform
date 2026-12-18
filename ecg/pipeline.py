"""Shared WAMP contracts and lifecycle for per-device processing."""

from pathlib import Path

from autobahn.twisted.wamp import ApplicationSession
from twisted.internet.defer import DeferredList, inlineCallbacks

SAMPLE_RATE = 256
CHUNK_SIZE = 10
DATA_DIR = Path(__file__).resolve().parents[1] / "data" / "ecg"
BEACON = "com.ecg.client.beacon"
ANNOUNCE = "com.component.active.notification"
SNAPSHOT = "com.component.device.session.data"
RAW = "com.ecg.signal.device"
FILTERED = "com.ecg.signal.filter"
DISPLAY = "com.ecg.signal.client"
PEAKS = "com.ecg.rpeaks"
INTERVALS = "com.ecg.signal.rrinterval"
PVC = "com.ecg.events.pvc"
FEATURES = "com.ecg.hrvfeatures"
# The browser expects this positional order, independent of registration order.
CLIENT_TOPICS = (DISPLAY, PEAKS, INTERVALS, PVC, FEATURES)


def recordings():
    return {
        p.stem: p
        for p in sorted(DATA_DIR.glob("*.txt"))
        if p.stem.isdecimal() and p.is_file()
    }


class Processor:
    """One device's signal state, owned by a single WAMP session."""

    output = None

    def __init__(self, session, device_id: str):
        self.session = session
        self.device_id = device_id
        self.subscriptions = []

    def inputs(self):
        raise NotImplementedError

    def emit(self, *values):
        self.session.publish(f"{self.output}.{self.device_id}", *values)

    @inlineCallbacks
    def connect(self):
        try:
            for topic, handler in self.inputs().items():
                uri = topic if topic == BEACON else f"{topic}.{self.device_id}"
                subscription = yield self.session.subscribe(handler, uri)
                self.subscriptions.append(subscription)
        except Exception:
            yield self.disconnect()
            raise

    @inlineCallbacks
    def disconnect(self):
        pending = [sub.unsubscribe() for sub in self.subscriptions if sub.active]
        results = yield DeferredList(pending, consumeErrors=True)
        for ok, result in results:
            if not ok:
                result.raiseException()
        self.subscriptions.clear()


class ComponentSession(ApplicationSession):
    """Register a processor factory and wait for subscriptions before acknowledging it."""

    component: str
    processor: type[Processor]

    def procedures(self):
        return {}

    @inlineCallbacks
    def onJoin(self, details):
        self.instances = {}
        uri = f"com.component.{self.component}"
        yield self.register(self.configure, uri)
        for name, handler in self.procedures().items():
            yield self.register(handler, name)
        yield self.call(ANNOUNCE, uri, self.component)

    @inlineCallbacks
    def configure(self, device_id, enabled):
        instance = self.instances.get(device_id)
        if not enabled:
            if instance is not None:
                yield instance.disconnect()
                del self.instances[device_id]
            return []
        if instance is None:
            instance = self.processor(self, device_id)
            yield instance.connect()
            self.instances[device_id] = instance
        if instance.output in CLIENT_TOPICS:
            return [f"{instance.output}.{device_id}"]
        return []

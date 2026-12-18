from collections import deque

from ecg.pipeline import (
    CHUNK_SIZE,
    DISPLAY,
    FEATURES,
    INTERVALS,
    PVC,
    SAMPLE_RATE,
    SNAPSHOT,
    ComponentSession,
    Processor,
)

# Match the browser's twelve-second display, three coefficients per chunk.
WINDOW = round(12 * SAMPLE_RATE * 3 / CHUNK_SIZE)


class Snapshot(Processor):
    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.channels = (deque(maxlen=WINDOW), deque(maxlen=WINDOW))
        self.rr = [[], []]
        self.pvc = [[], []]
        self.features = {}

    def inputs(self):
        return {
            DISPLAY: self.on_waveform,
            INTERVALS: self.on_interval,
            PVC: self.on_event,
            FEATURES: self.on_features,
        }

    def on_waveform(self, first, second, chunk):
        self.channels[0].extend(first)
        self.channels[1].extend(second)

    def on_interval(self, samples, seconds, serial, stamp):
        self.rr[0].append(serial)
        self.rr[1].append(seconds)

    def on_event(self, value, index, serial):
        self.pvc[0].append(value)
        self.pvc[1].append(index)

    def on_features(self, features):
        self.features = features

    def snapshot(self):
        data = {
            "rr": self.rr,
            "pvc": self.pvc,
            "ecg": [list(ch) for ch in self.channels],
        }
        if self.features:
            data["features"] = self.features
        return data


class SnapshotSession(ComponentSession):
    component = "sessionmanager"
    processor = Snapshot

    def procedures(self):
        return {SNAPSHOT: self.get_snapshot}

    def get_snapshot(self, device_id):
        return self.instances[device_id].snapshot()

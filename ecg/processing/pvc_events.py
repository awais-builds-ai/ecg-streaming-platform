from collections import deque

from ecg.pipeline import INTERVALS, PVC, ComponentSession, Processor


def flagged(first, middle, last):
    """Apply the demo's three-interval heuristic to the middle beat."""

    def short_pair(a, b, long):
        return abs(a - b) < 0.3 and max(a, b) < 0.8 and long > 1.2 * ((a + b) / 2)

    return (
        1.15 * middle < min(first, last)
        or short_pair(first, middle, last)
        or short_pair(middle, last, first)
    )


class PvcEvents(Processor):
    output = PVC

    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.window = deque(maxlen=3)
        self.count = 0

    def inputs(self):
        return {INTERVALS: self.on_interval}

    def on_interval(self, samples, seconds, serial, stamp):
        self.window.append((seconds, serial))
        if len(self.window) == 3 and flagged(*(item[0] for item in self.window)):
            self.count += 1
            self.emit(*self.window[1], self.count)


class PvcSession(ComponentSession):
    component = "pvcevents"
    processor = PvcEvents

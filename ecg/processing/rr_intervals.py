from datetime import datetime

from ecg.pipeline import INTERVALS, PEAKS, SAMPLE_RATE, ComponentSession, Processor


class Intervals(Processor):
    output = INTERVALS

    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.previous = None
        self.count = 0

    def inputs(self):
        return {PEAKS: self.on_peak}

    def on_peak(self, location, serial):
        previous, self.previous = self.previous, location
        if previous is not None:
            samples = location - previous
            self.count += 1
            self.emit(
                samples,
                round(samples / SAMPLE_RATE, 3),
                self.count,
                datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            )


class IntervalSession(ComponentSession):
    component = "rrintervalsignal"
    processor = Intervals

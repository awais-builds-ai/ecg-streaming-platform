from biosppy.signals import ecg

from ecg.pipeline import (
    CHUNK_SIZE,
    FILTERED,
    PEAKS,
    SAMPLE_RATE,
    ComponentSession,
    Processor,
)
from ecg.processing.ring_buffer import RingBuffer


class PeakDetector(Processor):
    output = PEAKS

    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.capacity = SAMPLE_RATE * 2
        self.samples = RingBuffer(self.capacity)
        self.indices = RingBuffer(self.capacity)
        # RingBuffer orders data chronologically after its first wrap.
        for _ in range(self.capacity):
            self.samples.append(0)
            self.indices.append(0)
        self.start = self.capacity
        self.chunks = 0
        self.previous = None
        self.count = 0

    def inputs(self):
        return {FILTERED: self.on_signal}

    def on_signal(self, indices, first, second, chunk):
        self.start = max(0, self.start - len(first))
        for index, value in zip(indices, first, strict=True):
            self.samples.append(value)
            self.indices.append(index)
        self.chunks += 1
        if self.chunks % 4 == 0:
            self.detect()

    def detect(self):
        locations = ecg.ssf_segmenter(
            signal=self.samples[self.start :],
            sampling_rate=SAMPLE_RATE,
            threshold=200,
            before=0.07,
            after=0.07,
        )["rpeaks"]
        if not len(locations):
            return
        offset = int(locations[-1])
        location = self.indices[self.start + offset]
        if len(locations) == 2:
            # Advance the overlapping window to the next chunk boundary.
            self.start += ((offset + CHUNK_SIZE - 1) // CHUNK_SIZE) * CHUNK_SIZE
        if location != self.previous:
            self.previous = location
            self.count += 1
            self.emit(location, self.count)


class PeakSession(ComponentSession):
    component = "rpeakdetector"
    processor = PeakDetector

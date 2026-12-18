import pywt

from ecg.pipeline import DISPLAY, RAW, ComponentSession, Processor


def compress(samples):
    """Keep the approximation coefficients after two db1 wavelet stages."""
    for _ in range(2):
        samples, _detail = pywt.dwt(samples, "db1")
    return samples.tolist()


class Compression(Processor):
    output = DISPLAY

    def inputs(self):
        return {RAW: self.process}

    def process(self, indices, first, second, chunk):
        self.emit(compress(first), compress(second), chunk)


class CompressionSession(ComponentSession):
    component = "compression"
    processor = Compression

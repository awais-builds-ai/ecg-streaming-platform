from ecg.pipeline import FILTERED, RAW, ComponentSession, Processor


class PassThrough(Processor):
    """Preserve the filtering stage's topic without altering either channel."""

    output = FILTERED

    def inputs(self):
        return {RAW: self.emit}


class FilterSession(ComponentSession):
    component = "filter"
    processor = PassThrough

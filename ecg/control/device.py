from datetime import datetime

import numpy as np
from autobahn.twisted.wamp import ApplicationRunner

from ecg.pipeline import (
    BEACON,
    CHUNK_SIZE,
    RAW,
    SAMPLE_RATE,
    ComponentSession,
    Processor,
    recordings,
)


class Replay(Processor):
    output = RAW

    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.data = session.recordings[device_id]
        self.started_at = datetime.now()
        self.offset = 0
        self.running = False

    def inputs(self):
        return {BEACON: self.tick}

    def tick(self, serial):
        if not self.running or self.offset >= len(self.data):
            return
        start = self.offset
        chunk = self.data[start : start + CHUNK_SIZE]
        self.offset += len(chunk)
        self.emit(*chunk.T.tolist(), start // CHUNK_SIZE + 1)
        if self.offset == len(self.data):
            self.running = False
            return self.session.call("com.system.controller.inform", self.device_id, 1)

    def parameters(self):
        seconds = self.offset // SAMPLE_RATE
        elapsed = f"{seconds // 3600:02}-{seconds // 60 % 60:02}-{seconds % 60:02}"
        return [SAMPLE_RATE, self.started_at.strftime("%Y-%m-%d %H:%M:%S"), elapsed]


class DeviceSession(ComponentSession):
    component = "device"
    processor = Replay

    def onJoin(self, details):
        self.recordings = {}
        for device_id, path in recordings().items():
            data = np.loadtxt(path, ndmin=2)
            if data.shape[1] != 3 or not len(data) or not np.isfinite(data).all():
                raise ValueError(f"{path.name} must contain three finite columns")
            self.recordings[device_id] = data
        return super().onJoin(details)

    def procedures(self):
        return {
            "com.component.device.start": self.start,
            "com.component.device.stop": self.stop,
            "com.component.device.parameters": self.parameters,
        }

    def start(self, device_id):
        self.instances[device_id].running = True

    def stop(self, device_id):
        if device_id in self.instances:
            self.instances[device_id].running = False

    def parameters(self, device_id):
        if device_id in self.instances:
            return self.instances[device_id].parameters()


if __name__ == "__main__":
    ApplicationRunner(url="ws://127.0.0.1:9000/ws", realm="wamp-hrv").run(DeviceSession)

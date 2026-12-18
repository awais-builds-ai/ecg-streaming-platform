"""Publish a shared playback clock using the Twisted reactor."""

from autobahn.twisted.wamp import ApplicationRunner, ApplicationSession
from twisted.internet.defer import inlineCallbacks
from twisted.internet.task import LoopingCall

from ecg.pipeline import ANNOUNCE, BEACON, CHUNK_SIZE, SAMPLE_RATE


class BeaconSession(ApplicationSession):
    clock = None

    @inlineCallbacks
    def onJoin(self, details):
        yield self.call(ANNOUNCE, "com.component.beacon", "Beacon")
        self.serial = 0
        self.clock = LoopingCall(self.tick)
        self.clock.start(CHUNK_SIZE / SAMPLE_RATE, now=False)

    def tick(self):
        self.serial += 1
        self.publish(BEACON, self.serial)

    def onLeave(self, details):
        if self.clock and self.clock.running:
            self.clock.stop()


if __name__ == "__main__":
    ApplicationRunner(url="ws://127.0.0.1:9000/ws", realm="wamp-hrv").run(BeaconSession)

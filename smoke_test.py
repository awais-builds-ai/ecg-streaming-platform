"""Exercise the browser's WAMP contract against a running local demo."""

import json
import math
import time
from itertools import count
from urllib.request import urlopen

from websockets.sync.client import connect

origin = "http://127.0.0.1:9000"


def main():
    with urlopen(origin, timeout=5) as response:
        assert b"ECG Monitoring System" in response.read()
    with connect(
        "ws://127.0.0.1:9000/ws",
        origin=origin,
        subprotocols=["wamp.2.json"],
        proxy=None,
    ) as ws:
        requests = count(1)
        events = {}

        def send(message):
            ws.send(json.dumps(message))

        def receive(kind, request=None):
            deadline = time.monotonic() + 22
            while True:
                msg = json.loads(ws.recv(timeout=max(0, deadline - time.monotonic())))
                if msg[0] == 36:
                    events[msg[1]] = msg[4]
                if msg[0] in (3, 8):
                    raise RuntimeError(msg)
                if msg[0] == kind and (request is None or request == msg[1]):
                    return msg

        def call(uri, *args):
            request = next(requests)
            send([48, request, {}, uri, args])
            return receive(50, request)[3][0]

        def subscribe(uri):
            request = next(requests)
            send([32, request, {}, uri])
            return receive(33, request)[2]

        send([1, "wamp-hrv", {"roles": {"caller": {}, "subscriber": {}}}])
        receive(2)
        devices = call("com.ecg.devices.list")
        device = next(d["name"] for d in devices if not d["switched_on"])
        print("Found", len(devices), "devices. Testing device", device, flush=True)
        config = subscribe("com.client.links." + device)
        try:
            call("com.ecg.switch.on.device", device)
            if config not in events:
                receive(36, config)
            links = events[config][0][0]
            assert len(links) == 5, links
            ecg, peak, rr, pvc, hrv = map(subscribe, links)
            call("com.ecg.start.device", device)
            receive(36, hrv)
            # Downstream publications may arrive before the triggering peak.
            snapshot = call("com.component.device.session.data", device)
            assert len(events[ecg][0]) == 3
            assert events[peak][1] >= 11, events[peak]
            samples, seconds = events[rr][:2]
            assert abs(samples / 256 - seconds) < 0.001
            assert abs(seconds - 60 / (60 + 3 * int(device))) < 0.02, seconds
            assert all(math.isfinite(x) for x in events[hrv][0].values())
            assert len(snapshot["rr"][0]) >= 10
            print("PASS: ECG, peaks, RR", seconds, "s, HRV and session replay")
        finally:
            call("com.ecg.switch.off.device", device)
        assert not next(d for d in call("com.ecg.devices.list") if d["name"] == device)[
            "switched_on"
        ]


if __name__ == "__main__":
    main()

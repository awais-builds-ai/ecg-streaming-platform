# Distributed ECG streaming with Python and WAMP

I developed this ECG monitoring project as a **Research Assistant at the University of Oulu**. The demo runs locally with Python 3, a Crossbar router, and synthetic signals.

Five simulated devices replay two-channel electrocardiograms at 256 Hz. The dashboard displays a compressed waveform while a separate processing branch detects beats, calculates intervals between them, and publishes heart rate variability (HRV) features.

![A 12-second window of synthetic ECG scrolling across the dashboard](docs/images/ecg-stream.gif)

## Run locally

Tested with Python 3.12 on macOS. From the repository root, create a virtual environment and start the demo.

```sh
python3.12 -m venv .runtime
.runtime/bin/python -m pip install -r requirements.txt
./launch.sh
```

Open [the dashboard](http://127.0.0.1:9000/) once Crossbar reports that the node has started. Select a device, click **Switch On**, then **Start**. After ten beat intervals, the first HRV values appear. Click **Switch Off** to release that device. Press Ctrl+C in the server terminal to stop Crossbar.

![Device 3 changes from switched off to connected and then streaming](docs/images/device-start.gif)

[The launcher](launch.sh) generates five minutes of data per device if the input directory is absent. It copies [the router configuration](config/router.json) into the ignored `.crossbar/` directory and starts the web server and all ten Python components. The browser connects to `ws://127.0.0.1:9000/ws` in the `wamp-hrv` realm.

## Distributed architecture

The browser and Python components communicate through the Web Application Messaging Protocol (WAMP). The browser runs separately and connects over WebSockets. In this deployment, the ten Python sessions share one Crossbar router worker on localhost. They have separate messaging interfaces but share a process and a failure boundary.

- **Control plane.** Components register procedures and announce themselves to the controller. The dashboard calls procedures to discover devices, activate a pipeline, and start or stop playback.
- **Data plane.** The simulator publishes ten samples per channel on each clock tick. Consumers subscribe by device ID. For example, both compression and peak processing consume data originating on `com.ecg.signal.device.3`.
- **Session state.** An in-memory session manager lets a second client join an active device and retrieve recent waveform samples, interval history, and the latest features.

The diagram shows logical message flow. Crossbar routes each call and event.

```mermaid
flowchart LR
    UI[Browser dashboard] <-->|Control RPCs| C[Controller]
    C -->|Activate per device| D[Device replay]
    B[Shared clock] --> D
    D --> W[Wavelet compression] --> UI
    D --> F[Pass-through filter] --> R[R-peak detection]
    R --> I[RR intervals]
    I --> H[HRV features] --> UI
    I --> P[PVC flags] --> UI
    I --> UI
    W --> S[Session manager]
    I --> S
    H --> S
    S -->|Snapshot on reconnect| UI
```

## Design trade-offs

| Engineering decision | Benefit and trade-off |
| --- | --- |
| Split waveform display from feature computation | The UI receives three wavelet coefficients per ten samples on each channel. Peak detection still receives the full input. |
| Route by device ID | Each device has separate buffers and subscriptions. Device IDs do not enforce access control. |
| Keep recent state in memory | Clients can reconnect during playback. A worker restart loses that state, and the broker does not persist events for replay. |
| Use deterministic synthetic inputs | The integration test can check measured beat spacing against a known input rate without distributing recordings. |

The router and processing components share an event loop. Slow computations can delay other devices. The local configuration assumes trusted clients and does not provide durable event storage or failover.

## Verify the pipeline

Run the [unit tests](tests/test_pipeline.py) without a router to check concurrent starts, failed subscriptions, rollback, shutdown, and signal handling.

```sh
.runtime/bin/python -m unittest -v tests.test_pipeline
```

With the server running and a synthetic device free, run the integration test in another terminal.

```sh
.runtime/bin/python -m tests.smoke_test
```

[The smoke test](tests/smoke_test.py) loads the dashboard, selects an idle device, subscribes through WAMP, and checks compressed ECG, R-peaks, RR timing, finite HRV values, and session retrieval. It switches the device off afterward. For device 1, the generator targets 63 beats per minute. A measured interval of 0.953 seconds matches the expected 60/63 seconds within the test tolerance.

| Symptom | First check |
| --- | --- |
| No devices appear | Check the WebSocket connection to `/ws`, the `com.ecg.devices.list` procedure, and numeric filenames in `data/ecg/`. |
| No waveform appears | Compare raw events on `com.ecg.signal.device.1` with compressed output on `com.ecg.signal.client.1` for device 1. |
| The waveform moves but metrics are empty | Check `com.ecg.rpeaks.1` and `com.ecg.signal.rrinterval.1`. HRV updates every ten intervals. |

## Source guide

The [control package](ecg/control/) manages playback and session state. The [processing package](ecg/processing/) transforms the signal and computes features. The [browser workers](web/workers/) receive streams for the dashboard. Local utilities live in [scripts](scripts/), and [tests](tests/) contains both the unit suite and the live smoke test.

| Area | Implementation |
| --- | --- |
| WAMP topics and subscription lifecycle | [Shared pipeline](ecg/pipeline.py) |
| Device lifecycle and timing | [Controller](ecg/control/controller.py), [beacon](ecg/control/beacon.py), [device](ecg/control/device.py) |
| Signal processing | [Wavelet compression](ecg/processing/compression.py), [pass-through filter](ecg/processing/filter.py), [BioSPPy peak detection](ecg/processing/peak_detector.py) |
| Feature computation | [RR intervals](ecg/processing/rr_intervals.py), [HRV](ecg/processing/hrv_features.py), [premature ventricular contraction flags](ecg/processing/pvc_events.py) |
| Client and state | [Session manager](ecg/control/session_manager.py), [dashboard](web/index.html), [browser client](web/js/client.js) |

## Data and limitations

[The generator](scripts/generate_demo.py) writes `data/ecg/1.txt` through `5.txt`. Each file contains 76,800 rows of whitespace-separated integers in the order `sample_index channel_1 channel_2`. It refuses to overwrite existing files. To compare six BioSPPy detectors on the first synthetic recording, run `.runtime/bin/python -m scripts.benchmarking 1 --sample-rate 256`. The [benchmark](scripts/benchmarking.py) reports peak and interval counts. It also reports the reference interval count if an annotation file exists locally. Matching counts alone cannot establish detection accuracy.

The recordings shown above are synthetic. The feature calculations and event flags have not been clinically validated. Use the demo for software experiments only.

Keep the server on localhost. Local clients can control playback and subscribe to streams. Keep recordings, annotations, router keys, and environment files out of version control. Review staged files before publishing, since manually archiving the directory can include ignored files.

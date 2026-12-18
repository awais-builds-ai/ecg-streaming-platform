"""Compare peak counts from BioSPPy detectors against an optional reference."""

import argparse
from pathlib import Path

import numpy as np
from biosppy.signals import ecg


def detect(signal, sample_rate):
    detectors = (
        ("Christov", ecg.christov_segmenter, {}),
        ("ECG", ecg.ecg, {"show": False}),
        ("Engzee", ecg.engzee_segmenter, {}),
        ("Gamboa", ecg.gamboa_segmenter, {}),
        ("Hamilton", ecg.hamilton_segmenter, {}),
        ("SSF", ecg.ssf_segmenter, {"threshold": 220}),
    )
    for name, detector, options in detectors:
        result = detector(signal=signal, sampling_rate=sample_rate, **options)
        yield name, result["rpeaks"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=int, nargs="?", default=100)
    parser.add_argument("--sample-rate", type=int, default=360)
    parser.add_argument("--channel", type=int, choices=(1, 2), default=1)
    args = parser.parse_args()
    if args.sample_rate <= 0:
        parser.error("Sample rate must be positive")
    data = Path(__file__).resolve().parents[1] / "data"
    path = data / "ecg" / f"{args.record}.txt"
    reference = data / "ecg.rr" / f"{args.record}.rr.txt"
    if not path.is_file():
        parser.error(
            f"Missing {path.name}. For the synthetic demo use 1 --sample-rate 256"
        )
    signal = np.loadtxt(path, usecols=args.channel)
    if reference.is_file():
        print("Reference intervals:", len(np.loadtxt(reference, ndmin=1)))
    print(f"{'Detector':12} {'Peaks':>8} {'Intervals':>10}")
    for name, peaks in detect(signal, args.sample_rate):
        print(f"{name:12} {len(peaks):8} {len(np.diff(peaks)):10}")


if __name__ == "__main__":
    main()

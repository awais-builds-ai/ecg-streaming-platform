"""Generate artificial waveforms for the five demo devices."""

from math import exp, sin, tau
from pathlib import Path

from ecg.pipeline import SAMPLE_RATE


def generate(folder: Path):
    folder.mkdir(parents=True, exist_ok=True)
    for device in range(1, 6):
        period = SAMPLE_RATE * 60 / (60 + 3 * device)
        with (folder / f"{device}.txt").open("x") as output:
            for i in range(SAMPLE_RATE * 300):
                phase = (i / period) % 1
                pulse = exp(-(((phase - 0.25) / 0.018) ** 2))
                wave = 40 * sin(tau * phase)
                print(
                    i,
                    round(1000 + 500 * pulse + wave),
                    round(1000 + 350 * pulse - wave),
                    file=output,
                )


if __name__ == "__main__":
    generate(Path("data/ecg"))

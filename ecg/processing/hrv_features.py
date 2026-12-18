import numpy as np
import scipy as sp

from ecg.pipeline import FEATURES, INTERVALS, ComponentSession, Processor


def compute_features(t_rr, x_rr, psd_method="Lomb", interpolate="linear"):

    res = {}
    meanrr = np.mean(x_rr)
    rrvar = np.var(x_rr)
    # Time domain
    res["mean"] = meanrr  # Mean
    res["stdrr"] = np.sqrt(rrvar)  # Standard deviation
    res["rmssd"] = np.sqrt(1.0 / (x_rr.shape[0] - 1) * np.sum(np.diff(x_rr) ** 2))

    stddiff = np.std(np.diff(x_rr))

    res["sdnn"] = stddiff  # Standard deviation of differences of nearest RR-intervals

    res["SD1"] = np.sqrt(2) / 2 * stddiff
    res["SD2"] = np.sqrt(max(0.0, 2 * rrvar - 0.5 * stddiff**2))
    res["SD1/SD2"] = res["SD1"] / res["SD2"] if res["SD2"] else 0.0

    # Spectral features
    if psd_method == "Lomb":
        freq = np.linspace(0.00001, 0.5, int(t_rr.shape[0] * 2.5))
        P = []
        x_zm = x_rr - meanrr
        rrvar = np.var(x_rr)
        for f in freq:
            om = 2 * np.pi * f
            tau = np.arctan2(
                np.sum(np.sin(2 * om * t_rr)),
                np.sum(2 * om * np.cos(2 * om * t_rr)),
            )
            P_cur = np.sum(x_zm * np.cos(om * (t_rr - tau))) ** 2 / np.sum(
                np.cos(om * (t_rr - tau)) ** 2
            ) + np.sum(x_zm * np.sin(om * (t_rr - tau))) ** 2 / np.sum(
                np.sin(om * (t_rr - tau)) ** 2
            )
            P_cur = P_cur / (2 * rrvar) if rrvar else 0.0
            P.append(P_cur)
        PSD = np.array(P)
    else:
        t_rr_u = np.linspace(t_rr[0], t_rr[-1], t_rr.shape[0] * 5)
        x_rru = sp.interpolate.interp1d(t_rr, x_rr - meanrr, kind=interpolate)(t_rr_u)
        dt = np.mean(np.diff(t_rr_u))
        freq = np.fft.fftfreq(x_rru.shape[0], dt)
        PSD = abs(np.fft.fft(x_rru))

    LFP = np.sum(PSD[(freq >= 0.04) & (freq < 0.15)])  # Power in the low frequency part
    HFP = np.sum(PSD[(freq >= 0.15) & (freq < 0.4)])  # Power in the high frequency part

    res["LFHF"] = LFP / HFP if HFP else 0.0  # Ratio of powers
    res["SPentr"] = (
        sp.stats.entropy(PSD[(freq >= 0.04) & (freq < 0.4)]) if LFP + HFP else 0.0
    )  # Spectral entropy
    res["DF"] = freq[(freq >= 0.04) & (freq < 0.4)][
        np.argmax(PSD[(freq >= 0.04) & (freq < 0.4)])
    ]  # Dominant frequency

    return res


class HrvFeatures(Processor):
    output = FEATURES

    def __init__(self, session, device_id):
        super().__init__(session, device_id)
        self.intervals = []

    def inputs(self):
        return {INTERVALS: self.on_interval}

    def on_interval(self, samples, seconds, serial, stamp):
        self.intervals.append(seconds)
        if len(self.intervals) % 10 == 0:
            values = np.asarray(self.intervals)
            self.emit(compute_features(np.cumsum(values), values))


class HrvSession(ComponentSession):
    component = "hrvfeatures"
    processor = HrvFeatures

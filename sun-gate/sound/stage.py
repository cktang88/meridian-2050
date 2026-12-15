"""Stereo stage, offline sampler, convolution and mix. All timings are in seconds."""

import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import math
import warnings
from functools import lru_cache
import numpy as np
from scipy.io import wavfile
from scipy import signal, ndimage
from samples import manifest, cache

sr = 48000
# Local cue time starts at the first harbour glide. The new aerial prelude
# occupies -5..0 so the screen and music keep a common cue sheet.
lead = 5
end = 78 + lead
r = np.random.default_rng(27329)
u = r.uniform
pi = np.pi
sin = np.sin


def samples(d):
    return int(round(d * sr))


def clock(d):
    return np.arange(samples(d)) / sr


def rms(y):
    return np.sqrt(np.mean(y * y) + 1.0e-15)


def norm(y):
    return y / rms(y)


def curve(t, *pts):
    return np.interp(t, pts[::2], pts[1::2])


def filt(y, lo=0, hi=0, n=2):
    if lo and hi:
        sos = signal.butter(n, [lo, hi], fs=sr, btype="band", output="sos")
    elif lo:
        sos = signal.butter(n, lo, fs=sr, btype="high", output="sos")
    elif hi:
        sos = signal.butter(n, hi, fs=sr, btype="low", output="sos")
    else:
        return y
    return signal.sosfilt(sos, y, axis=0).astype("f")


def noise(d, lo, hi):
    return norm(filt(r.standard_normal(samples(d), dtype="f"), lo, hi))


# Published sample note names use C3 for middle C, except on the harp.
def key(name):
    pitch = name.split("-")[1].split("_")[0]
    return (
        "C D EF G A B".index(pitch[0])
        + ("#" in pitch)
        + 12 * (int(pitch[-1]) + (1 if name.startswith("hp-") else 2))
    )


@lru_cache(maxsize=95)
def take(k):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", wavfile.WavFileWarning)
        hz, y = wavfile.read(cache / (k + ".wav"))
    if y.ndim == 2:
        y = np.mean(y, axis=1, dtype="f")
    y = y.astype("f")[: hz * 7]
    peak = np.max(np.abs(y))
    y /= peak
    # Preserve the bow/breath, removing only complete silence.
    first = np.argmax(np.abs(y) > 0.014)
    y = y[max(0, first - int(0.012 * hz)) :]
    win = int(0.18 * hz)
    power = np.mean(y[: len(y) // win * win].reshape((-1, win)) ** 2, axis=1)
    y /= np.sqrt(power.max())
    return y, hz


@lru_cache(maxsize=120)
def taps(family, n, soft):
    names = [k for k in manifest if k.startswith(family + "-")]
    if family in ("vc", "vln"):
        names = [k for k in names if ("_v1" in k) == soft]
    return min(names, key=lambda k: abs(n - key(k)))


def play(k, ratio, d):
    y, hz = take(k)
    inc = hz * ratio / sr
    n = min(samples(d), int((len(y) - 2) / inc))
    x = np.arange(n) * inc
    i = x.astype("i")
    return y[i] + (y[i + 1] - y[i]) * (x - i)


music, drums, world, foley = [np.zeros((samples(end), 2), "f") for _ in range(4)]


def set_duration(seconds):
    """Choose an unshifted cut before recording any notes or location sound."""
    global lead, end
    lead = 0
    end = seconds
    for bus in [music, drums, world, foley]:
        bus.resize((samples(seconds), 2), refcheck=False)
        bus.fill(0)


def lay(bus, t, y, g=1, p=0):
    start = samples(t + lead)
    i = max(0, -start)
    j = min(samples(end) - start, len(y))
    if j <= i:
        return
    p = np.clip(p, -1, 1)
    bus[start + i : start + j, 0] += y[i:j] * (g * math.sqrt(1 - p))
    bus[start + i : start + j, 1] += y[i:j] * (g * math.sqrt(1 + p))


# Orchestra seated in a broad arc with the lower voices close to centre.
seats = {
    "horn": -0.21,
    "bone": 0.20,
    "trpt": -0.07,
    "tuba": 0.11,
    "db": 0.13,
    "vc": 0.31,
    "vla": 0.06,
    "vln": -0.41,
    "trem": -0.24,
    "spc": 0.26,
    "spv": -0.42,
    "hp": -0.38,
    "fl": 0.10,
    "cl": 0.18,
    "ob": -0.13,
    "pizz": -0.28,
    "mute": 0.31,
}


def note(inst, t, n, d, v, pan=None, sw=0.25, bend=0.0, dark=0, soft=False):
    k = taps(inst, n, soft)
    var = 5 if inst.startswith("sp") else 2.2
    ratio = 2 ** ((n - key(k) + bend + u(-var, var) / 100) / 12)
    y = play(k, ratio, d + 0.56)
    a = pan if pan is not None else seats[inst] + u(-0.07, 0.07)
    if inst in ("hp", "pizz") or inst.startswith("sp"):
        ahead = 0.037 if inst == "hp" else 0.025
        y = y[: samples(d + 0.16)]
        env = curve(np.arange(len(y)) / sr, 0, 0, 0.008, 1, d * 0.86, 1, d + 0.15, 0)
    else:
        ahead = 0.11 if inst in ("vln", "vc", "vla", "db", "trem") else 0.043
        if inst == "cl":
            ahead = 0.12
        if soft:
            ahead = 0.31 if inst == "vln" else 0.13
        x = np.arange(len(y)) / sr - ahead
        rise = min(0.19, d * 0.25)
        env = curve(
            x, -ahead, 0, rise, 1 - sw, d * 0.68, 1, d, 1 - sw * 0.6, d + min(0.35, d * 0.45), 0
        )
    env[-min(len(y), 2000) :] *= np.linspace(1, 0, min(len(y), 2000))
    lay(music, t - ahead + u(-0.012, 0.012), filt(y * env, 0, dark), v * u(0.94, 1.04), a)


def hit(k, t, v, p=0, rate=1.0, d=3.5, bus=drums, lo=0, hi=0):
    y = play(k, rate, d)
    # Percussive attacks are aligned by the first sharp transient.
    shift = min(0.085, np.argmax(abs(y) > 0.16 * np.max(abs(y))) / sr)
    env = curve(np.arange(len(y)) / sr, 0, 0, 0.0008, 1, 0.61 * len(y) / sr, 1, len(y) / sr, 0)
    lay(bus, t - shift, filt(y * env, lo, hi), v, p)


def hall(track, size, wet):
    """Decorrelated early reflections and frequency-dependent diffuse field."""
    out = np.zeros_like(track)
    x = clock(3.9 * size)
    direct = track.mean(axis=1)
    for c in (0, 1):
        h = np.zeros(len(x), "f")
        for i in range(50):
            tm = u(0.019, 0.144) * size
            h[samples(tm)] = u(-1, 1) * np.exp(-tm / size * 10)
        h /= np.linalg.norm(h)
        late = np.zeros(len(x), "f")
        for lo, hi, rt, level in [
            (110, 1200, 3.64, 0.6),
            (1200, 4800, 2.7, 0.6),
            (4600, 11600, 1.5, 0.24),
        ]:
            late += level * noise(len(x) / sr, lo, hi) * np.exp(-x * 6.9 / (rt * size))
        late *= curve(x, 0, 0, 0.03 * size, 0, 0.14 * size, 1)
        ir = filt(0.48 * h + late / np.linalg.norm(late), 110, 8500)
        mixed = signal.oaconvolve(direct, ir)[: len(track)]
        out[:, c] = mixed * (wet * rms(direct) / rms(mixed))
    return out


def bus_mix(track, levels, lowcut, room, wet):
    dry = filt(track, lowcut, 17000)
    out = dry + hall(dry, room, wet)
    control = np.asarray(levels)
    if len(control) % 2 or not np.all(np.diff(control[::2]) > 0):
        raise ValueError("Bus gain changes must be ordered time/level pairs")
    out *= np.interp(np.arange(len(out)) / sr - lead, control[::2], control[1::2])[:, None]
    return out


def export(path):
    # Stems breathe on different cuts, leaving room for the bell and the clashes.
    m = bus_mix(
        music,
        [
            0,
            1,
            43.7,
            1,
            44.55,
            0.12,
            45,
            0.08,
            47,
            0.38,
            49.5,
            0.82,
            50,
            0.92,
            62.9,
            0.92,
            63.5,
            0.63,
            65,
            0.56,
            67,
            1,
            78,
            1,
        ],
        31,
        1.05,
        0.44,
    )
    p = bus_mix(
        drums,
        [
            0,
            1,
            26.95,
            1,
            27,
            1,
            31.85,
            1,
            32.3,
            0.87,
            43.8,
            1,
            44.6,
            0.16,
            47,
            0.24,
            49.9,
            1,
            78,
            1,
        ],
        27,
        1,
        0.38,
    )
    a = bus_mix(
        world,
        [
            -lead,
            1,
            0,
            1,
            0.8,
            1,
            7,
            1,
            12,
            0.94,
            16.7,
            0.65,
            17,
            1,
            27,
            0.84,
            32,
            0.8,
            44,
            1,
            44.75,
            0.35,
            46,
            0.92,
            63,
            1,
            64,
            0.28,
            66,
            0.3,
            69.38,
            0.39,
            70.54,
            1,
            74,
            0.82,
            75,
            1,
            78,
            0,
        ],
        40,
        0.65,
        0.21,
    )
    fx = bus_mix(foley, [0, 1, 78, 1], 29, 0.78, 0.36)
    # Check balance in each scene. All dB values are relative to the score's internal reference.
    mix = m + p + a + fx
    cuts = [0] + [
        lead + t
        for t in [0, 7, 12, 17, 23, 25.3, 27, 32, 36, 40, 44, 47, 50, 54, 59, 63, 67, 70.4, 73, 78]
    ]
    print(" cut    music    drums    world    foley   summed")
    for begin, finish in zip(cuts, cuts[1:]):
        print(
            "%4.1f" % begin,
            *[
                "%8.1f" % (20 * np.log10(rms(b[samples(begin) : samples(finish)])))
                for b in (m, p, a, fx, mix)
            ],
        )
    master(path, mix)


def master(path, mix, target=0.133, ratio=0.37, ceiling=0.79):
    # Move sub-bass to the centre. Smooth gain reduction and catch transients with lookahead.
    side = filt((mix[:, 0] - mix[:, 1]) * 0.5, 100)
    mid = mix.mean(axis=1)
    mix = np.column_stack((mid + side, mid - side))
    instant = ndimage.uniform_filter1d(np.mean(mix * mix, axis=1), samples(0.17))
    env = np.sqrt(np.maximum(instant, 1e-8))

    def smooth(y, d):
        return ndimage.uniform_filter1d(y, samples(d))

    avg = rms(mix)
    comp = smooth((np.maximum(env / avg, 0.62)) ** (-ratio), 0.08)
    mix *= comp[:, None]
    mix *= target / rms(mix)
    pk = ndimage.maximum_filter1d(np.max(abs(mix), axis=1), samples(0.077))
    lim = smooth(smooth(np.minimum(ceiling / (pk + 0.00001), 1), 0.027), 0.025)
    mix *= lim[:, None]
    mix *= curve(
        np.arange(len(mix)) / sr, 0, 0, 0.36, 1, end - 2, 1, end - 0.6, 0.23, end - 0.035, 0
    )[:, None]
    print("Output peak %.3f, RMS %.3f, min limiter %.3f" % (np.max(abs(mix)), rms(mix), lim.min()))
    wavfile.write(path, sr, np.int16(mix * 32766 + r.triangular(-1, 0, 1, mix.shape)))

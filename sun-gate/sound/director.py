"""Render the 240-second director's cut at 48 kHz. Sound aligns with frame zero."""

from pathlib import Path
from sys import argv
from samples import fetch
from movements import compose
from street import record, overflight
from stage import (
    set_duration,
    master,
    np,
    r,
    bus_mix,
    rms,
    music,
    drums,
    world,
    foley,
    samples,
    sr,
    filt,
)


def seed(value):
    # Keep musical expression, foley placement and room geometry independent.
    r.bit_generator.state = np.random.default_rng(value).bit_generator.state


def dip(track, t, d, depth):
    j = samples(t)
    i = j - samples(d)
    n = samples(d)
    track[i:j] *= np.linspace(1, depth, n)[:, None]
    track[j : j + n] *= np.linspace(depth, 1, n)[:, None]


def mix(path):
    seed(8771)
    # Allow the horizon to empty, pull the score out ahead of the flash, and keep
    # only an extremely distant trace of the orchestra during the fall.
    # fmt: off
    m = bus_mix(
        music,
        [  # Time (s), gain
            0, 1,    40.1, 1,    41.9, 0.21,    43.8, 0.11,    44, 1,
            81.9, 1,    82.9, 0.81,    86, 0.7,    88, 0.85,    89, 1,
            98, 1,    98.76, 0.29,    101, 0.77,    106, 0.88,    112, 1,
            122.8, 1,    123.8, 0.13,    128.7, 0.05,    131, 0.54,    138, 0.94,
            149, 1,    155, 0.91,    165.9, 0.91,    166.97, 0.29,    167.2, 0.018,
            171.8, 0.018,    172.2, 0.64,    176.9, 1,    181, 0.94,    196.95, 0.94,
            197.3, 0.26,    200, 0.63,    201, 1,    240, 1,
        ],
        31,
        1.09,
        0.429,
    )
    p = bus_mix(
        drums,
        [  # Time (s), gain
            0, 1,    41, 1,    42, 0.18,    43.81, 0.12,    44, 1,
            73, 0.93,    82, 0.88,    84, 0.16,    88, 0.3,    89, 0.89,
            112, 1,    122.93, 1,    123.5, 0.61,    129, 0.61,    132, 1,
            155, 0.94,    166, 0.94,    167.1, 0.019,    171, 0.019,    175, 0.75,
            177, 1,    196, 0.91,    197.27, 0.26,    200, 0.34,    201, 0.8,
            207, 0.51,    217, 1,    240, 1,
        ],
        27,
        0.98,
        0.387,
    )
    a = bus_mix(
        world,
        [  # Time (s), gain
            0, 1,    15, 0.92,    23, 0.87,    25, 0.77,    31, 0.92,
            32, 1,    39, 1,    41.17, 0.07,    43.8, 0.015,    44, 0.97,
            57.85, 0.89,    58.33, 0.65,    61, 0.91,    62, 1,    72, 0.92,
            75, 0.79,    82, 0.9,    85.8, 0.37,    87, 0.18,    89, 1,
            98.4, 0.81,    99, 0.19,    100, 0.67,    106, 0.71,    112, 1,
            122.9, 0.91,    123.4, 0.13,    128.77, 0.05,    130, 0.89,    132, 0.91,
            140, 0.86,    148, 1,    155, 0.93,    166, 0.92,    167.1, 0.02,
            172, 0.01,    174, 0.29,    177, 0.95,    197, 0.89,    198, 0.36,
            201, 0.91,    210, 0.83,    218, 0.69,    228, 0.7,    232, 1,
            239, 0.81,    240, 0,
        ],
        40,
        0.72,
        0.236,
    )
    fx = bus_mix(
        foley,
        [  # Time (s), gain
            0, 1,    44, 1,    57, 1,    58, 0.94,    62, 0.92,
            67, 0.9,    74, 1,    89, 1,    98.5, 1,    98.8, 0.89,
            99.7, 0.86,    100, 1,    166.9, 1,    167.1, 0.94,    167.54, 0.68,
            167.84, 0.93,    169, 0.83,    171, 0.79,    173, 1,    240, 1,
        ],
        29,
        0.82,
        0.348,
    )
    # fmt: on
    for mark in [
        56.25,
        56.7,
        69.85,
        70.2,
        71.65,
        138.4,
        140,
        148.6,
        98.8,
        131.3,
        133,
        135,
        139,
        155.8,
        157,
        159.4,
        163,
        167.1,
        179,
        182.2,
        185,
        189.6,
        192.4,
        196,
        197.3,
        200.5,
        222,
    ]:
        dip(m, mark, 0.156, 0.69)
        dip(p, mark, 0.133, 0.58)
        dip(a, mark, 0.193, 0.72)
    # Listener at ground level. The ringing outlasts the rest of the high frequencies.
    i, j = samples(167.32), samples(172.1)
    q = fx[i:j].copy()
    x = np.arange(len(q)) / sr
    t = np.interp(x, [0, 0.42, 3.91, 4.77], [0, 0.89, 0.85, 0])
    fx[i:j] += (filt(q, 0, 286) - q) * t[:, None]
    # Keep one high residual tone barely audible in the void.
    fx[i:j] += (0.007 * np.sin(2 * np.pi * x * (2160 - 0.51 * x)) * t)[:, None]

    total = m + p + a + fx
    cuts = [
        0,
        16,
        24,
        32,
        41.7,
        44,
        58,
        62,
        74,
        82,
        87,
        89,
        99,
        106,
        112,
        123,
        129,
        131.3,
        140,
        145,
        149,
        155,
        166,
        167.8,
        172,
        177,
        189.6,
        197.3,
        201,
        210,
        218,
        222,
        228.5,
        232,
        236,
        240,
    ]
    print("  cut   music   drums   world   foley    summed")
    for start, stop in zip(cuts, cuts[1:]):
        vals = [
            20 * np.log10(rms(stem[samples(start) : samples(stop)]))
            for stem in (m, p, a, fx, total)
        ]
        print("%5.1f" % start, *["%7.1f" % v for v in vals])
    del m, p, a, fx
    master(path, total, target=0.135, ratio=0.334, ceiling=0.773)


if __name__ == "__main__":
    result = Path(argv[1] if len(argv) > 1 else "long.wav")
    set_duration(240)
    fetch()
    seed(27329)
    compose()
    seed(27329)
    record()
    seed(413)
    overflight()
    mix(result)

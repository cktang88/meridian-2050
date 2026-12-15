"""The Triumph. Assemble the new score from original session audio and new performances.

Run director.py once to produce long.wav. Then run
    python3 -B sound/triumph.py /path/to/long.wav /path/to/score.wav
Times are seconds from picture start. No external film recordings are used.
"""

from pathlib import Path
from sys import argv
from samples import fetch
from stage import (
    sr,
    np,
    pi,
    sin,
    u,
    clock,
    samples,
    noise,
    curve,
    lay,
    hit,
    note,
    music,
    drums,
    foley,
    world,
    set_duration,
    bus_mix,
    master,
)
from scipy.io import wavfile
from score import pedal, strings, brass, harp, cadence, surge, boom, choir
from coast import air, gull, surf, foot, cloth, creak, swish, report
from street import breath, heart, roar, steps, dust, drop, masonry, storm
from director import seed, dip
from movements import D, D9, C, G, B, A, E, DARK, line, pulse, shimmer


# Each section uses its own random seed. Editing a single fall leaves the remaining
# instruments, footsteps and acoustic reflections in exactly the same positions.
def drag(t, d, v, p):
    x = clock(d)
    grain = noise(d, 79, 374) + 0.59 * noise(d, 393, 1751) + 0.18 * noise(d, 1860, 5580)
    env = curve(x / d, 0, 0, 0.075, 0.38, 0.22, 1, 0.41, 0.55, 0.65, 0.73, 0.81, 0.48, 1, 0)
    grain *= 0.86 + 0.22 * sin(x * (121 - 51 * x)) + 0.1 * noise(d, 17, 98)
    lay(foley, t, grain * env, v, p)
    dust(t, d, v * 0.59, p, 11)


def heel(t, v, p, skid=False):
    foot(t, v, p)
    hit("wood", t + 0.008, 0.115 * v, p, u(0.71, 0.91), 0.137, foley, hi=3370)
    hit("crack", t + 0.044, 0.043 * v, p, u(0.54, 0.63), 0.115, foley, hi=2900)
    if skid:
        drag(t + 0.067, 0.21, 0.254 * v, p)


def strain(t, d, v, p):
    # A low, wordless exhalation with an intermittent throat tone.
    x = clock(d)
    f = u(103, 148) * curve(x / d, 0, 1.12, 0.42, 1, 0.68, 0.81, 1, 0.79)
    phi = 2 * pi * np.cumsum(f * (1 + 0.047 * noise(d, 8, 44))) / sr
    y = 0.69 * sin(phi) + 0.83 * sin(2 * phi) + 0.38 * sin(3 * phi) + 0.47 * sin(5 * phi)
    y += noise(d, 204, 711) + 0.44 * noise(d, 942, 1850)
    y *= curve(x / d, 0, 0, 0.13, 0.63, 0.3, 1, 0.43, 0.63, 0.67, 0.71, 0.83, 0.29, 1, 0)
    lay(foley, t, y, v, p)
    breath(t + d * 0.51, d * 0.7, v * 0.83, p)


def cloth_snap(t, p, v):
    swish(t - 0.198, 0.21, v * 0.37, p)
    cloth(t - 0.055, 0.74, v * 0.46, p)
    hit("snap", t, v * 0.43, p, 0.681, 0.22, foley, hi=4700)
    x = clock(0.16)
    airpop = noise(0.16, 159, 1027) + 0.32 * noise(0.16, 1713, 4840)
    lay(foley, t, airpop * np.exp(-36 * x) * np.minimum(1, x * 432), v * 0.86, p)


def plank(t, p, v, rate=1):
    # Hollow resonance followed by an off-axis bounce.
    x = clock(0.49)
    y = noise(0.49, 146, 1293) * np.exp(-x * 57)
    for f, g, q in [(143, 0.91, 22), (264, 0.81, 33), (351, 0.68, 37), (719, 0.43, 31)]:
        y += sin(2 * pi * x * f * rate) * g * np.exp(-x * q)
    lay(foley, t, y * np.minimum(x * 732, 1), v, p)
    hit("wood", t, v * 0.67, p, rate * 0.693, 0.41, foley, hi=3280)
    hit("crack", t + 0.009, v * 0.24, p, rate * 0.69, 0.19, foley, hi=5010)
    hit("wood", t + 0.143, v * 0.18, p * 0.31, rate * 0.91, 0.224, foley)


def trip(t, p, v):
    heel(t - 0.114, v * 0.66, p - 0.08)
    heel(t, v, p + 0.07, True)
    cloth(t + 0.067, 0.453, v * 0.59, p)
    strain(t + 0.163, 0.31, v * 0.193, p)


def collapse(t):
    """The formation breaks. The last beats come apart as the flag falls."""
    air(t - 0.86, 9.51, 0.097)
    roar(t - 1.88, 4.24, 0.166, 1.17)
    steps(t - 1.36, 11, 0.251, 0.173, -0.61, 0.16, 3)
    steps(t - 0.62, 7, 0.294, 0.214, 0.49, -0.11, 2)
    # The first collision is a weighty thud with no lingering metallic note.
    swish(t - 0.34, 0.333, 0.343, -0.26)
    drop(t, 0.687, -0.31, False)
    hit("snap", t + 0.013, 0.284, 0.24, 0.75, 0.235, foley)
    breath(t + 0.53, 0.388, 0.211, -0.3)
    heel(t + 1.21, 0.464, 0.22, True)
    plank(t + 1.26, 0.31, 0.274, 1.13)
    cloth(t + 1.44, 0.79, 0.314, 0.12)
    drag(t + 1.76, 0.62, 0.176, -0.34)
    drop(t + 2.10, 0.59, -0.28, False)
    cloth_snap(t + 2.98, 0.26, 0.771)
    trip(t + 3.74, 0.36, 0.493)
    drag(t + 4.12, 0.62, 0.206, 0.29)
    swish(t + 4.35, 0.559, 0.238, -0.19)
    plank(t + 4.92, -0.24, 0.706, 0.814)
    cloth(t + 4.93, 0.79, 0.358, 0.22)
    hit("ten", t + 4.966, 0.389, 0.21, 0.63, 0.727, foley)
    dust(t + 4.92, 0.73, 0.126, 0.13, 33)
    roar(t + 5.21, 3.23, 0.284, 1.231)
    steps(t + 5.42, 12, 0.259, 0.219, -0.74, 0.51, 4, 0.61)
    for i, (dt, g, p) in enumerate(
        [(6, 0.58, -0.57), (6.51, 0.441, 0.47), (7.1, 0.662, -0.085), (7.56, 0.365, 0.63)]
    ):
        cloth(t + dt - 0.33, 0.34, 0.215, p)
        if i % 2 == 0:
            drop(t + dt, g, p, False)
        else:
            hit("floor", t + dt, g, p, 0.844, 0.78, foley, hi=1741)
            hit("skin", t + dt + 0.074, g * 0.61, p, 0.93, 0.53, foley, hi=2130)
        drag(t + dt + 0.029, 0.396, g * 0.31, p)
    for dt, p in [(7.68, -0.36), (8.43, -0.17), (9.16, 0.08), (9.83, 0.29)]:
        heel(t + dt, 0.481, p)
        drag(t + dt + 0.032, 0.466, 0.195, p)
    strain(t + 7.96, 0.674, 0.172, 0.18)
    breath(t + 8.94, 0.591, 0.241, 0.16)
    strain(t + 9.59, 0.451, 0.139, 0.21)
    # Broken bars. The horn never gets its answering phrase.
    for dt, d, ch, shape in [
        (-0.44, 1.52, G, [2, 0, 1, -1, 0, 1]),
        (1.12, 1.89, DARK, [0, 1, 0, 2, 1, -1, 2, 0]),
        (3.02, 1.8, E, [1, 2, 1, 0, -1, 1]),
    ]:
        pulse(t + dt, d, ch, shape, 0.443, (0, 3), 0.84)
        strings(t + dt, d - 0.09, ch, 0.41, 0.73)
        brass(t + dt, d * 0.58, ch[:4], 0.339, 0.46)
    line(
        "horn",
        t + 0.04,
        [(0.81, 62), (0.42, 69), (0.39, 65), (0.98, 64), (0.53, 63), (0.781, 57)],
        0.459,
        dark=3120,
    )
    note("trem", t + 2.42, 75, 2.39, 0.196, sw=0.74)
    hit("gong", t + 4.95, 0.176, -0.27, 0.72, 3.45)
    pedal(t + 4.89, 4.89, 27, 0.339)
    strings(t + 5.29, 2.28, B, 0.367, 0.54, 2540)
    strings(t + 7.59, 2.59, DARK, 0.332, 0.49, 2640)
    line("vc", t + 7.14, [(1.12, 50), (0.62, 45), (1.16, 39)], 0.319)
    note("trem", t + 9.07, 63, 1.34, 0.18, sw=0.87)


def rolling(t):
    """A block comes loose, lands, turns on its corners, and breaks the stall."""
    air(t - 0.41, 10.17, 0.157)
    storm(t, 2.84, 0.233, -0.35)
    hit("rumble", t, 0.43, -0.27, 0.617, 2.11, foley, hi=694)
    x = clock(2.19)
    phase = 2 * pi * (60 * x + 8 * x * x)
    y = (
        0.4 * sin(phase)
        + 0.24 * sin(2.031 * phase)
        + 0.16 * sin(4.2 * phase)
        + 0.41 * noise(2.19, 66, 339)
    )
    lay(foley, t, y * np.hanning(len(x)), 0.54, -0.33)
    dust(t + 0.51, 1.77, 0.063, -0.25, 46)
    masonry(t + 1.58, 0.891, -0.44, 1.38)
    creak(t + 1.7, 1.29, 0.253, -0.32)
    swish(t + 2.21, 1.25, 0.341, 0.19)
    dust(t + 2.01, 2.36, 0.153, -0.46, 49)
    masonry(t + 3.52, 1.061, -0.26, 1.38)
    hit("bass", t + 3.535, 1.13, -0.01, 0.903, 2.86, foley)
    hit("floor", t + 3.57, 0.917, 0.14, 0.76, 1.47, foley)
    storm(t + 3.58, 3.39, 0.326, 0.21)
    # Accelerating irregular facets. The rumble and high grit travel at different speeds.
    for i, dt in enumerate([3.9, 4.36, 4.73, 5.049, 5.311, 5.534, 5.77, 5.95, 6.126]):
        p = -0.59 + i * 0.147
        hit("low", t + dt, 0.22 + 0.028 * i, p, 0.599 + 0.043 * i, 0.6, foley, hi=956)
        drag(t + dt, 0.393 - 0.021 * i, 0.191, p)
        dust(t + dt, 0.331, 0.168, p, 18)
    plank(t + 6.28, 0.43, 0.78, 0.62)
    hit("snap", t + 6.297, 0.73, -0.14, 0.614, 0.91, foley)
    for i in range(13):
        dt = 6.281 + u(0.01, 0.625)
        p = u(-0.43, 0.77)
        hit("crack", t + dt, u(0.073, 0.197), p, u(0.523, 1.08), 0.19, foley)
        hit("wood", t + dt + 0.054, 0.175, p, u(0.68, 1.39), 0.251, foley)
    for i in range(12):
        dt = 6.4 + (i / 11) ** 1.36 * 1.271
        p = u(-0.74, 0.74)
        scale = u(0.69, 1.37)
        for delay, v in [(0, 0.358), (0.265, 0.182), (0.416, 0.097), (0.497, 0.061)]:
            x = clock(0.164)
            y = (
                noise(0.164, 128, 391)
                + 0.35 * noise(0.164, 923, 2110)
                + 0.41 * sin(2 * pi * x * 146 * scale)
            )
            lay(
                foley,
                t + dt + delay * scale,
                y * np.exp(-x * 36) * np.minimum(1, x * 417),
                v,
                p + delay * p,
            )
        if i % 3 == 0:
            drag(t + dt + 0.46, 0.58, 0.058, p)
    # A stretched tritone bridges the movement across the courtyard.
    brass(t - 0.06, 1.58, [27, 39, 51], 0.34, 0.63)
    note("trem", t - 0.37, 75, 3.81, 0.247, sw=0.93)
    note("vla", t + 1.71, 57, 1.78, 0.23, sw=0.64)
    pedal(t + 3.52, 2.89, 26, 0.264)
    note("vln", t + 6.38, 76, 2.632, 0.138, sw=0.72, soft=True)


def rope(t, p, v):
    # Friction slowing to a stop, the pulley, then the fibres settling.
    x = clock(0.39)
    n = noise(0.39, 290, 1073) + 0.28 * noise(0.39, 1811, 4830)
    phase = 2 * pi * (71 * x - 61 * x * x)
    y = n * (0.73 + 0.23 * sin(phase) + 0.13 * sin(phase * 2.07))
    env = curve(x, 0, 0, 0.029, 0.55, 0.17, 1, 0.31, 0.79, 0.39, 0)
    lay(foley, t - 0.29, y * env, v * 0.58, p)
    creak(t - 0.21, 0.353, v * 0.92, p * 0.81)
    hit("wood", t, v * 0.61, p, 0.926, 0.23, foley, hi=3640)
    hit("lid", t + 0.052, v * 0.074, p, 0.563, 0.226, foley, hi=4991)


def occupation(t):
    """Two limping men give way to a single unbroken row of marching feet."""
    air(t - 0.54, 17.91, 0.146, True)
    for i, (dt, p) in enumerate(
        [
            (0.07, -0.35),
            (0.29, 0.13),
            (0.76, -0.28),
            (0.92, 0.22),
            (1.73, -0.11),
            (1.93, 0.32),
            (2.31, 0.04),
        ]
    ):
        heel(t + dt, 0.39 if i % 2 else 0.319, p, i % 2)
    strain(t + 0.41, 0.53, 0.143, -0.28)
    trip(t + 1.18, 0.21, 0.441)
    cloth(t + 1.64, 0.65, 0.234, 0.18)
    breath(t + 2.08, 0.71, 0.204, -0.21)
    steps(t + 2.52, 13, 0.243, 0.233, -0.67, 0.79, 4, 0.28)
    steps(t + 2.68, 11, 0.27, 0.198, 0.23, 0.86, 3, 0.16)
    roar(t + 2.26, 3.89, 0.121, 1.311)
    dust(t + 3.07, 2.4, 0.076, -0.24, 51)
    # A low muffled drum gives way to individual, sharply played side drum strokes.
    for j in range(22):
        when = t + 3.83 + j * 0.5
        v = 0.15 if j < 4 else (0.293 if j < 8 else 0.171)
        hit("skin", when, v, -0.14, 0.819, 0.73)
        hit("ten", when + 0.019, v * 0.813, 0.27, 0.844, 0.66)
        for _ in range(6):
            foot(when + u(-0.041, 0.059), v * u(0.65, 1.04), u(-0.79, 0.79))
    for i in range(12):
        hit(
            "sn3",
            t + 4.998 + i * 0.066,
            0.061 + i * 0.014,
            -0.321 + i * 0.021,
            0.843,
            0.46,
            hi=6100,
        )
    for j, (dt, v) in enumerate(
        [
            (5.73, 0.46),
            (5.94, 0.214),
            (6.08, 0.22),
            (6.271, 0.426),
            (6.591, 0.331),
            (6.704, 0.231),
            (6.781, 0.181),
            (7.11, 0.423),
            (7.32, 0.214),
            (7.46, 0.238),
            (7.65, 0.743),
            (7.90, 0.821),
        ]
    ):
        p = -0.19 if j % 2 else 0.114
        hit("sn2" if j % 2 else "sn1", t + dt, v, p, u(0.84, 0.89), 0.61)
        if v > 0.38:
            hit("rim", t + dt + 0.012, v * 0.287, p, 0.747, 0.36)
        if dt > 7.6:
            hit("floor", t + dt + 0.021, v * 0.41, p, 0.815, 0.6, hi=1890)
    for i in range(3):
        rope(t + 8.44 + 0.8 * i, 0.37 - i * 0.18, 0.46 - i * 0.021)
        breath(t + 8.09 + 0.8 * i, 0.52, 0.134, -0.18)
    for dt, p in [(11.6, -0.36), (13.25, 0.59)]:
        cloth_snap(t + dt, p, 0.826)
        cloth(t + dt + 0.48, 0.87, 0.263, -p)
    for i in range(13):
        foot(t + 14.35 + u(-0.041, 0.018), 0.236, u(-0.8, 0.8))
    # The brass plays only the first two steps of the march. Nothing follows the halt.
    note("db", t - 0.28, 38, 2.81, 0.29, soft=True)
    line("vla", t + 0.21, [(0.91, 57), (0.62, 53), (0.71, 52)], 0.231, dark=2670)
    strings(t + 2.51, 2.96, E, 0.326, 0.61, 2400)
    note("mute", t + 3.42, 51, 2.01, 0.247, sw=0.63, dark=2500)
    pedal(t + 5.48, 2.27, 26, 0.217)
    strings(t + 8.04, 2.51, D9, 0.237, 0.51, 2830)
    brass(t + 10.59, 2.34, [31, 43, 50, 58], 0.324, 0.82)
    strings(t + 10.62, 2.51, G, 0.269, 0.77)
    note("horn", t + 11.21, 57, 1.86, 0.29, sw=0.71)
    brass(t + 13.23, 1.03, [27, 39, 51], 0.366, 0.28)
    hit("low", t + 14.35, 0.33, 0.06, 0.831, 0.6, hi=260)


def silence(t):
    """Six seconds of pulse and breath. t is the first flash."""
    air(t - 6.39, 5.51, 0.096)
    for j, dt in enumerate([-5.77, -4.78, -3.84, -2.95, -2.13, -1.39, -0.72]):
        heart(t + dt, 0.316 + 0.012 * j, 1 + 0.024 * j)
    for dt, v, p in [
        (-5.83, 0.163, 0.31),
        (-4.33, 0.211, -0.19),
        (-2.81, 0.242, 0.14),
        (-1.45, 0.208, 0.09),
    ]:
        breath(t + dt, 0.87, v, p)
    cloth(t - 4.18, 0.62, 0.189, -0.31)
    cloth(t - 2.77, 0.52, 0.218, 0.22)
    hit("ten", t - 5.11, 0.314, -0.15, 0.63, 1.54, hi=1560)
    hit("floor", t - 3.23, 0.247, 0.11, 0.67, 1.31, hi=1210)
    hit("floor", t - 1.75, 0.168, 0.05, 0.64, 0.81, hi=1030)


def volley(t):
    """One volley, one foreground fall. Other motion comes from the street itself."""
    report(t, 1.042, -0.56)
    hit("bass", t, 1.1, 0.01, 1.06, 2.86, foley)
    hit("low", t + 0.043, 0.817, 0.1, 0.87, 2.1, foley)
    for i, dt in enumerate([0.031, 0.076, 0.085, 0.137, 0.29, 0.341, 0.48, 0.597]):
        report(t + dt, u(0.24, 0.443), -0.61 + i * 0.197)
    x = clock(2.39)
    lay(foley, t + 0.31, sin(x * 2 * pi * 2351) * np.hanning(len(x)), 0.046, 0.04)
    air(t + 0.23, 11.48, 0.134)
    swish(t + 0.94, 0.347, 0.358, 0.21)
    hit("anvil", t + 1.30, 0.335, 0.18, 0.727, 0.638, foley, hi=5690)
    hit("snap", t + 1.31, 0.457, 0.14, 0.92, 0.49, foley)
    hit("ten", t + 1.31, 0.537, 0.14, 0.73, 0.94, foley)
    dust(t + 1.32, 1.32, 0.189, 0.37, 53)
    cloth(t + 2.69, 0.55, 0.316, 0.07)
    drop(t + 3.29, 0.862, -0.084, False)
    drag(t + 3.41, 0.739, 0.211, 0.05)
    strain(t + 3.84, 0.69, 0.18, 0.219)
    breath(t + 4.93, 0.74, 0.224, 0.24)
    heart(t + 4.31, 0.312)
    heart(t + 5.39, 0.277)
    roar(t + 5.24, 4.94, 0.097, 1.07)
    pedal(t + 3.41, 4.72, 26, 0.246)
    note("trem", t + 1.87, 75, 3.93, 0.131, sw=0.95)
    note("vc", t + 3.33, 50, 3.54, 0.241, soft=True)
    strings(t + 5.67, 3.09, DARK, 0.214, 0.65, 2750)
    note("mute", t + 6.14, 57, 2.88, 0.224, sw=0.83, dark=2100)


def gold(t, p, v):
    """A wreath of thin leaves. Each movement makes a cloud of tiny, unequal sounds."""
    d = 0.69
    x = clock(d)
    y = noise(d, 2420, 6810) * (0.63 + 0.27 * sin(x * 109))
    lay(foley, t, y * np.hanning(len(x)), 0.112 * v, p)
    for i in range(17):
        start = t + u(0, 0.57)
        f = u(2180, 5270)
        x = clock(0.198)
        y = (
            sin(x * 2 * pi * f)
            + 0.51 * sin(x * 2 * pi * f * 1.543)
            + 0.52 * noise(0.198, 2600, 8300)
        )
        lay(
            foley,
            start,
            y * np.minimum(1, x * 1130) * np.exp(-x * u(24, 57)),
            v * u(0.047, 0.127),
            p + u(-0.109, 0.109),
        )
    hit("lid", t + 0.061, v * 0.109, p, 1.078, 0.497, foley, hi=7860)
    hit("metal", t + 0.121, v * 0.049, p, 1.451, 0.363, foley, hi=7280)


def water(t, p, v, scale=1):
    """A short entry, a low splash, aerated water and a trail of droplets."""
    d = 1.18 * scale
    x = clock(d)
    foam = noise(d, 352, 1651) + 0.54 * noise(d, 1941, 6652)
    foam *= curve(
        x / d, 0, 0, 0.015, 0.91, 0.071, 1, 0.16, 0.47, 0.29, 0.34, 0.42, 0.129, 0.61, 0.11, 1, 0
    )
    body = (noise(d, 66, 279) + 0.29 * noise(d, 281, 741)) * np.exp(-x / d * 7)
    lay(foley, t, (0.521 * foam + body) * np.minimum(1, x * 294), v, p)
    for i in range(19):
        dt = u(0.036, d * 0.7)
        x = clock(0.073)
        pitch = u(601, 2381)
        y = sin(2 * pi * pitch * (x + 5 * x * x)) + 0.59 * noise(0.073, 1040, 4370)
        lay(
            foley,
            t + dt,
            y * np.exp(-x * 94) * np.minimum(1, x * 1134),
            v * u(0.045, 0.162) * (1 - dt / d),
            p + u(-0.29, 0.29),
        )


def row(t, end, pace, v, side=0.6):
    """Offset the near and far banks. Weight on immersion, a creak at the pin, then runoff."""
    for i, dt in enumerate(np.arange(t, end - 0.125, pace)):
        p = side * (-1 if i % 3 else 1)
        g = v * u(0.83, 1.16)
        water(dt, p, g, 0.78)
        water(dt + 0.073, -p, g * 0.537, 0.97)
        creak(dt + 0.15, 0.52 * pace, 0.79 * g, p * 0.42)
        hit("wood", dt + 0.043, 0.41 * g, p * 0.58, u(0.67, 0.791), 0.37, foley, hi=2760)
        q = clock(0.69 * pace)
        y = noise(0.69 * pace, 119, 351) + 0.4 * noise(0.69 * pace, 461, 2417)
        lay(world, dt + 0.021, y * np.hanning(len(q)), 0.449 * g, -0.57 * p)
        if dt + 0.78 * pace < end:
            cloth(dt + 0.51 * pace, 0.37 * pace, 0.259 * g, -p * 0.43)
            water(dt + 0.661 * pace, p * 0.41, 0.394 * g, 0.57)


def sea(t, d, v):
    air(t, d, v * 0.69, True)
    for i, dt in enumerate(np.arange(0, d - 1.4, 2.97)):
        surf(t + dt, min(d - dt, u(4.6, 5.7)), v * u(0.79, 1.06), (-1) ** i * 0.63)


def doros(t, v, tempo=1):
    # D–A–G–F–E. Air in the flute, an answering upper string a beat behind.
    line(
        "fl",
        t,
        [
            (tempo * d, n, w)
            for d, n, w in [
                (0.76, 74, 1),
                (0.98, 81, 1.04),
                (0.49, 79, 0.81),
                (0.34, 77, 0.89),
                (1.17, 76, 0.81),
            ]
        ],
        v,
        pan=-0.34,
        dark=4780,
    )
    note("vln", t + 0.79 * tempo, 69, 2.72 * tempo, 0.34 * v, 0.26, soft=True)


def cassius(t, v, tempo=1):
    # A–C–D–E flat–D. The small descent into D supplies the missing end of Doros's theme.
    line(
        "horn",
        t,
        [
            (tempo * d, n, w)
            for d, n, w in [
                (0.57, 57, 0.93),
                (0.48, 60, 1),
                (0.94, 62, 1.14),
                (0.46, 63, 0.81),
                (1.17, 62, 0.96),
            ]
        ],
        v,
        pan=0.34,
        dark=3410,
    )
    note("vc", t + 0.69 * tempo, 50, 2.8 * tempo, v * 0.46, -0.27, soft=True)


def terrace():
    sea(14.34, 20.69, 0.136)
    gull(18.24, 0.71, 0.061, 0.64, 889)
    gull(28.26, 0.62, 0.057, -0.73, 1062)
    for t, v, p in [
        (16.43, 0.31, 0.43),
        (18.39, 0.247, -0.51),
        (19.76, 0.29, 0.38),
        (22.41, 0.23, -0.39),
        (23.51, 0.29, 0.39),
        (25.42, 0.36, -0.32),
        (27.61, 0.29, 0.32),
        (28.63, 0.22, -0.44),
        (30.86, 0.33, 0.21),
        (32.51, 0.29, -0.18),
    ]:
        heel(t, v, p, t > 27)
        cloth(t + 0.087, 0.602, v * 0.81, p)
    for t, p in [
        (17.04, -0.23),
        (19.36, 0.28),
        (23.13, -0.36),
        (27.47, 0.27),
        (29.92, -0.24),
        (31.49, 0.16),
    ]:
        breath(t, 0.59, 0.179, p)
    cloth(28.68, 0.59, 0.28, -0.17)
    gold(29, 0.03, 0.541)
    swish(30.729, 0.27, 0.239, 0.24)
    gold(31, 0.39, 0.801)
    cloth(31.04, 0.72, 0.364, 0.44)
    # Separate their voice and pulse. Withhold the last note as the wreath goes.
    strings(15.71, 3.96, D9, 0.196, 0.59, 2450)
    strings(19.69, 3.88, B, 0.241, 0.39, 2560)
    strings(23.61, 2.47, C, 0.271, 0.41, 2840)
    strings(26.12, 2.53, G, 0.264, 0.47, 2430)
    doros(16.09, 0.341)
    cassius(19.91, 0.367)
    doros(23.86, 0.327, 0.667)
    cassius(26.19, 0.423, 0.699)
    for j, ch in enumerate([D9, B, C, G]):
        t = [16, 19.97, 23.88, 26.23][j]
        for k, n in enumerate([ch[1], ch[2], ch[3], ch[1], ch[4]]):
            note(
                "pizz", t + k * (0.54 if j < 2 else 0.38), n, 0.38, 0.197 if k in (0, 3) else 0.117
            )
        if j % 2:
            for dt, v in [(0, 0.266), (0.41, 0.198), (0.638, 0.256)]:
                hit("skin", t + dt, v, 0.28, 0.846, 0.71, hi=2860)
    note("trem", 28.81, 74, 2.13, 0.139, sw=0.92)
    note("vla", 28.74, 57, 2.25, 0.131, soft=True)
    hit("skin", 31, 0.374, 0.02, 0.861, 0.61)
    harp(31.04, [45, 52, 60], 0.173, 0.07)
    line("cl", 31.51, [(0.56, 57), (0.51, 53), (0.52, 52), (0.66, 51)], 0.243)
    note("db", 31.52, 33, 2.46, 0.295, sw=0.92)


def depart():
    air(33.43, 10.7, 0.117)
    steps(34, 10, 0.5, 0.239, -0.43, 0.71, 6, 0.84)
    for j in range(10):
        t = 34 + j * 0.5
        hit("skin", t, 0.313, 0.17, 0.783, 0.66)
        if not j % 2:
            cadence(t + 0.01, 0.345)
            cloth(t + 0.063, 0.598, 0.219, -0.41)
        hit("rim", t + 0.326, 0.103, -0.23, 0.726, 0.224)
    strings(33.97, 2.37, D, 0.353)
    strings(36.39, 2.39, B, 0.327)
    cassius(34.19, 0.464, 1.17)
    sea(38.42, 6.1, 0.201)
    row(39.04, 43.84, 1.29, 0.361)
    strings(38.86, 2.38, C, 0.291)
    strings(41.28, 2.67, D9, 0.276)
    doros(39.13, 0.391, 1.17)
    harp(39.1, [43, 48, 52, 55, 60], 0.161, 0.264)


def skiffs():
    sea(73.61, 8.67, 0.25)
    row(74.17, 81.81, 1.219, 0.426)
    breath(76.38, 0.62, 0.204, -0.27)
    strain(79.13, 0.427, 0.119, 0.08)
    cloth(80.14, 0.73, 0.282, 0.36)
    for j, ch in enumerate([D9, B, E, A]):
        pulse(74 + 2 * j, 2, ch, [0, 1, -1, 2, 1, 0, 2, 1], 0.231 + 0.043 * j, (0, 5), 0.77)
        strings(74 + 2 * j, 1.91, ch, 0.241 + 0.038 * j)
    doros(74.41, 0.384)
    line("vla", 78.14, [(1.02, 63), (0.681, 58), (0.53, 57), (1.317, 61)], 0.28)
    note("trem", 80.24, 69, 1.93, 0.193, sw=0.73)
    pedal(78, 3.97, 27, 0.367)


def brace(t):
    # The shield tips and bounces on its curved edge, changing its tone on each contact.
    for dt, p, g, rate in [
        (0.48, -0.37, 0.53, 0.51),
        (0.88, -0.21, 0.263, 0.69),
        (1.13, -0.07, 0.16, 0.82),
        (2.31, 0.17, 0.227, 0.63),
        (2.39, 0.19, 0.083, 0.783),
    ]:
        hit("anvil", t + dt, g * 0.62, p, rate, 0.574, foley, hi=5450)
        hit("gong", t + dt, g * 0.567, p, rate * 1.47, 1.41, foley, hi=3200)
        hit("wood", t + dt + 0.01, g * 0.65, p, rate, 0.26, foley)
        hit("rim", t + dt, g * 0.21, p, rate, 0.141, foley)
    drag(t + 1.158, 1.14, 0.139, 0.22)
    dust(t + 0.48, 1.93, 0.077, 0.11, 26)
    steps(t + 3.08, 4, 0.327, 0.241, -0.44, 0.1, 4, 0.57)
    for i in range(5):
        dt = t + 3.81 + 0.102 * i
        hit("skin", dt, 0.3, -0.6 + 0.24 * i, 0.78, 0.51, foley, hi=2670)
        cloth(dt, 0.651, 0.231, -0.41 + 0.188 * i)
    for dt, v, p in [
        (4.496, 0.66, -0.68),
        (4.626, 0.351, -0.51),
        (4.888, 0.387, -0.39),
        (5.15, 0.522, -0.17),
        (5.411, 0.327, 0.11),
        (5.49, 0.59, 0.13),
        (5.676, 0.39, 0.21),
        (5.937, 0.435, 0.35),
        (6.199, 0.346, 0.52),
        (6.463, 0.41, 0.61),
        (6.722, 0.331, 0.72),
    ]:
        report(t + dt, v, p)
        dust(t + dt + 0.17, 0.61, v * 0.121, -p, 15)
    air(t + 5.66, 10.17, 0.16)
    roar(t + 6.89, 7.63, 0.151)
    steps(t + 7.39, 9, 0.583, 0.194, 0.38, -0.04, 3)
    breath(t + 7.29, 0.69, 0.291, 0.11)
    hit("floor", t + 7.71, 0.519, 0.11, 0.77, 0.69, foley)
    hit("wood", t + 7.71, 0.281, 0.19, 0.61, 0.31, foley)
    dust(t + 7.54, 0.68, 0.126, 0.03, 31)
    cloth(t + 8.47, 0.928, 0.32, -0.24)
    for i in range(8):
        dt = t + 11 + u(0.07, 2.71)
        p = u(-0.7, 0.7)
        hit("wood", dt, 0.186, p, 0.73, 0.381, foley)
        hit("anvil", dt + 0.026, 0.087, p, 0.48, 0.38, foley, hi=3290)
        heel(dt - 0.031, 0.28, p)
    for j, ch in enumerate([E, A, D, B, C]):
        start = t + 5 + 2 * j
        strings(start, 1.97, ch, 0.235 + 0.041 * j, 0.65)
        pulse(start, 2, ch, [0, 1, 0, 2, -1, 2, 0, 1], 0.229 + 0.041 * j, (0, 3, 6), 0.71)
    cassius(t + 7.26, 0.513, 1.12)
    line("bone", t + 11.45, [(0.71, 41), (0.81, 48), (1.2, 50), (0.66, 52)], 0.341)
    boom(t + 11.07, 0.38)
    boom(t + 13, 0.506)


def crush():
    t = 151
    roar(t - 0.39, 4.44, 0.216, 1.18)
    roar(t + 2.82, 4.42, 0.171)
    air(t - 0.65, 8.39, 0.099)
    steps(t - 0.24, 22, 0.28, 0.174, -0.69, 0.27, 4, 0.87)
    steps(t + 0.24, 15, 0.37, 0.187, 0.68, -0.41, 3, 0.69)
    cloth(t + 0.301, 0.54, 0.343, 0.21)
    hit("floor", t + 0.66, 0.641, -0.11, 0.681, 0.74, foley, hi=1840)
    hit("metal", t + 0.68, 0.117, -0.19, 0.49, 0.29, foley, hi=2860)
    cloth(t + 0.684, 0.719, 0.482, -0.25)
    breath(t + 0.91, 0.49, 0.26, 0.09)
    heel(t + 1.96, 0.549, 0.41, True)
    dust(t + 1.96, 0.538, 0.189, 0.4, 16)
    heel(t + 2.48, 0.673, 0.24)
    hit("skin", t + 2.49, 0.371, 0.23, 0.83, 0.43, foley)
    drag(t + 2.61, 0.51, 0.19, 0.26)
    plank(t + 3.36, -0.32, 0.431, 1.31)
    cloth(t + 3.797, 0.652, 0.417, 0.15)
    breath(t + 3.8, 0.618, 0.291, 0.21)
    strain(t + 4.65, 0.48, 0.239, 0.17)
    drag(t + 4.93, 0.435, 0.184, -0.28)
    masonry(t + 5.83, 0.676, -0.19, 0.84)
    hit("bass", t + 5.83, 0.64, 0.07, 0.857, 1.27, foley)
    masonry(t + 6.48, 0.481, 0.3, 0.59)
    hit("low", t + 6.481, 0.681, 0.15, 0.81, 0.79, foley)
    for dt, d, ch in [(0, 1.68, G), (1.68, 1.63, E), (3.31, 2.49, A)]:
        pulse(t + dt, d, ch, [0, 2, -1, 1, 0, 1], 0.369, (0, 4), 0.739)
        strings(t + dt, d - 0.12, ch, 0.341, 0.436, 3040)
    line(
        "horn",
        t + 0.17,
        [(0.59, 57), (0.59, 60), (0.72, 62), (0.39, 63), (0.47, 62), (0.86, 61), (0.84, 57)],
        0.406,
        dark=2680,
    )
    pedal(t + 4.07, 2.56, 27, 0.347)
    # In the confusion only a double heartbeat, a breath and a thin ring remain.
    dust(t + 7.28, 0.61, 0.093, 0.04, 14)
    x = clock(4.26)
    lay(
        foley,
        t + 6.97,
        sin(2 * pi * x * (2144 - 3 * x)) * curve(x, 0, 0, 0.23, 0.041, 1.82, 0.021, 4.26, 0),
    )
    for j, dt in enumerate([7.26, 8.34, 9.42, 10.35]):
        heart(t + dt, 0.312, 0.879 + j * 0.043)
    breath(t + 8.11, 0.691, 0.172, 0.23)
    strain(t + 9.15, 0.57, 0.097, 0.22)
    note("vc", t + 9.84, 45, 1.23, 0.121, sw=0.83, dark=1430)


def bridge():
    t = 174.8
    sea(170.54, 9.11, 0.201)
    creak(171.46, 1.93, 0.317, 0.46)
    dust(172.11, 2.31, 0.064, -0.27, 23)
    steps(171.14, 11, 0.32, 0.171, 0.34, -0.29, 3)
    strings(171.03, 3.52, E, 0.314, 0.87, 2350)
    note("trem", 171.93, 75, 2.85, 0.217, sw=0.91)
    pedal(172.71, 1.97, 27, 0.473)
    # Separate the airborne report, the breach and the water at three distances.
    report(t, 0.923, -0.29)
    hit("bass", t, 1.03, 0.05, 0.84, 2.79, foley)
    masonry(t + 0.13, 0.771, -0.16, 2.12)
    storm(t + 0.21, 3.31, 0.347, 0.27)
    hit("rumble", t + 0.39, 0.533, 0.28, 0.764, 2.84, foley)
    for i in range(6):
        dt = 0.47 + i * 0.211
        p = -0.66 + 0.27 * i
        masonry(t + dt, 0.268, p, 0.68)
        water(t + dt + 0.231, p, 0.469, 1.33)
    water(t + 1.517, 0.04, 0.863, 1.74)
    surf(t + 1.94, 3.65, 0.38, -0.71)
    surf(t + 2.13, 3.29, 0.34, 0.65)
    note("trem", t + 1.16, 69, 2.64, 0.124, sw=0.69)
    note("vc", t + 2.31, 50, 1.88, 0.22, soft=True)


def distant(t, p, v):
    # A group of adult voices reflected from the quay.
    from street import call

    for j in range(5):
        call(
            t + 0.159 * j,
            u(0.478, 0.811),
            v * u(0.71, 1.16),
            p + u(-0.14, 0.14),
            u(136, 188),
            u(1.02, 1.24),
            True,
        )


def recall():
    sea(194.41, 25.19, 0.197)
    row(195.28, 199.24, 1.864, 0.328)
    for i in range(4):
        t = 195.23 + 1.29 * i
        creak(t, 1.167, 0.184, -0.61)
        hit("wood", t + 0.48, 0.153, 0.57, 0.484, 0.39, foley, hi=1900)
    water(198.57, -0.61, 0.19, 0.64)
    distant(198.94, 0.71, 0.165)
    distant(200.75, 0.59, 0.152)
    breath(201.43, 0.732, 0.21, -0.22)
    cloth(202.16, 0.64, 0.242, -0.14)
    gull(195.94, 0.47, 0.067, 0.63, 933)
    # Leave the first two seconds to water. The flute hears Cassius's horn.
    note("vc", 196.57, 45, 3.62, 0.163, soft=True, dark=2010)
    line("fl", 196.77, [(0.79, 74), (0.91, 81), (0.59, 79)], 0.232, dark=2980)
    note("horn", 199.61, 57, 1.229, 0.213, pan=0.51, dark=2160)
    note("vla", 200.74, 53, 2.16, 0.188, sw=0.67)
    line("fl", 201.41, [(0.62, 77), (0.871, 76), (0.98, 74)], 0.27)
    # The boat turns. First one pair and then the other.
    water(203.22, 0.69, 0.43, 1.13)
    creak(203.11, 1.31, 0.281, 0.41)
    cloth(203.81, 0.872, 0.294, -0.26)
    row(204.51, 210.96, 1.496, 0.412, -0.59)
    for j, ch in enumerate([D, B, C, A]):
        start = 203 + 2 * j
        strings(start, 1.961, ch, 0.221 + 0.036 * j, 0.63)
        pulse(start, 2, ch, [1, -1, 2, 1, 0, 2, -1, 1], 0.2 + 0.04 * j, (0, 4), 0.47 + 0.13 * j)
    harp(203.22, [38, 45, 53, 57, 62, 65], 0.181, 0.217)
    doros(203.69, 0.356, 1.11)
    line(
        "vln",
        207.18,
        [(0.63, 72), (0.76, 76), (0.81, 79), (0.42, 76), (0.41, 73), (0.71, 69)],
        0.292,
    )
    surge(211, 0.164, 1.47)


def pull():
    t = 211
    row(t, 218.97, 1.496, 0.492)
    # The oars set the tempo. The bass drum marks the catch and the smaller drums the return.
    for j in range(6):
        start = t + 1.496 * j
        ch = [D, G, B, C, A, D][j]
        pulse(start, 1.496, ch, [0, 1, -1, 2, 1, 0], 0.389, (0, 3), 1.04)
        strings(start, 1.313, ch, 0.342, 0.48, 3740)
        if j % 2 == 0:
            brass(start, 0.816, ch[:3], 0.327)
        boom(start, 0.463)
        cadence(start + 0.488, 0.251)
        cadence(start + 0.754, 0.374)
        hit("skin", start + 1.243, 0.288, 0.32, 0.796, 0.47)
        strain(start + 0.43, 0.594, 0.106, 0.27)
    line(
        "vln",
        211.06,
        [
            (0.53, 74),
            (0.61, 81),
            (0.34, 79),
            (0.62, 77),
            (0.46, 76),
            (0.42, 74),
            (0.77, 77),
            (0.54, 81),
            (0.81, 84),
            (0.39, 82),
            (0.38, 79),
            (0.47, 76),
            (0.47, 73),
            (0.87, 74),
        ],
        0.326,
    )
    for dt, p in [(1.1, 0.39), (3.28, -0.65), (5.47, 0.62), (6.29, -0.29)]:
        report(t + dt, 0.336, -p * 0.69)
        swish(t + dt + 0.157, 0.229, 0.233, p)
        water(t + dt + 0.391, p, 0.618, 0.73)
    # Hull on stone. Ropes take the weight after contact.
    sea(218.19, 10.38, 0.198)
    for dt, p in [(8.39, 0.37), (9.69, -0.58), (11.07, 0.62)]:
        plank(t + dt, p, 0.574, 0.671)
        hit("low", t + dt, 0.465, p, 0.841, 0.861, foley, hi=960)
        creak(t + dt + 0.053, 0.876, 0.339, p)
        drag(t + dt + 0.07, 0.512, 0.187, p)
        water(t + dt + 0.196, -p, 0.381, 0.87)
    rope(221.34, -0.37, 0.463)
    rope(222.46, 0.28, 0.409)
    rope(223.67, -0.17, 0.471)
    steps(221.73, 10, 0.31, 0.212, 0.57, -0.06, 3)
    roar(220.1, 5.393, 0.126)
    strings(220.13, 2.49, G, 0.329)
    strings(222.63, 2.36, A, 0.374)
    note("trem", 222.17, 73, 2.71, 0.146, sw=0.72)
    cassius(220.73, 0.333, 1.101)


def evacuation():
    t = 225
    sea(t - 0.4, 21, 0.156)
    steps(t + 0.03, 32, 0.281, 0.178, 0.53, -0.48, 3, 0.59)
    steps(t + 2.94, 32, 0.302, 0.196, 0.71, 0.11, 2, 0.61)
    roar(t - 0.31, 6.89, 0.164, 1.23)
    roar(t + 5.09, 6.52, 0.119, 0.92)
    for dt, p in [
        (0.27, 0.34),
        (1.29, -0.22),
        (2.17, 0.41),
        (4.69, -0.71),
        (6.88, 0.19),
        (8.12, -0.24),
        (9.57, 0.33),
        (11.13, -0.13),
    ]:
        heel(t + dt, 0.38, p, True)
        plank(t + dt + 0.04, p, 0.206, u(0.79, 1.18))
        water(t + dt + 0.13, p, 0.147, 0.69)
        cloth(t + dt + 0.21, 0.561, 0.183, p)
    for dt, p, v in [
        (0.83, -0.63, 0.47),
        (1.06, -0.36, 0.281),
        (2.34, 0.51, 0.373),
        (4.03, -0.33, 0.416),
        (6.47, 0.31, 0.331),
        (7.85, -0.51, 0.312),
        (9.78, -0.71, 0.417),
        (12.99, 0.31, 0.461),
        (15.41, -0.64, 0.487),
    ]:
        report(t + dt, v, p)
        dust(t + dt + 0.31, 0.45, 0.081, p)
    for j, ch in enumerate([D, B, C, G, E, A]):
        start = 225 + j * 2
        shape = [0, 2, 1, 0, 1, 2, 0, 1] if j % 2 else [1, 0, 2, 1, -1, 2, 1, 0]
        pulse(start, 2, ch, shape, 0.364 + 0.028 * j, (0, 3, 6), 0.914)
        boom(start, 0.521)
        strings(start, 1.857, ch, 0.361)
        if j in (1, 4, 5):
            brass(start, 0.84, ch[:4], 0.366)
    line(
        "horn",
        225.19,
        [
            (0.83, 57),
            (0.622, 60),
            (0.65, 62),
            (0.66, 63),
            (0.52, 62),
            (0.81, 65),
            (0.59, 64),
            (0.72, 62),
            (0.612, 60),
            (0.9, 57),
        ],
        0.417,
    )
    line(
        "vln",
        230.57,
        [
            (0.73, 74),
            (0.81, 79),
            (0.34, 77),
            (0.57, 76),
            (0.71, 75),
            (0.72, 70),
            (0.78, 69),
            (0.62, 73),
            (0.87, 76),
        ],
        0.376,
    )
    # The last man. Hear the last run, a soft gap and the full weight of the landing.
    cloth(237.13, 0.659, 0.287, 0.16)
    breath(237.33, 0.677, 0.268, 0.27)
    creak(237.74, 0.671, 0.201, 0.37)
    for j, dt in enumerate([0.94, 1.41, 1.834, 2.231, 2.62, 3.017, 3.37, 3.69, 4.053, 4.311]):
        heel(237 + dt, 0.279 + 0.021 * j, 0.46 - 0.056 * j, j == 9)
    strain(240.79, 0.49, 0.171, -0.11)
    cloth(241.33, 0.587, 0.312, -0.15)
    swish(241.38, 0.59, 0.311, -0.32)
    hit("floor", 242, 0.98, -0.22, 0.694, 1.37, foley)
    plank(242, -0.19, 0.724, 0.684)
    heel(242.044, 0.52, -0.23)
    hit("bass", 242.014, 0.697, 0.11, 0.967, 1.53, foley)
    drag(242.09, 0.56, 0.248, -0.24)
    water(242.21, 0.49, 0.615, 1.13)
    creak(242.24, 1.27, 0.479, -0.32)
    strain(242.41, 0.54, 0.157, 0.09)
    breath(243.27, 0.791, 0.282, 0.16)
    cloth(243.87, 0.72, 0.197, -0.27)
    pedal(237.11, 3.91, 33, 0.391)
    note("vc", 237, 45, 2.18, 0.238, sw=0.41)
    note("trem", 238.44, 73, 2.91, 0.241, sw=0.92)
    strings(242.19, 2.67, B, 0.326, 0.81, 2690)
    line("horn", 242.62, [(0.71, 57), (0.56, 60), (1.11, 62)], 0.31)


def resolution():
    sea(244.11, 16.91, 0.226)
    row(245, 251.99, 1.496, 0.42)
    for j, ch in enumerate([B, C, G, A, D9]):
        start = 245 + j * 1.496
        strings(start, 1.39, ch, 0.362 - 0.033 * j, 0.42, 3060)
        if j < 4:
            pulse(start, 1.496, ch, [0, 1, 2, 0, -1, 1], 0.351 - 0.056 * j, (0, 3), 0.81)
        hit("floor", start, 0.485 - 0.093 * j, -0.19, 0.762, 1.29, hi=1870)
        cadence(start + 0.743, 0.273 - 0.055 * j)
    doros(245.36, 0.35, 1.38)
    for j, (dt, p) in enumerate(
        [(0.011, -0.48), (0.813, 0.37), (2.23, -0.19), (3.49, 0.28), (5.06, -0.31), (6.49, 0.17)]
    ):
        breath(252 + dt, u(0.59, 0.97), 0.213 - 0.012 * j, p)
    creak(252.7, 1.238, 0.113, 0.29)
    water(254.16, -0.63, 0.157, 0.83)
    cloth(255.73, 0.611, 0.118, -0.19)
    gull(257.33, 0.79, 0.059, 0.63, 867)
    # Bare wood and sea. The two voices take turns finishing one phrase.
    note("vc", 256.57, 50, 3.89, 0.167, soft=True)
    note("vla", 258.16, 57, 3.14, 0.139, soft=True)
    sea(259.27, 12.16, 0.123)
    cloth(260.31, 0.72, 0.196, 0.26)
    gold(261.42, 0.37, 0.413)
    breath(262.17, 0.651, 0.121, -0.24)
    gold(263.51, -0.23, 0.467)
    cloth(264.93, 0.92, 0.223, -0.19)
    gold(266, -0.07, 0.676)
    hit("wood", 266.09, 0.122, -0.09, 0.911, 0.25, foley, hi=2941)
    creak(267.39, 1.06, 0.136, -0.49)
    water(268.32, 0.27, 0.163, 0.847)
    cassius(259.94, 0.268, 1.36)
    line("fl", 263.87, [(0.64, 75), (0.856, 74), (0.67, 69), (1.096, 74)], 0.211, pan=-0.37)
    strings(261.31, 2.36, B, 0.151, 0.52, 2430)
    strings(263.68, 2.317, G, 0.171, 0.62, 2690)
    harp(266.017, [38, 45, 50, 57, 62, 64, 69], 0.22, 0.139)
    strings(266.08, 3.86, D9, 0.261, 0.842, 3240)
    shimmer(266.26, 3.61, [69, 76, 81], 0.031)
    # Over the fleet the two lead instruments share the harbour melody in octaves.
    sea(269.36, 14.64, 0.243)
    gull(271.36, 0.732, 0.079, -0.53, 917)
    gull(272.19, 0.64, 0.057, 0.37, 799)
    for j, ch in enumerate([B, C, G, D9]):
        start = 270 + 2.5 * j
        strings(start, 2.417, ch, [0.339, 0.391, 0.429, 0.378][j], 0.47, 3890)
        brass(start, 2.21, ch[:3], [0.247, 0.316, 0.349, 0.317][j], 0.75)
        choir(start, 2.37, ch[2:], 0.129, 0.627)
    pedal(269.93, 4.96, 26, 0.344)
    phrase = [
        (1.19, 62),
        (1.61, 69),
        (0.67, 67),
        (0.89, 65),
        (1.17, 64),
        (0.57, 60),
        (1.13, 62),
        (0.58, 63),
        (2.01, 62),
    ]
    line("horn", 270.02, phrase, 0.425, pan=0.27, dark=3710)
    line("fl", 270.11, phrase, 0.283, 12, pan=-0.31)
    harp(274.89, [43, 50, 55, 58, 62, 67, 70], 0.224, 0.158)
    hit("gong", 279.98, 0.133, 0.01, 0.74, 4.01)
    strings(280, 3.87, [38, 45, 53, 62, 69], 0.299, 0.34, 2900)
    pedal(280, 3.29, 26, 0.241)
    note("fl", 280.42, 74, 2.58, 0.184, -0.14, soft=True)
    harp(280.08, [38, 50, 57, 62], 0.14, 0.132)


duration = 284


def score(source, dest):
    rate, pcm = wavfile.read(source, mmap=True)
    if rate != sr or pcm.shape != (samples(240), 2):
        raise ValueError("Use the 240 second master created by director.py")
    set_duration(duration)
    sections = [
        (terrace,),
        (depart,),
        (skiffs,),
        (silence, 111),
        (volley, 111),
        (brace, 115),
        (collapse, 140.8),
        (crush,),
        (rolling, 162),
        (bridge,),
        (occupation, 179),
        (recall,),
        (pull,),
        (evacuation,),
        (resolution,),
    ]
    for j, (func, *args) in enumerate(sections):
        seed(5248 + j)
        print(func.__name__, flush=True)
        func(*args)
    # The original performance contributes the unchanged daylight, fleet, formation
    # and run. The later crowd, characters and resolution are performed afresh.
    bed = np.zeros((samples(duration), 2), dtype="f")
    for start, end, origin, head, tail in [
        (0, 16, 0, 0, 0.44),
        (43.76, 74.14, 31.76, 0.34, 0.47),
        (81.72, 94.13, 69.72, 0.21, 0.31),
        (93.84, 105.29, 111.84, 0.14, 0.31),
        (129.69, 140.423, 144.69, 0.36, 0.42),
    ]:
        count = samples(end - start)
        y = pcm[samples(origin) : samples(origin) + count].astype("f") / 32768
        if head:
            y[: samples(head)] *= np.linspace(0, 1, samples(head))[:, None]
        y[-samples(tail) :] *= np.linspace(1, 0, samples(tail))[:, None]
        bed[samples(start) : samples(start) + count] += y
    for i, (track, level, low, hall, wet) in enumerate(
        [
            (music, 1, 31, 1.026, 0.389),
            (drums, 0.946, 27, 0.867, 0.352),
            (world, 0.794, 43, 0.91, 0.283),
            (foley, 0.948, 37, 0.667, 0.354),
        ]
    ):
        seed(19132 + i)
        print("stage", i + 1, flush=True)
        stem = bus_mix(track, [0, 1, duration, 1], low, hall, wet)
        if i < 3:
            for mark in [
                31,
                111,
                112.3,
                114.29,
                115,
                118,
                140.8,
                142.9,
                143.78,
                145.72,
                146.8,
                151.66,
                156.83,
                157.48,
                163.58,
                165.52,
                168.28,
                174.8,
                186.65,
                186.90,
                193.35,
                219.39,
                242,
                266,
            ]:
                dip(stem, mark, 0.166, 0.61 if i < 2 else 0.71)
        bed += stem * (0.175 * level)
        del stem
    print("master", flush=True)
    dest.parent.mkdir(parents=True, exist_ok=True)
    master(dest, bed, target=0.128, ratio=0.282, ceiling=0.765)


def foam_pass(path):
    """Match the nine new water columns to channel.hpp after the main performance."""
    from scipy import ndimage

    # Off-camera impacts remain underneath. A bright leading splash marks each visible plume.
    seed(11206)
    set_duration(13)
    for j in range(9):
        t = 1.60 + 1.12 * j
        p = 0.68 * np.cos(3.7 * j)
        water(t, p, [0.32, 0.29, 0.39, 0.42, 0.416, 0.33, 0.39, 0.301, 0.366][j], 0.87)
        x = clock(0.614)
        y = noise(0.614, 1471, 5103) * curve(x, 0, 0, 0.016, 0.93, 0.13, 0.57, 0.43, 0.14, 0.614, 0)
        lay(foley, t, y, 0.104, p)
    spray = bus_mix(foley, [0, 1, 12.31, 1, 13, 0], 41, 0.61, 0.26)
    rate, pcm = wavfile.read(path)
    span = pcm[samples(210) : samples(223)]
    mix = span.astype("f") / 32768 + spray * 0.157
    peak = ndimage.maximum_filter1d(np.max(abs(mix), axis=1), samples(0.061))
    gain = ndimage.uniform_filter1d(np.minimum(0.765 / (peak + 1e-6), 1), samples(0.047))
    span[:] = np.rint(32768 * mix * gain[:, None]).astype("int16")
    wavfile.write(path, rate, pcm)


def verify(path):
    """Read back a finished master and report levels at the locked picture marks."""
    rate, pcm = wavfile.read(path, mmap=True)
    if rate != sr or pcm.dtype != np.int16 or pcm.shape != (samples(duration), 2):
        raise ValueError("Expected 284 seconds of 48 kHz stereo 16-bit PCM")
    if pcm.min() <= -32767 or pcm.max() >= 32767 or np.max(abs(pcm[-480:])) > 4:
        raise ValueError("Check peak ceiling and end fade")
    # Each value marks the start of an action or its acoustic contact.
    groups = {
        "wreath": [29, 31, 261.42, 263.51, 266],
        "first march": [34],
        "fleet and alarm": [68.25, 68.7, 70, 71, 72, 73],
        "wall": [81.85, 82.2, 83.65],
        "volley and fall": [111, 112.3, 114.29],
        "loose shield": [115.48, 115.88, 116.13, 117.31],
        "redcoats": [118.08, 119.496, 120.49, 121.722],
        "rally and run": [122.71, 133.6, 134],
        "first contact": [140.8, 142.06, 142.9],
        "standard": [143.78, 144.54, 145.72, 146.22, 146.8, 147.31, 147.9, 148.36, 148.48],
        "crush": [151.66, 152.96, 153.48, 154.36, 154.8, 155.65, 156.83, 157.48],
        "column": [162, 163.58, 165.52, 165.9, 168.28, 168.4],
        "bridge": [174.8, 175.501],
        "occupation": [180.18, 186.65, 186.9, 187.44, 188.24, 189.04, 190.6, 192.25, 193.35],
        "water plumes": [211.6 + 1.12 * j for j in range(9)],
        "boats turn": [195.28, 198.94, 203.22, 211],
        "quay": [219.39, 220.69, 221.34, 222.46, 223.67],
        "boarding": [225.27, 231.88, 241.31, 242, 245],
        "sunrise": [270.02, 280],
    }

    def segment(t, d):
        i = samples(t)
        return pcm[i : i + samples(d)].astype("f") / 32768

    def level(y):
        return 10 * np.log10(np.mean(y * y) + 1e-12)

    cues = sorted((t, tag) for tag, times in groups.items() for t in times)
    print("Screen time, frame at 24 fps, early peak, change (dB), event")
    for t, tag in cues:
        y = segment(t, 0.097)
        pk = 20 * np.log10(np.max(abs(y)) + 1e-12)
        delta = level(y) - level(segment(t - 0.124, 0.097))
        print("%7.3f %5d %6.1f %+6.1f   %s" % (t, round(t * 24), pk, delta, tag))
        if pk < -38:
            raise ValueError(f"Check {tag} at {t} s")
    for quiet, loud in [(158.1, 151.1), (252.1, 245.1)]:
        contrast = level(segment(loud, 3.66)) - level(segment(quiet, 3.66))
        print(f"{contrast:.1f} dB drop at {quiet}")
        if contrast < 6:
            raise ValueError("Quiet section too loud")
    print(f"Verified {len(cues)} marks and {pcm.shape[0]:,} stereo sample frames.")


if __name__ == "__main__":
    if len(argv) == 3 and argv[1] == "--verify":
        verify(Path(argv[2]))
    elif len(argv) == 3:
        fetch()
        score(Path(argv[1]), Path(argv[2]))
        foam_pass(Path(argv[2]))
        verify(Path(argv[2]))
    else:
        raise SystemExit("Usage: triumph.py long.wav score.wav  OR  triumph.py --verify score.wav")

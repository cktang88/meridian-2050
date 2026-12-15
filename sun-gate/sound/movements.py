"""The Sun Gate • four-minute cut. Absolute screen time, pitch in MIDI semitones."""

from stage import note, hit, lay, clock, music, curve, u, pi, sin, np
from score import strings, choir, harp, pedal, brass, cadence, surge, boom

# Separate voicings for bass, cello, inner strings and two violin desks.
D = (38, 45, 53, 62, 69)
D9 = (38, 45, 57, 64, 69)
B = (34, 41, 53, 62, 69)
G = (31, 43, 55, 62, 70)
F = (29, 41, 53, 60, 69)
C = (36, 43, 55, 64, 67)
A = (33, 45, 52, 61, 69)
E = (39, 46, 55, 63, 70)
DARK = (38, 45, 51, 63, 69)
HOME = (38, 45, 54, 62, 69)


def line(inst, t, melody, v, shift=0, pan=None, dark=5900, sw=0.26):
    """A melody is a sequence of durations, pitches and optional accents. Zero marks a rest."""
    for dur, n, *accent in melody:
        if n:
            note(
                inst,
                t,
                n + shift,
                dur * (0.94 if dur > 0.5 else 0.89),
                v * (accent[0] if accent else 1),
                pan,
                sw,
                dark=dark,
            )
        t += dur


def bellflower(t, v, p=0.14, broken=False):
    # Two plucked strings and their high harmonics, associated with the red fruit.
    for dt, n, w in [(0, 62, 1), (0.039, 74, 0.87), (0.51, 81, 0.79)]:
        if broken and dt > 0.1:
            break
        note("hp", t + dt, n, 1.67, v * w, pan=p)
        x = clock(1.76)
        phase = x * 440 * 2 ** ((n - 69) / 12) * 2 * pi
        y = sin(phase) + 0.36 * sin(2.004 * phase) * np.exp(-x * 1.74)
        lay(
            music,
            t + dt,
            y * curve(x, 0, 0, 0.025, 1, 0.27, 0.57, 1.76, 0) * np.exp(-x),
            v * w * 0.42,
            p,
        )


def shimmer(t, d, keys, v):
    for j, n in enumerate(keys):
        x = clock(d)
        phase = 440 * 2 ** ((n - 69) / 12) * x * pi * 2
        y = sin(phase + 0.56 * sin(x * 3 + j)) + 0.46 * sin(phase * 1.004)
        env = curve(x, 0, 0, d * 0.26, 0.1, d * 0.61, 0.95, d * 0.76, 1, d, 0)
        lay(music, t + 0.06 * j, y * env, v, (-1) ** j * 0.55)


def pulse(t, d, ch, shape, v, accent=(), weight=0):
    """Split a bar across two desks. Different attacks/pitches preserve the bow changes."""
    step = d / len(shape)
    for j, k in enumerate(shape):
        if k < 0:
            continue
        when = t + j * step
        top = ch[3:] + (ch[2] + 12,)
        vel = v * (1.02 if j in accent else u(0.48, 0.72))
        note("spc", when, ch[k] + (12 if k == 0 else 0), step * 1.08, vel)
        if k != 1 or j in accent:
            note("spv", when + 0.016, top[(j + k) % 3], step * 0.84, vel * 0.57)
        if j in accent and weight:
            hit("skin", when + 0.005, vel * weight, -0.35, u(0.73, 0.99), 0.89)
            hit("ten", when + 0.02, vel * weight * 0.78, 0.24, u(0.84, 1.1), 0.98)


def home_port():
    # 0–16 • From the choir at altitude to one human-scale flute.
    pedal(0.02, 6.48, 26, 0.37)
    strings(0.12, 5.65, [38, 45, 57, 62, 69], 0.28, 0.89, 2950)
    choir(0.04, 5.8, [50, 57, 62], 0.19, 0.94)
    choir(0.95, 4.88, [65, 69, 74], 0.104, 0.92)
    note("vln", 1.15, 81, 4.05, 0.105, soft=True)
    note("vln", 1.98, 76, 3.32, 0.091, 0.38, soft=True)
    harp(3.16, [50, 57, 62, 65, 69, 74, 76, 81], 0.17, 0.12)
    shimmer(1.38, 4.47, [74, 81, 86, 88], 0.038)
    hit("gong", 5.93, 0.085, 0.07, 1.043, 6.7)
    strings(5.87, 4.91, D9, 0.25, 0.58, 3000)
    strings(10.84, 2.73, B, 0.31, 0.46, 3400)
    strings(13.55, 2.39, C, 0.29, 0.34, 3400)
    harp(6.13, [38, 45, 50, 57, 62, 64, 69], 0.3, 0.24)
    note("vc", 8.42, 53, 2.1, 0.22, soft=True)
    line(
        "fl",
        6.79,
        [
            (1.14, 74),
            (1.35, 81, 1.05),
            (0.44, 79, 0.87),
            (0.98, 77, 0.91),
            (0.4, 76, 0.72),
            (1.81, 74),
        ],
        0.43,
    )
    line(
        "cl",
        11.79,
        [(0.59, 57), (0.58, 60), (0.75, 62), (1.1, 64), (0.6, 67, 0.79), (0.5, 64, 0.65)],
        0.29,
    )
    harp(13.08, [46, 53, 57, 60, 64, 67, 72], 0.24, 0.195)
    # 16–32 • The mother's line is a small rising third followed by a falling fourth.
    for i, ch in enumerate([F, C, G, D]):
        t = 16 + i * 2
        strings(t, 1.82, ch, 0.219, 0.45, 2400)
        for j, n in enumerate(
            (
                [53, 60, 65, 69, 60, 65],
                [55, 60, 64, 67, 64, 60],
                [55, 62, 67, 70, 67, 62],
                [57, 62, 65, 69, 65, 57],
            )[i]
        ):
            note("pizz", t + j / 3, n, 0.33, 0.24 if j % 3 == 0 else 0.139)
        hit("skin", t, 0.102, 0.39, 0.91, 0.6)
        hit("tamb", t + 1.37, 0.012, -0.31, 0.79, 0.46)
    line(
        "ob",
        16.23,
        [
            (0.72, 69),
            (0.58, 72),
            (0.51, 67, 0.73),
            (0.7, 64),
            (0.51, 67),
            (0.81, 72),
            (0.65, 0),
            (0.58, 67),
            (0.61, 70),
            (0.69, 65),
            (0.45, 64),
            (0.62, 62),
        ],
        0.258,
        dark=3700,
    )
    harp(21.97, [38, 45, 50, 57, 62, 65], 0.27, 0.19)
    bellflower(24, 0.38)
    strings(24, 3.42, B, 0.231, 0.66, 2800)
    strings(27.45, 4.19, D9, 0.261, 0.62, 2650)
    line(
        "fl", 24.64, [(0.61, 81, 0.74), (0.55, 79), (0.63, 77), (0.5, 76, 0.77), (1.21, 74)], 0.282
    )
    line("ob", 27.63, [(0.95, 62), (0.71, 65), (1.19, 60, 0.8), (0.88, 62, 0.69)], 0.226, dark=3250)
    note("vc", 26.11, 50, 3.69, 0.228, soft=True)
    shimmer(27.41, 3.51, [69, 74, 81], 0.033)
    # 32–44 • Birds break away. The city's tune seems too large, then breaks off.
    boom(33.23, 0.48)
    strings(32.79, 3.89, G, 0.43, 0.74)
    choir(33.11, 5.7, [50, 55, 62], 0.164)
    brass(33.67, 2.91, [31, 43, 55], 0.32, 0.72)
    line(
        "horn",
        34,
        [(1.37, 62), (1.68, 69, 1.1), (0.73, 67), (0.84, 65), (0.99, 63, 0.8)],
        0.493,
        dark=3500,
    )
    strings(36.74, 2.49, E, 0.43, 0.59)
    strings(39.3, 1.5, DARK, 0.31, 0.73)
    note("trem", 38.39, 75, 2.88, 0.157)
    pedal(36.7, 4.53, 26, 0.53)
    # Silence on the horizon is composed across all four buses.


def foreign_sails():
    # 44–58 • Low E-flat vs D, then a descending tritone, heard again on the march.
    hit("gong", 43.99, 0.3, -0.1, 0.778, 6)
    boom(44, 0.87)
    pedal(44, 5.66, 26, 0.56)
    for t, d, ch, v in [
        (44, 3.34, DARK, 0.42),
        (47.33, 2.62, E, 0.46),
        (50, 3.18, B, 0.47),
        (53.2, 2.02, G, 0.58),
        (55.2, 2.72, A, 0.51),
    ]:
        strings(t, d - 0.1, ch, v * 0.78, 0.72, 2900)
        brass(t, d - 0.44, ch[:3], v, 0.70)
        note("trem", t + 0.11, ch[4] + 5, d - 0.27, v * 0.42, -0.45, 0.79)
    line(
        "mute",
        45.15,
        [
            (1.22, 62),
            (0.58, 63),
            (0.95, 57, 0.84),
            (0.71, 0),
            (0.64, 58),
            (0.64, 57),
            (0.73, 51, 1.08),
        ],
        0.376,
        dark=3600,
    )
    note("bone", 44.15, 39, 2.6, 0.31, 0.43, 0.94, dark=1700)
    for t, ch, d, shape in [
        (48.2, E, 1.8, [1, -1, 0, 1, -1, 2]),
        (50, B, 3.2, [0, -1, 0, 2, 1, -1, 0, 1, 2, -1]),
        (53.2, G, 2, [2, 1, 0, 1, 2, 1, -1, 1]),
        (55.2, A, 2.52, [0, 2, 1, 0, 1, 2, 0, 1, 0]),
    ]:
        pulse(t, d, ch, shape, 0.39, (0, 3, 6), 0.79)
    boom(50, 0.69)
    boom(53.2, 0.84)
    hit("roll", 53.9, 0.24, -0.18, 1.3, 3.6)
    line("bone", 54.14, [(1.05, 43), (0.6, 45), (0.89, 49), (1.08, 52)], 0.41)
    # 58–74 • The alarm breaks the meter. The flight alternates seven and eight beats.
    strings(58.22, 3.51, DARK, 0.28, 0.67)
    choir(59, 2.96, [50, 57, 63], 0.096)
    for j in range(6):
        note("spc", 59 + j * 0.5, [38, 45, 51, 45, 38, 39][j], 0.38, 0.24 + j * 0.049)
    for j, (t, ch, d, pattern) in enumerate(
        [
            (62, D, 1.75, [0, 1, 0, 2, 1, -1, 0]),
            (63.75, G, 2, [0, 2, 1, 0, 0, 1, 2, 1]),
            (65.75, B, 1.75, [1, 2, 1, 0, 1, 2, 0]),
            (67.5, C, 1.5, [0, 1, 2, 0, 1, 2]),
            (69, DARK, 2, [0, 0, 1, 2, 0, 1, 2, 0]),
            (71, E, 1.5, [0, 1, 2, 1, 0, 1]),
            (72.5, A, 1.5, [1, 2, 0, 1, 0, -1]),
        ]
    ):
        pulse(t, d, ch, pattern, 0.365 + 0.023 * j, (0, 3, 5), 0.61)
        strings(t, d - 0.083, ch, 0.275 + 0.016 * j, 0.47, 3900)
        if j in (0, 2, 4):
            boom(t, 0.535)
    line(
        "vln",
        62.16,
        [
            (0.74, 69),
            (0.81, 72),
            (0.72, 67),
            (0.62, 62),
            (0.49, 65),
            (0.54, 69),
            (0.92, 70),
            (0.44, 67),
            (0.64, 64),
            (0.71, 62),
        ],
        0.317,
        pan=-0.24,
    )
    line(
        "ob",
        69.13,
        [(0.68, 62), (0.52, 65), (0.54, 60), (0.86, 63), (0.52, 67), (0.54, 63), (0.83, 61)],
        0.28,
        dark=4100,
    )
    # 74–82 • The redcoats impose a square marching tempo.
    figures = [
        [64, 0, 37, 16, 48, 0, 24, 0, 53, 0, 27, 0, 49, 16, 19, 23],
        [56, 16, 25, 0, 49, 19, 0, 0, 53, 0, 18, 21, 54, 0, 32, 0],
        [61, 0, 0, 0, 47, 0, 33, 19, 49, 16, 31, 19, 51, 0, 19, 27],
        [64, 0, 28, 19, 47, 26, 21, 17, 0, 0, 0, 0, 0, 0, 0, 0],
    ]
    for j, ch in enumerate([DARK, E, G, A]):
        t = 74 + 2 * j
        boom(t, 0.59)
        boom(t + 1, 0.48, False)
        pedal(t, 1.83, [26, 27, 31, 33][j], 0.45)
        strings(t, 1.79, ch, 0.337, 0.42)
        for i, v in enumerate(figures[j]):
            if v:
                cadence(t + i * 0.125, v * 0.0085)
    for i in range(14):
        cadence(81 + i * 0.064, 0.18 + i * 0.012)
    line(
        "mute",
        74.03,
        [
            (1.63, 62),
            (0.9, 63),
            (0.53, 57),
            (0.76, 58),
            (0.73, 55),
            (0.46, 58),
            (0.49, 61),
            (0.63, 64),
            (0.68, 61),
        ],
        0.354,
        dark=3900,
    )
    brass(81, 0.66, [33, 45, 52, 61], 0.41)
    # 82–89 • The mother loses the last note of her phrase. A single fallen note answers.
    note("trem", 81.99, 76, 3.98, 0.148, 0.41, 0.51)
    pedal(82.28, 3.85, 26, 0.256)
    line("ob", 82.5, [(1.34, 62), (1.05, 65), (1.1, 60, 0.76)], 0.282, pan=-0.48, dark=3150)
    bellflower(87.05, 0.181, 0.46, True)


def the_gate():
    # 89–99 • The lowest voices creak upward in contrary motion to the closing doors.
    for t, d, ch, v in [(89, 3.49, DARK, 0.3), (92.53, 2.73, E, 0.41), (95.36, 2.94, A, 0.53)]:
        strings(t, d, ch, v, 0.8, 3450)
        note("trem", t, ch[3] + 12, d, v * 0.62, 0.31, 0.91)
        pedal(t, d, ch[0] - 12 if t < 95 else ch[0], v)
        brass(t + 0.31, d - 0.46, ch[:3], v * 0.62, 0.83)
    line(
        "vc",
        91.39,
        [(2.09, 45), (1.69, 46), (0.91, 48), (0.84, 49), (0.63, 52), (0.38, 57), (0.38, 61)],
        0.31,
    )
    # 99–112 • Calls from separate spaces. The two musical voices never meet here.
    note("vc", 100.01, 50, 4.8, 0.178, 0.25, 0.81, soft=True)
    line("ob", 100.31, [(0.81, 62), (0.87, 65), (0.91, 60, 0.62)], 0.159, pan=-0.64, dark=2400)
    line("fl", 103.33, [(0.95, 74), (1.48, 81, 0.74)], 0.167, pan=0.54, dark=3500)
    strings(105.42, 3.6, B, 0.203, 0.65, 2500)
    strings(109.07, 2.92, D, 0.31, 0.63, 3400)
    line(
        "horn",
        106.49,
        [(1.02, 50), (1.69, 57, 1.04), (0.44, 55), (0.67, 53), (0.45, 52), (1.06, 50)],
        0.46,
        dark=2600,
    )
    shimmer(105.98, 4.97, [69, 74], 0.048)
    # 112–123 • The two sides come into the same space.
    surge(112, 0.23)
    for j, (t, d, ch, shape) in enumerate(
        [
            (112, 2, D, [0, 1, 1, 0, 2, 1, 0, 1]),
            (114, 2, B, [1, -1, 0, 2, 1, 2, 0, 2]),
            (116, 2, C, [0, 1, 2, 1, 0, 1, 0, 1]),
            (118, 2, G, [0, 0, 1, 2, 0, 1, 2, 1]),
            (120, 1.5, E, [1, 2, 1, 0, 2, 1]),
            (121.5, 1.5, A, [0, 2, 1, 1, 0, -1]),
        ]
    ):
        v = 0.41 + j * 0.038
        pulse(t, d, ch, shape, v, (0, 3, 6), 1.17)
        boom(t, v * 1.32)
        brass(t, d - 0.25, ch[:4], v * 0.78)
        strings(t, d - 0.1, ch, v)
    line(
        "vln",
        112.42,
        [
            (0.86, 62),
            (1.31, 69),
            (0.66, 67),
            (0.71, 65),
            (0.42, 64),
            (1.14, 67),
            (0.93, 72),
            (0.66, 70),
            (0.42, 67),
            (0.65, 62),
            (0.62, 63),
            (0.53, 67),
            (0.34, 70),
            (0.67, 69),
            (0.46, 73),
        ],
        0.425,
    )
    choir(116.07, 3.72, [55, 60, 67], 0.155)
    for i in range(11):
        cadence(122.09 + 0.071 * i, 0.135 + i * 0.023)
    # Six seconds of breath and irregular percussion before the report.
    for t, v in [(123.93, 0.26), (125.44, 0.23), (126.72, 0.185), (127.57, 0.139)]:
        hit("floor", t, v, 0, 0.68, 1.12, hi=1100)
    # 130–145 • The harmony leaks back slowly, in fragments.
    note("trem", 132.83, 75, 4.79, 0.106, 0.43, 0.93)
    note("vc", 134.09, 50, 4.8, 0.21, soft=True)
    pedal(135.5, 5.86, 26, 0.27)
    strings(137.52, 3.87, DARK, 0.212, 0.86, 2350)
    note("mute", 138.88, 57, 2.78, 0.278, 0.33, 0.83, dark=1900)
    line("ob", 140.13, [(1.21, 62), (0.8, 65, 0.84), (1.68, 60, 0.71)], 0.236, pan=-0.48, dark=3260)
    strings(141.56, 3.24, B, 0.319, 0.44)
    note("trem", 142.6, 69, 2.43, 0.171, -0.53, 0.73)
    for i, n in enumerate([38, 0, 45, 38, 0, 45, 38, 45, 51, 45]):
        if n:
            note("spc", 144 + 0.45 * i, n, 0.48, 0.23 + 0.029 * i)
    strings(145, 1.9, G, 0.344, 0.67)
    strings(147, 1.86, A, 0.46, 0.54)
    brass(147.04, 1.66, A[:3], 0.38, 0.67)
    surge(149, 0.272, 1.73)


def crossing():
    # 149–166 • First advance, displaced accents and changing subdivisions.
    for j, (t, d, ch, shape) in enumerate(
        [
            (149, 2, D, [0, 1, 0, 2, 1, 0, 2, 1]),
            (151, 2, B, [1, 0, 1, 2, 0, 1, 2, 1]),
            (153, 2, C, [1, 2, 0, 1, 0, 2, 1, 0]),
            (155, 1.5, G, [2, 0, 1, -1, 2, 1]),
            (156.5, 2, DARK, [0, 1, -1, 2, 1, 2, 0, 1]),
            (158.5, 1.5, E, [1, 0, 1, -1, 2, 0]),
            (160, 2, B, [0, 1, 2, 0, 1, 2, 0, 2]),
            (162, 1.5, A, [1, 2, 1, 0, -1, 0]),
            (163.5, 1.5, D, [0, 1, 0, 2, 0, 1]),
            (165, 1, G, [0, 1, 2, 1]),
        ]
    ):
        v = (0.59, 0.55, 0.61, 0.54, 0.52, 0.56, 0.61, 0.58, 0.61, 0.44)[j]
        pulse(t, d, ch, shape, v, (0, 3, 6), 1.11)
        strings(t, d - 0.13, ch, v * 0.69)
        brass(t, d * 0.48, ch[:4], v * 0.89)
        if j in (0, 1, 2, 4, 6, 8):
            boom(t, v * 1.26)
            pedal(t, d - 0.11, ch[0] - 12 if ch[0] >= 36 else ch[0], v * 0.89)
        if j in (0, 1, 2, 6):
            brass(t + 1.49, 0.34, ch[:3], v * 0.76)
            for k in [1, 2, 3, 6]:
                cadence(t + 0.25 * k, 0.235 if k < 3 else 0.347)
    line(
        "horn",
        149,
        [
            (0.88, 62),
            (0.96, 69),
            (0.63, 67),
            (0.66, 65),
            (0.83, 62),
            (0.51, 64),
            (0.5, 67),
            (0.92, 72),
        ],
        0.622,
    )
    line(
        "vln",
        149,
        [(1.62, 74), (0.43, 69), (0.81, 70), (0.62, 74), (0.48, 77), (0.87, 76), (0.94, 79)],
        0.342,
    )
    line(
        "mute",
        155.1,
        [(0.84, 62), (0.68, 63), (0.61, 57), (0.57, 60), (0.66, 63, 1.09), (0.62, 57), (0.87, 58)],
        0.36,
    )
    choir(159.61, 4.59, [50, 57, 62], 0.16)
    line(
        "horn",
        160.04,
        [
            (0.81, 58),
            (0.89, 62),
            (0.48, 65),
            (0.56, 64),
            (0.72, 61),
            (0.41, 57),
            (0.43, 62),
            (0.47, 65),
            (0.84, 67),
        ],
        0.59,
        dark=3900,
    )
    hit("gong", 165.99, 0.27, 0.14, 0.611, 1.11)
    # 166–177 • No music during the fall. The child reaches into silence.
    bellflower(172.38, 0.156, 0.42, True)
    note("vc", 172.7, 50, 3.81, 0.226, -0.3, 0.72, soft=True)
    line("fl", 173.48, [(0.69, 74), (1.29, 81, 0.86)], 0.155, pan=0.48, dark=2860)
    strings(174.75, 2.09, D9, 0.284, 0.93, 3300)
    surge(177, 0.233, 1.24)
    # 177–201 • The return begins with open space, then accelerates toward the reversal.
    for j, (t, d, ch, shape) in enumerate(
        [
            (177, 2.8, D, [0, 1, 0, 2, 0, 1, -1, 0]),
            (179.8, 2.4, B, [1, 2, 1, 0, 1, 2, 0, -1]),
            (182.2, 2.8, E, [0, -1, 2, 1, 0, 2, 1, 0, -1]),
            (185, 2.4, G, [0, 1, 0, 2, 1, 0, 1, 2, 1]),
            (187.4, 2.2, A, [0, 1, 2, 1, 0, 1, 2, 0]),
            (189.6, 2.8, D, [1, 0, 2, 1, 1, 0, 1, 0, 2, 1, 0, 1]),
            (192.4, 1.8, B, [0, 1, 2, 0, 1, 2, 0, 1]),
            (194.2, 1.8, C, [1, 0, 1, 2, 0, 1, 2, 0]),
            (196, 1.3, A, [0, 1, 0, 2, 1, 0]),
        ]
    ):
        v = 0.44 + 0.023 * j
        pulse(t, d, ch, shape, v, (0, 3, 6, 9), 0.86 + j * 0.054)
        strings(t, d - 0.133, ch, v * 0.79, 0.47)
        brass(t + 0.066, d * (0.45 if j < 4 else 0.68), ch[:4], v * 0.85)
        pedal(t, 0.88 * d, ch[0] - 12 if ch[0] >= 36 else ch[0], v * 0.82)
        if j not in (2, 3, 8):
            boom(t, v * 1.16)
        if j > 3:
            for i in (1, 2, 4):
                cadence(t + i * d / len(shape), v * (0.37 if i == 1 else 0.53))
    line(
        "horn",
        177,
        [
            (1.12, 50),
            (1.08, 57),
            (0.66, 55),
            (0.81, 53),
            (0.67, 50),
            (0.53, 53),
            (0.57, 57),
            (0.87, 58),
            (0.54, 57),
            (0.73, 51),
        ],
        0.53,
        dark=3280,
    )
    line(
        "vln",
        181.16,
        [
            (0.94, 69),
            (0.73, 70),
            (0.61, 69),
            (0.66, 63),
            (0.89, 67),
            (0.78, 70),
            (0.63, 74),
            (0.92, 79),
            (0.59, 76),
            (0.63, 73),
            (1.03, 69),
        ],
        0.398,
    )
    line(
        "mute",
        184.94,
        [(0.83, 62), (0.71, 63), (0.52, 57), (0.51, 58), (0.49, 61), (0.74, 64), (0.76, 61)],
        0.37,
    )
    choir(185, 4.4, [55, 62, 70], 0.145)
    surge(189.6, 0.2, 1.04)
    choir(189.6, 4.57, [50, 57, 62], 0.191)
    # Mother's interval in the horns on the reversal.
    answer = [
        (0.86, 62),
        (0.75, 65),
        (0.71, 60),
        (0.7, 62),
        (0.52, 65),
        (0.61, 69),
        (0.53, 70),
        (0.56, 67),
        (0.62, 72),
        (0.51, 76),
        (0.59, 73),
        (0.47, 69),
    ]
    line("horn", 189.65, answer, 0.617, dark=4090)
    line("trpt", 189.68, answer, 0.211, dark=5390)
    note("vln", 197.61, 76, 2.61, 0.127, soft=True)
    pedal(197.67, 2.21, 26, 0.19)


def return_to_the_water():
    # 201–218 • The march breaks up. A line on low strings turns toward the family.
    for i, (t, ch, d) in enumerate([(201, D, 2.71), (203.86, B, 2.45), (206.55, F, 2.89)]):
        strings(t, d, ch, 0.329 - 0.042 * i, 0.54, 3150)
        for j in range(4 - i):
            cadence(t + 0.61 * j, 0.23 - 0.039 * i - 0.029 * j)
    line(
        "bone",
        201.25,
        [(1.64, 50), (1.43, 51), (1.06, 45), (1.78, 46), (1.32, 41)],
        0.27,
        dark=1800,
    )
    line(
        "vc",
        205.68,
        [(1.2, 53), (1.32, 57), (1.54, 52), (1.21, 53), (1.19, 50)],
        0.335,
        pan=0.19,
        dark=2500,
    )
    note("cl", 209.36, 57, 3.71, 0.186, 0.37, 0.83)
    strings(211.13, 3.18, D9, 0.256, 0.78, 2850)
    strings(214.48, 3.39, G, 0.31, 0.63, 3500)
    choir(214, 3.95, [50, 55, 62], 0.114, 0.84)
    line("ob", 214.35, [(0.86, 62), (0.8, 65), (0.86, 60), (1.09, 62)], 0.262, pan=-0.35, dark=3720)
    # 218–232 • Oboe and flute finally share a melodic line.
    note("vc", 217.96, 50, 4.17, 0.257, 0.11, 0.52, soft=True)
    harp(218.05, [38, 45, 50, 57, 62, 64], 0.205, 0.23)
    reunion = [
        (0.91, 62),
        (0.82, 65),
        (0.91, 60, 0.76),
        (0.71, 62),
        (0.57, 65),
        (0.93, 69, 1.06),
        (1.17, 70),
        (0.82, 69),
        (0.9, 67),
        (1.14, 65),
    ]
    line("ob", 218.14, reunion, 0.21, pan=-0.17, dark=2940)
    line("fl", 218.19, reunion, 0.216, shift=12, pan=0.17, dark=5190)
    note("vc", 221.84, 50, 2.86, 0.298, pan=0.22, dark=2400)
    note("vc", 224.84, 52, 2.17, 0.264, pan=0.19, dark=2400)
    strings(218.08, 3.79, D9, 0.28, 0.61, 2700)
    strings(222, 2.79, B, 0.364, 0.62)
    strings(224.87, 2.78, C, 0.295, 0.44)
    choir(221.97, 4.67, [50, 57, 62], 0.146)
    shimmer(221.68, 4.53, [69, 74, 81], 0.037)
    harp(221.96, [34, 41, 46, 53, 57, 62, 69, 74], 0.292, 0.093)
    strings(227.83, 2.19, D, 0.217, 0.5, 3000)
    bellflower(228.5, 0.389, -0.08)
    line("fl", 228.72, [(0.81, 74), (0.96, 81), (0.67, 79), (0.62, 76)], 0.286, dark=4600)
    strings(230.21, 1.71, C, 0.34, 0.77)
    harp(231.09, [48, 55, 60, 64, 67, 72, 76, 79], 0.234, 0.116)
    # 232–240 • The full city tune, its final third raised into the major.
    for t, d, ch in [(232, 1.95, B), (234, 0.92, C), (235, 0.9, A), (236, 2.35, HOME)]:
        strings(t, d, ch, 0.563, 0.37)
        brass(t, d, ch[:3], 0.557)
        pedal(t, d, 26 if t == 236 else ch[0], 0.61)
        boom(t, 0.991 if t in (232, 236) else 0.453)
        choir(t, d, ch[2:], 0.21)
    city = [
        (0.75, 62, 0.91),
        (1.07, 69),
        (0.55, 67, 0.91),
        (0.62, 72),
        (0.47, 69),
        (0.51, 61, 0.89),
        (2.24, 62),
    ]
    line("horn", 232, city, 0.81)
    line("trpt", 232.03, city, 0.284)
    line("vln", 232.015, city, 0.478, 12)
    surge(232, 0.33, 1.53)
    surge(236, 0.236)
    harp(236, [38, 45, 54, 57, 62, 69, 74], 0.32, 0.104)
    hit("gong", 236, 0.15, 0, 1.045, 3.81)


def compose():
    for movement in [home_port, foreign_sails, the_gate, crossing, return_to_the_water]:
        print(movement.__name__, flush=True)
        movement()

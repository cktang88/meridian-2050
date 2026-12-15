"""The Sun Gate • orchestral cue sheet in real seconds. Note numbers use A4 = 69."""

from stage import note, hit, lay, clock, music, drums, curve, u, pi, sin, np


def strings(t, d, ch, v, sw=0.43, dark=5900):
    # voices from bass to melody
    for i, (k, n, w, p) in enumerate(
        zip(
            ("db", "vc", "vla", "vln", "vln", "vln"),
            ch,
            (1.08, 0.86, 0.63, 0.63, 0.49, 0.36),
            (0.1, 0.32, 0.06, -0.45, 0.3, -0.32),
        )
    ):
        if n:
            note(k, t, n, d, v * w, p, sw, dark=dark)
            if i > 0:
                note(
                    k,
                    t + 0.043,
                    n,
                    d,
                    v * w * 0.50,
                    -p * 0.94,
                    sw,
                    bend=u(0.052, 0.088),
                    dark=0.82 * dark,
                )


def choir(t, d, ch, v, sw=0.45):
    # Slowly changing vowel formants under the orchestra.
    for n in ch:
        x = clock(d + 0.4)
        onset = curve(x, 0, 0, d * 0.34, 1 - sw * 0.6, d * 0.77, 1, d, 0.56, d + 0.4, 0)
        for p in [-0.45, 0.45]:
            f = 440 * 2 ** ((n - 69 + u(-0.062, 0.062)) / 12)
            phase = 2 * pi * (f * x + 0.019 * sin(x * u(28, 34)) + 0.05 * sin(x * u(4, 7)))
            y = 0
            for j in range(1, 19):
                h = j * f
                a = (
                    1
                    / j**1.03
                    * (
                        0.68
                        + 2.1 * np.exp(-(((h - 570) / 154) ** 2))
                        + 1.6 * np.exp(-(((h - 1140) / 195) ** 2))
                        + 0.95 * np.exp(-(((h - 2710) / 283) ** 2))
                    )
                )
                y = y + a * sin(j * phase + u(0, 2 * pi))
            lay(music, t + u(-0.04, 0.02), y * onset, v, p)


def pedal(t, d, n, v):
    x = clock(d + 0.36)
    phase = x * 440 * 2 * pi * 2 ** ((n - 69) / 12)
    y = (
        sin(phase)
        + 0.37 * sin(2 * phase + 0.13 * sin(x * 7))
        + 0.16 * sin(3 * phase + 0.4 * sin(x * 3))
    )
    lay(music, t - 0.03, y * curve(x, 0, 0, 0.17, 0.88, d * 0.76, 1, d, 0.61, d + 0.36, 0), v)


def brass(t, d, ch, v, sw=0.34):
    for i, (inst, n, w, p) in enumerate(
        zip(
            ("tuba", "bone", "horn", "horn", "trpt"),
            ch,
            (1.06, 0.76, 0.61, 0.51, 0.37),
            (0.1, 0.34, -0.26, 0.16, -0.06),
        )
    ):
        if n:
            note(inst, t, n, d, v * w, p, sw, dark=4600)
            if i == 2:
                note(inst, t + 0.032, n, d, v * w * 0.58, 0.41, sw, bend=-0.057, dark=4100)


def tune(inst, t, phrase, v, octave=0, **kwargs):
    for time, n, d, w in phrase:
        note(inst, t + time, n + octave, d, w * v, **kwargs)


def harp(t, ch, v, step):
    for i, n in enumerate(ch):
        if n:
            note("hp", t + i * step, n, 1.8, v * (1 if i % 3 == 0 else u(0.63, 0.85)), dark=7100)


def boom(t, v, deep=True):
    hit("floor", t, 0.84 * v, -0.15, u(0.79, 0.97), 1.85)
    hit("ten", t + 0.017, v * 0.51, 0.33, u(0.72, 0.92), 1.4)
    if deep:
        hit("bass", t, v * 0.68, 0.03, u(1.02, 1.1), 3.3)
        hit("low", t + 0.01, v * 0.6, -0.03, u(0.88, 1.12), 2.4)
    x = clock(1.3)
    lay(
        drums,
        t,
        sin(2 * pi * (39 * x + 1.35 * (1 - np.exp(-x * 22))))
        * curve(x, 0, 0, 0.024, 1, 0.14, 0.79, 0.54, 0.114, 1.3, 0),
        v * 0.83,
    )


def cadence(t, v):
    # Two drummers with slightly different stroke placement on each side.
    for s in [-1, 1]:
        hit(
            "sn3" if v < 0.29 else ("sn1" if s < 0 else "sn2"),
            t + s * 0.009 + u(-0.007, 0.007),
            v * u(0.49, 0.63),
            s * 0.48,
            0.88 + u(-0.04, 0.045),
            0.55,
            hi=10300,
        )
    if v >= 0.53:
        hit("rim", t + 0.014, v * 0.39, 0.05, 0.8, 0.55)


def surge(t, v, d=1.5):
    from stage import play, sr

    y = play("wash", 0.82, d)[::-1]
    x = np.arange(len(y)) / sr
    lay(drums, t - len(y) / sr, y * curve(x, 0, 0, d * 0.51, 0.26, d - 0.1, 1, d, 0), v, -0.18)
    hit("crash", t + 0.006, v, 0.29, 0.83, 3.8, lo=290)


def rush(t, low, high, v):
    for j, (low_key, high_key) in enumerate(zip(low, high)):
        a = (1, 0.55, 0.63, 1, 0.58, 0.65, 1, 0.75)[j]
        if low_key:
            note("spc", t + j * 0.25, low_key, 0.29, v * a)
        if high_key:
            note("spv", t + j * 0.25 + 0.016, high_key, 0.21, v * a * 0.66)
    for j, a in enumerate([1, 0, 0, 0.61, 0, 0.24, 0.77, 0.26]):
        if a:
            hit("skin", t + 0.25 * j, v * a * 1.24, -0.35, u(0.78, 0.97), 0.86)
            hit("ten", t + 0.25 * j + 0.012, v * a * 0.78, 0.29, u(0.9, 1.1), 0.92)
    boom(t, v * 1.31)


def score():
    # The same rising fifth changes character from flute to horn to massed brass.
    theme = [
        (0, 62, 0.84, 0.9),
        (0.95, 69, 1.25, 1.03),
        (2.23, 67, 0.32, 0.87),
        (2.58, 65, 0.87, 0.94),
        (3.52, 64, 0.38, 0.74),
        (4, 62, 1.28, 0.86),
    ]
    answer = [
        (0, 57, 0.48, 0.81),
        (0.5, 60, 0.47, 0.94),
        (1, 62, 1.37, 1),
        (2.5, 65, 0.5, 0.92),
        (3, 64, 0.55, 0.95),
        (3.55, 60, 0.42, 0.72),
        (4, 57, 1.1, 0.71),
    ]
    # Morning on the water.
    strings(0.04, 6.6, [38, 45, 57, 64, 69], 0.25, 0.81, 2600)
    choir(0.3, 5.8, [50, 57, 64], 0.095)
    pedal(0.24, 6.5, 26, 0.29)
    hit("gong", 0.08, 0.12, 0.1, 1.046, 6.3)
    harp(0.53, [38, 45, 50, 57, 62, 64, 69], 0.29, 0.18)
    tune("fl", 1.08, theme, 0.44, 12, dark=6800, sw=0.38)
    note("vc", 3.5, 53, 2.2, 0.23, soft=True)
    note("vln", 3.55, 77, 2.38, 0.095, soft=True)
    harp(5.13, [38, 50, 57, 65, 69, 74], 0.21, 0.117)
    # People moving through the city. The bass begins to walk.
    strings(6.8, 2.52, [34, 46, 53, 62, 69], 0.32, 0.56, 3400)
    strings(9.38, 2.52, [36, 43, 55, 64, 67], 0.31, 0.42, 4100)
    tune("fl", 6.98, answer, 0.31, 12, dark=5400)
    tune("vc", 6.96, answer, 0.31, 0, soft=True, dark=3200)
    harp(6.96, [46, 53, 57, 62, 65, 62, 57, 53], 0.34, 0.3)
    harp(9.43, [48, 55, 60, 64, 67, 72, 76, 79], 0.36, 0.27)
    for j in range(8):
        hit("skin", 7 + j * 0.625, 0.148 if j % 2 == 0 else 0.072, 0.28, 0.93, 0.75)
        if j in (0, 2, 5, 6):
            hit("tamb", 7.32 + j * 0.625, 0.013, -0.3, 0.85, 0.45)
    # Wonder at the harbour. A hint of the later fanfare.
    boom(12, 0.59)
    surge(12, 0.19)
    strings(12, 2.36, [38, 45, 57, 65, 69, 76], 0.52, 0.41)
    strings(14.44, 1.99, [34, 46, 53, 62, 69, 77], 0.46, 0.36)
    choir(12, 4.35, [50, 57, 62], 0.17)
    brass(12, 2.36, [38, 45, 50], 0.36)
    tune("horn", 12, theme[:-1], 0.54, 0, dark=3900)
    note("horn", 16, 62, 0.55, 0.37)
    pedal(12, 4.34, 26, 0.39)
    harp(12.5, [50, 57, 62, 64, 65, 69, 74, 76], 0.27, 0.15)
    # Dark edge to the horizon. Two notes a semitone apart move in and out.
    hit("gong", 17, 0.31, -0.12, 0.776, 5.9)
    boom(17, 0.91)
    pedal(17, 5.74, 26, 0.62)
    for i in range(2):
        t = 17 + 3 * i
        brass(t, 2.51, [38, 45, 50], 0.47, 0.86)
        note("bone", t + 0.16, 39, 2.24, 0.294, 0.45, 0.91, dark=1750)
        strings(t, 2.91, [38, 45, 51, 69], 0.31, 0.82, 2600)
        note("trem", t + 0.33, 70, 2.39, 0.17, -0.51, 0.78)
        for j in range(3):
            note("spc", t + j * 0.91, 38, 0.59, 0.39)
    # Tolling. The orchestral accent lets the bell have the transients.
    strings(23, 3.71, [38, 50, 57, 69, 75], 0.31, 0.65)
    choir(23.45, 3.24, [50, 57, 63], 0.13)
    for j in range(8):
        note("spc", 23 + j * 0.5, [38, 38, 45, 51][j % 4], 0.39, 0.26 + j * 0.03 if j < 5 else 0.12)
    # Redcoats. Snare figures are deliberately asymmetrical around the heavy boots.
    for bar in range(2):
        t = 27 + bar * 2
        boom(t, 0.59)
        boom(t + 1, 0.47, False)
        pedal(t, 1.76, [26, 27][bar], 0.45)
        strings(t, 1.78, ([38, 45, 50, 69] if bar == 0 else [39, 46, 51, 70]), 0.34, 0.41)
        for i, v in enumerate(
            [0.64, 0, 0.36, 0.19, 0.49, 0.19, 0.23, 0, 0.59, 0, 0.25, 0, 0.53, 0.17, 0.19, 0.25]
        ):
            if v:
                cadence(t + i * 0.125, v * 0.83)
    for i in range(14):
        cadence(31 + i * 0.064, 0.184 + 0.014 * i)
    note("trem", 29.3, 75, 2.48, 0.25, 0.29, 0.93)
    brass(31, 0.66, [33, 45, 52, 61], 0.4)
    # The commander's profile.
    boom(32, 0.84)
    surge(32, 0.15)
    strings(32, 3.88, [38, 45, 53, 62, 69], 0.39, 0.48)
    pedal(32, 3.83, 26, 0.51)
    tune("horn", 32, theme, 0.66)
    tune("vc", 32.016, theme, 0.28, -12)
    choir(32, 3.91, [50, 57, 65], 0.18)
    # The gates. A wave of low strings, then a second section in the octave above.
    for t, ch in [
        (36, [34, 41, 53, 62, 69]),
        (38, [36, 43, 55, 64, 67]),
        (40, [31, 43, 55, 62, 70]),
        (42, [33, 45, 57, 61, 69]),
    ]:
        v = 0.39 + (t - 36) * 0.034
        strings(t, 1.95, ch, v)
        rush(
            t,
            [ch[0] + 12, ch[1], ch[1], ch[0] + 12, ch[2], ch[1], ch[0] + 12, ch[1]],
            [ch[3], 0, ch[4], ch[3], ch[4], 0, ch[3], ch[4]],
            v,
        )
        brass(t, 1.72, [ch[0], ch[1], ch[3], ch[2]], v * 0.81)
        pedal(t, 1.84, ch[0] - 12 if ch[0] >= 36 else ch[0], v * 0.96)
    surge(40, 0.16)
    for i, n in enumerate([62, 65, 67, 69, 70, 69, 72, 74, 73, 76]):
        note("vln", 37 + i * 0.69, n, 0.66, 0.37 + i * 0.015)
    for j in range(10):
        cadence(43.14 + j * 0.072, 0.14 + 0.026 * j)
    # The cut to air before the first volley.
    note("trem", 43, 79, 1.39, 0.19, -0.17, 0.77)
    pedal(45, 1.92, 26, 0.39)
    strings(46.5, 2.41, [38, 45, 51, 69], 0.39, 0.84, 2300)
    note("trem", 47.46, 75, 2.39, 0.35, 0.4, 0.89)
    for i in range(8):
        note("spc", 48 + i * 0.25, 38, 0.21, 0.22 + i * 0.041)
    # The clash. The horn melody breaks up. Percussion follows groups of 3 + 3 + 2.
    surge(50, 0.29, 2.1)
    for j, ch in enumerate(
        [
            [38, 45, 53, 62, 69],
            [34, 41, 53, 62, 70],
            [31, 43, 55, 62, 70],
            [33, 45, 57, 61, 69],
            [38, 45, 53, 65, 69],
            [36, 43, 55, 64, 67],
        ]
    ):
        t = 50 + 2 * j
        root, fifth, a, b, c = ch
        v = 0.57 + 0.025 * j
        rush(
            t,
            [root + 12, fifth, root + 12, a, fifth, root + 12, a, fifth],
            [b, c, b, a, b, c, b, c],
            v,
        )
        pedal(t, 1.89, root - 12 if root >= 36 else root, v)
        brass(t, 0.95, [root, fifth, a, b], v * 0.91)
        brass(t + 1.5, 0.31, [root, fifth, a, b], v * 0.67)
        strings(t, 1.87, ch, v * 0.62)
        for i in [1, 2, 3, 6]:
            cadence(t + 0.25 * i, 0.21 if i < 3 else 0.4)
        for i in [3, 6]:
            hit("low", t + 0.25 * i, 0.55, 0.15, 0.91, 1)
    tune("horn", 50, theme[:4], 0.71)
    tune("vln", 50, theme[:4], 0.34, 12)
    tune(
        "horn",
        54,
        [(0, 67, 1.14, 0.9), (1.49, 65, 0.43, 0.77), (2, 64, 1.22, 1), (3.5, 61, 0.31, 0.91)],
        0.51,
        dark=3300,
    )
    tune(
        "horn",
        58,
        [
            (0, 62, 0.41, 0.81),
            (0.51, 65, 0.42, 0.81),
            (1, 69, 0.44, 1),
            (1.5, 72, 0.43, 0.93),
            (2, 67, 0.89, 1),
            (3, 72, 0.87, 0.92),
        ],
        0.65,
    )
    choir(58, 4.49, [50, 57, 62], 0.21)
    surge(59, 0.18)
    brass(62, 0.85, [33, 45, 52, 61, 69], 0.72)
    strings(62, 0.87, [33, 45, 57, 64, 73], 0.59)
    boom(62, 0.94)
    for i in range(12):
        cadence(62 + i * 0.075, 0.29)
    # Let the colours fall into their own, much quieter, space.
    note("vln", 63, 76, 3.44, 0.19, soft=True)
    note("vc", 63.15, 50, 3.43, 0.32, soft=True)
    harp(65.16, [38, 50, 57], 0.24, 0.12)
    # The child gets the first statement on a much smaller stage.
    # Bring the full band back after the cut to open water.
    for t, ch in [
        (67, [34, 46, 53, 62, 69]),
        (69, [36, 43, 55, 64, 67]),
        (71, [33, 45, 52, 61, 69]),
        (73, [38, 45, 54, 62, 69]),
    ]:
        d = 1.96 if t < 73 else 2.8
        strings(t, d, ch, 0.57 if t >= 71 else 0.27, 0.36, 5900 if t >= 71 else 2200)
        brass(t, d, [ch[0], ch[1], ch[2]], 0.56 if t >= 71 else 0.06)
        pedal(t, d, 26 if t == 73 else ch[0], 0.62 if t >= 71 else 0.15)
        boom(t, 1 if t == 73 else 0.53 if t == 71 else 0.05)
        choir(t, d, ch[2:], 0.21 if t >= 71 else 0.11)
    for inst, v, shift in [("horn", 0.83, 0), ("trpt", 0.29, 0), ("vln", 0.47, 12)]:
        tune(
            inst,
            67,
            [
                (0, 62, 0.93, 0.12),
                (1, 69, 1.34, 0.16),
                (2.38, 67, 0.47, 0.18),
                (3.4, 72, 0.55, 1),
                (4, 69, 0.97, 1.03),
                (5, 64, 0.44, 0.79),
                (5.5, 61, 0.44, 0.81),
                (6, 62, 2.62, 0.97),
            ],
            v,
            shift,
        )
    surge(70.4, 0.34, 1.16)
    surge(73, 0.23)
    harp(73, [38, 45, 54, 57, 62, 69, 74], 0.34, 0.1)
    hit("gong", 73, 0.16, 0, 1.045, 4.8)


def sunrise():
    """First light. Share a low D and its fifth with the first harbour shot."""
    from stage import lead

    t = -lead
    pedal(t + 0.02, 4.92, 26, 0.39)
    strings(t + 0.12, 4.71, [38, 45, 57, 62, 69], 0.26, 0.82, 3100)
    choir(t + 0.04, 4.93, [50, 57, 62], 0.19, 0.9)
    choir(t + 0.84, 3.78, [65, 69, 74], 0.115, 0.91)
    note("vln", t + 0.95, 81, 3.49, 0.115, soft=True)
    note("vln", t + 1.36, 76, 3.18, 0.08, 0.36, soft=True)
    harp(t + 2.43, [50, 57, 62, 65, 69, 74, 76, 81], 0.165, 0.115)
    # The upper voices slowly separate as sunlight reaches the rooftops.
    for k, n in enumerate([74, 81, 86, 88]):
        x = clock(3.94)
        phase = 440 * 2 ** ((n - 69) / 12) * x * pi * 2
        y = sin(phase + 0.56 * sin(x * 3 + k)) + 0.46 * sin(phase * 1.004)
        env = curve(x, 0, 0, 0.83, 0.1, 2.4, 0.95, 3.03, 1, 3.94, 0)
        lay(music, t + 0.94 + 0.066 * k, y * env, 0.034, (-1) ** k * 0.55)


def gift():
    """One call on the harp, twice recalled. At the final offer a flute answers."""
    for t, v in [(9.49, 0.29), (25.49, 0.39), (67.36, 0.26)]:
        for dt, n, w in [(0, 62, 1), (0.042, 74, 0.86), (0.48, 81, 0.69)]:
            note("hp", t + dt, n, 1.5, v * w, pan=0.09)
            x = clock(1.57)
            phase = x * 440 * 2 ** ((n - 69) / 12) * 2 * pi
            y = sin(phase) + 0.44 * sin(phase * 2.004) * np.exp(-x * 1.74)
            lay(
                music,
                t + dt,
                y * curve(x, 0, 0, 0.026, 1, 0.27, 0.57, 1.57, 0) * np.exp(-x),
                v * w * 0.37,
                0.18,
            )
    tune(
        "fl",
        67.07,
        [(0, 74, 0.91, 0.9), (0.98, 81, 1.18, 1), (2.32, 79, 0.57, 0.74)],
        0.31,
        dark=4200,
    )
    note("hp", 68.86, 79, 1.27, 0.19, pan=0.09)
    note("hp", 69.21, 76, 1.1, 0.14, pan=0.08)
    harp(69.64, [55, 60, 64, 67, 72, 76, 79], 0.19, 0.09)
    boom(70.4, 0.9)
    brass(70.4, 0.57, [36, 43, 55, 64], 0.48)

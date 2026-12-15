"""Location sound. Synthetic wind, water, gulls, voices and hard-surface foley."""

from stage import (
    sr,
    np,
    r,
    u,
    norm,
    sin,
    pi,
    samples,
    clock,
    curve,
    filt,
    noise,
    hit,
    lay,
    world,
    foley,
)


def air(t, d, v, sea=False):
    x = clock(d)
    for p in [-0.93, 0.93]:
        drive = curve(x, 0, 0, 0.55, 1, d - 0.76, 1, d, 0)
        depth = 0.65 + 0.2 * sin(x * 1.91 + p * 0.76) + 0.12 * sin(x * 3.25 + p)
        y = noise(d, 56, 427)
        y2 = noise(d, 420, 2500)
        lay(world, t, drive * (y * depth + y2 * 0.44 * depth**1.6), v, p)
        if sea:
            y3 = noise(d, 1410, 9870)
            lay(world, t, y3 * depth**2 * drive, v * 0.61, p)


def surf(t, d, v, p):
    x = clock(d)
    env = curve(x, 0, 0, 0.18 * d, 0.69, 0.31 * d, 1, 0.52 * d, 0.56, d, 0)
    high = curve(x, 0, 0, 0.29 * d, 0.24, 0.36 * d, 0.86, 0.51 * d, 0.39, d, 0)
    y = noise(d, 105, 970) * env + noise(d, 1200, 8600) * high * 0.33
    lay(world, t, y, v, p)


def gull(t, d, v, p, f):
    x = clock(d)
    # A bird's call opens, breaks and drops in pitch.
    trem = sin(2 * pi * 26 * x + 0.3 * sin(42 * x))
    hz = f * curve(
        x, 0, 0.69, 0.10 * d, 0.93, 0.23 * d, 1.04, 0.54 * d, 0.98, 0.88 * d, 0.75, d, 0.56
    )
    hz *= 1.0 + 0.013 * trem + 0.011 * noise(d, 4, 70)
    a = 2 * pi * np.cumsum(hz) / sr
    env = curve(x, 0, 0, d * 0.095, 0.58, d * 0.27, 1, d * 0.64, 0.49, d, 0)
    y = (
        sin(a)
        + 0.32 * sin(2 * a)
        + 0.36 * sin(3 * a)
        + 0.14 * sin(4 * a)
        + 0.16 * noise(d, 1500, 3300)
    )
    lay(world, t, y * env * (0.81 + trem * 0.19), v * 1.72, p)
    lay(world, t + 0.183, y * env, v * 0.12, -p)


def cloth(t, d, v, p):
    x = clock(d)
    # A heavy fold and the smaller flaps that follow.
    y = 0.55 * noise(d, 129, 991) + 0.27 * noise(d, 1800, 5400)
    env = curve(x, 0, 0, 0.1 * d, 0.31, 0.33 * d, 1, 0.51 * d, 0.11, 0.75 * d, 0.61, d, 0)
    lay(foley, t, y * env, v, p)
    for j in range(5):
        x = clock(0.074)
        q = noise(0.074, 130, 450) * curve(x, 0, 0, 0.012, 1, 0.03, 0.45, 0.074, 0)
        lay(foley, t + d * u(0.18, 0.86), q, v * u(0.21, 0.47), p)


def people(t, d, v, shout=False):
    # A changing mixture of breath and resonant voices. No recorded dialogue.
    x = clock(d)
    fade = curve(x, 0, 0, 0.08 * d, 1, d * 0.68, 1, d, 0)
    for p in (-0.79, 0.79):
        mass = noise(d, 265, 790) + 0.49 * noise(d, 856, 1930)
        lay(world, t, mass * fade, v * (0.66 if shout else 0.53), p)
    for j in range(int(23 * d)):
        start = u(0.02, d - 0.4)
        dur = min(u(0.22, 1.38) if shout else u(0.11, 0.37), d - start)
        x = clock(dur)
        freq = u(102, 217) * (1.49 if shout else 1.0)
        f = freq * curve(x, 0, 0.9, dur * 0.21, 1, dur * 0.57, u(0.91, 1.17), dur, u(0.71, 1.12))
        phase = (np.cumsum(f) / sr) % 1
        pulse = phase**0.41 - 0.711 + 0.06 * r.standard_normal(len(x), dtype="f")
        a, b, c = r.choice(
            [
                [710, 1250, 2500],
                [565, 1050, 2540],
                [365, 1970, 2450],
                [508, 1540, 2430],
                [328, 2017, 2770],
                [750, 1240, 2800],
            ]
        )
        fa = u(0.86, 1.19)
        y = norm(filt(pulse, a * 0.85 * fa, a * 1.15 * fa))
        y += 0.57 * norm(filt(pulse, b * 0.91 * fa, b * 1.09 * fa))
        y += 0.23 * norm(filt(pulse, c * 0.93 * fa, c * 1.07 * fa))
        env = curve(x, 0, 0, dur * 0.16, 0.81, dur * 0.41, 1, dur * 0.62, 0.91, dur, 0)
        lay(world, t + start, y * env, fade[samples(start)] * v * u(0.21, 0.62), u(-1, 1))


def creak(t, d, v, p):
    x = clock(d)
    f = 97 * curve(x, 0, 0.95, d * 0.36, 1.56, d * 0.67, 1.51, d, 0.92)
    a = 2 * pi * np.cumsum(f * (1 + noise(d, 17, 170) * 0.1)) / sr
    y = 0.45 * sin(2 * a) + 0.23 * sin(3 * a) + 0.18 * sin(7 * a) + 0.12 * noise(d, 430, 1730)
    y *= curve(x, 0, 0, d * 0.18, 0.61, d * 0.57, 1, d, 0) * (0.72 + 0.28 * sin(x * 142))
    lay(world, t, y, v, p)


def bell(t, v, p):
    # Bell partials include a minor third, a fifth and the lower hum tone.
    x = clock(4.25)
    for i, (f, a, life) in enumerate(
        [
            (146.8, 0.61, 2.1),
            (294, 1, 1.6),
            (351, 0.58, 1.41),
            (441, 0.36, 1.45),
            (587, 0.41, 1.39),
            (792, 0.25, 0.99),
            (1041, 0.27, 0.77),
            (1523, 0.28, 0.58),
            (2450, 0.19, 0.19),
        ]
    ):
        y = sin(2 * pi * f * x) + 0.44 * sin(2 * pi * (f + 1.3 + i * 0.31) * x)
        y *= curve(x, 0, 0, 0.008, 1, 3.09, 1, 4.25, 0) * np.exp(-x / life)
        lay(foley, t, y, v * a * 0.72, p)
        lay(foley, t + 0.21, y, v * a * 0.13, -p * 0.67)
    hit("chime", t, v * 0.38, p, 0.556, 3.34, foley, lo=99, hi=6020)
    hit("metal", t, v * 0.28, -p, 0.511, 0.68, foley, hi=6100)
    for dt in [0.19, 0.41]:
        hit("chime", t + dt, v * 0.21, p * 0.57, 0.56, 2.2, foley, hi=3000)


def foot(t, v, p):
    x = clock(0.29)
    y = noise(0.29, 57, 239) * curve(x, 0, 0, 0.013, 1, 0.057, 0.45, 0.29, 0)
    y += (
        sin(x * 2 * pi * u(97, 156))
        * np.exp(-47 * x)
        * curve(x, 0, 0, 0.004, 0.76, 0.09, 0.34, 0.29, 0)
    )
    y += noise(0.29, 535, 3090) * curve(x, 0, 0, 0.013, 0.24, 0.041, 0.14, 0.164, 0.075, 0.29, 0)
    lay(foley, t, y, v, p)
    hit("rim", t, v * 0.105, p, u(0.62, 0.92), 0.13, foley, hi=3040)
    if u() < 0.17:
        hit("lid", t + 0.032, v * 0.063, -p, u(0.56, 0.89), 0.18, foley, hi=7200)


def report(t, v, p):
    x = clock(1.93)
    y = noise(1.93, 110, 760) * np.exp(-x * 7.2) + noise(1.93, 1210, 15430) * np.exp(-x * 28) * 0.67
    y += noise(1.93, 44, 197) * np.exp(-x * 3.73)
    y += sin(2 * pi * (46 * x + 2 * (1 - np.exp(-x * 42)))) * np.exp(-x * 6)
    lay(foley, t, y * curve(x, 0, 0, 0.002, 1, 1.6, 1, 1.93, 0), v, p)
    for dt in [0.21, 0.41, 0.71]:
        lay(foley, t + dt, filt(y, 75, 900), v * 0.27, -p)


def swish(t, d, v, p):
    x = clock(d)
    y = noise(d, 102, 789) + 0.36 * noise(d, 1970, 5900)
    y *= 0.78 + 0.19 * sin(37 * x) + 0.09 * noise(d, 40, 97)
    y *= curve(x, 0, 0, d * 0.62, 0.59, d * 0.81, 1, d, 0)
    lay(foley, t, y * curve(x, 0, 0, 0.76 * d, 1, d, 0.21), v, p)
    lay(foley, t + 0.045, y, v * 0.51, -p)


def clang(t, v, p, ratio=1):
    hit("anvil", t, v * 0.62, p, ratio * 0.81, 0.46, foley, hi=11200)
    hit("snap", t - 0.006, v * 0.31, -p, ratio * 0.79, 0.28, foley, lo=112)
    hit("wash", t + 0.015, v * 0.32, -p, ratio * 0.93, 0.42, foley, lo=2210)
    hit("metal", t + 0.007, v * 0.17, p, ratio * 1.39, 0.27, foley, hi=8800)
    hit("skin", t + 0.003, v * 0.61, -p, 0.95, 0.61, foley)
    x = clock(1.4)
    for f, a in [(623, 0.28), (1443, 0.85), (2176, 0.78), (3792, 0.31)]:
        y = (
            sin(2 * pi * f * ratio * x)
            * np.exp(-x * u(4, 8))
            * curve(x, 0, 0, 0.001, 1, 1, 1, 1.4, 0)
        )
        lay(foley, t, y, a * v * 0.24, p)


def pebble(t, v, p):
    d = u(0.021, 0.082)
    x = clock(d)
    f = u(461, 2251)
    y = noise(d, f * 0.62, 2.4 * f) + 0.52 * sin(2 * pi * x * f)
    y *= curve(x, 0, 0, 0.0014, 1, d * 0.3, 0.28, d, 0)
    lay(foley, t, y, v, p)


def locations():
    air(0, 17, 0.116, True)
    for t, d, v, p in [
        (0, 4.4, 0.29, -0.65),
        (2.03, 4.61, 0.21, 0.58),
        (4.5, 2.77, 0.17, -0.55),
        (11.7, 3.8, 0.19, 0.62),
        (16.88, 4.1, 0.28, -0.61),
        (19, 3.97, 0.23, 0.63),
    ]:
        surf(t, d, v, p)
    for t, d, v, p, f in [
        (0.49, 0.69, 0.13, -0.62, 908),
        (1.25, 0.52, 0.09, -0.25, 936),
        (2.61, 0.71, 0.071, 0.29, 794),
        (4.53, 0.58, 0.052, 0.68, 1048),
        (5.12, 0.34, 0.042, 0.58, 980),
        (13.07, 0.52, 0.05, 0.72, 958),
        (68.7, 0.55, 0.097, -0.56, 910),
        (69.25, 0.48, 0.07, -0.27, 960),
        (72.83, 0.76, 0.072, 0.66, 847),
        (76.31, 0.49, 0.061, 0.25, 924),
    ]:
        gull(t, d, v, p, f)
    people(6.77, 5.43, 0.146)
    for i in range(16):
        p = u(-0.87, 0.87)
        foot(7.02 + i * 0.29, 0.1, p)
    for t, p in [(7.44, 0.76), (8.85, -0.48), (10.61, 0.34)]:
        cloth(t, 0.61, 0.114, p)
        hit("metal", t + 0.28, 0.015 if 8 < t < 10 else 0.035, p, u(0.4, 0.81), 0.25, world)
        hit("lid", t + 0.39, 0.012 if 8 < t < 10 else 0.031, p, 0.8, 0.37, world)
    air(16.86, 10.67, 0.157, True)
    for t in [17.35, 19.03, 20.12, 21.97]:
        creak(t, u(0.33, 0.94), 0.29, u(-0.82, 0.82))
        cloth(t + 0.16, u(0.47, 0.75), 0.23, u(-0.67, 0.71))
    # The sound reaches the audience before the cut to the swinging bell.
    for i in range(4):
        bell(22.94 + i * 0.982, 0.56 - i * 0.032 if i < 3 else 0.046, (-1) ** i * 0.25)
    air(26.8, 18, 0.134)
    for j in range(10):
        for k in range(8):
            foot(27 + j * 0.5 + u(-0.061, 0.054), u(0.13, 0.26), u(-0.91, 0.91))
    cloth(32.02, 1.27, 0.27, 0.38)
    cloth(33.59, 1.38, 0.219, 0.54)
    hit("lid", 34.22, 0.025, 0.39, 0.57, 0.21, foley)
    people(35.81, 8.04, 0.092, True)
    for j in range(19):
        for k in range(6):
            foot(36 + j * 0.41 + u(-0.05, 0.081), u(0.16, 0.29), u(-0.95, 0.95))
    for i in range(19):
        hit("anvil", u(36, 43.7), 0.047, u(-0.86, 0.86), u(0.45, 0.89), 0.23, foley)
    cloth(44.09, 0.63, 0.15, -0.31)
    # A short crack, then layered reflections off the stone.
    report(44.9, 1.09, -0.28)
    hit("bass", 44.9, 1.0, 0, 1.14, 2.6, foley)
    hit("low", 44.92, 0.68, 0.14, 0.91, 1.86, foley)
    for dt in [0.027, 0.058, 0.096, 0.13, 0.19, 0.24, 0.27, 0.36, 0.57]:
        report(44.9 + dt, u(0.28, 0.58), u(-0.81, 0.88))
    air(45.3, 19.2, 0.15)
    lay(foley, 45.16, sin(clock(2.1) * 2 * pi * 2651) * np.hanning(samples(2.1)), 0.073, -0.08)
    swish(47.04, 0.36, 0.33, 0.65)
    clang(47.4, 0.83, 0.29, 0.73)
    report(47.417, 0.66, 0.03)
    hit("gong", 47.41, 0.23, 0.2, 0.68, 2.11, foley)
    for i in range(60):
        t = u(47.44, 48.94)
        pebble(t, 0.21 * (49 - t), u(-0.94, 0.92))
    people(49.12, 6.19, 0.235, True)
    for j in range(15):
        for k in range(5):
            foot(49.95 + j * 0.26 + u(-0.05, 0.052), u(0.21, 0.36), u(-0.93, 0.9))
    cloth(50.16, 1.18, 0.36, 0.66)
    cloth(52.24, 0.82, 0.4, -0.63)
    for t, p, ratio in [(55, -0.19, 1.09), (56.5, 0.24, 0.84), (58, 0.04, 1.21)]:
        swish(t - 0.38, 0.36, 0.49, p)
        clang(t, 0.93, p, ratio)
        foot(t + 0.27, 0.49, -p)
        cloth(t + 0.32, 0.45, 0.24, -p)
    people(54.55, 8.56, 0.17, True)
    for j in range(30):
        t = u(58.75, 62.85)
        p = u(-0.9, 0.9)
        clang(t, u(0.08, 0.33), p, u(0.67, 1.38))
        foot(t + 0.21, 0.31, -p)
    cloth(63.16, 1.01, 0.24, -0.17)
    swish(64.28, 0.69, 0.29, 0.41)
    hit("floor", 65, 0.58, 0.18, 0.71, 1.41, foley)
    hit("rim", 65.03, 0.27, 0.38, 0.64, 0.29, foley)
    for _ in range(16):
        pebble(u(65.03, 65.46), 0.11, u(-0.9, 0.9))
    cloth(64.8, 0.94, 0.29, -0.34)
    hit("anvil", 65.19, 0.12, 0.4, 0.72, 0.29, foley)
    air(66.69, 11.31, 0.158, True)
    surf(66.92, 5.25, 0.23, -0.53)
    surf(70.1, 5.45, 0.21, 0.62)
    surf(73.61, 4.32, 0.24, -0.47)


def closeups():
    """A distant morning bell, then close, dry details around the child's hands."""
    from stage import lead

    air(-lead, 5.78, 0.095)
    for p in [-0.75, 0.75]:
        x = clock(5.4)
        y = noise(5.4, 43, 196) * (0.69 + 0.2 * sin(2.4 * x + p)) + 0.25 * noise(5.4, 240, 901)
        lay(world, -lead, y * curve(x, 0, 0, 1.05, 0.77, 3.3, 1, 5.4, 0), 0.16, p)
    # Low-passed across the city. The bell is close and urgent when we hear it again.
    hit("chime", -lead + 0.66, 0.128, -0.27, 0.556, 4.4, world, lo=74, hi=2150)
    hit("chime", -lead + 0.98, 0.056, 0.4, 0.557, 4.2, world, lo=74, hi=1160)
    cloth(25.28, 0.45, 0.156, 0.15)
    cloth(25.86, 0.36, 0.093, 0.08)
    cloth(67.32, 0.76, 0.16, -0.22)
    hit("lid", 67.83, 0.044, -0.37, 0.68, 0.29, foley, hi=6100)
    cloth(68.36, 0.53, 0.126, 0.18)
    cloth(69.27, 0.43, 0.087, 0.16)
    surf(70.31, 3.23, 0.31, -0.54)

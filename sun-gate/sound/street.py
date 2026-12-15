"""The Sun Gate • street, harbour, weather, crowd, heartbeat and foreground actions."""

from stage import (
    sr,
    np,
    sin,
    pi,
    clock,
    samples,
    norm,
    noise,
    curve,
    filt,
    lay,
    hit,
    world,
    foley,
    u,
)
from coast import air, surf, gull, cloth, people, creak, bell, foot, report, swish, clang, pebble


def breath(t, d, v, p):
    x = clock(d)
    y = noise(d, 322, 821) + 0.29 * noise(d, 1190, 2456) + 0.13 * noise(d, 2750, 4990)
    y *= curve(x, 0, 0, d * 0.22, 0.27, d * 0.72, 1, d * 0.91, 0.57, d, 0) * (
        0.52 + 0.097 * noise(d, 11, 35) + 0.043 * sin(x * 121)
    )
    lay(foley, t, y, v, p)


def heart(t, v, speed=1):
    for offset, f, g in [(0, 54, 1), (0.196 / speed, 64, 0.61)]:
        x = clock(0.48)
        phase = 2 * pi * f * speed * (x + 0.012 * (1 - np.exp(-x * 51)))
        y = (
            sin(phase)
            + 0.50 * sin(phase * 2.13)
            + 0.11 * sin(phase * 3.14)
            + noise(0.48, 57, 170) * 0.59
        )
        y *= curve(x, 0, 0, 0.017, 1, 0.059, 0.64, 0.103, 0.17, 0.31, 0.033, 0.48, 0)
        lay(foley, t + offset, y, v * g)


def call(t, d, v, p, frequency, arc=1.18, distant=False, bus=world):
    """A wordless open vowel with a falling tail, breath noise and a reflected return."""
    x = clock(d)
    gv = curve(x, 0, 0.81, d * 0.14, 1, d * 0.39, arc, d * 0.71, arc * 0.96, d, 0.76)
    f = (
        frequency
        * gv
        * (1 + 0.023 * sin(x * u(29, 41)) + 0.018 * noise(d, 8, 29) + 0.016 * noise(d, 33, 116))
    )
    phase = np.cumsum(f) / sr
    source = (phase % 1) ** 0.42 - 0.703 + noise(d, 94, 3200) * 0.101
    y = np.zeros_like(x)
    size = np.clip((frequency / 204) ** 0.38, 0.85, 1.39)
    for hz, bw, w in [(775, 144, 0.93), (1190, 217, 0.60), (2630, 326, 0.38), (3460, 346, 0.145)]:
        y += w * norm(filt(source, (hz - bw) * size, (hz + bw) * size))
    y += 0.44 * sin(phase * 2 * pi) + 0.19 * noise(d, 376, 2850)
    y *= curve(x, 0, 0, d * 0.074, 0.4, d * 0.18, 0.91, d * 0.56, 1, d * 0.75, 0.73, d, 0)
    y = filt(y, 110, 1460 if distant else 4510)
    if bus is foley:
        # A break in the breath, slightly different in each answering voice.
        mouth = curve(x, 0, 0.3, d * 0.31, 1, d * 0.44, 0.64, d * 0.53, 0.39, d * 0.76, 1, d, 0.39)
        airy = filt(y, 255, 1140 if frequency < 300 else 1650)
        y = 0.6 * mouth * airy + 0.3 * filt(y, 100, 860) + 0.14 * source
        v *= 0.76
    lay(bus, t, y, v, p)
    for dt, g in [(0.097, 0.38), (0.195, 0.23), (0.389, 0.104)]:
        lay(bus, t + dt, filt(y, 0, 1670), v * g, -0.72 * p)


def roar(t, d, v, speed=1):
    """Several groups push and recede at different times. Close shouts pierce the bed."""
    x = clock(d)
    for side in [-0.85, 0.85]:
        bed = noise(d, 185, 568) + 0.71 * noise(d, 741, 1570) + 0.21 * noise(d, 1850, 3060)
        wave = curve(x, 0, 0, d * 0.15, 0.85, d * 0.39, 1, d * 0.63, 0.68, d * 0.77, 0.76, d, 0)
        wave *= 0.83 + 0.12 * sin(x * 4.3 * speed + side) + 0.064 * sin(x * 9.83 + side)
        lay(world, t, bed * wave, v * 0.437, side)
    for j in range(round(11 * d)):
        dt = u(0.01, d - 0.45)
        strength = np.sin(pi * dt / d) ** 0.42
        dur = min(d - dt, u(0.35, 1.38) / speed)
        call(
            t + dt,
            dur,
            v * strength * u(0.22, 0.58),
            u(-1, 1),
            u(129, 305),
            u(0.92, 1.36),
            j % 3 == 0,
        )


def steps(t, count, pace, level, p0, p1, crowd=1, fade=1):
    for j in range(count):
        a = j / max(count - 1, 1)
        p = p0 * (1 - a) + p1 * a
        v = level * (1 - a + a * fade)
        for k in range(crowd):
            foot(t + pace * j + u(-0.034, 0.046), u(0.71, 1.15) * v, p + u(-0.24, 0.24))


def dust(t, d, v, p, count=29):
    for i in range(count):
        when = u(0.018, d)
        pebble(t + when, v * (1 - when / d) ** 0.62, p + u(-0.53, 0.53))


def drop(t, v, p, metal=True):
    """A rigid object strikes, weight follows, cloth and small debris settle."""
    weight = {133: 0.83, 135: 1.25, 139: 0.954, 167.1: 0.79, 197.3: 1.06}.get(t, 1)
    hit("floor", t, v * 0.82, p, 0.69 * weight, 1.39, foley)
    hit("ten", t + 0.052 * weight, v * 0.51, p, 0.68 * weight, 0.82, foley, hi=3050)
    hit("wood", t + 0.061 / weight, v * 0.19, p, 0.446 / weight, 0.36, foley, hi=1900)
    x = clock(0.68)
    y = (
        sin(2 * pi * (49 * x * weight + 2.18 * (1 - np.exp(-29 * x)))) + 0.74 * noise(0.68, 66, 351)
    ) * np.exp(-10 * x)
    lay(foley, t, y * curve(x, 0, 0, 0.008, 1, 0.64, 0.85, 0.68, 0), v * 0.82, p)
    cloth(t + 0.035, 0.47, v * 0.2, p)
    if metal:
        hit("anvil", t + 0.114 / weight, v * 0.09, p, 0.51 * weight, 0.42, foley, hi=4700)
        hit("metal", t + 0.199 * weight, v * 0.054, -p, 0.64 * weight, 0.28, foley)
        hit("snap", t + 0.081, v * 0.19, p, 0.56 * weight, 0.33, foley, hi=2650)
    dust(t, 0.68, v * 0.19, p, 18)


def fruit(t):
    # A soft object, three diminishing landings, then a tumbling roll across stone.
    for dt, v, p in [
        (0, 0.72, 0.05),
        (0.29, 0.34, 0.19),
        (0.444, 0.171, 0.28),
        (0.529, 0.086, 0.31),
    ]:
        x = clock(0.18)
        y = (
            noise(0.18, 127, 490) + 0.48 * noise(0.18, 870, 2330) + 0.71 * sin(2 * pi * x * 137)
        ) * np.exp(-37 * x)
        lay(foley, t + dt, y * curve(x, 0, 0, 0.004, 1, 0.16, 0.91, 0.18, 0), v, p)
        hit("wood", t + dt, v * 0.21, p, 0.57, 0.17, foley, hi=1700)
    x = clock(1.12)
    y = noise(1.12, 265, 1040) * (0.53 + 0.23 * sin(x * (73 - 19 * x)))
    lay(foley, t + 0.5, y * np.hanning(len(x)), 0.067, 0.51)


def doors(t, d, closing=True):
    # Counter-rotating leaves. Low grinding near the floor, strained hinges at the sides.
    for s in [-1, 1]:
        x = clock(d)
        bend = x / d if closing else 1 - x / d
        force = curve(x, 0, 0, d * 0.12, 0.43, d * 0.34, 0.69, d * 0.65, 0.54, d * 0.96, 1, d, 0)
        if not closing:
            force = force[::-1] * 0.66
        f = (47 + 29 * bend) * (1 + 0.068 * sin(7 * x + s) + 0.041 * noise(d, 6, 81))
        phase = 2 * pi * np.cumsum(f) / sr
        grate = noise(d, 73, 309) * 0.66 + noise(d, 448, 1194) * 0.18
        grind = 0.41 * sin(phase) + 0.43 * sin(phase * 2.34) + 0.19 * sin(phase * 5.23)
        lay(foley, t, (grate + grind) * force, 0.36, s * 0.72)
        hit("scrape", t + 0.11, 0.13, s * 0.64, 0.57 if s < 0 else 0.692, d - 0.12, foley, hi=2370)
        for j in range(6):
            q = (j + u(0.1, 0.82)) / 6.31
            creak(t + d * q, 0.47, 0.18 + 0.14 * (q if closing else 1 - q), s * 0.54)
            if j % 2:
                hit("metal", t + d * q, 0.154, s * 0.69, u(0.285, 0.52), 0.49, foley, hi=2250)
        hit("rumble", t, 0.31, s * 0.06, 0.81, d, foley, hi=417)
    if closing:
        slam = t + d
        drop(slam, 1.13, 0.07, False)
        hit("low", slam + 0.037, 0.89, -0.03, 0.632, 2.31, foley)
        hit("snap", slam, 0.53, 0.03, 0.679, 0.89, foley, hi=3250)
        hit("metal", slam + 0.095, 0.34, 0.09, 0.29, 0.57, foley, hi=3310)
        hit("bass", slam, 1.17, 0, 1.12, 3.4, foley)
        hit("gong", slam, 0.37, 0.04, 0.74, 2.8, foley)
        hit("chime", slam + 0.04, 0.31, -0.21, 0.31, 2.1, foley, hi=1460)
        report(slam, 0.32, 0.16)
        dust(slam, 0.96, 0.19, 0)
    else:
        hit("metal", t, 0.44, 0.26, 0.473, 0.61, foley)
        hit("bass", t, 0.6, 0.01, 1.15, 1.64, foley)
        drop(t + d, 0.49, -0.19, False)


def storm(t, d, v, p):
    x = clock(d)
    y = noise(d, 34, 131) + 0.55 * noise(d, 116, 237) + 0.16 * noise(d, 320, 1100)
    env = curve(x, 0, 0, 0.034, 1, d * 0.27, 0.59, d * 0.37, 0.48, d * 0.58, 0.77, d, 0)
    lay(world, t, y * env * (0.85 + 0.145 * sin(22 * x)), v, p)


def dawn():
    air(0, 8.4, 0.109)
    air(6.33, 11.29, 0.119, True)
    hit("chime", 0.69, 0.123, -0.27, 0.556, 4.4, world, hi=2150)
    hit("chime", 1.015, 0.059, 0.37, 0.557, 4.19, world, hi=1310)
    for t, d, v, p in [
        (4.36, 4.39, 0.264, -0.52),
        (7.52, 5.13, 0.227, 0.59),
        (11.7, 4.25, 0.19, -0.58),
    ]:
        surf(t, d, v, p)
    for t, d, v, p, f in [
        (5.03, 0.78, 0.113, -0.56, 947),
        (5.89, 0.53, 0.08, -0.37, 907),
        (8.49, 0.71, 0.093, 0.55, 819),
        (11.7, 0.52, 0.065, 0.38, 991),
        (14.21, 0.44, 0.057, -0.59, 1021),
    ]:
        gull(t, d, v, p, f)
    people(15.58, 8.73, 0.134)
    people(22.73, 9.61, 0.098)
    air(15.91, 17.02, 0.066)
    steps(16.12, 17, 0.436, 0.133, -0.83, 0.61, 2)
    steps(17.15, 17, 0.367, 0.139, 0.48, -0.26)
    for t, p in [
        (16.63, 0.7),
        (18.76, -0.62),
        (20.57, 0.3),
        (22.83, -0.4),
        (26.94, 0.42),
        (30.29, -0.51),
    ]:
        cloth(t, 0.62, 0.128, p)
        hit("lid", t + 0.22, 0.011, p, 0.73, 0.32, world)
        hit("metal", t + 0.37, 0.019, p, 0.52, 0.27, world)
    cloth(23.43, 0.89, 0.161, 0.09)
    cloth(24.42, 0.53, 0.114, 0.23)
    breath(26.16, 0.53, 0.073, -0.22)
    breath(28.51, 0.59, 0.071, 0.29)
    # The flock separates above the roofs.
    air(31.68, 10, 0.117, True)
    for j in range(6):
        t = 31.94 + j * 0.24
        gull(t, u(0.4, 0.79), u(0.061, 0.109), -0.81 + j * 0.29, u(791, 1090))
        for k in range(5):
            swish(t + k * 0.17, 0.11, 0.079, -0.82 + j * 0.25 + k * 0.11)
    surf(33.46, 5.76, 0.165, -0.53)
    # A hole in the wind just before the ships.
    air(43.94, 15.2, 0.227, True)
    for t, d, v, p in [
        (44, 3.88, 0.364, -0.77),
        (46.68, 4.41, 0.39, 0.58),
        (49.07, 3.74, 0.41, -0.51),
        (51.64, 4.93, 0.35, 0.69),
        (55.42, 3.16, 0.31, -0.58),
    ]:
        surf(t, d, v, p)
    storm(44.06, 4.37, 0.27, -0.39)
    storm(51.31, 5.61, 0.31, 0.54)
    for t in [44.71, 46.88, 48.21, 50.91, 53.51, 54.78, 56.11]:
        p = u(-0.72, 0.72)
        creak(t, u(0.62, 1.61), 0.453, p)
        cloth(t + 0.091, u(0.61, 1.14), 0.34, -p)
        hit("wood", t + 0.18, 0.153, p, 0.41, 0.52, world)
    for j in range(4):
        bell(58 + j, 0.58 - j * 0.031, (-1) ** j * 0.24)


def separation():
    air(58.27, 18.13, 0.12)
    roar(61.72, 6.64, 0.207, 1.34)
    roar(65.59, 8.42, 0.186, 1.13)
    steps(62.14, 38, 0.302, 0.19, -0.41, 0.74, 3)
    steps(62.31, 42, 0.267, 0.231, -0.57, 0.48, 2)
    for t in [62.34, 64.62, 65.39, 67.76, 69.8, 71.09, 73.07]:
        cloth(t, u(0.49, 0.73), 0.314, u(-0.68, 0.68))
    for t in [64.55, 68.31, 71.55]:
        call(t, 0.84, 0.26, u(-0.7, 0.7), 257, 1.29)
    for i in range(16):
        for k in range(7):
            foot(74 + i * 0.5 + u(-0.052, 0.063), u(0.17, 0.28), u(-0.74, 0.74))
        if i % 3 == 0:
            cloth(74.14 + i * 0.5, 0.44, 0.18, -0.43 + 0.061 * i)
    air(73.68, 13.11, 0.117)
    roar(79.11, 6.85, 0.171, 1.36)
    steps(81.97, 12, 0.29, 0.22, -0.41, 0.79, 2)
    cloth(82.21, 0.56, 0.31, -0.42)
    cloth(83.44, 0.89, 0.26, 0.27)
    breath(84.71, 0.64, 0.21, -0.29)
    heart(85.55, 0.31)
    heart(86.33, 0.38)
    fruit(87)
    cloth(88.45, 0.42, 0.11, 0.41)
    doors(89.03, 9.77)
    air(89.11, 11.41, 0.13)
    roar(89.33, 5.75, 0.154)
    roar(93.77, 4.87, 0.148)
    steps(90.37, 14, 0.34, 0.186, -0.44, 0.39, 2)
    steps(95.21, 9, 0.28, 0.243, 0.41, 0.12, 2)
    # Across the gate. Open vowels only, at two distances and on opposite sides.
    breath(99.87, 0.42, 0.147, -0.4)
    call(100.51, 0.91, 0.203, -0.59, 374, 1.14, False, foley)
    call(102.31, 0.79, 0.218, 0.51, 249, 1.19, True, foley)
    call(104.31, 1.09, 0.194, 0.56, 264, 1.12, True, foley)
    call(105.72, 0.63, 0.153, -0.49, 398, 1.18, True, foley)
    cloth(103.42, 0.49, 0.12, 0.51)
    hit("wood", 103.64, 0.162, 0.41, 0.54, 0.23, foley)
    hit("wood", 103.97, 0.11, 0.49, 0.59, 0.31, foley)
    air(100.41, 13.46, 0.106)
    cloth(107.46, 1.16, 0.212, 0.29)
    hit("lid", 108.47, 0.013, 0.39, 0.57, 0.24, foley)
    breath(109.61, 0.68, 0.134, 0.21)
    steps(110.66, 3, 0.45, 0.256, 0.31, 0.11)


def impact():
    air(111.59, 12.76, 0.122)
    roar(112.29, 6.26, 0.119)
    roar(117.57, 5.18, 0.164)
    steps(112.05, 25, 0.418, 0.214, 0.24, -0.16, 5)
    for i in range(22):
        hit("anvil", u(112.16, 122.53), 0.031, u(-0.86, 0.86), u(0.48, 0.87), 0.25, foley)
    for t in [112.8, 116.51, 117.73, 119.97, 121.47]:
        cloth(t, 0.68, 0.203, u(-0.56, 0.56))
    breath(123.49, 0.88, 0.174, -0.24)
    breath(124.53, 0.74, 0.192, 0.1)
    breath(126.51, 1.14, 0.184, -0.14)
    for j, t in enumerate([123.52, 124.51, 125.43, 126.28, 127.07, 127.77]):
        heart(t, 0.246 + 0.015 * j, 1 + 0.023 * j)
    cloth(128.07, 0.48, 0.115, 0.23)
    report(129, 1.09, -0.28)
    hit("bass", 129, 1, 0, 1.14, 2.6, foley)
    hit("low", 129.02, 0.68, 0.14, 0.91, 1.86, foley)
    for dt in [0.027, 0.058, 0.096, 0.13, 0.19, 0.24, 0.27, 0.36, 0.57]:
        report(129 + dt, u(0.28, 0.58), u(-0.81, 0.88))
    air(129.54, 15, 0.132)
    lay(foley, 129.29, sin(clock(1.91) * 2 * pi * 2651) * np.hanning(samples(1.91)), 0.073, -0.08)
    swish(130.94, 0.34, 0.39, 0.72)
    clang(131.3, 0.963, 0.29, 0.73)
    report(131.313, 0.71, 0.03)
    hit("gong", 131.31, 0.24, 0.2, 0.68, 2.1, foley)
    dust(131.3, 1.38, 0.262, 0.07, 59)
    for t, v, p in [(133, 0.728, -0.47), (135, 0.746, 0.42), (139, 0.82, -0.14)]:
        cloth(t - 0.39, 0.356, 0.195, p)
        drop(t, v, p, t != 135)
        heart(t + 0.63, 0.23)
    roar(132.06, 3.94, 0.115, 0.94)
    roar(136.02, 4.65, 0.091, 1.11)
    breath(137.53, 0.66, 0.174, 0.08)
    breath(140.17, 1.03, 0.194, 0.31)
    cloth(141.72, 0.83, 0.197, 0.34)
    hit("lid", 142.37, 0.012, 0.27, 0.57, 0.41, foley)
    steps(143.36, 3, 0.74, 0.32, 0.34, 0.14)
    air(143.74, 11.48, 0.108)
    cloth(145.51, 0.66, 0.248, 0.49)
    steps(145.38, 7, 0.46, 0.213, 0.54, 0.21, 3)
    for i in range(7):
        hit("anvil", u(145.15, 148.48), 0.042, u(-0.53, 0.56), u(0.43, 0.84), 0.33, foley)
    breath(147.72, 0.84, 0.224, -0.09)


def contact(t, v, p, ratio):
    dt = u(0.24, 0.46)
    swish(t - dt - 0.019, dt, 0.391 * v, p)
    clang(t, v * (0.54 if t in (157, 182.2, 192.4) else 0.851), p, ratio)
    if t in (157, 182.2, 192.4):
        hit("wood", t, 0.54 * v, p, 0.51 * ratio, 0.29, foley, hi=3200)
        hit("snap", t + 0.017, 0.39 * v, -p, 0.81, 0.25, foley, hi=5210)
    hit("low", t + 0.009, 0.45 * v, 0.15, 0.91, 0.73, foley)
    foot(t + 0.31, 0.48, -p)
    cloth(t + 0.39, 0.44, 0.22, -p)


def reversal():
    roar(148.32, 7.39, 0.263, 1.19)
    steps(148.97, 23, 0.26, 0.248, 0.41, -0.31, 5)
    call(149, 0.98, 0.32, 0.42, 171, 1.22)
    cloth(149.42, 1.17, 0.332, 0.67)
    cloth(152.29, 0.98, 0.37, -0.56)
    for t, v, p, rate in [
        (155.8, 1.09, -0.17, 1.09),
        (157, 0.91, 0.31, 0.78),
        (159.4, 1.07, 0.12, 1.21),
        (163, 1.19, -0.31, 0.92),
    ]:
        contact(t, v, p, rate)
    roar(154.51, 6.73, 0.17, 1.03)
    roar(159.17, 7.1, 0.194, 0.9)
    for j in range(34):
        t = u(155.39, 165.87)
        p = u(-0.93, 0.91)
        clang(t, u(0.034, 0.098), p, u(0.69, 1.34))
        foot(t + 0.21, 0.244, -p)
    swish(166.22, 0.536, 0.379, -0.16)
    cloth(166.73, 0.41, 0.377, 0.15)
    drop(167.1, 1.36, 0.03, False)
    hit("low", 167.136, 0.79, 0.03, 0.54, 1.42, foley, hi=690)
    hit("snap", 167.106, 0.39, 0.21, 0.72, 0.5, foley, hi=4457)
    hit("bass", 167.1, 1.02, 0.02, 1.06, 1.83, foley)
    # The din cuts out. A low double pulse and high residual tone take its place.
    x = clock(4.67)
    lay(
        foley,
        167.27,
        sin(2 * pi * x * (2160 - 0.51 * x)) * curve(x, 0, 0, 0.22, 0.029, 1.94, 0.016, 4.67, 0),
    )
    for i, t in enumerate([167.85, 169.08, 170.19, 171.25, 172.19]):
        heart(t, 0.36 + 0.022 * i, 0.84 + i * 0.044)
    breath(172.55, 0.66, 0.088, 0.18)
    cloth(173.08, 0.38, 0.118, 0.29)
    call(173.39, 0.59, 0.088, 0.47, 365, 1.14, True, foley)
    cloth(174.82, 0.55, 0.131, -0.19)
    foot(175.39, 0.273, -0.21)
    breath(175.83, 0.68, 0.157, -0.14)
    roar(176.22, 7.41, 0.159, 1.21)
    roar(182.35, 5.07, 0.207, 1.12)
    roar(187.41, 5.52, 0.164, 0.89)
    roar(191.63, 6.21, 0.224, 1.09)
    for t, v, p, rate in [
        (179, 1.12, -0.24, 1.12),
        (182.2, 1.05, 0.11, 0.89),
        (185, 1.07, -0.42, 0.749),
        (189.6, 1.18, 0.01, 1.19),
        (192.4, 1.042, 0.22, 0.961),
        (196, 1.26, -0.24, 0.805),
    ]:
        contact(t, v, p, rate)
    air(176.84, 21.42, 0.101)
    for j in range(46):
        t = u(177.32, 196.73)
        p = u(-0.89, 0.9)
        foot(t, 0.256, -p)
        if j % 2:
            clang(t, u(0.039, 0.128), p, u(0.71, 1.21))
    for t in [180.9, 183.76, 186.87, 188.31, 191.12, 194.53]:
        breath(t, 0.57, 0.213, u(-0.36, 0.36))
    drop(197.3, 1.09, -0.24)
    cloth(198.36, 0.95, 0.236, 0.21)
    swish(199.79, 0.684, 0.324, 0.42)
    drop(200.5, 0.68, 0.26, False)
    hit("anvil", 200.67, 0.143, 0.35, 0.72, 0.29, foley)


def homecoming():
    # The retreating steps lose weight and density.
    roar(200.93, 6.38, 0.164)
    air(201.11, 10.48, 0.137)
    steps(201.16, 30, 0.286, 0.27, 0.26, -0.79, 4, 0.18)
    steps(201.41, 21, 0.32, 0.217, 0.39, -0.61, 3, 0.22)
    cloth(202.14, 0.74, 0.24, -0.55)
    cloth(204.81, 0.56, 0.146, -0.67)
    doors(210.03, 6.84, False)
    air(210.61, 8.99, 0.133)
    people(215.73, 7.32, 0.081)
    steps(218.18, 13, 0.268, 0.198, 0.53, -0.11, 1, 0.84)
    steps(218.63, 9, 0.341, 0.205, -0.41, 0.07, 1, 0.91)
    breath(220.95, 0.64, 0.164, -0.18)
    cloth(221.87, 0.85, 0.357, -0.12)
    foot(222, 0.39, 0.11)
    breath(222.21, 0.66, 0.153, 0.16)
    cloth(223.8, 0.66, 0.114, -0.14)
    air(219.9, 12.88, 0.094)
    people(224.39, 7.64, 0.062)
    cloth(226.79, 0.73, 0.174, -0.21)
    hit("lid", 227.48, 0.019, -0.37, 0.68, 0.26, foley, hi=6100)
    cloth(228.11, 0.59, 0.157, 0.18)
    cloth(229.25, 0.44, 0.084, 0.11)
    air(231.04, 8.96, 0.163, True)
    surf(231.72, 4.43, 0.241, -0.59)
    surf(234.73, 5.19, 0.236, 0.64)
    gull(232.7, 0.57, 0.101, -0.48, 916)
    gull(233.38, 0.41, 0.079, -0.23, 962)
    gull(237.76, 0.72, 0.094, 0.55, 889)


def record():
    for scene in [dawn, separation, impact, reversal, homecoming]:
        print(scene.__name__, flush=True)
        scene()


def offshore(t, v, p):
    # A sharp leading edge gives way to a rolling reflection over the water.
    x = clock(2.84)
    front = (noise(2.84, 120, 790) + 0.43 * noise(2.84, 1390, 5530)) * np.exp(-x * 13)
    low = (
        noise(2.84, 35, 169) + 0.47 * sin(2 * pi * (41 * x + 1.72 * (1 - np.exp(-x * 22))))
    ) * np.exp(-x * 2.17)
    y = front + low
    lay(foley, t, y * curve(x, 0, 0, 0.005, 1, 2.4, 1, 2.84, 0), v, p)
    hit("bass", t, v * 0.72, 0.14 * p, 1.13, 2.16, foley)
    for dt, level in [(0.23, 0.34), (0.57, 0.21), (0.89, 0.136)]:
        lay(foley, t + dt, filt(y, 48, 590), v * level, -0.77 * p)


def masonry(t, v, p, d):
    x = clock(d)
    crack = noise(d, 241, 2976) * np.exp(-x * 36) + 0.31 * noise(d, 2012, 8912) * np.exp(-x * 19)
    grind = (noise(d, 46, 218) + 0.39 * noise(d, 268, 1154)) * np.exp(-x * 4.11)
    lay(foley, t, (crack + grind) * curve(x, 0, 0, 0.002, 1, d * 0.72, 1, d, 0), v, p)
    hit("snap", t, v * 0.4, p, 0.64, 0.27, foley, hi=5670)
    hit("low", t + 0.028, v * 0.78, p * 0.26, 0.691, d, foley, hi=2500)
    dust(t, d, v * 0.237, p, 39)
    for _ in range(round(d * 13)):
        dt = u(0.024, d - 0.09)
        rock = noise(0.215, 104, 569) * np.exp(-clock(0.215) * u(24, 57))
        lay(
            foley,
            t + dt,
            rock * np.minimum(1, clock(0.215) * 450),
            v * u(0.165, 0.386) * (1 - dt / d),
            p + u(-0.61, 0.61),
        )


def overflight():
    # Wind, cloth and a hard shift from deck to the open water.
    cloth(47.59, 0.88, 0.381, 0.61)
    cloth(48.58, 1.11, 0.317, 0.43)
    creak(47.72, 1.31, 0.375, -0.57)
    offshore(56.25, 0.823, -0.54)
    offshore(56.70, 0.751, 0.37)
    masonry(69.85, 0.854, 0.54, 1.86)
    masonry(70.2, 0.668, 0.12, 1.7)
    masonry(71.65, 0.964, 0.51, 2.21)
    storm(70.27, 3.68, 0.203, 0.14)
    dust(71.94, 2.03, 0.211, -0.32, 78)
    masonry(138.4, 0.387, -0.47, 1.2)
    masonry(140, 0.303, 0.23, 0.94)
    # Several dozen overlapping air trails, with different pitches, widths and positions.
    for j in range(47):
        dt = u(0, 0.94)
        d = u(0.31, 0.76)
        x = clock(d)
        f = u(686, 2632)
        a = 2 * pi * (f * x * (1 - 0.25 * x / d) + 0.56 * sin(x * 49))
        envelope = np.hanning(len(x))
        y = (0.37 * sin(a) + noise(d, f * 0.75, f * 1.47)) * envelope
        p = u(-0.47, 0.47)
        strength = u(0.026, 0.082)
        lay(foley, 146.7 + dt, y * (1 - x / d), strength, p + 0.62)
        lay(foley, 146.7 + dt + 0.019, y * x / d, strength, p - 0.62)
    swish(146.91, 1.47, 0.313, 0.43)
    hit("floor", 148.6, 0.813, 0.19, 0.71, 0.92, foley)
    hit("low", 148.6, 0.773, -0.14, 0.91, 1.27, foley)
    dust(148.6, 0.44, 0.19, -0.14, 22)
    # The child takes a short broken breath after the last call.
    breath(106.43, 0.36, 0.127, -0.51)
    call(106.86, 0.51, 0.097, -0.49, 361, 1.09, True, foley)
    breath(107.43, 0.39, 0.092, -0.51)

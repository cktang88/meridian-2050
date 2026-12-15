"""Passengers • mix the six new scenes around the original four-minute performance.

Run after director.py. Give the 240-second input and the desired 288-second output.
The long performance is never stretched, so all its non-musical actions stay in sync.
"""

from sys import argv
from pathlib import Path
from samples import fetch
from stage import (
    sr,
    samples,
    clock,
    u,
    np,
    pi,
    sin,
    curve,
    noise,
    lay,
    music,
    world,
    foley,
    set_duration,
    hit,
    note,
    bus_mix,
)
from scipy import ndimage, signal
from scipy.io import wavfile
from score import harp, choir, strings, pedal
from movements import line, shimmer, D, D9, B, G, C, E
from coast import air, surf, gull, people, creak, cloth, foot
from street import breath, heart

# (insert before original second, extra duration). Local scoring reels have room
# on either side for lead-ins and decays. The last two contain longer audio tails.
inserts = [(16, 8), (50, 6), (108, 6), (195, 8), (225, 16), (232, 4)]
pads = [(1, 2), (1, 2), (1, 2), (1, 8), (1, 8), (1, 2)]
runtime = 240 + sum(d for _, d in inserts)


def binding(t, v, p, old):
    """Dry skittering leaves and a wider turn of the page."""
    d = 0.48 if old else 0.28
    x = clock(d)
    e = curve(x, 0, 0, d * 0.18, 0.36, d * 0.44, 1, d * 0.51, 0.33, d * 0.77, 0.61, d, 0)
    y = noise(d, 317, 1690) * 0.63 + noise(d, 2100, 6990) * 0.4
    y *= e * (0.82 + 0.12 * sin(x * 114) + 0.18 * noise(d, 14, 148))
    lay(foley, t, y, v, p)
    for j in range(9 if old else 4):
        a = clock(0.033)
        z = noise(0.033, 1390, 7540) * np.exp(-a * 132) * curve(a, 0, 0, 0.001, 1, 0.033, 0)
        lay(foley, t + u(0, d), z, v * u(0.18, 0.41), p + u(-0.17, 0.17))
    hit("wood", t + d, v * 0.31, p, 0.757, 0.17, foley, hi=1990)


def write(t, w, p):
    # Changing nib angle, separating upstrokes and a dot of ink.
    for i, (dt, d) in enumerate(
        [
            (0, 0.237),
            (0.261, 0.179),
            (0.481, 0.35),
            (0.913, 0.16),
            (1.121, 0.12),
            (1.28, 0.304),
            (1.656, 0.117),
            (1.86, 0.47),
            (2.58, 0.062),
        ]
    ):
        part = dt / 2.64
        dt *= 0.79
        d *= 0.79
        x = clock(d)
        y = noise(d, 1491, 4880) * 0.71 + noise(d, 680, 1210) * 0.52
        y *= 0.63 + 0.16 * sin(x * (117 + i * 16)) + 0.13 * noise(d, 29, 171)
        env = curve(x, 0, 0, d * 0.08, 0.61, d * 0.42, 1, d * 0.85, 0.46, d, 0)
        lay(foley, t + dt, y * env, w * (0.61 if i % 2 else 1), p - 0.23 + 0.39 * part)
        if i in (0, 5, 8):
            hit("crack", t + dt, w * 0.18, p - 0.23 + 0.39 * part, 1.51, 0.047, foley, hi=4760)


def disc(t, mother, v=1, joined=False):
    # The mother's half resonates on D, the father's on A. The little pair of
    # edge taps precedes the brass ring, even when the brass is heard from offscreen.
    p = (-0.33 if mother else 0.33) * (0.23 if joined else 1)
    f = 587.33 if mother else 880
    d = 2.03 if joined else 1.44
    x = clock(d)
    envelope = curve(x, 0, 0, 0.0015, 1, d * 0.71, 0.98, d, 0)
    y = np.zeros_like(x)
    for partial, w, loss in [
        (1, 0.71, 1.94),
        (1.004, 0.22, 2.36),
        (1.98, 0.36, 3.7),
        (2.732, 0.25, 7.46),
        (4.16, 0.31, 9.1),
        (6.105, 0.17, 24.3),
    ]:
        y += w * sin(2 * pi * x * f * partial + 0.15) * np.exp(-x * loss)
    lay(foley, t, y * envelope, 0.412 * v, p)
    hit("anvil", t, 0.072 * v, p, 0.72 if mother else 1.028, 0.195, foley, hi=6760)
    tick = noise(0.076, 1790, 6766) * np.exp(-clock(0.076) * 94)
    lay(foley, t - 0.032, tick, 0.146 * v, p)
    lay(foley, t + 0.025, tick, 0.108 * v, p)
    lay(foley, t + 0.112, y * envelope, 0.058 * v, -p)


def dance(t, voicings, v, melody, lead, shade=1):
    # Three beats per two-second bar. The tune rises a third, dips by a
    # fourth and comes to rest, reinterpreting the mother's music at the market.
    for j, ch in enumerate(voicings):
        rest = t + 2 * j
        note("hp", rest, ch[0], 1.69, v * 0.891, pan=-0.09)
        note("vc", rest, ch[1], 1.72, v * 0.619, pan=0.15, soft=True, dark=2510)
        for k in (1, 2):
            level = 0.6 if k == 1 else 0.491
            note("pizz", rest + k * 2 / 3, ch[2], 0.34, level * v, pan=-0.28, dark=3210)
            note(
                "hp",
                rest + 0.024 + k * 2 / 3,
                ch[3 if k == 1 else 4],
                0.64,
                0.47 * v,
                pan=0.21,
                dark=3850,
            )
        if j % 2 == 0:
            note("vln", rest + 0.03, ch[4], 1.78, 0.309 * v, pan=0.25, soft=True)
    line(lead, t + 0.045, melody, v * shade, pan=-0.097, dark=3520)
    return t + 2 * len(voicings)


# The accent follows a short pickup. Incomplete phrases recur aboard the fleet
# and as the mother reads her token. The full fourth bar arrives in the reunion.
step = 2 / 3
opening = [
    (step, 62),
    (step, 65, 0.96),
    (step / 2, 60, 0.86),
    (step / 2, 62, 0.8),
    (2 * step, 69, 1.06),
    (step, 65, 0.75),
]
ending = [(step, 67, 0.9), (step, 64, 0.93), (step, 60, 0.77), (1.43, 62, 0.94), (0.57, 0)]
turn = [
    (step, 62),
    (0.5 * step, 65),
    (0.5 * step, 60, 0.83),
    (step, 62),
    (step, 69),
    (step, 70, 0.78),
    (step, 67, 0.83),
]


def ledger(t):
    air(t - 0.69, 9.94, 0.1, True)
    surf(t + 0.8, 4.31, 0.124, -0.64)
    binding(t + 0.23, 0.257, -0.21, True)
    binding(t + 1.49, 0.187, 0.18, True)
    disc(t + 7.02, True, 0.85)
    dance(t, [D, B, C, D9], 0.32, opening + ending, "cl", 1.02)
    harp(t + 4.03, [48, 55, 60], 0.173, 0.097)
    line("fl", t + 4.05, ending, 0.131, shift=12, dark=3980)
    note("vla", t + 6.23, 57, 1.64, 0.137, 0.07, 0.51, dark=2200)
    binding(t + 6.68, 0.124, 0.34, True)
    people(t + 6.49, 3.09, 0.071)
    note("vc", t + 7.23, 53, 1.23, 0.153, pan=0.13, dark=2310)
    note("hp", t + 7.63, 57, 1.1, 0.131)


def letter(t):
    # A new sheet rather than an aged leaf. The sea continues through the cabin.
    air(t - 0.73, 8.47, 0.149, True)
    surf(t - 0.12, 4.02, 0.133, 0.62)
    creak(t + 0.07, 1.29, 0.297, -0.53)
    cloth(t + 0.34, 0.54, 0.272, 0.44)
    binding(t + 0.94, 0.316, 0.13, False)
    dance(t + 0.25, [G, D, E], 0.283, opening + [(step, 67), (1.12, 63, 0.83)], "mute", 1.1)
    note("db", t - 0.04, 39, 2.17, 0.306, sw=0.73, dark=1240)
    note("db", t + 2.23, 38, 1.77, 0.29, sw=0.49, dark=1410)
    pedal(t + 3.87, 2.07, 27, 0.296)
    disc(t + 0.55, False, 0.92)
    binding(t + 3.85, 0.204, -0.14, False)
    creak(t + 4.82, 1.11, 0.372, 0.39)
    note("trem", t + 3.81, 70, 2.55, 0.214, sw=0.78, dark=3290)
    note("bone", t + 5.33, 46, 1.31, 0.286, sw=0.84, dark=2340)


def realization(t):
    air(t - 0.52, 7.57, 0.082)
    cloth(t + 0.19, 0.544, 0.226, 0.19)
    note("vc", t - 0.37, 50, 3.29, 0.249, soft=True, dark=3070)
    note("horn", t - 0.45, 57, 1.096, 0.276, dark=1850, sw=0.38)
    note("vc", t + 5.44, 45, 1.31, 0.176, sw=0.33, dark=2190)
    breath(t + 0.62, 0.557, 0.137, -0.21)
    disc(t + 2.53, True, 0.983)
    # Just enough silence after the small brass sound to hear its decay.
    dance(t + 1.82, [D, B], 0.236, opening, "ob", 0.939)
    note("vln", t + 2.4, 74, 2.68, 0.168, soft=True)
    note("vla", t + 4.11, 62, 1.9, 0.13, sw=0.53)
    hit("lid", t + 4.73, 0.016, 0.18, 0.61, 0.21, foley, hi=5440)
    breath(t + 5.11, 0.52, 0.146, -0.22)


def recognition(t):
    # Leave the street audible as the action drops away. The D ring comes from
    # the child. A faint high A across the street anticipates the joint at 262.5.
    air(t - 0.65, 15.7, 0.106)
    cloth(t + 0.02, 0.74, 0.298, 0.11)
    heart(t + 0.47, 0.293)
    heart(t + 1.63, 0.228, 0.948)
    note("vc", t + 0.01, 45, 2.31, 0.187, soft=True, dark=1500)
    breath(t + 2.16, 0.395, 0.166, -0.31)
    disc(t + 3, True, 1.154)
    disc(t + 3.63, False, 0.411)
    note("hp", t + 3.94, 50, 1.34, 0.124)
    line("cl", t + 4.08, opening, 0.211, dark=2950)
    line("fl", t + 5.96, [(1.24, 81), (0.69, 77)], 0.119, dark=3340)
    cloth(t + 6.69, 0.91, 0.249, 0.27)
    # The old cut's final blows become two objects hitting the ground.
    strings(t + 7.82, 2.49, D9, 0.234, 0.71, 3010)
    strings(t + 10.43, 2.51, B, 0.241, 0.53, 2510)
    for dt, v, p, k in [(9, 0.591, -0.26, 0.83), (10.3, 0.469, 0.29, 0.57)]:
        hit("metal", t + dt, v * 0.42, p, k, 0.65, foley, hi=5560)
        hit("anvil", t + dt + 0.021, v * 0.16, p, k, 0.517, foley, hi=5920)
        hit("wood", t + dt + 0.06, v * 0.44, p, 0.62, 0.31, foley)
        hit("anvil", t + dt + 0.193, v * 0.093, p + 0.045, k * 1.03, 0.26, foley, hi=4470)
        hit("metal", t + dt + 0.314, v * 0.118, p, k * 1.01, 0.19, foley, hi=3940)
    breath(t + 11.16, 0.62, 0.186, 0.06)
    cloth(t + 11.91, 1.58, 0.293, 0.09)
    hit("wood", t + 13.5, 0.21, 0.17, 0.71, 0.29, foley, hi=2400)
    note("vc", t + 12.92, 50, 1.41, 0.223, dark=2320)


def breakfast(t):
    air(t - 0.77, 23.62, 0.103)
    people(t - 0.43, 7.32, 0.048)
    cloth(t + 0.28, 0.81, 0.182, 0.41)
    foot(t + 0.98, 0.271, 0.24)
    hit("lid", t + 1.17, 0.018, 0.21, 0.71, 0.41, foley, hi=4330)
    strings(t - 0.29, 2.18, C, 0.231, 0.58, 2530)
    note("vln", t - 0.47, 69, 1.29, 0.173, sw=0.47, dark=2550)
    note("ob", t - 0.34, 69, 1.106, 0.147, pan=-0.133, dark=2520)
    # The new melody moves back and forth between clarinet and oboe.
    dance(t + 2, [D, B, C, D9], 0.258, turn + ending, "cl", 1.041)
    line("ob", t + 6.08, ending, 0.161, pan=0.22, dark=2800)
    cloth(t + 2.47, 0.71, 0.141, -0.28)
    disc(t + 3.14, True, 0.716)
    note("vla", t + 4.11, 62, 1.8, 0.13, sw=0.55)
    disc(t + 6.06, False, 0.658)
    breath(t + 7.44, 0.813, 0.166, 0.18)
    cloth(t + 8.63, 0.54, 0.117, 0.074)
    # Contact is sample-aligned. Separate edge clicks give way to one central tone.
    disc(t + 9.5, True, 1, True)
    disc(t + 9.5, False, 0.847, True)
    hit("wood", t + 9.5, 0.135, 0.01, 1.15, 0.2, foley, hi=2480)
    note("hp", t + 9.513, 50, 2.62, 0.25, pan=0.03)
    shimmer(t + 9.39, 3.68, [74, 81, 86], 0.056)
    # Two voices in the same space. No spoken or sung words.
    line("ob", t + 10.08, opening + [(0.68, 67), (1.21, 64, 0.73)], 0.239, pan=0.174, dark=3330)
    line(
        "fl", t + 10.14, opening + [(0.68, 67), (1.34, 64, 0.73)], 0.151, 12, pan=-0.176, dark=4110
    )
    strings(t + 9.96, 1.93, D, 0.271, 0.72, 3400)
    strings(t + 11.98, 1.91, B, 0.318, 0.58, 3400)
    strings(t + 14.01, 1.93, C, 0.28, 0.47, 3290)
    choir(t + 10.16, 3.66, [50, 57, 62], 0.116)
    # The mother’s intake of breath peaks at screen time 264.30 s.
    breath(t + 10.872, 0.594, 0.174, -0.18)
    harp(t + 13.92, [48, 55, 60, 64, 67], 0.166, 0.165)
    # The stall returns during the original 225–232 passage.
    people(t + 15.56, 7.78, 0.107)
    for dt, p, v in [
        (16.67, -0.54, 0.155),
        (18.25, 0.36, 0.181),
        (20.64, -0.11, 0.126),
        (21.85, 0.43, 0.139),
    ]:
        hit("wood", t + dt, v, p, 0.893, 0.274, foley, hi=2800)
        hit("metal", t + dt + 0.095, v * 0.383, p, 1.39, 0.231, foley, hi=4870)
    cloth(t + 17.36, 0.66, 0.113, 0.38)
    gull(t + 20.03, 0.55, 0.071, -0.64, 914)


def signature(t):
    air(t - 0.57, 5.82, 0.15, True)
    binding(t - 0.19, 0.12, -0.16, True)
    write(t + 0.1, 0.243, 0.083)
    # A final fragment in the pen's rhythm. Make room for the city fanfare.
    note("hp", t + 0.07, 48, 2.21, 0.207)
    note("vc", t + 0.09, 55, 3.67, 0.223, dark=2840)
    note("vla", t + 0.59, 64, 2.89, 0.139, dark=2587)
    line(
        "cl",
        t + 0.321,
        [(step, 62), (step, 65), (0.33, 60), (0.44, 62), (1.17, 67)],
        0.204,
        dark=2850,
    )
    shimmer(t + 1.37, 2.67, [72, 79, 84], 0.027)
    surf(t + 2.27, 3.21, 0.159, 0.41)
    note("trem", t + 2.78, 67, 1.28, 0.143, sw=0.91)
    note("db", t + 3.19, 34, 1.209, 0.185, sw=0.93, dark=1750)


def compose():
    # Lay out short inserts on a compact reel to avoid rendering minutes of silence.
    positions = []
    cursor = 0
    for (_, d), (pre, post), arrange in zip(
        inserts, pads, [ledger, letter, realization, recognition, breakfast, signature]
    ):
        cursor += pre
        positions.append(cursor)
        arrange(cursor)
        cursor += d + post
    rendered = bus_mix(music, [0, 1, cursor, 1], 31, 1.05, 0.421)
    rendered += bus_mix(foley, [0, 1, cursor, 1], 36, 0.71, 0.366)
    rendered += bus_mix(world, [0, 1, cursor, 1], 42, 0.82, 0.236)
    return positions, rendered


def decay(y):
    # Let the last room reflection ring across the cut rather than cutting the old
    # hall's tail at the edit. Separate reflections avoid a centre-only stereo return.
    x = clock(1.95)
    wet = np.zeros((len(x), 2), dtype="f")
    for c in (0, 1):
        ir = noise(len(x) / sr, 141, 3395) * np.exp(-x * 4.47)
        ir /= np.sqrt(np.sum(ir * ir))
        wet[:, c] = signal.oaconvolve(y[:, c], ir)[len(y) - 1 :]
    return wet


def balcony(out):
    """Two wooden shutters come together. The later bronze doors echo this gesture."""
    # Work in short handles to preserve every other note and reflection.
    begin = 64
    set_duration(6)
    # A wordless effort on the deck, then the two hinges in the apartment.
    breath(0.49, 0.482, 0.211, -0.09)
    cloth(0.213, 0.493, 0.108, -0.22)
    swing, shut = 2.47, 3.71
    for side, pitch in [(-1, 0.932), (1, 1.073)]:
        pan = side * 0.55
        t = swing + (0.046 if side > 0 else 0)
        hit("wood", t, 0.141, pan, pitch * 1.29, 0.197, foley, hi=3400)
        creak(t + 0.007, (shut - t) * 0.955, 0.405, pan)
        # Squeals break into a few dry, irregular ticks as the leaves gather pace.
        d = shut - t
        x = clock(d)
        bend = curve(x / d, 0, 0.83, 0.27, 1.17, 0.63, 1.32, 0.81, 1.38, 1, 0.92)
        phase = np.cumsum(2 * pi * 654 * pitch * bend * (1 + 0.056 * noise(d, 29, 283))) / sr
        y = sin(phase) + 0.23 * sin(2.13 * phase) + 0.25 * noise(d, 777, 2660)
        y *= curve(x / d, 0, 0, 0.16, 0.7, 0.33, 0.16, 0.71, 0.57, 0.81, 0.84, 1, 0)
        y *= 0.58 + 0.28 * sin(phase / 19) + 0.14 * sin(phase / 77)
        lay(foley, t, y, 0.219, pan)
        for dt in [0.102, 0.287, 0.561, 0.619, 0.908]:
            hit("crack", t + dt * pitch, 0.024, pan, 0.52 * pitch, 0.07, foley, hi=4240)
        cloth(t + 0.49, 0.664, 0.148, pan * 0.49)
        # Low plank modes at the centre, with the catches vibrating on either side.
        t = shut + (0.012 if side > 0 else 0)
        hit("wood", t, 0.297, pan * 0.26, 0.68 * pitch, 0.342, foley, hi=3230)
        hit("crack", t, 0.121, pan * 0.26, 0.52 * pitch, 0.237, foley, hi=5310)
        x = clock(0.37)
        y = noise(0.37, 129, 1490) * np.exp(-x * 48)
        for freq, level, decay_rate in [(141, 1, 20), (269, 0.68, 34), (553, 0.57, 46)]:
            y += level * sin(2 * pi * freq * pitch * x) * np.exp(-x * decay_rate)
        lay(foley, t, y, 0.41, pan * 0.35)
        for dt, amount in [(0.031, 0.075), (0.087, 0.053), (0.144, 0.021), (0.24, 0.011)]:
            hit("lid", t + dt * pitch, amount * 1.3, pan, 0.661 * pitch, 0.145, foley, hi=6710)
            hit("wood", t + dt * pitch + 0.017, amount, pan, 1.33 * pitch, 0.09, foley)
    spot = bus_mix(foley + world, [0, 1, 5.37, 1, 5.94, 0], 74, 0.39, 0.28)
    # Let the hinge and latch read through the offbeat drums.
    bed = out[samples(begin) : samples(begin + 6)]
    bed *= curve(clock(6), 0, 1, 2.1, 1, swing, 0.79, shut, 0.74, 4.08, 0.81, 4.5, 1, 6, 1)[:, None]
    bed += 0.212 * spot


def assemble(source, dest):
    rate, pcm = wavfile.read(source)
    if rate != sr or pcm.shape != (samples(240), 2) or pcm.dtype != np.int16:
        raise ValueError("Expected the director's 240-second stereo 48 kHz signed PCM performance")
    old = pcm.astype("f") / 32768
    # Remove the old ending to the duel, preserving the final retreat.
    i, j = samples(194.57), samples(201.77)
    old[i:j] *= curve(
        np.arange(i, j) / sr,
        194.57,
        1,
        194.99,
        0.09,
        195,
        0.04,
        197.75,
        0.014,
        200.3,
        0.038,
        200.66,
        0.085,
        201.15,
        0.69,
        201.77,
        1,
    )[:, None]
    set_duration(sum(d + pre + post for (_, d), (pre, post) in zip(inserts, pads)))
    positions, reel = compose()
    out = np.zeros((samples(runtime), 2), dtype="f")
    cursor = 0
    offset = 0
    for mark, d in inserts + [(240, 0)]:
        out[samples(cursor + offset) : samples(mark + offset)] = old[
            samples(cursor) : samples(mark)
        ]
        offset += d
        cursor = mark
    offset = 0
    for idx, ((mark, d), (pre, post), entry) in enumerate(zip(inserts, pads, positions)):
        start = samples(mark + offset)
        end = start + samples(d)
        print("Insert", idx + 1, "at", start / sr, "until", end / sr, flush=True)
        length = samples([0.36, 0.38, 0.61, 0.153, 0.56, 0.71][idx])
        head = samples([0.255, 0.057, 0.569, 0.136, 0.66, 0.023][idx])
        wet = decay(out[start - samples(1.47) : start])
        out[start - length : start] *= np.linspace(1, 0, length)[:, None]
        out[end : end + head] *= np.linspace(0, 1, head)[:, None]
        out[start : start + len(wet)] += (
            wet * (0.321 * curve(clock(1.95), 0, 0, 0.03, 1, 1.47, 0.74, 1.95, 0))[:, None]
        )
        y = reel[samples(entry - pre) : samples(entry + d + post)].copy()
        before = samples(0.41)
        after = samples(0.89)
        y[:before] *= np.linspace(0, 1, before)[:, None]
        y[-after:] *= np.linspace(1, 0, after)[:, None]
        out[start - samples(pre) : end + samples(post)] += (
            y * [0.177, 0.181, 0.18, 0.185, 0.185, 0.172][idx]
        )
        offset += d
    balcony(out)
    # Protect headroom where the two overlapping room returns meet.
    peak = ndimage.maximum_filter1d(np.max(np.abs(out), axis=1), samples(0.061))
    limiter = ndimage.uniform_filter1d(np.minimum(0.766 / (peak + 1e-6), 1), samples(0.047))
    out *= limiter[:, None]
    print("Peak", float(np.max(abs(out))), "duration", len(out) / sr)
    wavfile.write(dest, sr, np.rint(out * 32768).astype("int16"))


if __name__ == "__main__":
    fetch()
    assemble(
        Path(argv[1] if len(argv) > 1 else "long.wav"),
        Path(argv[2] if len(argv) > 2 else "passengers.wav"),
    )

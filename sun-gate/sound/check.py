"""Inspect the stereo master, sample count and the foreground transients."""

from sys import argv
from pathlib import Path
from scipy.io import wavfile
import numpy as np


def check(path):
    rate, signal = wavfile.read(path)
    passengers = signal.shape == (rate * 288, 2)
    if rate != 48000 or (not passengers and signal.shape != (rate * 240, 2)):
        raise ValueError("Expected 240 or 288 seconds, 48 kHz stereo")
    if signal.dtype != np.int16 or abs(signal.astype("i")).max() >= 32767:
        raise ValueError("Expected unclipped signed 16-bit PCM")
    if np.max(abs(signal[-480:])) > 8:
        raise ValueError("Missing end fade")

    def audio(start, d):
        i = round(rate * start)
        return signal[i : i + round(rate * d), :].astype("f") / 32768.0

    def db(a):
        return 10 * np.log10(np.mean(a * a) + 1e-14)

    print("Screen time, timeline frame at 24 fps, early peak, level change (dB) and event")
    marks = [
        (24, "fruit"),
        (56.25, "offshore"),
        (56.7, "offshore"),
        (58, "alarm"),
        (59, "alarm"),
        (60, "alarm"),
        (61, "alarm"),
        (69.85, "fracture"),
        (70.2, "fracture"),
        (71.65, "masonry"),
        (87, "fruit drop"),
        (98.8, "doors"),
        (129, "first report"),
        (131.3, "impact"),
        (133, "fall"),
        (135, "fall"),
        (138.4, "echo"),
        (139, "fall"),
        (140, "echo"),
        (148.6, "swarm ends"),
        (149, "charge"),
        (155.8, "contact"),
        (157, "contact"),
        (159.4, "contact"),
        (163, "contact"),
        (167.1, "commander falls"),
        (179, "contact"),
        (182.2, "contact"),
        (185, "contact"),
        (189.6, "contact"),
        (192.4, "contact"),
        (196, "contact"),
        (197.3, "fall"),
        (200.5, "colours"),
        (210.03, "gate"),
        (222, "reunion"),
        (228.5, "gift"),
        (232, "sea"),
        (236, "title"),
    ]
    if passengers:
        edits = [(16, 8), (50, 6), (108, 6), (195, 8), (225, 16), (232, 4)]
        revised = {
            196: "metal drops",
            197.3: "metal drops",
            200.5: "colours lowered",
            228.5: "breakfast",
        }
        marks = [
            (t + sum(d for mark, d in edits if t >= mark), revised.get(t, event))
            for t, event in marks
        ]
        marks += [
            (23.02, "register"),
            (58.55, "list"),
            (66.47, "shutters swing"),
            (67.71, "shutters close"),
            (124.53, "token"),
            (218.00, "glint"),
            (218.63, "answer"),
            (256.14, "low chime"),
            (259.06, "high chime"),
            (262.50, "halves join"),
            (264.30, "breath"),
            (276.10, "signature"),
        ]
        # Both brass notes must survive the downmix at the reveal.
        joint = audio(262.52, 0.4).mean(axis=1)
        spectrum = abs(np.fft.rfft(joint * np.hanning(len(joint))))
        bins = np.fft.rfftfreq(len(joint), 1 / rate)
        for pitch in (587.33, 880.00):
            band = abs(bins - pitch)
            peak = np.max(spectrum[band <= 3])
            floor = np.median(spectrum[(band >= 10) & (band < 45)])
            if peak < 10 * floor:
                raise ValueError(f"Expected a clear {pitch} Hz tone where the halves join")
    for t, event in sorted(marks):
        after = audio(t, 0.048)
        before = audio(t - 0.067, 0.046)
        pk = 20 * np.log10(np.max(abs(after)) + 1e-12)
        print(
            "%7.2f %5d  %5.1f  %+5.1f   %s" % (t, round(t * 24), pk, db(after) - db(before), event)
        )
        if pk < -31:
            raise ValueError(f"Missing {event} at {t}")
    offset = 20 if passengers else 0
    if db(audio(168 + offset, 3.8)) > db(audio(160 + offset, 4)) - 12:
        raise ValueError("Expected at least a 12 dB drop after the fall")
    print(
        f"Verified {len(marks)} cues and {len(signal):,} stereo frames including the quiet section and end fade."
    )


if __name__ == "__main__":
    check(Path(argv[1] if len(argv) > 1 else "long.wav"))

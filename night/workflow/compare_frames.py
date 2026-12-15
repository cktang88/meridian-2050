"""Measure changes between aligned RGB captures. Run with Pillow and NumPy."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def compare(before, after):
    with Image.open(before) as a, Image.open(after) as b:
        if a.size != b.size:
            raise ValueError(f"Different frame sizes {a.size} and {b.size}. Capture at the same resolution.")
        difference = np.abs(np.asarray(a.convert("RGB"), dtype=np.int16) - np.asarray(b.convert("RGB")))
    peak = difference.max(axis=-1)
    print(f"{before} -> {after}")
    print(f"Mean absolute channel difference {difference.mean():.6f} / 255")
    print(f"Maximum channel difference {peak.max()} / 255")
    for threshold in (5, 50):
        print(f"Pixels changing by more than {threshold} in any channel {np.mean(peak > threshold):.6%}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    compare(**vars(parser.parse_args()))

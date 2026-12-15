"""Estimate how much the two views differ after a single projective warp.

Run with opencv-python-headless and numpy. This is an alignment diagnostic.
It does not establish the physical distance between camera centers.
"""

from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
WIDE = ROOT / "C70F395E-4B92-4D35-8DB2-4C39760D8BC9.jpg"
DETAIL = ROOT / "95A7AA77-B852-4217-B7CE-0AF4E7C965E3.jpg"


def matches(a, b):
    matcher = cv2.BFMatcher()
    return {
        m.queryIdx: m.trainIdx for m, n in matcher.knnMatch(a, b, k=2) if m.distance < 0.78 * n.distance
    }


def main():
    sift = cv2.SIFT_create(nfeatures=8000, contrastThreshold=0.014)
    (k1, f1), (k2, f2) = [sift.detectAndCompute(cv2.imread(str(p), 0), None) for p in (WIDE, DETAIL)]
    forward, reverse = matches(f1, f2), matches(f2, f1)
    both = [(i, j) for i, j in forward.items() if reverse.get(j) == i]
    src = np.float32([k1[i].pt for i, j in both])
    dst = np.float32([k2[j].pt for i, j in both])
    h, mask = cv2.findHomography(src, dst, cv2.RANSAC, 4.0, maxIters=8000)
    pred = cv2.perspectiveTransform(src[:, None, :], h).reshape(-1, 2)
    err = np.linalg.norm(dst - pred, axis=1)
    print(f"{mask.sum()} of {len(both)} mutual matches fit a four-pixel threshold.")
    print(f"Median reprojection error over all matches is {np.median(err):.2f} px.")
    for name, x0, y0, x1, y1 in [
        ("lamps", 455, 370, 615, 500),
        ("sedan", 548, 565, 752, 707),
        ("SUV", 820, 514, 1090, 625),
        ("street", 427, 513, 560, 765),
    ]:
        sel = (src[:, 0] > x0) & (src[:, 0] < x1) & (src[:, 1] > y0) & (src[:, 1] < y1)
        print(f"{name:8s}  {sel.sum():3d} matches   {np.median(err[sel]):.2f} px median")


if __name__ == "__main__":
    main()

"""Verify the public source snapshot and repeat the three portrait comparisons."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
PHOTO = HERE.parents[1] / "stars.jpg"
ARCHIVE = HERE / "skills" / "shader-art-coding.zip"
SHADERS = HERE.parent / "shaders"


def check(condition, problem):
    if not condition:
        raise ValueError(problem)


def verify_sources():
    check(sha256(PHOTO.read_bytes()).hexdigest() ==
          "dae1e7e08c447730d9146decc246e2d3aa4deeb1ab58699ee30904af83ef2707", "Photo mismatch")
    check(sha256(ARCHIVE.read_bytes()).hexdigest() ==
          "227dfdb9309ab3213244ba779300d5a378934f7c0ceb98a87736b5e17352a970", "Skill ZIP mismatch")
    with ZipFile(ARCHIVE) as z:
        check(z.comment == b"6b5b79a60355a65126fede68501b22306bfc43be", "Unexpected snapshot")
        check(z.testzip() is None, "Corrupt archive")
        check(z.read("LICENSE").strip() == (SHADERS / "LICENSE.txt").read_bytes().strip(),
              "License mismatch")
        library = (SHADERS / "library.glsl").read_text().split("\n", 2)[2].strip()
        snippets = library.split("\n\n")
        check(len(snippets) == 5, "Unexpected helper count")
        for snippet, module in zip(snippets, ["hash", "hash", "hash", "post", "volume"]):
            source = z.read(f"skills/shader-art-coding/glsl/{module}.glsl").decode()
            check(snippet in source, f"Helper missing from {module}.glsl")
    print("Photo, skill ZIP, license and five GLSL helpers match.")


def compare():
    reference = Image.open(PHOTO).convert("RGB").resize((960, 1440), Image.Resampling.LANCZOS)
    for i, expected in enumerate([3.81222, 3.02090, 3.02082], 1):
        path = HERE / "review" / f"portrait-{i}.png"
        frame = Image.open(path).convert("RGB")
        check(frame.size == reference.size, f"Wrong dimensions for {path.name}")
        difference = np.asarray(frame, dtype=float) - np.asarray(reference, dtype=float)
        error = np.abs(difference).mean()
        print(f"{path.name}   {error:.5f} / 255 mean absolute RGB difference")
        check(abs(error - expected) < .01, f"Unexpected error for {path.name}")


if __name__ == "__main__":
    verify_sources()
    compare()

---
name: night-walk-match
description: Match the Night Walk street to its two reference photos, diagnose perspective errors, and check whether additional scan coverage is needed.
---

# Match the two Night Walk cameras

Run commands from `night/`. Read `workflow/brief.md` for the target, `reference/landmarks.json` for traced pixel coordinates and `calibration.js` for the camera model.

1. Inspect both 1280 × 960 originals in the repository root. Match the curb, foreground pole, roof breaks, sedan silhouette and lamp centers independently. Use the wide photo for the street envelope and the tight photo for local shapes.
2. Keep the coordinate conventions straight. The image origin is top left. The world is in metres with Y up. The two presets share the estimated eye at (1.48, 1.78, 0). The camera uses YXZ Euler order and negative yaw. The vertical fields of view are 50.29° and 23.566°.
3. Build and capture an untouched baseline. Use the setup instructions in `night/README.md`. Install Pillow in the active Python environment for the reference tools.

```sh
npm run build
FILE=1 W=1280 PREFIX=base npm run check -- 1 2
python reference/trace.py frames/base1.png frames/base2.png
python reference/measure.py wide frames/base1.png
python reference/measure.py tight frames/base2.png
```

4. Inspect the two trace PNGs. Cyan follows the object outlines, orange marks the lamp centers. Coherent movement of distant and near landmarks suggests a camera error. A single misaligned trunk or wheel suggests a geometry error. Check the other view before adjusting either.
5. For a capture feasibility study, run `python reference/photo_overlap.py` with NumPy and OpenCV. Compare the residuals on near and distant subjects. A homography fit alone cannot establish a metric camera baseline or reconstruct hidden surfaces.
6. Repeat with `PREFIX=trial` after edits. Check turns, reverse and sidewalk views with the review skill. Keep camera numbers stable during material experiments.

Return the two overlays, the largest residuals in reference pixels, the affected objects and any unresolved ambiguity. Include the viewing angle used to check hidden geometry.

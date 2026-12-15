---
name: mojo68-review
description: Review the MOJO68 rendering against keyboard.jpg, compare iterations, and verify the full board, seated view, offline viewer and exported models. Use for visual QA or an independent review of a keyboard change.
---

# Review the MOJO68

Start with the actual photograph and a fresh WebGL capture. If acting as an independent reviewer, report observations before making edits. Label the view, region and magnitude of each discrepancy. Give priority to changes visible at native size.

## Match the camera

1. Compare `keyboard.jpg` with `frames/keyboard/detail.png`. For a clean baseline without a build, use `keyboard/detail.png`. The [process archive](../../../keyboard/process/) contains earlier side-by-side views.
2. For a new capture run `npm run build:keyboard` and `npm run check:keyboard` from the root. The tests use `?view=detail&clean` at 436 × 707. The other captures cover a rotated close-up, the full board, a desk and a portrait phone. Building clears the previous keyboard outputs. See the [build skill](../mojo68-build/SKILL.md) for setup.
3. Compare the right edge and the top and bottom rails first. Use the rightmost column centers near x = 289 and the five row centers near y = 200, 282, 364, 446 and 528. Fix registration before interpreting a color difference.
4. With Python and Pillow installed, run `python keyboard/process/compare.py keyboard/detail.png frames/keyboard/detail.png`. Inspect any region that regressed. The numbers include ink, shadows and JPEG artifacts. Read the labels and check the silhouettes directly.

## Inspect the image

- Check cap gaps at the base, notches at the corners, the slope of the side walls and the narrow lip around the top dish. Look for overbright white rims and black outlines of uniform thickness.
- Compare the mint caps, three orange caps and spill on the neighboring pale plastic. Sample flat areas away from text and specular reflections when judging albedo.
- Read every visible legend. Check the arrow dots, slash angle, spacing of row numbers and unit widths, and the symbols above the Chinese labels.
- Check the hardware in the top and bottom rails, the side clip and both right fasteners. Follow each white reflection around the corner. Check the partly visible support separately.
- Rotate the model. Inspect occlusion between caps, switch depth and the side silhouette. In Desk, look for hovering objects, intersecting surfaces, seams at the mouse wheel and light leaking through the mat. Verify the phone framing still favors the keyboard.

## Verify the deliverables

Inspect the independent key movement, camera reset, mouse and touch controls. Compare the offline and hosted detail views. For export reviews, validate the GLB and reopen the Blender scene as described in the [process archive](../../../keyboard/process/). Expect lighting to change across renderers.

Return the three highest-impact differences, the evidence for each, suggested adjustments and anything still uncertain. Recheck the same regions after fixes and state any remaining differences. A low mean error alone cannot establish an exact match.

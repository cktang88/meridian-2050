---
name: mojo68-build
description: Reconstruct or revise the MOJO68 keyboard from the reference photo. Use for work on the Three.js geometry, printed legends, camera framing, desk scene, portable GLB, or Blender studio.
---

# Build the MOJO68

Work from the repository root on the branch containing `keyboard/layout.js`. Read the [project brief](../../../keyboard/process/prompts.md) and open [the crop](../../../keyboard.jpg) first. Use the [product photos](../../../keyboard/references/) to resolve missing shapes. Keep the crop's bilingual labels, orange navigation stack and mint Backspace and Enter if the other versions differ.

## Set the scale before changing the materials

1. Treat the 436 × 707 detail view as an orthographic projection. The rear-right switch center is (288.6, 199.7) in photo pixels. Each row advances 82.05 pixels toward the front. The case spans approximately y = 89–611 with its right edge at x = 371.
2. Place switches with `keyboard/layout.js`. Preserve five rows totaling 16 units each, 68 unique key codes and a 19.05 mm physical pitch. Center extra-wide keys over their span. In the scene X runs right, Y runs up and Z runs toward the typist.
3. In `geometry.js` and `caps.js` loft rounded rectangular sections from the skirt to the shoulder. Roll the edges into a shallow dish. Keep the spacebar convex. Preserve each cap's own origin so it can travel independently. Inspect the oblique view before tuning the shader.
4. In `shell.js` and `trim.js` assemble the stacked pan, gaskets, plate, smoked perimeter, clips, fasteners and narrow transverse ribs. Keep ribs within the case silhouette. Treat the partly visible green object as a hypothesis confined to the detail view.
5. Fit the ink to each cap in `print.mjs`. Keep the slashed O, directional dots, chevrons, warning stripes, Chinese characters and row widths legible. If artwork changed, regenerate the atlas with `node keyboard/print.mjs`. Use Liberation Sans and Noto Sans CJK SC for matching glyphs. Inspect the atlas before committing it.

## Light and stage the board

Follow the measured light falloff down each row. Check the rear bevel highlight, shadow at the foot of the skirt, thin glossy reflections on the shell and orange bounce around the navigation keys. Separate eye-dependent highlights from diffuse color. Keep the real geometry visible when orbiting. Use `studio.js` for the full-board shadow and `desk.js` for surface shading, nearby objects and their contact shadows. Frame the board as the subject on both phone and desktop.

## Rebuild and deliver

Run `npm ci` on a fresh checkout using Node 22.12 or newer. Set `CHROMIUM` to a local Chromium executable or install the Playwright browser with `npx playwright install chromium --only-shell`. Run `npm run keyboard` for development. Run the following in order when regenerating all outputs. Building empties `dist/keyboard/`, so keep unique manual work outside that folder.

```sh
npm run build:keyboard
npm run check:keyboard
npm run export:keyboard
blender -b --factory-startup --python-exit-code 1 -P keyboard/studio.py
```

The browser scene uses custom shaders. The GLB uses the same keyboard geometry with portable physical materials. Keep the desk separate from the exported product. Confirm that the Blender file reopens with packed textures and a working camera. See the [review skill](../mojo68-review/SKILL.md) for reproduction checks and the [process notes](../../../keyboard/process/) for asset paths.

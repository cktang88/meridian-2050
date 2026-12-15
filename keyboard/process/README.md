# How the MOJO68 was made

[Original prompts and review briefs](prompts.md) · [Build skill](../../.agents/skills/mojo68-build/SKILL.md) · [Review skill](../../.agents/skills/mojo68-review/SKILL.md) · [Photo references](../references/)

The original build used direct Three.js modeling, a separate visual reviewer, Playwright captures and Blender. The Cloud environment runtime skill covered repository access and tool setup. The two project skills linked above package the modeling and review techniques after the fact. The project did not use a prebuilt 3D skill or an image generator.

To reuse them, open this branch in Codex and invoke `$mojo68-build` or `$mojo68-review`. For a different checkout, copy both directories from [the skills folder](../../.agents/skills/) alongside the keyboard project. The [prompt collection](prompts.md) includes a combined brief and individual review tasks.

## Four review passes

Each sheet shows [keyboard.jpg](../../keyboard.jpg) on the left and the renderer on the right. The first two renders were reduced from double resolution for comparison. The next two were captured at the original size. The final capture uses the production viewer's antialiasing.

| Capture | Main finding | Change in the next version |
| --- | --- | --- |
| [First](pass1.png) | The key spacing was close. The gaps were too bright, the shoulders looked puffy and the green piece was missing. | Adjusted the loft and shading, modeled the partial support and corrected the upper screw slot. |
| [Second](pass2.png) | The arrow faces were closer. The rail hardware looked opaque, and the small unit labels were crowded. | Added a translucent skin, adjusted the print spacing and tuned the spill from the orange keys. |
| [Third](pass3.png) | The front and side ribs stuck out at an angle. The board and monitor stand needed contact shadows. | Recessed the ribs, softened the bright cap edges, shaded the base and refined the seated view. |
| [Fourth](pass4.png) | The board looked grounded. Fine shell reflections, lettering and a small gap in the mouse seam remained visible. | Adjusted the ribs and fastener shading and drew the seam directly on the mouse surface. |
| [Final](final.png) | The exported geometry and printed legends remained intact in Blender. The studio render has some grain. | Kept a close reproduction with visible differences in the type contours and clear case reflections. |

![Original photo on the left and final WebGL capture on the right](final.png)

### Reproduce the measurements

From the repository root, use Python 3 with Pillow. The first command measures the archived sheets. The second compares the released capture and a local rerender after `npm run check:keyboard`.

```sh
python keyboard/process/compare.py
python keyboard/process/compare.py keyboard/detail.png frames/keyboard/detail.png
```

[compare.py](compare.py) calculates the mean absolute difference of the red, green and blue channels in 8-bit sRGB values. It measures all pixels at their original coordinates. Lower values mean closer colors in the measured region. Each region includes everything inside its rectangle, including shadows and lettering.

| Capture | Whole frame | Key area | Top rail | Right rail |
| --- | ---: | ---: | ---: | ---: |
| First | 19.88 | 17.94 | 34.50 | 38.42 |
| Second | 14.31 | 15.89 | 25.16 | 37.61 |
| Third | 12.28 | 15.46 | 20.71 | 25.53 |
| Fourth | 12.21 | 15.40 | 21.58 | 25.63 |
| Final | 12.29 | 15.39 | 23.94 | 24.36 |

The final changes brought the right rail closer and moved the top rail slightly farther away. The reviewer also checked the side view, desk and Blender render. A single overhead score cannot measure those views.

## Source and reproduction guide

The [branch README](../../README.md#run-the-keyboard) gives the build commands. The original environment used Node 24.22.3, Three.js 0.180.0, Playwright 1.56.1 with system Chromium, and Blender 4.3.2. Set `CHROMIUM` to the browser executable when using a system install.

| Task | Source | What to check |
| --- | --- | --- |
| Calibrate the photo | [Layout](../layout.js) and [cameras](../main.js) | Home at (288.6, 199.7), 82.05 pixels per unit and 19.05 mm per switch in the export |
| Shape and shade the keys | [Loft](../geometry.js), [caps](../caps.js) and [ink](../print.mjs) | Each key has a tapered wall, a sculpted top and a separate pivot. The atlas uses Liberation Sans and Noto Sans CJK SC. |
| Assemble the shell | [Case](../shell.js) and [trim](../trim.js) | Clips, slotted hardware, indicator lenses, ribs, silkscreen and a partial support inferred from the crop |
| Stage and operate the viewer | [Shadows](../studio.js), [desk](../desk.js) and [input](../controls.js) | Contact lighting, portrait framing, camera controls and key travel |
| Run the browser checks | [Build](../build.mjs) and [tests](../test.mjs) | The offline check supplies only the HTML document with networking disabled. Captures go in `frames/keyboard/`. |
| Make the portable model | [Export](../export.mjs), [materials](../model.js) and [Cycles setup](../studio.py) | The GLB has physical materials. Blender imports the same 68 keys, packs the textures and uses a four-light studio with a 52 mm lens. |

The product photos are credited in [references](../references/). The work surface uses [Wood Table 001](https://polyhaven.com/a/wood_table_001), a CC0 scan by Dimitrios Savva and Rico Cilliers. The desk scene is an interpretation. The photographs of the keyboard are only used for visual comparison.

### Check a new GLB

After `npm run export:keyboard`, install the Khronos validator in a temporary directory to keep the viewer's dependencies unchanged. The following commands work in a POSIX shell.

```sh
validator_dir=$(mktemp -d)
npm install --prefix "$validator_dir" --no-save gltf-validator@2.0.0-dev.3.10
NODE_PATH="$validator_dir/node_modules" node keyboard/process/validate.cjs
```

[validate.cjs](validate.cjs) accepts an optional GLB path. It checks the validator result, counts the keys and compares every key code to the layout. The published GLB has 68 keycaps, 392 meshes and 23 materials. Validation reported zero errors, zero warnings and one informational note about the 4096 × 1280 atlas.

### Published files

- The [keyboard branch](https://github.com/cktang88/meridian-2050/tree/keyboard) contains the source, comparison images and reference photos.
- The [main gallery](https://github.com/cktang88/meridian-2050#meridian-2050) links to the interactive model.
- The [keyboard directory on gh-pages](https://github.com/cktang88/meridian-2050/tree/gh-pages/keyboard) contains the website, standalone HTML, GLB, packed Blender file and studio PNG. The original publication added that directory and verified the hosted files against the local build.

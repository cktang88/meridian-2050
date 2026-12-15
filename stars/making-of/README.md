# Making Under the Milky Way

[Original prompts](PROMPTS.md) · [Shader skill ZIP](https://raw.githubusercontent.com/cktang88/meridian-2050/stars/stars/making-of/skills/shader-art-coding.zip) · [Three visual reviews](review/README.md) · [Explore the scene](https://cktang88.github.io/meridian-2050/stars/)

This folder documents the [WebGL build at a75cc80](https://github.com/cktang88/meridian-2050/tree/a75cc80a7f617ed580877dd0adf0907d8e62f6e0/stars). It includes the creative prompts, the public skill and shader study, review images, and steps to recreate the offline viewer. The input is [one 2730 × 4096 photograph](../../stars.jpg).

## Skills and source material

| Resource | How it was used |
| --- | --- |
| [Shader Skills snapshot](skills/shader-art-coding.zip) · [Read SKILL.md](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding/SKILL.md) | The complete public `shader-art-coding` skill by gokayfem. The ZIP preserves the skill directory, scripts, library, templates, examples, credits and MIT license. The implementation used its workflow, library index and selected GLSL functions. |
| [Five functions in the viewer](../shaders/library.glsl) | `pcg3d`, `uintToUnit` and `hash22` from `hash.glsl`, `ditherTPDF` from `post.glsl` and `volumeStep` from `volume.glsl`. [License](../shaders/LICENSE.txt) |
| [Nebula Pair](nebula-pair/38_nebula_pair.glsl) · [Credits](nebula-pair/CREDITS.md) · [License](nebula-pair/LICENSE) | A study by Gökay Aydoğan from GLSL Studies. It informed the local light sources and integration of light through dust. |
| [Photographic and technical references](../README.md#sources-and-credits) | NASA, ESO, the National Park Service, GPU Gems and work on novel views from photographs. |
| [Reconstruction skill](skills/reconstruct-star-field/SKILL.md) | A new portable guide distilled from this project. It describes the calibration, shader passes, terrain separation and review process. |

The upstream snapshots use [shader-skills at 6b5b79a](https://github.com/gokayfem/shader-skills/tree/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding) and [glsl-studies at fbd8580](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/animated/38_nebula_pair.glsl). To browse the skill locally, run the following from the repository root.

```sh
python3 -m zipfile -e stars/making-of/skills/shader-art-coding.zip frames/shader-skills
```

The entry point is `frames/shader-skills/skills/shader-art-coding/SKILL.md`. Keep the adjacent folders together when copying the skill to another machine.

## Reproduce the checks

Run these commands on the `stars` branch from the repository root. The first check reads the archived captures and compares the viewer's five helpers to the pinned GLSL sources. The second tests camera movement and framing.

```sh
python3 -m pip install numpy pillow
python3 stars/making-of/verify.py
node --test stars/tools/camera.test.mjs
```

For fresh browser captures and the asset generation commands, follow [Run and verify](../README.md#run-and-verify). The [review log](review/README.md) explains what changed across the three passes. Only the release code is needed to run the viewer. The earlier PNGs preserve the intermediate results.

The reference environment used Python 3.12, NumPy 2.3.5, Pillow 13.0.0, SciPy 1.17.0, OpenCV 4.12.0.88, Playwright 1.62.0, Chromium 156 with SwiftShader and Node 24.22.3. These are the observed versions. For the asset bake, OpenCV was in a separate Python import directory alongside the preinstalled numerical libraries.

## Build the offline viewer

[offline.py](../tools/offline.py) packages the HTML, CSS, JavaScript, shaders, license and GPU assets using only the Python standard library. It writes `dist/Under-the-Milky-Way.html`. Open that file in a WebGL 2 browser. No local server is needed for the packaged version.

```sh
python3 stars/tools/offline.py
```

The opening frame in the offline package matched the [release PNG](review/portrait-3.png) when tested with networking disabled in Chromium at 960 × 1440. Rendering can vary by GPU, browser and viewport.

# Night Walk production workflow

Start with the [original direction](brief.md) and the [copyable prompt library](prompts.md). The library includes the main scene brief, six specialist assignments, and follow-up prompts for the survey, lighting, lens, browser controls, loading and critique.

## What came from the original run

The scene was developed with project-specific instructions, specialist passes, Three.js and TSL code, Python lighting bakes, and Playwright captures. The four repository skills below consolidate that workflow for reuse. They were written after the work. The specialist prompts are reconstructions. The owner's quoted messages are original excerpts. The supplied article and discussion are summarized in the brief.

The cloud runtime guidance used for workspace setup is environment-specific. The portable instructions here work from the repository with Node, Python and Playwright. No cloud session files are required.

## Use the skills

Check out the `night-street` source branch. Open the repository root in a Codex session that supports repository skills. Invoke one by name or open the linked Markdown directly. All scene commands run inside `night/` unless a step specifically calls for the repository root.

| Skill | Example task |
| --- | --- |
| [`$night-walk-match`](../../.agents/skills/night-walk-match/SKILL.md) | Compare both 4:3 reference poses to the current build. Identify which discrepancies come from camera alignment. |
| [`$night-walk-materials`](../../.agents/skills/night-walk-materials/SKILL.md) | Follow the sedan's clearcoat highlight around the rear quarter. Inspect the glazing and compare the opposite side. |
| [`$night-walk-review`](../../.agents/skills/night-walk-review/SKILL.md) | Capture the ten walking stops, test the loader and report visual regressions by camera. |
| [`$night-walk-release`](../../.agents/skills/night-walk-release/SKILL.md) | Build a standalone copy. For an authorized Pages release, preserve the main Meridian site and verify the deployed files. |

## Reproduce a review

1. Follow the [setup and capture instructions](../README.md#render-and-inspect). Keep both source JPEGs in the repository root. Use separate prefixes for baseline and candidate captures.
2. Inspect [the traced measurements](../reference/landmarks.json), [material sources](../reference/materials.md) and [graphics checklist](../reference/graphics.md). Compare the two photo views and at least one viewpoint reached on foot.
3. Rebuild the [indirect lighting](../README.md#rebuild-the-indirect-lighting) when the relevant meshes, material colors or light sources change. Compare new and old frames with the same graphics backend, resolution and camera.
4. Use [the walking route](../route.js), [browser compatibility test](../compat.check.js) and [capture harness](../capture.js) to record evidence. `frames/` is local scratch space.

### Additional tools from the review

The two utilities here are portable versions of checks originally run from local scratch files.

```sh
cd night
npm ci
npx playwright install chromium --only-shell
npm run build
node workflow/loader.check.js
```

[The loader check](loader.check.js) exercises 320, 375, 430 and 844 pixel layouts, reduced motion, the WebGL link and WebGPU validation failure handlers, and preservation of the selected view when retrying. It saves `frames/loader-small.png`. Run `node compat.check.js` with Playwright WebKit installed for the separate full render.

For a still comparison, capture the baseline before editing and the candidate after rebuilding. Install Pillow and NumPy in your Python environment.

```sh
FILE=1 W=1280 PREFIX=base npm run check -- 1 2
# After the edit
npm run build
FILE=1 W=1280 PREFIX=trial npm run check -- 1 2
python workflow/compare_frames.py frames/base1.png frames/trial1.png
python workflow/compare_frames.py frames/base2.png frames/trial2.png
```

[The comparison script](compare_frames.py) reports mean and maximum absolute channel changes and the proportion of pixels where any channel changed by more than 5 or 50 out of 255. These quantify differences between renders. Use `reference/measure.py` and the trace overlays to judge agreement with a photograph.

## Implementation history

Use `git show <revision> -- night` to inspect each pass. The project contains no separate recorded sequence of model invocations.

| Revision | Work |
| --- | --- |
| `8192723` | Procedural street, camera poses and standalone export |
| `19fe0d2` | Photo calibration and geometry, lighting and material revisions |
| `817a3b6` | Traced street lighting, vehicles, homes and ground |
| `383b0c8` and `738de87` | Walking views and high-resolution reference comparisons |
| `dfe8cb5` | Pointer capture and grounded movement |
| `5f4e9b4` | WebKit fallback, light loop and first-frame validation |
| `337bd0d` | UV relief, optics and stationary antialiasing |
| `8822ae7` | Weighted first-frame shader groups and progress labels |

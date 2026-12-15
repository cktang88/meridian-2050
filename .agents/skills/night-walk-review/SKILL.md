---
name: night-walk-review
description: Run Night Walk visual regression, walking, first-frame shader progress, mobile layout, WebKit and Chromium checks. Use for graphics QA or a before and after comparison.
---

# Check the renderer and the walk

Work from `night/`. Use Node 22.12 or later, the locked dependencies and Playwright browsers described in its README. The capture harness and isolated loader test accept `CHROME`. The WebKit check accepts `WEBKIT_EXECUTABLE`. The input, geometry and resolve tests use Playwright's Chromium. Build after the last source change.

```sh
npm test
npm run build
node input.check.js
node geometry.check.js
node resolve.check.js
node workflow/loader.check.js
node compat.check.js
```

The isolated loader test uses injected errors for both retry paths. The WebKit check renders the actual first frame. Verify monotonic progress, distinct group names, the previous label and counter, loader removal and surface samples. Check `frames/loading.png` and `frames/webkit.png`. A Linux WebKit run leaves Apple GPU behavior unverified.

Use unique prefixes for baseline and candidate. Change only the code under review between the two runs.

```sh
FILE=1 PREFIX=trial W=1280 npm run check -- 1 2 3 4 5 6 7 8
FILE=1 GL=1 PREFIX=gl W=1280 npm run check -- 1 2
FILE=1 WALK=1 PREFIX=walk W=768 npm run check
FILE=1 DETAIL=1 PREFIX=detail W=1280 npm run check
```

Record the backend printed at startup. The first command tries WebGPU and can fall back. For matched stills with Pillow and NumPy installed, run `python workflow/compare_frames.py frames/base1.png frames/trial1.png`. Inspect the actual changed regions. A small global error can hide a missing mirror.

Review `reference/graphics.md`. In the ten route frames inspect 30-degree turns, both sides of the sedan, the lamp housings and the sidewalk. On the five detail frames inspect the jamb, pole, apron, tire and asphalt. Check focus and depth boundaries at 50 and 80 mm.

Finally run the interactive build without `?still`. Click once, look without dragging, jump, slide along a parked car, release with Escape and resize. Check antialiasing after stopping. A still capture skips temporal history and adaptive resolution. Report exactly which devices and paths ran, the frame prefix and any failures.

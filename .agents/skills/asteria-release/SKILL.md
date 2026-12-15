---
name: asteria-release
description: Render, assemble, test or verify a release of The Triumph or The Sun Gate. Use for camera pickups, timed captions, storyboard regeneration, stream integrity and download checks.
---

Choose the intended film before rendering. Read `sun-gate/TRIUMPH.md` for The Triumph or the build section in `sun-gate/README.md` for The Sun Gate. Use separate build directories because the films share some reel numbers.

## Render and editorial prompt

Translate screen time to source time first. From `sun-gate/`, set `BUILD` to the absolute path of the desired build. For The Triumph use `python3 -B screening.py map 141.5` and `./triumph.sh plan`. Compare one still before and after each revision. Recompile when headers change. Render every reel affected by the change, including the neighbouring reel when a continuous action crosses a boundary.

For an existing complete Triumph build, a pickup at 02:21.5 uses the following sequence. The render step replaces the selected raw reels. Muxing and board generation update release files in the checkout.

```bash
./triumph.sh compile
./triumph.sh reels 155 161
python3 -B screening.py status
./triumph.sh mux
PICTURE="$BUILD/The-Triumph.mp4" python3 -B triumph_boards.py
python3 -B check_triumph.py
python3 -B check_triumph_browser.py --download
```

The cache tracks raw movie timestamps and captions. A change to C++ source alone does not invalidate a movie. Check the first frame after each join and the last frame of the title. For cover and letterpress work read `sun-gate/briefs/triumph-titles.md`.

## Screening and delivery

Give a fresh reviewer the picture with sound. To make the three screening chapters from a complete build, use `python3 -B screening.py chapters`. Leave reports and story notes out of the initial screening.

Keep source and release media together on the film branch. Preserve the adjacent film and unrelated demos when updating Pages. Compare the deployed files with the release using `python3 -B tools/check_published.py` from `sun-gate/`. Check playback, chapter seeks and the compact fallback separately. Record the commit, verification results and any incomplete checks.

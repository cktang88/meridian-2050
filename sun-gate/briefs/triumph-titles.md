# The Triumph

## Portrait and typography prompt

Photograph the guardian with a 72 mm lens from just below the jaw. Turn far enough to see both shoulders while keeping the sweep of the red crest in silhouette. Reserve the light sky to his left for the lettering. In a portrait crop, let the name fall across the shadows below the armour.

Give Asteria a printer’s mark. Take the sixteen rays from the city’s colours, alternate their lengths and wrap them in twin sprays of gold laurel. Carry that mark between the screening page and the last four seconds of the film.

At the cut to paper, bring the red ink up from the foot of the seal. Open the leaves from the stems to the tips. Set THE in vermilion between hairlines. Print TRIUMPH in dark Cinzel with a trace of red at the edge. Keep the paper grain fixed as a glint travels across the letters. Hold the last frame.

## Review

The first camera test looked straight across the face. A more frontal test hid much of the crest. The final three-quarter portrait keeps both the plume and a clear view of the breastplate. At phone width the seal would compete with the portrait, so only the sun behind the guardian remains on the cover. The film keeps the full seal at every resolution.

Screen the four scene buttons and a direct time link with autoplay blocked. Check inline playback, captions, full screen and replay in both orientations. Remove a stream fragment and confirm the compact film takes over. Cancel a full download, try again and compare the file with the joined segments.

## Reproduction

From the film directory, run `python3 type/triumph.py` with fontTools to regenerate [the outlines](../type/triumph.inc) from the local copy of Cinzel by Natanael Gama, distributed under the [SIL Open Font License](../type/OFL.txt). [The title renderer](../src/triumph_title.hpp) receives elapsed seconds within the final shot. It shares the rasterizer with the earlier film.

To render the cover, point `INCLUDE` at the directory containing the GLM and Embree headers and run the following commands with Embree 4 and ImageMagick available.

```sh
mkdir -p build
g++ -O3 -march=native -std=c++20 -ffast-math -DINDIRECT -I"$INCLUDE" src/triumph_cover.cpp -l:libembree4.so.4 -o build/triumph-cover
build/triumph-cover 2400 | convert ppm:- -quality 92 ../public/sun-gate/triumph/poster.jpg
```

[The player](../../public/sun-gate/triumph/player.js) uses the same local [hls.js light build](../../public/sun-gate/vendor/hls.js-1.7.5/LICENSE) as the first film. The high-quality download joins compressed fragments without decoding them. The compact copy is available separately.

After the film, chapters and captions are in place, run `python3 check_triumph_browser.py --download` with Playwright and an H.264-enabled Chromium. The test expects a 4 min 44 sec stream with chapters at 00:00, 00:56, 01:51 and 03:15.

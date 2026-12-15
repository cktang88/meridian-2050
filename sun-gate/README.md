# The Triumph · 4 min 44 sec

[![Cassius and Doros contend for Asteria’s laurel](../public/sun-gate/triumph/boards/04.jpg)](https://cktang88.github.io/meridian-2050/sun-gate/triumph/)

**[Watch The Triumph](https://cktang88.github.io/meridian-2050/sun-gate/triumph/)** · [Download MP4](https://cktang88.github.io/meridian-2050/sun-gate/triumph/the-triumph.mp4) · [Browse all 100 shots](https://cktang88.github.io/meridian-2050/sun-gate/triumph/boards.html) · [Production notes](TRIUMPH.md) · [Specialist prompts and skills](briefs/README.md)

Two commanders want the honour of defending Asteria. One gets the quay, the other gets the ferryboats. Then the British take the harbour.

# The Sun Gate

**[Watch the director’s cut](https://cktang88.github.io/meridian-2050/sun-gate/) · [Browse the 107 shots](https://cktang88.github.io/meridian-2050/sun-gate/boards.html) · [Download the compact MP4](https://cktang88.github.io/meridian-2050/sun-gate/the-sun-gate.mp4?v=288)**

[![A bronze crested guardian in front of an engraved sun](../public/sun-gate/poster.jpg)](https://cktang88.github.io/meridian-2050/sun-gate/)

British sailors leave their children in the port of Asteria for one night. When they come back, forty-six years have passed on shore.

The city is an imagined Greek and Roman commonwealth in 1805. Its builders have had centuries to add aqueducts, villas, sanctuaries, a circus and a 39-metre bronze colossus to the old waterfront. The expedition still wears the scarlet of 1759. The characters, events and convergence of the two periods are fiction.

## Watching

The 4 min 48 sec film has 6,912 frames at 1600 × 800, 24 fps, with a stereo score and 48 kHz sound. Story text appears in the image. English sound captions are optional. The [transcript](../public/sun-gate/story.html) contains spoilers.

The [screening page](../public/sun-gate/) plays a high-quality HLS stream. On compatible browsers the full-quality download button assembles the same pieces into one MP4 on your device. Allow several hundred megabytes of free memory for that operation. The smaller single-file copy also plays offline. The film is pre-rendered. Playback needs no 3D engine.

## Production book

- [Story revisions and the ending](STORY.md) · [Independent evaluation](JURY.md)
- [Camera, staging and screen direction](CAMERA.md) · [Action studies](ACTION.md) · [Shot timings](edit.txt)
- [Five visual references](../refs/) · [Historical sources](REFERENCES.md) · [Urban design](briefs/capital.md)
- [Movement studies and joint timing](MOTION.md) · [External mesh importer](tools/README.md)
- [Specialist prompts and review notes](briefs/) · [Concept painting](../public/sun-gate/asteria.png)
- [Score, cue sheet and recording credits](sound/README.md)

## The set and cast

The [city model](../public/sun-gate/asteria.glb) has 16 mesh groups and three cameras. The [cast lineup](../public/sun-gate/cast.glb) has seven figures and two cameras. Both are static glTF 2.0 exports in metres. In Blender, import a GLB and choose Material Preview. Increase the viewport clipping distance above 3,000 metres for the valley. Motion, lens effects and printed textures are added by the film renderer.

## How the picture is made

The sea is west of the gate. World Y points up. The British move east, toward increasing X. The [main program](src/film.cpp) assembles a 3D scene for each frame. The [street](src/battle.hpp), [clash](src/struggle.hpp), [turn](src/decision.hpp), [register](src/register.hpp) and [reunion](src/return.hpp) use the same actor and camera coordinates.

The [renderer](src/press.hpp) combines smooth normals, a directional shadow map and [one diffuse bounce](src/bounce.hpp) sampled with Intel Embree. A reflected view of the ship and shore geometry supplies the watercolour reflections. The restricted palette, crosshatching, pitted metal and plate scratches are procedural. A [lens pass](src/lenses.hpp) adds depth-selective focus, stretched highlights, falloff and subtle colour separation. The type is composited after the lens pass.

The characters use original procedural geometry. The walk and jog curves draw on CMU capture measurements. The falls, faces, clothing, hands, camera reactions and crowd blocking are artist-directed approximations. The imported sculpture, fonts, sound samples and player have [separate credits](#credits).

## Rebuild on Linux

The build uses a C++20 compiler, GLM, Embree 4, Bash, Python 3.12, NumPy, SciPy and FFmpeg with libx264 and libass. The build computer had the runtime library libembree4.so.4. Supply headers on the system include path or under `$BUILD/usr/include`. The checked-in lettering and sculpture data are ready to render. The first sound build downloads instrument samples listed in the [sound guide](sound/README.md).

```bash
cd sun-gate
export BUILD="$PWD/build"
export VSCO_CACHE="$BUILD/orchestra"
mkdir -p "$BUILD"
python3 -B sound/director.py "$BUILD/long.wav"
python3 -B sound/passengers.py "$BUILD/long.wav" "$BUILD/passengers.wav"
python3 -B sound/check.py "$BUILD/passengers.wav"
python3 -B type/story.py
JOBS=4 ./render.sh
PICTURE="$BUILD/The-Sun-Gate.mp4" python3 -B storyboard.py
python3 -B check.py
```

Use `./render.sh plan` to see all 77 reel boundaries in edit order. The base action lasts 240 seconds. Six new sequences totalling 48 seconds occupy independent sections above ID 300. [finish.py](finish.py) places those scenes on the film clock, adds the thirteen story lines, muxes sound and creates both editions. Changing the length of a reel requires the matching source and audio changes.

To revise a shot, run `./render.sh compile` followed by `./render.sh reels 195 198` and `./render.sh mux`. The last step reuses the two encodes of every unchanged reel. To inspect a full-resolution still from the register sequence, run `"$BUILD/film" 1600 319.5 > "$BUILD/page.ppm"`. The separate [cover](src/cover.cpp) uses the same compiler flags.

```bash
g++ -std=c++20 -O1 -I"$BUILD/usr/include" src/set.cpp -o "$BUILD/set"
"$BUILD/set" asteria | python3 export.py ../public/sun-gate/asteria.glb
"$BUILD/set" cast | python3 export.py ../public/sun-gate/cast.glb
```

### Browser verification

For a local playback test, install Python Playwright and a Chromium build with H.264 decoding. Run `python3 -B check_browser.py --download` from this folder. Use `--chromium /path/to/chromium` if the binary is outside your search path. It serves the release over a temporary loopback address and tests autoplay restrictions, chapter jumps, captions, full screen, replay, missing segments, download cancellation and byte equality. Leave off `--download` for a lighter run.

## Credits

- Poly Haven's three CC0 sculptures and artist names are listed with the [conversion commands and source links](tools/README.md).
- [Cinzel](type/OFL.txt) and [Libre Baskerville Italic](type/baskerville/OFL.txt) use the SIL Open Font License.
- The local [hls.js build](../public/sun-gate/vendor/hls.js-1.7.5/LICENSE) supplies Media Source Extensions playback.
- The [recording list](sound/README.md) identifies the instrumental performances. The [motion guide](MOTION.md) identifies the capture recordings.
- The original lighting research included [GLSL print studies](https://github.com/gokayfem/glsl-studies/tree/main/print) and [shader material studies](https://github.com/gokayfem/shader-skills). Film excerpts and the original reference images were used for observation only.

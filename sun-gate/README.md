# The Sun Gate

[Watch the short](https://cktang88.github.io/meridian-2050/sun-gate/) · [Open the illustrated storyboard](https://cktang88.github.io/meridian-2050/sun-gate/boards.html) · [Download the film](../public/sun-gate/the-sun-gate.mp4)

A British expedition that disappeared in 1759 returns to the Aegean in 1805. Above the harbour of Asteria, a bronze guardian offers the sun to the sea. Below him, a mother offers a pomegranate to her child.

The story imagines a Greek and Roman commonwealth that has kept building for centuries. A 39-metre colossus, a first-century style forum and an aqueduct share a city with long coats, polished boots and a Napoleonic officer corps. The setting, characters and battle are fictional.

## Production book

- [Camera plan and moving-image studies](CAMERA.md) and [story revisions](STORY.md)
- [Historical reference catalogue](REFERENCES.md) and [urban planning studies](briefs/capital.md)
- [Specialist prompts and critique notes](briefs/) and [harbour concept painting](../public/sun-gate/asteria.png)
- [Original score, cue sheet and recording credits](sound/README.md)

The two supplied paintings informed the materials and the silhouettes. The [print studies](https://github.com/gokayfem/glsl-studies/tree/main/print) and the [patinated brass example](https://github.com/gokayfem/shader-skills/tree/main/skills/shader-art-coding/showcases/examples/example-patinated-brass) informed the treatment of ink and wear. Every animated shot uses procedural 3D geometry and original camera moves. The generated painting is a separate concept study. Cinzel is distributed under the [SIL Open Font License](type/OFL.txt).

## What to open

The [city](../public/sun-gate/asteria.glb) includes 16 mesh groups and three cameras. The [cast](../public/sun-gate/cast.glb) includes a commander, a redcoat and the child. Both are static glTF 2.0 models in metres. Use **File → Import → glTF 2.0** in Blender and choose material preview. For a wide view, set the viewport clipping distance above 3,000 m. The film adds the lighting, movement and print effects at render time.

The 83-second master is 1600 × 800, 24 fps, H.264 and 48 kHz stereo AAC. The site has optional English sound captions. All public assets live under [public/sun-gate](../public/sun-gate/) so the existing Meridian home page can continue to serve its own project.

## How it works

The coordinates are in metres, with Y up. The sea lies west of the gate at X below −45. In the story the British advance towards increasing X and the defenders move in the opposite direction. [The timeline](src/film.cpp) measures time from the harbour shot at screen time 5 seconds. The preceding aerial is at −5 through 0 in the renderer.

- [City](src/city.hpp), [valley](src/capital.hpp), [seascape](src/ocean.hpp), [ships](src/ships.hpp) and [civilian cast](src/extras.hpp)
- [Defenders](src/asteria.hpp), [redcoats](src/britain.hpp), [ensemble blocking](src/battle.hpp) and [final exchange](src/coda.hpp)
- [Visibility and pigment](src/press.hpp), [light transport](src/bounce.hpp), [lens effects](src/lenses.hpp) and [lettering](src/titles.hpp)

The rendering process combines a rasterized primary view, a directional shadow map, one bounce of cosine-weighted diffuse rays traced with Intel Embree, and a filtered indirect-light grid. A second view of the scene supplies reflections on a moving sea. Depth discontinuities, stipple, hatching, weathering and a restricted palette give the image its printed surface. The lens pass adds selective focus, highlight bloom, a gentle barrel curve, edge falloff and small chromatic offsets. Type is drawn last.

## Rebuild on Linux

Use a C++20 compiler compatible with GCC 14, GLM, Embree 4, FFmpeg with libx264, Bash, Python 3.12, NumPy and SciPy. The original build ran on Debian with libembree4.so.4. See the [music instructions](sound/README.md) for the instrument download and version details. From the repository root, run the following.

```bash
cd sun-gate
export BUILD="$PWD/build"
mkdir -p "$BUILD"
VSCO_CACHE="$BUILD/orchestra" python3 -B sound/render.py "$BUILD/extended.wav"
JOBS=4 ./render.sh
python3 -B storyboard.py
python3 -B check.py
```

For a single still, compile with `./render.sh compile` and run `"$BUILD/film" 1600 35.36 > "$BUILD/profile.ppm"`. Set `CLEAN=1` to omit lettering. To rerender selected reels, use `./render.sh reels 22 32` and then `./render.sh mux`. The reel boundaries in [render.sh](render.sh) are screen seconds. Keep the same width and frame rate for all reels.

To export the two models from the same scene definitions, use the following commands in the same directory.

```bash
g++ -std=c++20 -O1 -I"$BUILD/usr/include" src/set.cpp -o "$BUILD/set"
"$BUILD/set" asteria | python3 export.py ../public/sun-gate/asteria.glb
"$BUILD/set" cast | python3 export.py ../public/sun-gate/cast.glb
```

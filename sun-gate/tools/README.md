# Bringing sculpture into Sun Gate

`inkmesh.py` converts a local OBJ, GLB or glTF scene into a C++ header for the film. It can also write a colored GLB to open in Blender or a glTF viewer. The film already includes the three converted statues in [sculptures.hpp](../src/sculptures.hpp). Rendering those statues needs no Python packages or downloads.

## Convert a model

Run from the `sun-gate` directory with Python 3.11 or later. Keep OBJ materials and glTF buffers and textures beside the model in their original relative locations.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r tools/requirements.txt
python tools/inkmesh.py art/portico.glb --name portico --faces 14000 \
    --inks STONE,WHITE,GOLD,BRONZE,WINE --glb-dir build/models \
    -o src/portico.hpp
```

Include the generated header in a shot. The object's bounding box is centered in X and Z. Its lowest point sits at Y = 0 and its top reaches Y = 1. A uniform scale of six gives a six-metre monument.

```cpp
#include "portico.hpp"

void plaza() {
    Scope stand({2, 0, -4}, -.68f, 6.f);
    inkmesh::portico();
}
```

Pass a single ink at draw time, such as `inkmesh::portico(BRONZE)`, to recast the entire object. Use `--up Z` for Z-up files or `--up=-Y` for inverted Y-up scans. The converter applies `--yaw` in degrees after orienting the model. The renderer’s `Scope` uses radians. To put several models into one header, list the input files first, then give matching lists of names and yaw angles.

## What survives conversion

- The converter applies each scene node's transform, including the inverse transpose for normals. It preserves source vertex normals on untouched geometry. A simplified surface inherits a weighted sample of nearby source normals.
- Each primitive gets a proportional share of the triangle budget, with a minimum target of twelve triangles. The actual count can differ from the request. The tool reports the before and after counts.
- UV coordinates select a base-color texel on the source surface. Simplified faces sample a nearby original triangle. Material and vertex colors also contribute where available. The nearest lit swatch in [press.hpp](../src/press.hpp) determines a single ink per triangle. The default excludes self-lit GLOW. Supply `--src` to read another pair of compatible `api.hpp` and `press.hpp` files.
- Colored GLBs bake the resulting palette into linear vertex colors. Film grain, shadows, metallic highlights and the engraving treatment are added by the film renderer. Fine markings smaller than a triangle may disappear. Raise the face budget to preserve details.
- This is a static conversion. Rigging, animation, transparency, normal maps and procedural materials require separate treatment. Use source files you trust and have permission to adapt.

## Sculpture credits and reproduction

All three source models are [Poly Haven CC0 assets](https://polyhaven.com/license), released under the [CC0 1.0 dedication](https://creativecommons.org/publicdomain/zero/1.0/). They are contemporary decorative objects used as monumental sculptures in the fictional city.

| Source and artist | Film function | Source triangles | Film triangles |
| --- | --- | ---: | ---: |
| [Lion Head](https://polyhaven.com/a/lion_head) by Tina | `inkmesh::lion(GOLD)` | 47,214 | 10,500 |
| [Horse Statue 01](https://polyhaven.com/a/horse_statue_01) by Rico Cilliers | `inkmesh::horse(BRONZE)` | 22,388 | 10,499 |
| [Marble Bust 01](https://polyhaven.com/a/marble_bust_01) by Rico Cilliers | `inkmesh::bust(WHITE)` | 17,456 | 10,500 |

The [source manifest](polyhaven.sha256) gives exact file URLs and SHA-256 digests. To reproduce the film header, the next command downloads the glTF files, buffers and 1K maps into a local cache, verifies their hashes, rotates the horse 90 degrees and generates three reliefs facing +Z. Omit `--download` for an offline rebuild from the cache.

```sh
python tools/rebuild_sculptures.py build/polyhaven --download \
    --glb-dir build/models -o build/sculptures.hpp
cmp build/sculptures.hpp src/sculptures.hpp
```

## Verification

Run `python tools/test_inkmesh.py` for offline tests of a textured OBJ, a GLB round trip, custom normals and palettes, nonuniform transforms, multiple scene instances and decimation. The three film sculptures also compiled and rendered together in frontal, three-quarter and side views. A rebuild from the verified source cache matched the checked-in header byte for byte.

A separate local stress test converted the [Minerva of Arezzo](https://threedscans.com/museo-archeologico-nazionale/athena/) from Oliver Laric’s Three D Scans project. The 300–270 BCE bronze's OBJ triangulated to 2,608,341 faces and simplified to 17,999. The scan requires `--up=-Y`. Redistribution terms for this scan were unclear, so the source, converted geometry and renders are excluded from this project.

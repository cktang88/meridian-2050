# Under the Milky Way

[Explore Half Dome](https://cktang88.github.io/meridian-2050/stars/) · [Take the flight](https://cktang88.github.io/meridian-2050/stars/?fly) · [View the photograph](../stars.jpg) · [Skills, prompts and reviews](making-of/README.md)

[![The reconstructed Milky Way over Half Dome](poster.webp)](https://cktang88.github.io/meridian-2050/stars/)

Move the pointer or tap once for controls. **Space** starts or pauses a 54-second flight. Drag to look around, then point at the sky and scroll or pinch to travel. Point at the ground to zoom in on the landscape. Shift-drag to move sideways and see the parallax. Double-tap or press **R** to return home.

| Keyboard | Action |
| --- | --- |
| Arrows | Look around |
| W / S | Approach or back away |
| A / D | Shift the camera sideways |
| H | Hide or restore controls |
| F | Toggle full screen where available |
| ? | Open the controls guide |

A 2∶3 window gives the closest framing to the exposure. Wide screens reveal extra ridges and sky. Use [18 seconds](https://cktang88.github.io/meridian-2050/stars/?frame=18) to start paused near the Lagoon or [31 seconds](https://cktang88.github.io/meridian-2050/stars/?frame=31) to start among the stars.

## Recreate this scene

The [making-of folder](making-of/README.md) includes the [creative prompts](making-of/PROMPTS.md), the complete Shader Skills archive, the Nebula Pair reference, [three rounds of review](making-of/review/README.md) and the [offline build instructions](making-of/README.md#build-the-offline-viewer).

## What is measured

The only photographic input is [stars.jpg at 87c3057](https://github.com/cktang88/meridian-2050/blob/87c3057e5cd6ef1fe89eff422754c8214ad5d5bb/stars.jpg). The opening camera looks down the same rays as the original exposure. The browser loads a star catalog, reconstructed light and density fields, and masked terrain textures. The small still behind the canvas serves as a loading preview.

- [Photometry](tools/bake.py) detects 126,908 candidate light sources, estimates each centroid, flux, color and point spread, then removes the measured light from the diffuse texture. An eight-byte record stores the two unsigned little-endian 1/16-pixel positions followed by width and RGB.
- [Star rendering](shaders/star.vert) projects 528,319 positions in three dimensions, including a synthetic continuation sampled from the brightness distributions at the edges. An elliptical core, outer halo, pixel footprint and faint diffraction preserve the difference between pinpricks and bright stars. The angular tile index in [renderer.js](renderer.js) skips groups outside the view.
- [Gas and dust](shaders/medium.frag) occupy a 256 × 304 × 64 frustum grid. The bake combines turbulent density fields with estimates of absorption from local light deficits. It normalizes emission along each measured ray. The original view can therefore use the integrated light directly. Once the camera enters the sky, the shader marches new rays through the volume and accumulates emission and transmittance. The star shader samples the path only up to the star. [The sky pass](shaders/sky.frag) restores finer filaments and unresolved light.
- [Terrain](tools/granite.py) separates the foreground slab and pines from the valley. [Perspective meshes](shaders/land.vert) give the valley, near slope and treeline different disparities. The lateral ridges use overlapping rock samples, new height profiles and branching trees.
- [Camera](camera.js) uses distinct ground and interstellar distance scales. Translation and field of view both change during the flight. Still frames use up to 64 volume samples per ray. The renderer reduces sampling during movement, drops to a cheaper mode if frames run long, and stops drawing once settled.

Depth cannot be uniquely recovered from one photograph. Stellar distances, gas structure along each ray, hidden slopes and scenery beyond the edges are artistic estimates. The sky has finite bounds. The flight compresses astronomical distances and takes liberties with exposure and parallax. Some light peaks are blends or noise, and some fine detail softens at high magnification.

## Run and verify

Serve this directory with any static HTTP server. The runtime needs WebGL 2, hardware acceleration for fluid flight, and about 14 MB of local assets. It makes no third-party requests. From the repository root run the following.

```sh
python3 -m http.server 3000 --directory stars
```

Open [the local viewer](http://localhost:3000/). The rest of the repository has a separate build. To test the camera and capture Chromium frames with the server running, use a second terminal.

```sh
node --test stars/tools/camera.test.mjs
python3 -m pip install numpy pillow playwright
python3 -m playwright install chromium --only-shell
python3 stars/tools/check.py
```

Set `CHROMIUM` to a system Chromium executable to use one already installed. The browser check saves PNGs under `frames/stars/` and exercises the UI, flight, reset, parallax, resizing and touch zoom. In Chromium with SwiftShader the opening 960 × 1440 frame averaged 3.02 levels of absolute RGB difference out of 255 against the Lanczos-resized original. The comparison measures the portrait view only.

The GPU assets are checked in. To regenerate them from the original, run both scripts from the repository root in a Python environment with NumPy, SciPy and OpenCV.

```sh
python3 -m pip install numpy scipy opencv-python-headless
python3 stars/tools/bake.py
python3 stars/tools/granite.py
```

## Sources and credits

- [Shader Skills](https://github.com/gokayfem/shader-skills/tree/main/skills/shader-art-coding/glsl) by gokayfem supplies the PCG hash, dithering and analytic volume integration helpers in [library.glsl](shaders/library.glsl), reproduced under the [MIT license](shaders/LICENSE.txt). [GLSL Studies, Nebula Pair](https://github.com/gokayfem/glsl-studies/blob/main/volumes/animated/38_nebula_pair.glsl) informed the treatment of local emission and the path to an embedded star.
- [GPU Gems, Volume Rendering Techniques](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-39-volume-rendering-techniques) describes emission, absorption and compositing along view rays.
- [Shih et al., 3D Photography Using Context-Aware Layered Depth Inpainting](https://shihmengli.github.io/3D-Photo-Inpainting/) and [Zhou et al., Stereo Magnification](https://people.eecs.berkeley.edu/~tinghuiz/projects/mpi/) informed the terrain separation and occlusion margins. This scene uses hand-authored depth and material extension.
- ESO's [Milky Way panorama](https://www.eso.org/public/images/eso0932a/) and [VISTA mosaic](https://www.eso.org/public/images/eso1242a/) informed the distinction between the rich central bulge, dust lanes and quieter lateral fields.
- NASA Hubble's [Lagoon](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-8/), [Trifid](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-20/), [Omega](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-17/) and [Eagle](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-16/) entries informed the approximate depth ordering of the pink emission regions. The [Sagittarius Star Cloud](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-24/) provides context for the dense star fields.
- The National Park Service describes the [view of Half Dome from Olmsted Point](https://www.nps.gov/places/000/olmsted-point.htm). It is a reference for the terrain. The precise camera site is unverified.

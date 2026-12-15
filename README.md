# MOJO68 Plastic

[**Explore the keyboard**](https://cktang88.github.io/meridian-2050/keyboard/?view=full) · [Sit at the desk](https://cktang88.github.io/meridian-2050/keyboard/?view=desk) · [Match the photo](https://cktang88.github.io/meridian-2050/keyboard/?view=detail)

[![The full 68-key keyboard with smoke-green case, cream and mint caps, and orange controls](keyboard/full.jpg)](https://cktang88.github.io/meridian-2050/keyboard/)

Drag to rotate, scroll or pinch to zoom, and right-drag or drag with two fingers to pan. Click a key or type to press it. Select a view again to reset its camera. Press **Shift + H** to hide or show the controls.

[Download the GLB](https://cktang88.github.io/meridian-2050/keyboard/MOJO68.glb) · [Blender scene](https://cktang88.github.io/meridian-2050/keyboard/MOJO68.blend) · [Offline viewer](https://github.com/cktang88/meridian-2050/raw/refs/heads/gh-pages/keyboard/MOJO68.html) · [Studio render](https://cktang88.github.io/meridian-2050/keyboard/studio.png)

## Photo comparison

[Prompts](keyboard/process/prompts.md) · [Build and review skills](.agents/skills/) · [Four review passes and validation tools](keyboard/process/)

| [Original](keyboard.jpg) | [WebGL at 436 × 707](https://cktang88.github.io/meridian-2050/keyboard/?view=detail&clean) |
| --- | --- |
| ![The supplied photograph](keyboard.jpg) | ![Rendered detail of the right edge](keyboard/detail.png) |

The detail camera uses the original photo's switch centers and 82.05-pixel pitch. A wider window reveals more of the board to the left. [Additional product photos](keyboard/references/) guide the layout outside the crop. The green object at the lower left is modeled as a palm support for this view. The desk setting is an interpretation.

The browser draws all 68 keycaps as separate meshes with tapered skirts, rounded shoulders and sculpted tops. A transparent print atlas holds the Latin and Chinese legends. The studio shaders approximate the soft reflections in the smoked shell, light between the switches and orange spill onto neighboring keys. Expect subtle differences in the reflections and type contours relative to the photograph.

[![The keyboard on a felt mat with a mouse and coffee](keyboard/desk.jpg)](https://cktang88.github.io/meridian-2050/keyboard/?view=desk)

## Run the keyboard

Use Node 22.12 or later and a browser with WebGL 2.

```sh
npm ci
npm run keyboard
```

To build the browser viewer, run its checks, and produce the editable models, run these commands from the repository root.

```sh
npm run build:keyboard
npx playwright install chromium --only-shell
npm run check:keyboard
npm run export:keyboard
blender -b --factory-startup -P keyboard/studio.py
```

Set `CHROMIUM` to use an existing Chromium executable. The browser tests exercise the three camera views, key travel, rotation and the self-contained viewer. Captures go to `frames/keyboard/`. The build writes a static website and standalone `MOJO68.html` to `dist/keyboard/`. Build first because this step empties that directory.

The GLB uses a 19.05 mm key pitch, one pivot per key and standard glTF physical materials. It includes the keyboard alone. Lighting depends on the viewer. The optional Blender 4.3 step imports the GLB, adds a Cycles studio, saves a packed `MOJO68.blend` and renders a still. The checks and model export use the committed atlas. To change the legends, edit [print.mjs](keyboard/print.mjs) and run `node keyboard/print.mjs` with Liberation Sans and Noto Sans CJK SC installed.

The tabletop uses [Wood Table 001](https://polyhaven.com/a/wood_table_001) by Dimitrios Savva and Rico Cilliers via Poly Haven (CC0). Product design and additional reference photos by [MelGeek](keyboard/references/). This is an independent reconstruction.

---

# Meridian 2050

| [Explore Relay Plaza](https://cktang88.github.io/meridian-2050/) | [Play Night Walk](https://cktang88.github.io/meridian-2050/night-street/) | [Watch The Sun Gate](https://cktang88.github.io/meridian-2050/sun-gate/) |
|:---:|:---:|:---:|
| [![Neon signs and a blue projection above a rain-soaked plaza](studies/demos/relay-plaza.jpg)](https://cktang88.github.io/meridian-2050/) | [![A parked car under the streetlights on a suburban road](studies/demos/night-walk.jpg)](https://cktang88.github.io/meridian-2050/night-street/) | [![Asteria’s classical waterfront, temples and amphitheatre](studies/demos/sun-gate.jpg)](https://cktang88.github.io/meridian-2050/sun-gate/) |
| [Guided walk](https://cktang88.github.io/meridian-2050/?walk) · [Build](https://github.com/cktang88/meridian-2050/tree/site-build) | [Photo comparison](https://cktang88.github.io/meridian-2050/night-street/Compare.html) · [Source](https://github.com/cktang88/meridian-2050/tree/night-street) | [Storyboard](https://cktang88.github.io/meridian-2050/sun-gate/boards.html) · [Source](https://github.com/cktang88/meridian-2050/tree/sun-gate/sun-gate) |

## Relay Plaza

A rainy transit concourse rendered in Three.js with TSL. The first booth has become a soup counter for the night shift. Couriers park beside the old freight markings and collect packages across the plaza. Look up for the cable freight line above the commuter train.

[Open the plaza](https://cktang88.github.io/meridian-2050/) · [Download the complete build](https://github.com/cktang88/meridian-2050/archive/refs/heads/site-build.zip)

![Relay Plaza](./public/plaza.jpg)

## Explore

[Take the 33-second walk](https://cktang88.github.io/meridian-2050/?walk) or press **G** to start and stop it. The walk takes you past Third Shift and Signal Court to North Loop. Use `?walk&frame=8` for a still on the same path.

Use **WASD** to walk relative to the camera. Hold **Shift** to move faster. Click the street once to capture the pointer, then move the mouse to look freely. **Esc** releases the mouse in place. Right-click the ground to route to it, scroll to zoom, or press **R** to return to the current viewpoint. On touchscreens use the left thumbstick to move, swipe the view to turn and tap the ground to walk there.

Movement works throughout the open concourse, including behind the projection base and along the shopfronts. Counters, service rooms and traffic lanes are outside the playable area. The arrow keys switch between Relay Plaza, North Loop, Signal Court and Third Shift. Press **1**, **2** or **3** to switch layers. Select **Civic AI** at Relay Plaza in the augmented view to choose a direct or covered route. **H** hides the interface and **Escape** restores it. Audio starts muted. The camera has slight barrel distortion and handheld drift. The system setting for reduced motion disables the drift.

Use **C** to cycle through 24, 28, 35, 50, 80 and 100 mm and back to wide. Use **[** and **]** to open and close the aperture from ƒ/4.5 to ƒ/2. The centre of the frame drives focus.

The loader reports weighted stages of startup, including progress on the twelve actors. The final frame can take time to compile on a new GPU. The percentage describes the stages completed.

## Develop

Use Node 22.12 or newer. Run `npm ci` and `npm run dev`. Run `npm run build` for the static web app, then `npm run preview` for a local production preview. Serve the contents of `dist/` over HTTPS. The scene automatically selects WebGPU or WebGL 2. Use `?webgl` to force WebGL or `?gpu` to try WebGPU on a fallback adapter.

Run `npm run offline` to also generate `dist/Meridian-2050.html`. Open that file directly in Chromium to run the scene without a server or network connection. The build on the `site-build` branch includes this file, the website and seven test frames. The published snapshot is on `gh-pages`.

For repeatable screenshots, install Chromium with `npx playwright install chromium --only-shell`, build, and run `npm run check`. This saves seven JPEGs in `frames/`. Use `npm run check -- --4k` for native 3840 × 2160 frames. Append `--single` to render the opening view only. Use `npm run check -- --gpu` to exercise WebGPU via SwiftShader and save captures in `frames/gpu/`. Add `--walk` to sample the camera path instead of the fixed views. A recent GPU is recommended for playback. In a browser, `?frame=3.236` stops the animation clock. In that mode, `await window.renderAt(seconds, cameraIndex, layerIndex)` evaluates another frame. Indices start at zero.

## Repeat the photographic review

[Shop comparisons](https://cktang88.github.io/meridian-2050/review/shops/) · [Portrait comparisons](https://cktang88.github.io/meridian-2050/review/people/) · [Earlier city study](https://cktang88.github.io/meridian-2050/review/) · [First comparison](studies/first.jpg) · [Revised comparison](studies/revised.jpg) · [Method and sources](PRODUCTION.md)

The **left column** is rendered by the engine. The **right column** is a generated visual target. The page uses only the real-time scene. For a fresh comparison, install Chromium as above and run the following.

```sh
npm run review -- inspection --target studies/target.png
npm run review -- shops --angles tools/shops.json --target studies/shops/target.png
npm run review -- people --angles tools/portraits.json --target studies/people/target.png
```

Open `frames/review/inspection/index.html` to drag between each engine frame and its target. The folder also contains a side-by-side JPEG and exposure measurements. Each run gets a new folder. Choose a different name for the next pass. Change the four shots in [angles.json](tools/angles.json) to inspect another scene or neighborhood. Use `--gpu` to check the WebGPU path. The [review tool](tools/review.mjs) also supports an explicit `--generate` option for a new image edit. This sends the four-view sheet and prompt to the OpenAI API, requires a server-side `OPENAI_API_KEY` and incurs API usage. No key is needed to view the site, run local comparisons, or publish.

Run `node --test tools/navigation.test.mjs` for movement and collisions and `node tools/controls.mjs` for browser input.

## How the scene works

[Visual references and light bake instructions](PRODUCTION.md) describe the scene revisions and the limits of the lighting simulation.


- [Optics](src/optics.js) combines a ray-traced light volume, depth-aware fog, ground truth ambient occlusion, planar reflections, capillary rings, wet paving and lens effects.
- [Lens](src/lens.js) samples a head scan into 156,000 points. It animates the projection and virtual height field and predicts pedestrian crossings along a 21 m route segment.
- [Crowd](src/crowd.js) fits skeletal clips to twelve different clothed adults, solves two-bone poses for umbrella carriers and the cook, and reuses posed geometry with sampled clothing colors for train and apartment occupants.
- [Rooms](src/windows.js), [planting](src/growth.js) and [rail cars](src/rail.js) provide depth near the camera. Distant towers use ray intersections with room boundaries.
- [City](src/city.js), [station](src/station.js) and [building utilities](src/build.js) generate the towers, signage, call booths and elevated transit line.
- [Kitchen](src/kitchen.js), [shops](src/arcade.js), [vending](src/stalls.js), [market](src/market.js) and [street details](src/patina.js) add the kitchen, pickup lockers, utility retrofits, weathering and bicycles.
- [Traffic](src/mobility.js) and [upper decks](src/district.js) add the taxi lanes, the freight ramp and the sun rental display.
- [Interface](src/interface.js) controls the cameras and synthesizes audio. The train's track coordinate and camera position determine stereo pan, falloff and Doppler shift.

Navigation is a local simulation. The schedules and weather are fictional. The reality layers run on screen without a headset or external AI service.

## Graphics checks

The [graphics checklist](GRAPHICS.md) covers material channels, lighting, motion and known limitations. Run `node --test tools/*.test.mjs` to check movement, maps and geometry interpolation. Run `node tools/audit.mjs` to count generated environment meshes and verify their attributes, `node tools/controls.mjs` for browser input and `node tools/loading.mjs` after building to test a lighting download failure. The browser checks use Playwright Chromium.

## Research and credits

The GLSL in [Seoul Line 2](https://github.com/freeboxwork/seoul-line-2/tree/source/drive/glsl) informed the material variation. [Ashes of Heaven](https://github.com/rsael/siege) and [Hologram Particles](https://github.com/cortiz2894/hologram-particles) were references for atmosphere, HDR and particles. The rigging approach draws on [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), [MoveBox](https://github.com/microsoft/MoveBox-for-Microsoft-Rocketbox) and [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs/blob/main/docs/phase3.md).

See [asset notices](NOTICE.md) for credits, source links and license terms.

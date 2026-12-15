# Meridian 2050

A rainy transit concourse rendered in Three.js with TSL. The street, the personal navigation layer and the virtual installation occupy the same space.

[Open the plaza](https://cktang88.github.io/meridian-2050/) · [Download the complete build](https://github.com/cktang88/meridian-2050/archive/refs/heads/site-build.zip)

![Relay Plaza](./public/plaza.jpg)

## Explore

Drag to look around, scroll to zoom, and double-click to reset. The arrow keys switch between Relay Plaza, North Loop and Signal Court. Press **1**, **2** or **3** to switch layers. Select **Civic AI** at Relay Plaza in the augmented view to choose a direct or covered route. **H** hides the interface and **Escape** restores it. Audio starts muted.

## Develop

Use Node 22.12 or newer. Run `npm ci` and `npm run dev`. Run `npm run build` for the static web app, then `npm run preview` for a local production preview. Serve the contents of `dist/` over HTTPS. The scene automatically selects WebGPU or WebGL 2. Use `?webgl` to force WebGL or `?gpu` to try WebGPU on a fallback adapter.

Run `npm run offline` to also generate `dist/Meridian-2050.html`. Open that file directly in Chromium to run the scene without a server or network connection. The build on the `site-build` branch includes this file, the website and six test frames. The published snapshot is on `gh-pages`.

For repeatable screenshots, install Chromium with `npx playwright install chromium --only-shell`, build, and run `npm run check`. This saves six JPEGs in `frames/`. Use `npm run check -- --4k` for native 3840 × 2160 frames. A recent GPU is recommended. In a browser, `?frame=3.236` stops the animation clock. In that mode, `await window.renderAt(seconds, cameraIndex, layerIndex)` evaluates another frame. Indices start at zero.

## How the scene works

- [Optics](src/optics.js) includes height-dependent haze, planar reflections, capillary rings, wet paving, bloom, grain and vignette.
- [Lens](src/lens.js) samples a head scan into 156,000 points. It animates the projection and virtual height field and predicts pedestrian crossings along a 21 m route segment.
- [Crowd](src/crowd.js) fits skeletal clips to nine different clothed adults, solves two-bone arm poses for umbrella carriers and projects dressed meshes for the train windows.
- [City](src/city.js), [station](src/station.js) and [building utilities](src/build.js) generate the towers, signage, call booths and elevated transit line.
- [Interface](src/interface.js) controls the cameras and synthesizes audio. The train's track coordinate and camera position determine stereo pan, falloff and Doppler shift.

Navigation is a local simulation. The schedules and weather are fictional. The reality layers run on screen without a headset or external AI service.

## Research and credits

The GLSL in [Seoul Line 2](https://github.com/freeboxwork/seoul-line-2/tree/source/drive/glsl) informed the material variation. [Ashes of Heaven](https://github.com/rsael/siege) and [Hologram Particles](https://github.com/cortiz2894/hologram-particles) were references for atmosphere, HDR and particles. The rigging approach draws on [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), [MoveBox](https://github.com/microsoft/MoveBox-for-Microsoft-Rocketbox) and [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs/blob/main/docs/phase3.md).

See [asset notices](NOTICE.md) for credits, source links and license terms.

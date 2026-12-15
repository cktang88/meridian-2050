# Night Walk

A first-person reconstruction of the two night street photographs. The camera starts on the road behind the silver sedan. There is no photographic backdrop. The cars, homes, street furniture, trees, pavement and lighting are generated locally. Both original JPEGs in the parent directory are required during the build and are embedded in the standalone files.

[Skills, prompts and production workflow](workflow/README.md) · [Graphics checklist](reference/graphics.md) · [Comparison slider](reference/compare.html) · [Ten walking views](review/walk.jpg) · [Wide render](review/wide.jpg) · [Tight render](review/tight.jpg) · [Material study and sources](reference/materials.md)

## Explore

[Walk the street on GitHub Pages](https://cktang88.github.io/meridian-2050/night-street/) · [Compare the photos](https://cktang88.github.io/meridian-2050/night-street/Compare.html)

[50 mm view](https://cktang88.github.io/meridian-2050/night-street/?view=7) · [80 mm view](https://cktang88.github.io/meridian-2050/night-street/?view=8)

Click once inside the scene to capture the pointer. Move the mouse freely to look around. Press Escape to release it.

Use a current hardware-accelerated desktop browser. For local development with Node 22.12 or later, run the following commands from this directory.

```sh
npm ci
npm run dev
```

Visit http://localhost:3000/. To make a self-contained copy, run `npm run build` and open `dist/Night-Walk.html` in a browser. Open `dist/Compare.html` to slide between each original photograph and the corresponding still from the renderer. The build also creates a static site in `dist`. No remote models, images, fonts or audio are required.

| Input | Action |
| --- | --- |
| Mouse or arrow keys | Look around |
| Click, Esc | Capture or release the pointer |
| W A S D | Walk |
| Shift, C | Sprint or crouch while held |
| Space | Jump |
| Wheel | Change the focal length |
| 1, 2 | Return to the wide and tight photo views |
| 3–6 | Visit the driveway, reverse angle, distant lamps and opposite side |
| 7, 8 | Frame the parked sedan with 50 mm or 80 mm optics |
| M | Toggle synthesized wind and positional electrical hum |
| F | Toggle fullscreen |
| Touch | Drag on the left to move and on the right to look |

The two framing presets are calibrated for a 4:3 viewport. Other shapes retain vertical framing. The exterior walk area runs 112 metres along the block. Buildings are closed, and parked vehicles are stationary. Trees and extra buildings beyond the walking boundary complete distant sightlines.

## Render and inspect

Use `?view=8&focus=5&fstop=2` to set a fixed five-metre focus distance and f/2. Adjust `focus` in metres or omit it to follow the depth of the subject near the center. The wheel changes focal length without moving the camera.

Safari, iOS and software fallback adapters default to WebGL 2 in walk mode. Other browsers try hardware WebGPU first. Use `?gl` to request WebGL 2 or `?gpu` to try WebGPU on Safari. On both paths a single TSL loop evaluates the unshadowed point lights. This keeps the material shaders smaller and retains the shadowed streetlights, paint, glass and pavement detail.

The loading bar advances when setup stages finish. The percentage represents weighted stages and can pause during shader compilation. It reaches 100% after the GPU finishes the first frame. If WebGPU validation or WebGL shader linking fails on that frame, the loading screen offers the other renderer when available.

TSL shades the sky and pavement, then combines a normal and material pass with screen-space reflections, ground-truth ambient occlusion, bloom, ACES tone mapping, FXAA and fine grain. Nearby lights use cached shadow maps. Screen-space rays are limited to visible surfaces. Two local HDR environment maps supply off-screen reflections for the silver sedan and white SUV. Other surfaces use a lower-cost shared sky and horizon. Street and porch lights are prioritized around the camera to limit shader cost. Lighting can change at the edge of a light's range. Interactive resolution adapts to frame time.

The terrain, vehicle and planting modules use metre-scale coordinates. Positive Y is up. The primary camera faces approximately down negative Z. `reference/landmarks.json` stores hand-traced positions in the two 1280 × 960 reference frames, with the origin at top left. Dimensions, occluded surfaces, distances and the street beyond the photographed area are estimated.

The two reference images also supply material detail. At startup, `survey.js` removes broad lighting gradients from the visible road and near driveway and extracts grain from the face of the timber pole. The road shader samples the residual by projecting world positions into the calibrated wide camera. This keeps the aggregate fixed underfoot as you move. A generated height field adds smaller stones, pits and changes in roughness across the whole road. Both views contribute to the cloud density map, which moves with the wind and blends into procedural clouds beyond the photographed sky.

Run the movement and projection tests and capture the production build with Playwright.

```sh
npm test
npm run build
npx playwright install chromium --only-shell
node input.check.js
node geometry.check.js
node resolve.check.js
npx playwright install webkit
node compat.check.js
FILE=1 W=1280 npm run check -- 1 2 3 4 5 6 7 8
FILE=1 DETAIL=1 W=1280 npm run check
FILE=1 WALK=1 W=768 PREFIX=walk npm run check
FILE=1 GL=1 W=3840 npm run check -- 1
FILE=1 GL=1 W=2560 npm run check -- 2
```

The DETAIL route captures the garage jamb, utility pole, concrete apron, rear wheel and road from fixed positions at close range.

The WebKit check opens the standalone file, records loading progress, saves `frames/loading.png` and `frames/webkit.png`, and measures the SUV doors, sedan roof, trunk, rear window, hedge and road. Set `URL` to check a served build. Linux WebKit uses a different graphics driver from Apple Safari.

The ten walking views document the geometry inspection before the final double-sided shadow adjustment and lighting rebake. The WALK route in `route.js` turns thirty degrees each way, walks around the sedan and approaches the garage. It steps the regular movement and collision handlers at 60 Hz. Camera orientation is set independently at each stop. The commands use POSIX environment variable syntax. Still mode fixes the cloud clock and disables adaptive pixel scaling. The renderer writes PNGs in `frames/`. The software adapter may take several minutes per high-resolution frame. Set `CHROME` to use an existing Chromium executable. Without `FILE=1`, start the development server first.

To draw the traced edges and lamp centers over the two generated frames, install Pillow and run `python reference/trace.py frames/1.png frames/2.png`. This adds separate *.trace.png files. Cyan marks outlines and orange circles locate lights.

To check exposure and texture after changing materials, run `python reference/measure.py wide frames/1.png` or `python reference/measure.py tight frames/2.png`. The report compares average sRGB values and the root mean square of luminance differences between adjacent rows at the resolution of the references. These measurements help locate areas with too much contrast or lost texture. Use the slider to judge shape, perspective and the direction of light.

## Rebuild the indirect lighting

The five textures in `bake/` are generated from the street meshes. They are included in the build and can be regenerated after geometry or lighting changes. From this directory with Playwright Chromium installed, use Python 3.12 and run

```sh
python -m venv frames/bake-env
frames/bake-env/bin/python -m pip install -r bake/requirements.txt
node bake/export.js
frames/bake-env/bin/python bake/radiance.py --check
frames/bake-env/bin/python bake/radiance.py
npm run build
```

The exporter opens a local Vite server on loopback and saves the indexed triangles, average material colors, vertex colors, lights and vehicle centers in `frames/street.bin`. The optional `--check` command checks the exported triangles and the two foreground vehicle bounds. It tests the tire contact patches and traces a grid of light rays through the sedan footprint to catch gaps in the body shell. The Python bake uses Embree to exclude each probe's own vehicle, trace four subpixel samples per direction, test visibility to the lights and sample one diffuse bounce. It writes logarithmic radiance to two 512 × 256 textures. The runtime converts these back to linear HDR before the Three.js roughness prefilter. A separate 10 cm grid covers 32 × 115.2 metres. Twelve hemisphere samples per cell estimate contact shading and diffuse light returned from the surrounding surfaces.

The volume in `bake/irradiance.png` covers 35 × 7 × 115 metres. It stores bounced light in six directions at each of 144,256 locations. A 64-ray spherical sequence samples incoming light at each location. The runtime decodes the square-root encoding and interpolates according to the visible surface normal. The separate `bake/visibility.png` stores the first blocking distance for 256 × 256 directions at each of eight streetlights. The live shader marches the view ray up to the first surface and evaluates scattering at six angular samples per nearby streetlight, increased to ten in still mode.

These are static estimates. The reflection center stays fixed on each car and the indirect light uses averaged materials. The moving camera changes the reflection angle. Ground shading, highlights, occlusion, lamp glare and screen-space reflections also respond as you walk.

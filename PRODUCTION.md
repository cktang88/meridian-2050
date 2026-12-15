# Night shift

## Looking at the street

The early plaza had one bright figure, one horizontal train and one unbroken band of apartment windows. Most moving people were over twenty metres from the lens. The taxi lane, the counter and the path past the camera now run at different depths and speeds.

These were visual references. No frame, sound or texture from them is in the scene.

- [DNEG](https://www.dneg.com/show/blade-runner-2049/) and [Framestore](https://www.framestore.com/work/blade-runner-2049) show how haze separates a human silhouette from much larger architecture. The freight ramp, a moving train and the sun rental display occupy three depths above Relay Plaza.
- [CD Projekt Red](https://www.cyberpunk.net/us/en/cyberpunk-2077), the [4K gallery](https://store.steampowered.com/app/1091500/Cyberpunk_2077/) and [short game clips](https://www.gog.com/en/game/cyberpunk_2077) show service structures, unexpected silhouettes and light pooling at street level. The old booth's service pipes and the improvised loading area are visible from Third Shift.
- Compare the camera-height umbrellas in [Pedestrian walk in Tokyo](https://mixkit.co/free-stock-video/pedestrian-walk-in-tokyo-4231/) with a [quieter side street](https://mixkit.co/free-stock-video/quiet-tokyo-street-at-night-4451/). The moving group passes within a few metres of the lens while smaller groups stay with the counter and parcel lockers.
- [Hong Kong taxis](https://mixkit.co/free-stock-video/taxi-lane-in-the-city-27845/), [traffic](https://mixkit.co/free-stock-video/hong-kong-night-traffic-in-fast-motion-30993/) and [tower lights](https://mixkit.co/free-stock-video/futuristic-buildings-flashing-in-the-night-31029/) informed the different speeds, brightness and spacing of moving lights.
- [Mong Kok](https://en.wikipedia.org/wiki/Mong_Kok), [Minami](https://www.japan-guide.com/e/e4001.html) and [Tokyo after dark](https://www.japan-guide.com/e/e3060.html) show how the shops above the ground floor address people in the street.
- Epic's [City Sample](https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration) and [Lumen overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine) are useful references for crowd density and indirect lighting.

## Reproducing the lighting

The checked-in volume is ready to use. After changing permanent geometry, run `npm run bake` on Linux with g++, OpenMP and Playwright Chromium installed. Set `CHROME_BIN` to use another Chromium executable. Then rebuild.

1. The baker imports the same procedural buildings, stalls, viaduct and street furniture as the renderer. It extracts oriented boxes and opaque sign planes. Panel emission is estimated from average paint colour. Curved detail and moving objects are omitted.
2. A C++ bounding volume hierarchy accelerates surface intersections. Each of the 72 × 32 × 96 probes integrates 192 directions distributed across a sphere. Hits add emitted light and one cosine-weighted diffuse bounce. The alpha channel holds short-range visibility.
3. In the browser the GPU interpolates the compressed volume at a normal-biased position. The result tints the architecture, clothing and ground. A separate post pass gathers ten samples between the lens and the closest surface to light the mist.
4. Ground truth ambient occlusion estimates additional contact shading from depth. A reflected camera supplies wet paving highlights. Dynamic emissive materials, headlight pools, mist and wet reflections run against the same clock as the traffic.

The volume is low-frequency, static and local to the concourse. Emission values are art-directed. Moving people and vehicles do not inject light into the bake. Their contact shading depends on what the camera can see. The real-time renderer uses rasterization.

## Calibrating a view

The [Sony α7 II](https://en.wikipedia.org/wiki/Sony_%CE%B17_II) uses a 35.8 × 23.9 mm sensor. The review camera holds the gate height at 23.9 mm and calculates vertical field of view as twice the arctangent of half that height divided by focal length. A wider canvas extends the horizontal gate. This makes the 18.4 mm review shot agree with the 66° walkthrough. The 32.8 mm view isolates the carriage. The terminal view looks back toward the starting point. The post process adds mild barrel distortion. The focal lengths describe the projection before this pass.

The comparison uses the [difference between a camera and human vision](https://www.cambridgeincolour.com/tutorials/cameras-vs-human-eye.htm), [night exposure](https://www.cambridgeincolour.com/tutorials/night-photography.htm), [noise characteristics](https://www.cambridgeincolour.com/tutorials/image-noise-2.htm) and [CIE mesopic vision guidance](https://cie.co.at/publications/recommended-system-mesopic-photometry-based-visual-performance) as qualitative references. Grain has a signal-dependent term and a weak constant floor. Very dark colors lose some saturation. ISO, shutter and aperture in the art brief describe the target photograph. This renderer does not simulate a specific sensor response or the human retina.

## What changed after comparing the views

- In [The Transparent City](https://photomichaelwolf.com/transparent-city/) and [night office](https://www.pexels.com/search/office%20windows%20night/) and [residential windows](https://www.pexels.com/search/apartment%20windows%20night/), neighboring rooms share some lighting decisions. Near buildings have geometric partitions, kitchen units, blinds, plants, ducts, workers and fixtures. A separate reflective layer approximates the opposing facade. The distant glass shader intersects the viewing ray with the ceiling, sides and back of each room following [Joost van Dongen's interior mapping technique](https://www.proun-game.com/Oogst3D/CODING/InteriorMapping/InteriorMapping.pdf).
- [E235 trains](https://en.wikipedia.org/wiki/E235_series), [Tokyo trains](https://www.pexels.com/search/tokyo%20train/) and [interior photographs](https://www.pexels.com/search/train%20interior/) informed the rail profile, lights, straps, window seals and roof equipment. Looking up exposed too much ceiling. Lowering the window sills and moving the near passenger row toward the glass helped. Checking the skinned meshes in local space also caught a rider outside a car. Riders sway with the train and retain fixed poses.
- [Fukuoka yatai](https://www.japan-guide.com/e/e4803.html), [ramen](https://www.japan-guide.com/e/e2042.html) and [food stalls](https://www.pexels.com/search/japanese%20street%20food/) informed the tiny working distances in the kitchen. The cook reaches for the handle using an IK chain. Steam, simmer, the curtain and the ladle use the same time as rail traffic. The stainless finish models scuffs and patches of oil. Reflections on these small objects are approximations.
- The south entrance in the first comparison was much darker than its target. Additional lights, a deeper hall and commuters behind the gates address that view locally. The real-time crowd has a mix of mocap, posed instances and rudimentary camera avoidance. Occasional intersections are still possible.

## Repeating a pass

1. Choose four camera poses in metres, gaze points, seconds, layer indices and focal lengths. The review script accepts a custom file through `--angles FILE` and a custom image brief through `--prompt FILE`. Use the application's `window.renderAt` contract to adapt the capture step to a different scene.
2. Run `npm run review -- pass-a` to produce a sheet for an image tool, or add `--generate` to submit it directly. The latter uses the OpenAI image edits endpoint with `gpt-image-1.5` by default. Set `IMAGE_MODEL` to select another compatible model. The server key stays in the command process.
3. Review shadows, highlight coverage, silhouettes, depth and evidence of use. The JSON measures the fractions of display luminance below 6% and above 96.5%, the mean and mean absolute adjacent-pixel differences at a common size. These diagnose exposure and contrast. Noise can increase local contrast, and generated targets may move objects. None of the numbers scores realism.
4. Change the models, materials or light placement in source. Rebake permanent lighting when needed. Run `npm run review -- pass-b --target frames/review/pass-a/target.png` for the same reference. The JPEG places engine frames on the left and targets on the right. Review off-axis views before accepting changes. The tool captures, generates optional references and measures differences. Art direction and source changes remain a separate step.

The two committed comparisons come from successive review rounds, each with a newly generated target. For a controlled before-and-after comparison use the same target and renderer backend for both passes. The generated images in `studies/` are development references. Only the separate [review page](https://cktang88.github.io/meridian-2050/review/) uses the generated target. Neither the 3D renderer nor the offline build loads it.

## East arcade

The design starts with what staff need within reach and what a customer can see from the rainy side of the counter. The [shop study](https://cktang88.github.io/meridian-2050/review/shops/) pairs those four builds with generated photographs. These studies show a development pass before the lens changes.

- [Parcel lockers](https://www.pexels.com/search/parcel%20locker/) gave Last Mile 09 its small and oversized doors, hinge clearances and printed collection slips. A roller bed carries a tote out of the central opening. The arrival list distinguishes bags on a belt from wind-delayed freight.
- [Watch repair](https://www.pexels.com/search/watch%20repair/) and [clock shops](https://www.pexels.com/search/clock%20shop/) informed the contrast between long-term parts storage and the clear patch under the lamp. Yiu & Son displays the measured rate, amplitude and beat error of one movement. Its instruments and the collection board show authored readings.
- [Hearing aids](https://www.pexels.com/search/hearing%20aid/) and [audio shops](https://www.pexels.com/search/audio%20store/) suggested the separation of fitting, demonstration and fabrication. The earpieces sit under clear domes. A moving band crosses a lofted point cloud of the outer ear. The cutaway machine is a model of the fabrication bay.
- [Wet markets](https://www.pexels.com/search/wet%20market/) and [fruit stalls](https://www.pexels.com/search/fruit%20stall/) suggested stepped displays, prices on uneven cards, vertical storage, hanging goods and a scale facing the buyer. Six oranges weigh 0.824 kg in this scene. At $28 per kg the sale comes to $23.07.

These are fictional businesses. Their equipment illustrates the setting. The plaza handles no purchases, medical measurements or real shipments.

## Camera and material review

The [graphics checklist](GRAPHICS.md) includes the repeatable geometry and material inspection. For a fixed shot, `mm` sets the focal length, `focus` is the focal distance in metres and `aperture` is the f-number. The camera defaults to the distance to the requested gaze point. On the walking camera the depth buffer supplies centre-weighted focus. A 16-sample circular gather activates above a half-pixel blur radius. The radius follows the thin-lens equation and is capped at 1.9 percent of frame height. Background samples attenuate foreground bleed. Grain advances at 24 Hz, while a fixed scattering texture modulates the bloom from bright sources.

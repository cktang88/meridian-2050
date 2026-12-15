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

# Meridian graphics checklist

## Measured coverage

Run `node tools/audit.mjs` and `node --test tools/*.test.mjs` from the project root. The first command constructs the procedural district and transport in Chromium. It counts meshes multiplied by instance count, including surfaces outside the current view. These are neither draw counts nor a measure of scene quality. It excludes the actors, passengers derived from actors, sprites, points, rain, sky, AR, the floor and the virtual stage.

| Inspection | Result |
| --- | --- |
| Environment instances with finite UV and normal attributes | 41,859 of 41,859 |
| Instanced parts using dimensions in metres for UV scale | 23,913 |
| Additional pieces using the mapped glaze, metal, paint, weave and rind materials | 2,284 |
| Other custom shaders, printed graphics and simple materials | 15,662 |
| Source head and body meshes with authored normal maps and UVs | 24 of 24 |
| Static geometry in this audit | 1,077,670 triangles |

UV coordinates locate samples on a surface. Vertex normals establish its orientation. Normal maps perturb the direction used for shading. They do not correct a coarse silhouette, a floating object or the shape of a finger. UV coverage alone cannot detect an upside-down label, stretching, bad scale or an invisible texture.

## Material inspection

| Check | Implementation and limits |
| --- | --- |
| UV scale and seams | Each box face selects the two appropriate local dimensions. Pivots and offsets travel with instances. The skyline has conventional UVs measured in room bays and a separate facade ID. Look for stretching on slats, risers, shelf edges and ends of long cars. |
| Color spaces | Albedo and printed canvas textures use sRGB. Packed procedural channels use linear data. Light accumulation and bloom precede ACES display mapping. |
| Tangent normals | Eight repeating maps encode two normal components, roughness and intensity variation. Wraparound derivatives join opposing edges. Surface shaders reconstruct Z. Glass and carriage reflections use perturbed rays. Paving slopes perturb the reflected camera. |
| Material response | Brushed steel has directional scratches, oak has warped fibres, painted housings have small pits, and stone has aggregate. Metalness is a per-finish setting. Broad street lighting comes from the baked field. Some material choices are inferred from the palette and dimensions. |
| Wear | Inspect the edge roll under grazing light, oxide, dark floor deposits, chipped paint, puddle breakup, rain rings, condensation and variation in fabric wetness. Small bevels affect shading only. |
| Skin and garments | Source normals, pore noise, masked subsurface approximation, roughness, wet sheen and thread relief. Blink displacement, weights and UVs survive two levels of subdivision. Distance switches are discrete. Skin and hair still inherit the limitations of the source characters. |
| Sampling | Repeating finishes use trilinear mip filtering and 4× anisotropy. Watch oblique signs, cable edges and highlights in motion. No temporal reconstruction or per-pixel motion vectors. |
| Emission and transparency | Text, light strips, particle scans, distant lit rooms and projection graphics use dedicated shaders. Transparent layers approximate glass and water. Thin glass does not trace multiple internal reflections. |

## Lighting, optics and motion

| Check | Implementation and limits |
| --- | --- |
| Indirect light | 9,513 oriented proxies, 221,184 probes and 42,467,328 primary rays in this bake. One diffuse bounce and local visibility. Moving objects sample the field without updating it. |
| Shadows and occlusion | Screen-space GTAO, baked visibility and foot contact shading. There are no per-lamp dynamic shadow maps. Occlusion can miss objects just outside the image. |
| Reflections | A planar second view supplies the ground. Glass approximates an opposing street. Car bodywork uses analytic bands of reflected light. This is rasterized rendering with an offline ray bake. |
| Atmosphere | Depth-limited radiance integration, distance fog, kitchen steam, rain and optical scattering. Check foreground blacks against the far station. |
| Camera | 23.9 mm gate height, physical focal length conversion, radial distortion, lateral color shift, highlight scatter and exposure-dependent grain. Depth-based aperture sampling cannot reconstruct occluded backgrounds or independently focus on transparent layers. |
| Motion | In-place skeletal clips, hand placement, blinks and handheld drift. Distant passengers use static poses. Movement uses a ground-plane collision model. There is no cloth solver or ragdoll simulation. |
| Budgets | The interactive renderer reduces pixel count under sustained load. Lower-memory clients limit source texture size. Still rendering bypasses resolution scaling. Use hardware profiling for frame budgets. Software Chromium is useful for image regression only. |

## Visual checks

Check the [shops](https://cktang88.github.io/meridian-2050/review/shops/) at a distance and from the side. Read the collection board and door numbers, inspect the timing stand through the cabinet, look for separation between the hearing moulds and the printer, and compare the grocer's scale against the orange price. Check [portraits](https://cktang88.github.io/meridian-2050/review/people/) for jawline, eyelids, cuffs and shoulder seams.

Use **C** to step from the wide view through 24, 28, 35, 50, 80 and 100 mm. **[** opens the aperture and **]** closes it. Look through the foreground queue toward the clocks and then centre a face. Check for background bleed, focus jumps and grain while moving. **R** restores the viewpoint and lens. Review targets are generated references and stay outside the engine.

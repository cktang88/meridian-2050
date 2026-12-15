---
name: night-walk-materials
description: Refine physically based surfaces, geometry and indirect lighting in the Night Walk Three.js scene. Use when working on cars, houses, foliage, terrain, shadows, glass or HDR reflections.
---

# Refine the street in three dimensions

Read `night/reference/materials.md` for sources, measured optical constants and visual estimates. Use the specialist assignments in `night/workflow/prompts.md` if the task calls for parallel work. Run commands from `night/`.

| Symptom | Inspect first | Evidence |
| --- | --- | --- |
| Flat silhouette from the side | `coachwork.js`, `cars.js`, `houses.js`, `plants.js` | Driver side, reverse angle and front quarter |
| Highlight crosses a seam abruptly | `carFinish.js`, `relief.js`, `buildingRelief.js`, `vehicleDetails.js` | Tire close-up, garage jamb and views 7–8 |
| Grain slides with the camera | `survey.js`, `ground.js`, `pavement.js`, `grit.js`, `lighting.js` | Approach the curb and orbit the pole |
| Foliage looks opaque or sparkles | `verge.js`, `leaf.js`, `plantRelief.js`, `scattering.js` | Low angle, backlight and wide view |
| Dark underside or leaking light | `lighting.js`, `lightBank.js`, `probes.js`, `transport.js` | Inspect light visibility and the diffuse field separately |
| Reflections vanish at the edge | `main.js`, `probes.js`, `shaders.js` | Compare a moving shot with the light on and off screen |

Work in this order.

1. Lock the camera and exposure. Check scale, contact, silhouette and occlusion before changing shading. Use a geometry change for an edge visible in profile.
2. Verify UV orientation, physical texel size, tangent handedness and boundary continuity with `node geometry.check.js` and a grazing view. Inspect roughness independently of albedo. Preserve linear light until the display transform.
3. Check the material response against its cited source and the photograph. Record which constants are artistic estimates. For transmission, keep the opaque scene available to glass. Evaluate thin leaves from both sides.
4. Check direct light and shadow bias before changing the indirect field. When geometry, lights or representative material colors invalidate a bake, follow the exact export, check and Embree sequence in `night/README.md` under “Rebuild the indirect lighting”. The five baked textures are versioned. Keep `frames/street.bin` local.
5. Rebuild and inspect both reference views, a close-up and an angle where the changed object overlaps another one. Compare WebGPU and WebGL 2 for shader errors or lost material layers.

Hand off the touched modules, changed bake inputs, before/after captures and limitations. Distinguish baked visibility, dynamic screen-space effects and the live single-scattering estimate.

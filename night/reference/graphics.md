# Night Walk graphics review

The audited scene contains 3,603,315 triangles with UVs. Materials with a normal texture or a custom normal shader account for 2,135,663 of them. The remaining meshes use their geometric normals, including distant foliage, glazing, wires and trim. The count covers the full scene before camera culling. A single triangle may participate in several render passes.

## Camera and image quality

| Check | How to inspect | Current implementation and limits |
| --- | --- | --- |
| Reference framing | Use 1 and 2 at 4:3 and compare the sedan, SUV and lamp centers to the photographs | The calibrated poses remain available. Lens distortion moves the extreme corners slightly. Hidden surfaces and dimensions are inferred. |
| Lens and focus | Compare 7 and 8, then focus on the pole while looking toward the garage | A 24 mm sensor height and focal length set the vertical field. A three-point median of linearized depth sets focus. The aperture opens from f/3.5 to f/1.8 as the focal length increases. |
| Bokeh | Check the compact lamps behind the roof of the sedan in view 8 | Linear HDR radiance is sampled over a circular pupil. Signed blur radius and sample depth limit bleeding across focal planes. Sharp foreground boundaries, sparse highlights and sudden focus changes remain possible. Occluded radiance is unavailable. |
| Aberration, glare and grain | Look across the extreme edges and then the optical axis | Radial color separation goes to zero on axis. The barrel distortion and sensor grain are small. Fixed front-element dust catches light from bloom and bright objects. |
| Anti-aliasing | Inspect wires, roof edges and the tires while walking, then release the controls | FXAA filters each frame. A stationary camera accumulates eight subpixel positions over time. Movement, zoom, resizing and long stalls reset the history. Wind can soften fine foliage. Deterministic single-frame exports use spatial filtering alone. |
| Presentation | Run `node resolve.check.js` | A framebuffer readback checks accumulation and resets on rotation, resize and resume. Output is standard dynamic range sRGB with ACES tone mapping. |

## Surface detail

| Check | Inspection target | Current implementation and limits |
| --- | --- | --- |
| UV coverage | Run `node geometry.check.js` | Checks the actual batched meshes for missing attributes, non-finite data, collapsed UVs on nonzero-area triangles and degenerate explicit tangents. Repeating and overlapping charts are intentional. There is no unique lightmap unwrap. |
| Brick and siding | Walk to the right jamb of the near garage and sight along the wall | Fired clay faces, recessed mortar, running bond, soldier courses and overlapping siding have separate height-derived normals. Normal maps do not change the brick silhouette. |
| Roof and garage | Check the eaves, shingle laps and stamped panel edges in view 3 | Tiled shingle normals follow the roof pitch. Painted panel normals are registered to the panel UVs. |
| Car finish | Move past the trunk and watch the reflected streetlight | Local triplanar slopes keep paint and clearcoat continuous across panels. Glass, molded lens covers and rubber have different roughness, optical response and relief. Glass refraction uses visible scene information. |
| Sidewalls and tread | Crouch alongside the left rear tire | Circumferential charts wrap the tire, with different physical texel spacing on the shoulder and running surface. The embossed lettering and wear are estimates. |
| Timber | Walk around the foreground pole | The tapered cylinder has a split UV seam with matching normals. Longitudinal checks, knots, grain, occlusion and fiber scattering vary along its length. |
| Leaves and turf | Crouch on the verge and look back toward the lamp | Stem charts occupy an opaque corner of the foliage atlas. Folded leaves use vein relief and thin-tissue transmission. Normal contrast rolls off on subpixel blades. Distant crowns use grouped foliage. |
| Road, sidewalk and gutter | Look down at shallow incidence on both sides of the curb | Packed slopes describe aggregate, crack shoulders and dragged concrete. Curb UVs follow the profile. Concrete edges are rounded. Silt collects at cuts and the gutter, with loose chips modeled in 3D. |

## Lighting, movement and delivery

| Check | Method | Limits |
| --- | --- | --- |
| Direct light and shadows | Cross the sedan's shadow and turn toward the houses | Shadowed spotlights and a loop of distance-limited point lights use the material lighting model. Only the nearest shadowed lights have cached shadow maps. |
| Reflections and indirect light | Inspect the hood, side glazing and underside of the cars while walking | SSR can lose off-screen objects. The two car probes, directional irradiance grid and ground contact bake are static. Screen-space occlusion covers visible contacts. Fine new surface detail is evaluated at runtime. |
| Atmosphere | Look toward distant lamps and move behind the pole | A depth-limited ray march estimates single scattering using baked lamp visibility. Multiple scattering and actual weather measurements are outside this model. |
| Motion and controls | Run `npm test` and `node input.check.js` | The walking route checks collisions, curb height, lateral viewpoints and pointer lock. The explorable area is an exterior block. |
| Browser startup | Run `npm run build` and `node compat.check.js` | The bar advances at completed stages and waits for first-frame GPU completion. The WebKit check probes visible surfaces. Linux software rendering cannot establish Apple GPU behavior, thermal performance or a desktop frame-rate guarantee. |
| Resource budget | Inspect the built files and walk on the target device | Assets are local and the app adapts its render resolution. Generating the geometry and mipmaps can stall startup. Compare performance on actual hardware before setting a minimum device specification. |

See [material sources](materials.md) and the [capture and bake instructions](../README.md).

## Source coverage and Gaussian splatting

The included 1280 × 960 photos show nearly the same sightlines. Run `python reference/photo_overlap.py` with NumPy and OpenCV to compare mutual SIFT matches. With OpenCV 5.1, a single homography fits 491 of 549 correspondences at a four-pixel threshold. Median error across all matches was 1.28 pixels. The small residuals on both foreground and distant objects are consistent with a zoom and reframe with little useful parallax. This test cannot recover a metric baseline.

A splat reconstructed only from this pair would have very little evidence for occluded surfaces. A future scan should include overlapping translated views along both sides of each parked vehicle and the sidewalk, with exposure and focus locked where possible. For walkable rendering, preserve the collision meshes and relightable materials. A registered splat layer could supply static distant detail after checking for double shadows, reflected highlights and depth conflicts.

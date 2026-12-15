# Copyable Night Walk prompts

These are reconstructed working prompts based on the brief, specialist roles and checked-in implementation. The original agent messages were not archived as a transcript. The [owner's brief](brief.md) preserves source wording separately. Copy just the relevant block into a new task with the repository checked out.

## Lead artist and integrator

```text
Work on Meridian's Night Walk in night/. Read its README, reference/graphics.md and reference/materials.md. Inspect both original street photos at native size. Start behind the silver sedan, facing the receding streetlights. The pole cuts across the white SUV. The near garage picks up a warm pool of light, the left side falls away into shadow, and thin clouds catch light above the roofs. Keep that hierarchy visible.

Build a walkable exterior in metres with Three.js, WebGPU and TSL, retaining the WebGL 2 path. Preserve the existing photo cameras. Treat the photographs as evidence for geometry and surface detail. Model plausible returns, interiors visible through glass, undercuts and occluded sides. Every improvement must survive a walk around the object.

Save a baseline with a unique prefix. Compare both reference views, the two 30-degree turns and a moving close approach. Pick the largest visible discrepancy, change one cause at a time, and compare the same frames again. Keep evidence of regressions. Coordinate specialist edits by file and leave camera, shared lights, rebakes and final integration with one owner. Return the changed files, inspected frames, tests, and remaining estimates. Keep publication separate from visual review.
```

## First pass with three specialists

For parallel work, assign each block to a separate specialist. Each can use the same baseline. Give each capture a unique prefix and let the integrator run the shared build after edits.

### Cars

```text
Own cars.js, coachwork.js and vehicleDetails.js. Match the sedan's deck height, C-pillars, tail lamp outline, mirrors, wheelbase and tire contact. Check the SUV's long roof, wheel arches, trim and side glass behind the pole. Reconcile views 1 and 2 before editing. Inspect view 4 and the driver-side and passenger-side route stops for implausible cross sections, holes or mirrored details. Report which dimensions were inferred and whether the reflection probes need rebuilding.
```

### Architecture

```text
Own houses.js and buildingRelief.js. Use the garage outline, gable, sidewalk and distant mailbox in the traces to constrain the building scale. Walk to the near garage and look along the wall. Resolve fascia returns, eave depth, roof intersections, brick bonds at corners, downspouts, door reveals and thresholds in three dimensions. Check the rearward view. Report any new obstructions or collisions to the integrator.
```

### Botany

```text
Own plants.js, plantRelief.js, leaf.js and verge.js. Inspect the backlit bare maple in the tight photo and the ragged silhouettes of hedges, pine crowns and winter grass in the wide photo. Use a seeded distribution with branching hierarchy, nonuniform clumps, folded leaves and grounded blades. Keep the lamp gaps and driveway edges. Compare a curb-height close-up, a 30-degree turn and the wide skyline. Report any visibility or shadow changes.
```

## Second pass after the geometry settles

### Vehicle refinement

```text
Follow the streetlight reflection from bumper to trunk as the camera moves. Separate the broad base paint response from a tighter clearcoat highlight, tinted heated glass, aluminum wheels, rubber and molded polycarbonate over recessed reflectors. Use the measurements and sources in reference/materials.md. Inspect carFinish.js and vehicleDetails.js, chart tire tread continuously and verify that windows transmit the cabin at oblique angles. Check views 7 and 8 in addition to the photo poses. Give a before/after pair and name any remaining screen-space limitation.
```

### Home refinement

```text
At the near garage jamb, compare the apparent brick scale to the door panels and curb. Inspect normal direction on each roof pitch, across siding laps and at brick returns. Align relief with visible color breaks and model projecting edges that change the silhouette. Check reflected light on the painted panels from the sidewalk. Test the garage close-up and view 3, then verify that the distant roofline in view 1 stayed aligned.
```

### Vegetation refinement

```text
Compare front-lit and backlit foliage using the same exposure. Check light leaking through branches, leaf thickness at veins, grass root contact, movement at the tips, and the contrast of fine blades as they recede. Keep litter grounded. Inspect plantRelief.js, leaf.js and verge.js, coordinating any shared scattering.js edits with the lighting owner. Return a hedge crop and an across-the-road frame.
```

## Integration and critique prompts

### Survey, road and timber

```text
Inspect the two camera traces and the photo-overlap report. Separate errors in projection from errors in object placement. Use the known camera to extract local, de-lit surface variation where supported. Keep the aggregate stable while walking. Follow the curb chart around the gutter, check grit at concrete cuts and verify grain along the pole through a complete turn. Compare the regional RGB and adjacent-row contrast measurements to the original photos. Explain what extra translated views would be needed for reliable splats.
```

### Light transport

```text
Trace the light path from each nearby source to the road, garage, undercarriage and glass. Check direct occlusion first. Separate diffuse bounce from conductor highlights. Inspect local HDR probes, screen-space reflection loss at frame edges, grazing ground response and the scattering integral when the pole obscures a lamp. Rebake after geometry or source changes that invalidate visibility. Test the two photo cameras and the reverse angle. Distinguish offline ray tracing, live screen-space effects and static estimates in the report.
```

### Lens and image quality

```text
Compare the wide and tight calibrations with 50 mm and 80 mm portraits. Inspect bokeh behind the roof edge, focus transitions, fine wires, tire edges and the cloud silhouettes. Keep grain, dust and chromatic separation subtle. Confirm stationary antialiasing converges and resets on motion, resize and lens change. Separate still-mode checks from interactive checks. Review reference/graphics.md and report any untested target devices.
```

### Walking and browser startup

```text
Check one-click pointer capture, mouse look without dragging, Escape, arrow keys, touch, curb height, jumping and collision sliding. Walk the ten stops in route.js. On WebKit, watch the SUV doors, sedan paint and rear glass during the first complete frame. Check both browser backends. Profile shader work by actual material family. Label each batch before work begins, advance according to its cost and keep transparent materials in draw order. Verify that 100% waits for GPU completion, the alternate renderer retry preserves the view, and narrow screens show the whole status. Report timings with the device and backend.
```

### Final review

```text
Review the same captures side by side with the baseline and references. Rank discrepancies by their visibility at normal walking distance. For each, identify the view, the region and the likely cause. Check the opposite side before suggesting a fix. Separate measured facts from inferences and name the smallest next experiment. Include any regression even if the main camera improved.
```

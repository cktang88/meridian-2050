---
name: reconstruct-star-field
description: Rebuild a single Milky Way landscape as a calibrated, navigable WebGL scene and check the opening camera against the photograph. Use for this scene or to adapt its methods to a new astronomical landscape.
---

# Reconstruct a photographic star field

This guide captures the workflow for Under the Milky Way. Paths below are relative to the repository root on the `stars` branch. The files in `stars/tools` target this particular exposure. For a different image, first remeasure the angular extent, horizon, color thresholds, aperture, landmarks and foreground masks.

## Set the reference

1. Record the image dimensions and hash. Confirm the input is the intended revision of `stars.jpg`. Use a 960 × 1440 viewport at device scale 1 for comparisons.
2. Mark the summit, core, dust fork, emission regions and horizon. Work in normalized image coordinates. Keep reference-camera matching separate from testing invented views.
3. Identify the stills and comparable display sizes before asking for review. Use `stars/making-of/PROMPTS.md` to reproduce the brief.

## Reconstruct the light

1. Estimate a local background. Measure bright local maxima in small windows, then fit intensity-weighted centroids, width and channel flux. Store positions with subpixel precision. Remove measured energy from the diffuse texture to avoid double counting.
2. Sample broad distance distributions along the source rays. Keep the random seed stable. Check the projection from the reference eye before changing the point spread function.
3. Estimate optical depth from local deficits. Distribute absorption and emission in turbulent 3D fields. Normalize the integrated emission on each measured ray against the diffuse texture. Compare a still from inside the field to check that the pink regions have finite depth.
4. Accumulate light front to back with the Shader Skills `volumeStep` helper. Stop each star's extinction integral at its own depth. Preserve fine structure above the volume grid's resolution. Use display-size tests for unresolved stars, whose contrast changes with pixel footprint.

## Give the landscape depth

Separate the near slope and trees from the valley. Extend the background just behind silhouettes. Assign lower disparity to distant granite. At the lateral boundaries, match both the height and the slope of the skyline. Vary tree scale, bedding and texture coordinates across the new terrain. Check for repeated patches or mirrored shapes.

## Review and iterate

- Rebuild assets using `stars/tools/bake.py` and `stars/tools/granite.py` in a clean checkout if the input or bake changes.
- Run the camera tests and `stars/tools/check.py`. For the portrait comparison, resize the original with Lanczos and compute the mean absolute difference across every RGB channel.
- Match stills first. During a lateral dolly check that the foreground moves farther than the horizon. In flight, look for disappearing star groups, streaked gas, ghost knots and brightness changes when motion stops.
- Request an independent comparison after meaningful changes. Save the first render and ensure revisions improve the target feature without moving the landmarks. A small pixel error covers only the calibrated view.
- Record which quantities were measured, estimated or invented. Check the published resource paths and licensing before distribution.

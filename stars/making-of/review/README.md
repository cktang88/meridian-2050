# Three visual reviews

[Creative and review prompts](../PROMPTS.md) · [Original photo](../../../stars.jpg) · [Scene](https://cktang88.github.io/meridian-2050/stars/)

The reviewer first examined the original. In normalized coordinates from the top left, the summit sits at approximately (0.513, 0.737). The peach core is offset to its left at (0.44, 0.43). Three visible pink knots fall near (0.496, 0.355), (0.487, 0.174) and (0.529, 0.133). These positions made it possible to check the framing separately from the light levels.

## Portrait comparison

| Original | First pass | Revised | Release |
|:--:|:--:|:--:|:--:|
| [![Source exposure](../../../stars.jpg)](../../../stars.jpg) | [![First render](portrait-1.png)](portrait-1.png) | [![Revised render](portrait-2.png)](portrait-2.png) | [![Release render](portrait-3.png)](portrait-3.png) |
| Reference | 3.81222 | 3.02090 | 3.02082 |

The numbers are the average absolute error across all red, green and blue channel values on a 0–255 scale. The source is resized once with Pillow Lanczos to 960 × 1440. The three portrait files are the original PNG captures. Run [verify.py](../verify.py) to repeat the calculation. This measure covers one viewpoint. The wider frame, parallax and movement need separate checks.

## What changed

| Pass | Wider framing | Inside the star field |
| --- | --- | --- |
| 1 | [![First wide view](wide-1.webp)](wide-1.webp) | [![First view of the volume](flight-1.webp)](flight-1.webp) |
| 2 | [![Revised wide view](wide-2.webp)](wide-2.webp) | [![Revised dust detail](flight-2.webp)](flight-2.webp) |
| 3 | [![Release wide view](wide-3.webp)](wide-3.webp) | [![Release view at 18 seconds](flight-3.webp)](flight-3.webp) |

These secondary stills were converted to WebP for browsing. The flight views sample different camera positions. They illustrate qualitative changes rather than a pixel comparison.

1. **First pass.** The landmarks lined up. Medium and bright star highlights were too strong. The outer forest clumped into large dark shapes, and fine dust disappeared in flight. We reduced the brightness boost on small highlights, built lower ridges with finer treelines and restored detail at multiple depths.
2. **Revised pass.** The reviewer found the portrait and [phone view](phone.webp) close to the target. The outer slopes were still soft and the center of the Lagoon looked dim. We added scattered trees, changed the granite texture mix and gave the ionized regions localized emission.
3. **Release pass.** The reviewer approved the opening portrait and the final wide and flight stills. The last changes are most visible outside the original frame and inside the volume, where the portrait score barely changes.

[Approach to Half Dome](dome.webp) · [Inside the bulge](bulge.webp) · [Live flight](https://cktang88.github.io/meridian-2050/stars/?fly)

The independent review covered stills. The separate [browser test](../../tools/check.py) checks interaction and relative foreground movement. The flight compresses distances. Detail can soften during movement, especially with software rendering.

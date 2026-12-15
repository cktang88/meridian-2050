# Keyboard prompts

[Review sheets and reproduction steps](README.md) · [Build skill](../../.agents/skills/mojo68-build/SKILL.md) · [Review skill](../../.agents/skills/mojo68-review/SKILL.md)

## Original project requests

The project owner supplied these messages in order. Spelling is preserved.

> theres a keybaord pic in the main brabnch i want u to make this in as realistic 3d as posisble hyperrealistic exactly like the pic thanks, but u can put ur work in another branch and then jus tlinkk to it from teh readme

> feelf ree to use references setc but use all ur advanced 3d gfx skills to make it exactly like the photo have a reviewer review ur work until it's exactly liek thephokhto

> merdian 20k50 i just added it

> obv u gotta mke the rest of hte keyboard fullk eyboard ty and then after that u can put iton a desk etc first person view so people can see the kb ty

> feel free to save those into refernces too ty

The confirmed repository was `cktang88/meridian-2050`. The primary image is [keyboard.jpg](../../keyboard.jpg).

## Reusable build prompt

This combines the project requests with the measurements and decisions made during production. The scene was modeled in code. No image-generation or text-to-3D service was used.

> Use $mojo68-build to reconstruct the whole MelGeek MOJO68 Plastic as an interactive Three.js product model. Use keyboard.jpg as the authority for the visible corner and the five photos in keyboard/references for missing areas. Start with the 436 × 707 orthographic detail camera. Match the position and shape of the switches, then the case outline, key profiles, bilingual legends, smoked layers, shadow gaps and highlights. Keep each key individually movable and preserve its pivot in the exported model.
>
> Add a full-board studio view and a seated first-person desk view. Include drag, pinch, zoom, pan, keypresses and camera reset. Test the original crop, an oblique close-up, a desktop screen and a narrow phone. Export a self-contained viewer, a physical-scale GLB and a packed Blender scene with a Cycles still. Credit the reference photos and the desk texture.
>
> Have an independent reviewer compare the original and each new capture. Correct measurable and visible differences, then have the reviewer check those areas again. Document any assumptions about parts outside the photo. Keep the implementation on the keyboard branch and link it from the main README.

## Independent review prompts

These are reusable versions of the briefs used during production. The links point to archived captures instead of temporary working files. Give the reviewer the matching images or the working checkout.

### Reference study

> Use $mojo68-review. Inspect keyboard.jpg before seeing the model. Report the most important visual cues for matching it, including approximate pixel locations, cap shape, ink, shell details and background. Work as an independent reviewer. Leave the implementation unchanged and return a prioritized list of observations.

### First render

> Compare [pass 1](pass1.png), original on the left, with the full layout in [the manufacturer's photos](../references/). What should change for an exact match? Account for the missing green piece, lighting on the shell and cap skirts, and the punctuation on the left side of the board. Flag other discrepancies separately.

### Second render

> Compare [pass 2](pass2.png) against the original. Look for errors remaining after the darker switch gaps, reshaped shoulders and green support were added. Check the lighting beneath the clear cover, small lettering and contact shadows. Give positions and sampled colors where helpful.

### Third render

> Compare [pass 3](pass3.png) at native size. Also inspect the full board and the seated desk view. What gives away the render most strongly at an angle? Check shell transparency, protruding details, light around the cap bases, desk contacts and reflections.

### Fourth render

> Critically review [pass 4](pass4.png), the full keyboard and the desk. Recheck the earlier problems. Flag remaining issues worth correcting and distinguish major visual errors from subtle differences. Give a brief assessment of how close the crop is to the target.

### Export check

> Inspect the [final comparison](final.png), [Blender still](https://cktang88.github.io/meridian-2050/keyboard/studio.png) and [desk view](../desk.jpg). Verify that the exported geometry and legends survived the GLB round trip. Report any overlooked major error, including one that appears only in Blender. Give a short verdict and note the visible limitations.

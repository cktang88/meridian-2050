# Prompts for Under the Milky Way

[Build and review files](README.md) · [Original exposure](../../stars.jpg) · [Review results](review/README.md)

## Original creative prompts

These are the project owner's messages in order. The only source image was already in the repository. No text-to-image, image-editing or video-generation prompts were used.

```text
theres a pic of stars in the main branch,  i want u to make this in as realistic 3d as posisble hyperrealistic exactly like the pic thanks, but u can put ur work in another branch and then jus tlinkk to it from teh readme gotta use lots of online references and basically make the stars as realistic as psosible i agree it's pretty fucking hard but try super hard all kinds of avanced gfx techniques ty make it exactly like it
```

```text
feelf ree to use references setc but use all ur advanced 3d gfx skills to make it exactly like the photo have a reviewer review ur work until it's exactly liek thephokhto
```

```text
just want an awe inspiring amazement view
```

```text
that i can explore in my browser
```

```text
maybe u can even use that photo as texture and then somehow modify it or just recreate it exactly the stars and tuff in space is doable i believe u can do it
```

```text
i mean u really gotta sim 3d and real parallax like there's obv infinite depth to space and its a real cloud in space and nebula or what not etc
```

```text
it's gotta look VAST
```

```text
everyting is math isn't it
```

```text
and shaders use th sahders lib and [https://github.com/gokayfem/shader-skills](https://github.com/gokayfem/shader-skills) and [https://github.com/gokayfem/glsl-studies](https://github.com/gokayfem/glsl-studies) or other similar repos
```

## Reusable build prompt

This condenses the brief and the decisions made during implementation. It is written for a new run.

> Build a WebGL 2 scene from `stars.jpg`. Start with the 2∶3 composition. Keep Half Dome, the amber band, the peach core left of the summit and the dark fork beside it in register. Preserve the different colors and widths of the pinpricks. Use the photograph to estimate individual light sources and the residual diffuse field. Extend the frame on wide screens using new ridgelines and an irregular stellar distribution.
>
> Place stars at distinct 3D positions, with a dense distant population. Integrate gas emission and dust absorption through a volume the camera can enter. Test sideways travel at several depths. Give the pines and nearest granite larger apparent motion than the distant cliffs. Avoid a visible seam when the camera leaves the original framing.
>
> Use Shader Skills for the GLSL helpers and study Nebula Pair for the transport model. Keep all notices and identify artistic estimates. Make the opening view quiet. Support drag, wheel, touch, a guided flight with pause, and a precise return to the opening camera. Supply repeatable screenshots and get an independent visual review.

## Independent review prompts

These reproduce the four review assignments with cleaned wording and permanent paths. Run them from this folder. The first establishes the reference. The next three review successive renders.

### 1. Establish the reference

> Inspect `../../stars.jpg` before seeing a render. Identify the features that make the image feel vast. Measure the summit, skyline, Galactic core and emission knots as fractions of the frame. Sample representative colors and describe the mix of tiny points and bright halos. Return concrete checks for portrait, mobile, wide and moving views. Review only.

### 2. First render

> Compare `review/portrait-1.png` and `review/wide-1.webp` with the original. Inspect `review/flight-1.webp` for gas depth and `review/dome.webp` for the approach to the cliffs. Which discrepancies most affect photographic accuracy and scale? Give prioritized, actionable changes. Check star brightness at the display resolution as well as the landscape outside the original boundaries.

### 3. Revised render

> Inspect `review/portrait-2.png`, `review/wide-2.webp`, `review/phone.webp` and `review/flight-2.webp`. Check whether the revised star highlights, dust detail and cliff silhouettes resolve the first findings. Identify any remaining distractions by location. Say which features should stay unchanged.

### 4. Release review

> Check `review/portrait-3.png` and `review/wide-3.webp` against the photograph. Inspect `review/flight-3.webp` and `review/bulge.webp` for remaining artifacts in the cloud and star field. Report whether the stills are ready for release and describe any caveats. Evaluate motion separately in a running browser.

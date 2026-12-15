# Main titles and graphic direction

## Specialist prompt

Design a film title the citizens of Asteria might strike on a coin. Build its silhouette from three shapes in the story — a red sun, an empty arch and the fluting of the temple. Draw the arch in the unprinted paper. Let the rising disc reveal it. Use the fine ruled lines and weathered red ink of the supplied legionary print, leaving open space for the lettering.

Compose at 2∶1. Set ASTERIA and THE BRITISH FLEET in ivory Roman capitals low on the left over their respective scenes. Identify the Graeco-Roman Commonwealth and the year 1805, then reveal that the approaching fleet has been lost at sea since 1759. Keep both dates readable across a moving image. Let each place name arrive first and let its smaller line follow in the next breath. Keep the action free of graphics.

Reserve the largest type for the final five seconds. Draw a horizon, bring up the disc and reveal THE SUN GATE below. Finish the impression before the last chord fades. Check the design against the lightest sky, the darkest hull and the actual paper texture. Scale to a small screen and inspect the serifs and edges while the image moves.

## Critique and second pass

- “Expedition of 1759” could be read as a cut into the past. “Lost at sea since 1759” lets the viewer know the fleet is arriving in the present. A 640-pixel proof also led to a 14% increase in caption size.
- The first vignette had an almost rectangular corner. An elliptical falloff now runs beyond the frame. Its strength decreases over dark ink to preserve the British ensign and the ship's hull.
- A four-point star under the title had little connection to the city. Twin laurel sprigs now frame a smaller version of the mark inside the arch.
- Uniform black letters looked detached from the scratched paper. Fixed grain breaks the ink in a few places and stays still during the final hold. Heavier rays keep the outer arc legible at reduced size.

## Lettering

[Cinzel](https://github.com/NDISCOVER/Cinzel) by Natanael Gama supplies the five lines of lettering under the [SIL Open Font License](../type/OFL.txt). The renderer reads their outlines from the compiled program. To change the inscriptions, edit [engrave.py](../type/engrave.py), run the following from the film directory, then rebuild the renderer.

```sh
python3 -m pip install fonttools
python3 type/engrave.py
```

Pass a local Cinzel variable font as the final argument to regenerate without a download.

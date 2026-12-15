# Main titles and graphic direction

## Specialist prompt for the director’s cut

Design a title that the citizens of Asteria might strike on a coin. Draw the three openings of the city's actual gate against the [striped vermilion disc](../../refs/vermilion-sun-engraving.png). Use the [midnight marble print](../../refs/marble-figure-midnight-halftone.jpg) for its warm ivory highlights, indigo ground, crossed halftone strokes and border of fine register dots. Let the crest of the building catch the first light. Put the child's pomegranate between two small branches below the lettering.

Compose at 2∶1. Keep the places, dates and main title legible down to a small landscape screen. These times refer to the finished 4 min 48 sec film. [The edit](../finish.py) inserts the memories between the original reels.

| Time | Picture and lettering |
|---|---|
| 6–11 s | Set ASTERIA in ivory Roman capitals low on the left, followed by GRAECO-ROMAN COMMONWEALTH • 1805. Feather the shadow into the harbour. |
| 64.5–69.5 s | Over the mist at upper left, set THE BRITISH FLEET in dark ink with a crimson mark. Follow it with LOST AT SEA SINCE 1759. Leave masts and sails unobstructed. |
| 284–288 s | Draw the horizon from its centre. Bring the sun up behind the arch, open the rays and reveal THE SUN GATE before 285.6 s. Let a last light move across the lettering. Keep the name and fruit visible until the final frame. |

## Story lettering prompt

Write eleven lines in the voice of someone remembering the last time the ships came in. Let the dates belong to the city and the feelings belong to the narrator. Give the sailors’ mistake and the townspeople’s mistake the same rhythm. Leave the fighting room to breathe. Let the last handwritten line in the register speak for itself.

Set each thought in one line of ivory italic with a soft shadow. Test the type on the palest paper and busiest street. Keep the names in the register clear. Check the optional sound captions against each scene at phone size.

## Critique and revisions

- “Expedition of 1759” could be read as a cut into the past. “Lost at sea since 1759” lets the viewer know the fleet is arriving in the present. A 640-pixel proof also led to a 14% increase in caption size.
- The first vignette had an almost rectangular corner. An elliptical falloff now runs beyond the frame. The new fleet composition puts the nearest hull low in the frame. Moving those lines into the sky kept the sailors visible.
- The first seal's single arch could belong to any city. The new elevation follows the main arch, side bays, four piers, hanging standards and solar crest in [the city's geometry](../src/city.hpp). A red pomegranate succeeds the abstract star.
- The first midnight proof had a visible edge to the glow under the horizon. A soft falloff removed that seam. The grain stays fixed through the final hold so the glint can move across the serif strokes without making the type shimmer.
- The earliest narration kept explaining what the camera had already shown. “They thought we’d hidden their children” and “We thought they’d come for ours” give each side a reason to be afraid. The images carry the action between those lines.
- On the logbook pages, the italic strokes crossed the printed names. A feathered wash now darkens the foot of the frame under the letters. Sound captions move to the top when a line of the story appears.

## Lettering

[Cinzel](https://github.com/NDISCOVER/Cinzel) by Natanael Gama supplies the five lines of lettering under the [SIL Open Font License](../type/OFL.txt). The renderer reads their outlines from the compiled program. To change the inscriptions, edit [engrave.py](../type/engrave.py), run the following from the film directory, then rebuild the renderer.

```sh
python3 -m pip install fonttools
python3 type/engrave.py
```

Pass a local Cinzel variable font as the final argument to regenerate without a download.

The narrator’s lines use [Libre Baskerville Italic](https://github.com/impallari/Libre-Baskerville) under the [SIL Open Font License](../type/baskerville/OFL.txt). Edit [story.py](../type/story.py) and run `python3 type/story.py` to regenerate the ASS subtitle file and the linked [transcript](../../public/sun-gate/story.html). The edit burns the captions into both film versions with FFmpeg and libass. To proof them over an unlettered cut, run `python3 type/story.py --proof INPUT.mp4` and inspect `build/story/`.

## Screening prompt

Open on a clean poster. Keep both download options easy to find at phone width. Follow a transcript link with autoplay blocked. Confirm the next tap starts at that line, then jump between scenes, switch on sound captions, enter full screen and replay the film. Simulate a missing stream segment and check that the smaller film picks up at the same moment. Cancel a full download halfway, retry and compare the resulting MP4 byte for byte with the joined stream.

The player uses native HLS in Safari and the light build from [hls.js 1.7.5](https://www.npmjs.com/package/hls.js/v/1.7.5) on browsers with Media Source Extensions. Its [license](../../public/sun-gate/vendor/hls.js-1.7.5/LICENSE) accompanies the library. The unmodified npm file `dist/hls.light.min.js` has SHA-256 `f7e2119b620b9e46b765e9fb85c4ef8a6295b07cf29b87907425103d76518a7f`.

## After the first screening

The final film adds two lines. Identify the mother through a choice she makes for her daughter at the stall. Let the last words belong to the next child in the register. Keep the ship identification on the bow and quarterdeck, clear of the new window scene.

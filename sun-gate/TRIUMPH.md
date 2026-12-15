# The Triumph

[Watch the film](https://cktang88.github.io/meridian-2050/sun-gate/triumph/) · [Download the MP4](https://cktang88.github.io/meridian-2050/sun-gate/triumph/the-triumph.mp4) · [Explore 100 shots](https://cktang88.github.io/meridian-2050/sun-gate/triumph/boards.html) · [Read the dialogue](https://cktang88.github.io/meridian-2050/sun-gate/triumph/story.html)

**4 min 44 sec · 2:1 · 1,600 × 800 · 24 fps · 48 kHz stereo**

In 1759, the Greek and Roman commonwealth of Asteria refuses Britain's demand for its harbour. Cassius and Doros both want command of the island quay. The Senate gives one the glory and the other the ferryboats.

This is an alternate history. The city, siege, commanders and Senate vote are inventions. The music, crowd and environmental effects carry the soundtrack. The dialogue is written on screen. The player has optional English sound captions and two download sizes. The larger button assembles the stream on the viewer's device.

## The shape of the film

The [first version of Asteria](README.md#the-sun-gate) established the city, its harbour and the expedition. This film keeps a selection of those landscapes and military scenes. It has a different story, cast, second half, score and ending. The two films stand alone.

The next four paragraphs give away the ending.

**The vote, 00:00–00:56.** Cassius wears a red transverse crest and a pale cuirass. Doros has white horsehair, bronze armour and a blue cape. The low view of the disputed wreath fixes their positions on either side of the camera. The bridge and ferry use the same channel in world space. An early overhead gives us the only land route before the men lose it.

**The landing, 00:56–02:20.** The first view of the redcoats starts at their gaiters. A crane reveals the rest of the expedition. The lens turns to the island line for a single casualty. The camera goes down to the paving with a loose shield. A file steps up. Cassius orders the gaps closed.

**The fall of the quay, 02:20–03:15.** The brief collision, a man on one knee, the falling standard, a rescue, the parapet crush, the rolling marble drum and the failure of the bridge are separate pieces of action. The British hold the stone quay. Their flag stays up. Asteria still holds the city across the channel.

**The crossing, 03:15–04:44.** The boats have been ordered away. A call from the stone edge puts a face to the cost of obeying. The moment of decision plays first in Doros’s eyes, then at the scale of a little fleet turning. His first passenger is an ordinary soldier. Cassius waits for his men, misses the easy crossing and has to jump. The laurel changes hands at the opposite end of the boat. The last close-up belongs to a rower.

## Screening and revisions

The [independent screening report](TRIUMPH-JURY.md) scores story and visuals separately. It describes which scenes were reviewed frame by frame, how the rest of the cut was sampled and what the reviewer still found unconvincing. The [direction brief](briefs/triumph-direction.md) records the earlier readings and animation revisions.

## Building the picture

Start in this directory. Use a C++20 compiler with GLM, the Embree 4 headers and `libembree4.so.4`, Bash, Python 3, NumPy, SciPy and FFmpeg with libass and libx264. The first run of the sound programs downloads the samples credited in the [sound guide](sound/README.md). Keep the work folder separate from the earlier film because their source clocks overlap.

```bash
export BUILD="$PWD/build/triumph"
export VSCO_CACHE="$PWD/build/orchestra"
mkdir -p "$BUILD"
python3 -B type/voices.py
python3 -B sound/director.py "$BUILD/long.wav"
python3 -B sound/triumph.py "$BUILD/long.wav" "$BUILD/score.wav"
JOBS=4 ./triumph.sh
PICTURE="$BUILD/The-Triumph.mp4" python3 -B triumph_boards.py
python3 -B check_triumph.py
python3 -B check_triumph_browser.py --download
```

Browser tests require Playwright for Python and an H.264-capable Chromium. The film, transcript, poster, board and delivery files go to [public/sun-gate/triumph](../public/sun-gate/triumph). The rendered lettering is checked in. To change it, install fontTools and run `python3 type/triumph.py`.

The [edit decision list](triumph-edit.txt) gives the start and chosen frame of each shot in screen seconds. [triumph.py](triumph.py) maps screen time to renderer time. New material usually runs at 600 plus screen seconds. The harbour, march, flag and portico also use the earlier scene clock. Use `./triumph.sh plan` for the actual ranges. A single frame of the jump can be rendered after `./triumph.sh compile` with `"$BUILD/triumph" 1600 841.84 > "$BUILD/leap.ppm"`. To rebuild that reel, run `./triumph.sh reels 841 845`, then `./triumph.sh mux`, regenerate the boards and repeat the checks.

## How the motion was made

The screen image comes from a CPU triangle renderer, with a directional shadow map and a sampled diffuse bounce. The sea has a reflected view of the scene. The paper and engraved lines are procedural. The [lens pass](src/lenses.hpp) adds selective focus, glare, falloff and colour separation. Lettering is composited last. The [credits](README.md#credits), [motion sources](MOTION.md) and [reference log](REFERENCES.md) describe the underlying assets. No feature film footage is in the edit.

The walk and run curves were adapted from the Carnegie Mellon captures. The performances use custom poses, curves and contact targets. The wrestle, collapse, cloth, facial acting, wave motion and leap are animated approximations. The two people in a handoff share a target in scene coordinates. The airborne part of the jump follows a parabola with a retimed screen clock. The landing continues in boat coordinates.

| Department | Direction and review | Implementation |
| --- | --- | --- |
| Direction and edit | [Story, geography and review loop](briefs/triumph-direction.md) | [Shot dispatch](src/triumph.cpp) · [Intertitles](type/voices.py) |
| Costume and acting | [Rivals](briefs/triumph-commanders.md) · [Final handoff](briefs/triumph-wreath.md) | [Rig](src/chiefs.hpp) · [Terrace](src/rivals.hpp) · [Launch](src/wreath.hpp) |
| Cinematography and stunt animation | [Crowd performances](briefs/rout.md) | [Shield](src/quay.hpp) · [Officer](src/kneel.hpp) · [Colours](src/rout.hpp) · [Parapet](src/spill.hpp) |
| Architecture and effects | [Island crossing](briefs/triumph-bridge.md) | [Bridge and banks](src/bridge.hpp) |
| Maritime and crowd staging | [Occupation](briefs/occupation.md) · [Launch](briefs/triumph-ferry.md) | [British ensign](src/occupation.hpp) · [Oar rigs](src/ferry.hpp) · [Crossing](src/channel.hpp) · [Rescue](src/extraction.hpp) |
| Music and sound | [Score and cue sheet](briefs/triumph-sound.md) | [Synthesis and mix](sound/triumph.py) |
| Lettering and projection | [Release brief](briefs/triumph-titles.md) | [Letterpress](src/triumph_title.hpp) · [Player](../public/sun-gate/triumph/player.js) |

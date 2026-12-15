# Asteria film crew

This directory collects the 36 production briefs for [The Triumph](../TRIUMPH.md) and [The Sun Gate](../README.md#the-sun-gate). The files preserve creative prompts, reference choices, shot instructions and revisions. The [concept brief](concept.md#generation-prompt) includes the image generation prompt.

The eight [project skills](../../.agents/skills/) were written after release to make the work repeatable. They consolidate production directions and reconstruct individual assignments where only combined notes survived. The archive does not contain a verbatim transcript of every agent message.

## Choose a specialist

Open the skill linked in the first column for the prompt, inputs and expected handoff. The third column links the original instructions and review notes. In a checkout of the `sun-gate` branch, the same skills live under `.agents/skills/`.

| Reusable skill | Assignment | Production briefs |
| --- | --- | --- |
| [Story](../../.agents/skills/asteria-story/SKILL.md) | Director, story editor and first reader | [Story editor](story.md) · [Second cut](directors-cut.md) · [Rival commanders and revision history](triumph-direction.md) |
| [Art](../../.agents/skills/asteria-art/SKILL.md) | Researcher, concept artist and city designer | [Research](research.md) · [Concept](concept.md) · [Architecture](architecture.md) · [Capital](capital.md) · [Sculpture](sculpture.md) |
| [Art](../../.agents/skills/asteria-art/SKILL.md) | Costume, casting and lighting | [Redcoats](costume.md) · [Doros and Cassius](triumph-commanders.md) · [Light and print](lighting.md) |
| [Cinematography](../../.agents/skills/asteria-cinematography/SKILL.md) | Cinematographer, storyboard artist and action editor | [Camera](camera.md) · [Action studies](action.md) · [Crowd scale](column.md) · [Approaching fleet](tempest.md) |
| [Motion](../../.agents/skills/asteria-motion/SKILL.md) | Performance animation and independent movement review | [Capture analysis](mocap.md) · [Acting](acting.md) · [Crowd and portico](rout.md) · [Wreath](triumph-wreath.md) |
| [Motion](../../.agents/skills/asteria-motion/SKILL.md) | Earlier film's casting and physical continuity | [Age](age.md) · [Citizens](extras.md) · [Stumble](stumble.md) · [Registers](register.md) · [Reunion](return.md) |
| [Harbour](../../.agents/skills/asteria-harbour/SKILL.md) | Maritime designer, effects unit and harbour staging | [Shipping](maritime.md) · [Water](ocean.md) · [Launch](triumph-ferry.md) · [Occupation](occupation.md) |
| [Harbour](../../.agents/skills/asteria-harbour/SKILL.md) | Architecture and continuity of damage | [Bridge](triumph-bridge.md) · [Collapsing wall](collapse.md) · [Gate](doors.md) |
| [Sound](../../.agents/skills/asteria-sound/SKILL.md) | Composer, effects editor and mix engineer | [Original score direction](sound.md) · [The Triumph cue sheet and revisions](triumph-sound.md) |
| [Release](../../.agents/skills/asteria-release/SKILL.md) | Titles, rendering, editing, player and delivery | [The Sun Gate](titles.md) · [The Triumph](triumph-titles.md) |
| [Jury](../../.agents/skills/asteria-jury/SKILL.md) | Independent film reviewer | [Screening protocol](jury.md) |

## How to commission a revision

Give each specialist the film, screen interval, question to resolve, files they can edit and the evidence to return. A camera pickup and its motion review are separate assignments. Keep the independent critic's first screening free of the intended interpretation.

> **Camera pickup for The Triumph, 04:27–04:35.** Compare the near bow rower across the cut to his close-up. Match his collar, headband, seat and stroke. Keep the wreath visible as the camera widens. Return adjoining frames, the source reels and any remaining mismatch.
>
> **Movement review for the same interval.** Watch the wide and insert in order. Identify the rower by visible details. Check whether the oar and torso continue the same stroke. Report the first discontinuity in screen time with a frame on either side.

These examples reconstruct the final pickup. The [screening report](../TRIUMPH-JURY.md) records what changed. [The earlier report](../JURY.md) preserves the first cut's review and subsequent readings.

## Find the production files

- [Five reference plates](../../refs/) · [Reference log](../REFERENCES.md) · [Movement research](../MOTION.md) · [Action coverage](../ACTION.md)
- [Renderer and character source](../src/) · [Mesh conversion](../tools/README.md) · [Score and recording credits](../sound/README.md) · [Type and dialogue](../type/)
- [The Triumph edit list](../triumph-edit.txt) · [Build instructions](../TRIUMPH.md#building-the-picture) · [Release files](../../public/sun-gate/triumph/)
- [The Sun Gate edit list](../edit.txt) · [Build instructions](../README.md#rebuild-on-linux) · [Release files and GLB models](../../public/sun-gate/)

## Review tools

Run these commands from `sun-gate/`. The first two work from a normal checkout with Python 3, NumPy and FFmpeg. [screening.py](../screening.py) accepts times in **edited seconds**. The map prints the matching raw reel, source time and range for the renderer. The motion check ranks the twelve largest changes between adjacent frames. Watch those frames in context before attributing a change to a defect.

```bash
python3 -B screening.py map 141.5 270
python3 -B screening.py inspect 111 171
```

For a local build, set `BUILD` to the absolute directory containing the reels and stereo master. The status check compares raw timestamps and caption tags. It cannot tell when a source header needs recompiling. The chapter command writes three copies to `$BUILD/screening/` starting at 00:00, 01:48 and 03:15. These review boundaries differ from the player buttons.

```bash
export BUILD="$PWD/build/triumph"
python3 -B screening.py status
python3 -B screening.py chapters
```

After publishing, [check_published.py](../tools/check_published.py) compares the local files to GitHub Pages using SHA-256. The command below transfers about 260 MB including the compact MP4, the full stream and all 100 storyboard stills. It requires Python 3.11 or newer.

```bash
python3 -B tools/check_published.py --boards
```

The repository contains the released encodes and the code for producing them. Raw reel caches, temporary screening copies, downloaded research footage and local build dependencies stay outside the repository. See the credited sources above for third-party material.

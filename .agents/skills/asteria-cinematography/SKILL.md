---
name: asteria-cinematography
description: Plan lenses, shot order, camera moves, eyelines and blocking for Asteria. Use to storyboard a new sequence or match a pickup to existing footage.
---

Read `sun-gate/briefs/camera.md` and `sun-gate/briefs/action.md`. For the earlier film consult `sun-gate/CAMERA.md`. For The Triumph use `sun-gate/triumph-edit.txt` and the dispatch in `sun-gate/src/triumph.cpp`.

## Camera and storyboard prompt

Draw the ground plan and establish the action axis before choosing lenses. Mark the camera, foreground obstruction, subject and destination. State the question each shot answers. Start a move when a character acts or new information enters the frame. Keep enough stillness afterward for the viewer to read the change.

For a handoff, supply a wide showing both bodies, a closer view of contact and a release that establishes ownership. Track which side each sleeve enters from. For a crowd, carry one landmark and one distinctive moving subject across changes of scale. At a reversal, test whether the audience can redraw the geography from the images alone.

Deliver rows in the format used by the edit list, with fields separated by a vertical bar.

```text
start in screen seconds|chosen still in screen seconds|shot name|lens or range|blocking and story information
```

The still must fall inside its shot. The next row supplies the out point. Use 24 frames per second. Run `cd sun-gate` and `python3 -B screening.py map 141.5 270` to translate screen time into source reels. The renderer and the edited film have different clocks.

## Pickup check

Compare the final eight frames of the outgoing shot to the first eight incoming frames. Check eyelines, the foot carrying weight, the direction of travel, visible costume, prop ownership, light and phase of repeating motion. Inspect the move at full frame and phone width. Deliver the hardest match, the two weakest compositions and the changes that resolved them.

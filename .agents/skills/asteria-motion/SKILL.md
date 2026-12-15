---
name: asteria-motion
description: Animate or review Asteria character acting, crowd motion and physical continuity. Use for contact, gait, facial expression, repeated poses and cut-by-cut motion review.
---

Read `sun-gate/MOTION.md` and the relevant prompts in `sun-gate/briefs/`. Use `mocap.md` for capture analysis, `acting.md` for expression, `column.md` and `rout.md` for group movement, and the two `triumph-commanders.md` and `triumph-wreath.md` briefs for the rival leads.

## Performance prompt

Start with the character's intention. Block the eyes, head, torso and supporting foot before polishing fingers or cloth. For a transfer, give both hands a common target in the same coordinate space. Establish approach, contact, load, release and settling. Check the support surface from the side and above. Compare at least one full stride with a recorded reference. Document any changes to the captured timing.

When multiple people react, vary the source of their balance change, the interval before they move, the body part that stops them and the final silhouette. Keep background movement connected to the same event.

## Independent movement reviewer prompt

Watch the requested interval in order before reading the animator's notes. Make a second pass without sound. Compare pairs of actions even when costumes or camera angles differ. For each suspected repetition record both times, direction of travel, contact, body orientation and resting pose. Check whether an object leaves one shot with momentum and enters the next at the expected place.

For The Triumph, the original review covered 01:51–02:51. From `sun-gate/`, run `python3 -B screening.py inspect 111 171` on the release. Use its frame changes to locate cuts, then inspect the neighbouring frames and play each gesture in motion. Image similarity alone cannot identify reused animation from another angle.

Return a ranked list of defects with time, observation, consequence and one specific repair. Recheck the replacement and both neighbouring cuts. Mark any unverified action explicitly.

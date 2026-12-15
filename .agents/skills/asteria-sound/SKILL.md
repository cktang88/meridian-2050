---
name: asteria-sound
description: Compose, mix, caption and verify the Asteria films' orchestral score and sound effects against the picture edit.
---

Start with `sun-gate/briefs/sound.md` and the sample credits and cache instructions in `sun-gate/sound/README.md`. For The Triumph use the timed cues in `sun-gate/briefs/triumph-sound.md` and the edit in `sun-gate/triumph-edit.txt`.

## Composer and sound editor prompt

Write a phrase each lead can finish for the other. Establish their separate timbres before combining them. Use changes in who sets the rhythm to carry the story. Mark one stretch where removing the score makes the next decision clearer.

Work in screen time. At 48 kHz and 24 fps each picture frame spans 2,000 sample frames. Give each foreground contact a separate approach, attack and decay. Align the first transient with visible contact. Change perspective as the lens moves from an individual to the whole city. Leave room for quieter details such as the creak of a loaded boat.

## Handoff

From `sun-gate/` use a dedicated build directory. The first pass may fetch credited samples. Reuse an existing matching base performance when available.

```bash
export BUILD="$PWD/build/triumph"
export VSCO_CACHE="$PWD/build/orchestra"
mkdir -p "$BUILD"
python3 -B sound/director.py "$BUILD/long.wav"
python3 -B sound/triumph.py "$BUILD/long.wav" "$BUILD/score.wav"
python3 -B sound/triumph.py --verify "$BUILD/score.wav"
ffmpeg -hide_banner -i "$BUILD/score.wav" -af ebur128=peak=true -f null -
```

Check the mix in stereo and mono. Audition the compressed ending and compare at least one contact before and after encoding. Keep sound captions clear of the story lettering. Deliver scene times, recording sources, the verified sample count, meter readings and unresolved listening concerns. The earlier film uses `sound/passengers.py` and its own cue sheet.

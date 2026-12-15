# Sound of The Sun Gate

A rising fifth belongs to the city. A flute introduces it at the harbour. The child carries the same two notes on the harp, first in the market, then under the alarm. When the child lifts the fruit to the commander, flute and harp play together. The brass waits until the cut out to sea.

| Screen time | Cue |
|---|---|
| 0–5 s | A distant chime, deep wind and a wordless choir rise over the capital. |
| 5–17 s | Gulls, water, harp and flute enter at the harbour. The market adds footsteps and a shifting crowd. The first fruit handoff sounds at 14.49 s. |
| 17–22 s | Brass and choir give the guardian a voice. |
| 22–30.3 s | Two low tones rub a semitone apart under the incoming ships. The bell starts at 27.94 s, just before we see it. |
| 30.3–32 s | The sound of the bell recedes. We hear a sleeve moving close by and the two notes from the market. |
| 32–41 s | Two side drums pass with the redcoats. A horn answers them as the commander lifts his head. |
| 41–49 s | Strings and drums divide each eight-note figure into groups of three, three and two. The score pulls back ahead of the flash. |
| 49–55 s | The reports start at 49.9 s. A ringing tone bridges the cut to a single impact and scattering grit at 52.4 s. |
| 55–68 s | The crowd bears down. Three foreground clashes land at 60, 61.5 and 63 s. |
| 68–72 s | Drums fall away. Cloth strikes the ground at 70 s. |
| 72–75.4 s | The child offers the red fruit to the kneeling commander. The harp rings out over muted strings. |
| 75.4–83 s | The sea and full brass section return together. The title lands on the final cadence at 78 s. |

## Rebuild the master

Use Python 3.12 with NumPy 2.3.5 and SciPy 1.17.0. From the repository root, run the following commands.

```sh
mkdir -p build
VSCO_CACHE="$PWD/build/orchestra" python3 -B sun-gate/sound/render.py build/extended.wav
ffmpeg -hide_banner -i build/extended.wav -af ebur128=peak=true -f null -
```

The first run retrieves 84 individual instrument samples, about 124 MiB. Each file is checked against the Git object ID in [samples.json](samples.json). Later runs reuse the verified local copies. The composition, sound design, room simulation and mixing run locally. The random generator uses a fixed seed.

Start the master on frame zero. The table gives final screen times. In the source, the first harbour shot starts at local time zero and the prelude begins five seconds earlier. The mixer applies the offset once for all four buses. The WAV contains 3,984,000 stereo sample frames at 48 kHz, or exactly 83 seconds. The approved mix measured −15.2 LUFS integrated with a true peak of −1.8 dBTP. A test encode at 192 kb/s AAC measured −15.2 LUFS and −1.7 dBTP.

## Instrument credits

The [Versilian Studios Chamber Orchestra Community Edition](https://versilian-studios.com/vsco-community/) provided the individual orchestral notes. Sam Gossner of Versilian Studios and Simon Dalzell of Ivy Audio recorded the samples. Elan Hickler of Soundemote edited them. The [source library](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) carries a [CC0 dedication](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE).

[score.py](score.py) contains the original notes and orchestration. [coast.py](coast.py) builds the soundscape from noise, resonators, simulated voices and processed percussion. [stage.py](stage.py) places the instruments and effects, generates room reflections and mixes the four stereo buses.

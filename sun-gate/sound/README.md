# Sound of The Sun Gate

The **4 min 48 s** score follows two halves of a brass token. One rings on D5, the other a fifth higher on A. The first comes from the left, the second from the right. When they touch at **04:22.500**, both pitches ring together in the middle. A small click marks the instant of contact.

A clarinet introduces the family waltz over the old register. The first five notes are **D – F – C – D – A**. The muted horn aboard the ship remembers part of it. The oboe and flute share the melody once the family is together. Its pulse is three beats to a bar at 90 beats per minute. The steady tread of the redcoats breaks that rhythm.

## Cue sheet

Times are seconds from the first frame. The [English sound captions](../../public/sun-gate/sound.vtt) follow the same clock. The 78 cues include 25 placed near the top to leave room for the story lettering.

| Screen time | Picture and sound |
|---|---|
| 0–16 | A low wind and distant chime open into a wordless choir. Gulls and a rising fifth on the flute take over at water level. |
| 16–24 | Old paper rustles over the surf. The clarinet begins the waltz. A low brass chime sounds at 23.02 as a hand lifts the token. |
| 24–40 | Plucked strings and the oboe weave through the market crowd. Two harp notes mark the fruit changing hands at 32. |
| 40–52 | Wings scatter as the statue comes into view. The music breaks off, leaving a quiet horizon. |
| 52–64 | A flag snaps above the officer. The other half of the token rings at 58.55. A fresh sheet flutters against the creaking timbers. |
| 64–70 | The officer appeals wordlessly over a muted horn. Two hinges creak as the shutters swing at 66.47. Wood strikes wood at 67.71 and the fittings rattle. |
| 70–76 | Two offshore shocks roll in at 70.25 and 70.7. The alarm strikes at 72, 73, 74 and 75. |
| 76–96 | The crowd scatters over bars of seven and eight beats. Stone breaks at 83.85, 84.2 and 85.65. Debris trails into marching boots and two side drums. |
| 96–113 | The mother’s oboe melody breaks off. The fruit bounces at 101 with just one harp note. The bronze doors grind together and hit at 112.8. |
| 113–122 | A child calls from the left at 114.51. The mother answers on the right at 116.31 and 118.31. The child’s reply at 119.72 trails into a broken breath. |
| 122–132 | A close view of the token brings back the D chime at 124.53. The oboe plays a fragment of the family waltz. A warmer horn enters with the commander. |
| 132–149 | Shield rims ring over strings. At 143 the orchestra gives way to breathing, a heartbeat and a drum. |
| 149–165 | A flash at 149 and a close impact at 151.3 lead to three falls at 153, 155 and 159. Smaller echoes of the wall return at 158.4 and 160. |
| 165–175 | A swarm passes overhead from 166.7 to 168.4. A thump at 168.6 precedes the charge at 169. |
| 175–186 | Four clashes at 175.8, 177, 179.4 and 183 cut through the voices of the crowd. |
| 186–197 | The commander falls at 187.1. A double heartbeat and a thin high tone take over. A single harp note returns as the child reaches. |
| 197–215 | The duel accelerates through five contacts at 199, 202.2, 205, 209.6 and 212.4. The horns take up the mother’s tune. |
| 215–229 | The field goes quiet. The child’s token rings at 218 and a higher note answers at 218.63. Metal clatters onto stone at 224 and 225.3. A slow movement of cloth and the tap of wood mark the colours being lowered at 228.5. |
| 229–246 | Boots recede to the left. Drums lose their pattern. The gate opens at 238. |
| 246–253 | The oboe and flute play in octaves. Footsteps stop and cloth rustles at the embrace at 250. |
| 253–269 | The officer kneels. Separate chimes at 256.14 and 259.06 give way to a single click at 262.5. The mother draws breath at 264.3 as the joined fifth sustains under the family melody and a wordless choir. |
| 269–276 | Dishes clink at the stall. Both harp notes return over breakfast at 272.5. |
| 276–280 | A pen scratches across the register. The last fragment of the waltz follows its strokes. Surf returns under the final letters. |
| 280–288 | Gulls and brass fill the wide view. The last chord resolves into major on the title at 284. |

## Rebuild the stereo master

Use Python 3.12 with NumPy 2.3.5, SciPy 1.17.0 and FFmpeg. Run these commands from the repository root.

```sh
mkdir -p build
export VSCO_CACHE="$PWD/build/orchestra"
python3 -B sun-gate/sound/director.py build/long.wav
python3 -B sun-gate/sound/check.py build/long.wav
python3 -B sun-gate/sound/passengers.py build/long.wav build/passengers.wav
python3 -B sun-gate/sound/check.py build/passengers.wav
ffmpeg -hide_banner -i build/passengers.wav -af ebur128=peak=true -f null -
```

Start **passengers.wav** at frame zero. Its 13,824,000 stereo sample frames at 48 kHz match 6,912 picture frames at 24 fps. Each picture frame spans 2,000 stereo sample frames.

The first run downloads 110 individual instrument notes, about 157 MiB. Each file is checked against the Git object ID in [samples.json](samples.json). Later runs reuse the verified local copies. The composition, sound design and mix use independent fixed random seeds.

[director.py](director.py) produces the underlying four-minute performance. [movements.py](movements.py) handles orchestration, [street.py](street.py) creates the wordless calls and street sounds, and [stage.py](stage.py) renders stereo placement and room reflections. [passengers.py](passengers.py) adds the six family scenes, rewrites the end of the duel and carries the market sounds over breakfast. The earlier 83-second cut remains reproducible with [render.py](render.py), [score.py](score.py) and [coast.py](coast.py).

### Picture changes

Each new scene begins before the listed second of the four-minute performance. Keep the source at its original speed. The mix carries the room sound across each cut. The last column gives the cumulative time to add to the original marks after each insertion.

| Source time | New scene | Final screen time | Offset after scene |
|---:|---|---:|---:|
| 16 | Old register | 16–24 | +8 s |
| 50 | Passenger list aboard ship | 58–64 | +14 s |
| 108 | Child’s token | 122–128 | +20 s |
| 195 | Recognition | 215–223 | +28 s |
| 225 | Family reunion | 253–269 | +44 s |
| 232 | Signature | 276–280 | +48 s |

## Listening and mix review

Three consecutive falls initially had the same high ring. Different weights and a softer middle fall made them easier to distinguish. The closing gate gained a separate low resonance. The child’s first call and the mother’s response now follow their screen positions.

The first family mix cut off a horn at a scene change and buried the differences between the two chimes. I carried the horn’s decay into the next space and made each token louder against the waltz. I then matched the chimes to the hand and camera movements and shortened the pen strokes to fit the signature.

The first shutter pass was hard to hear against the drums. The final mix lowers the drums and sea briefly, then restores the full storm before the first offshore shock. The mother’s breath peaks with her answer at 264.3.

[check.py](check.py) passed 51 cue checks, the quiet passage, the end fade and a mono check for both pitches at frame 6,300. The same script checks 39 cues in the four-minute source. FFmpeg measured these levels on the final mix and a test encode.

| Format | Integrated loudness | Loudness range | True peak |
|---|---:|---:|---:|
| 48 kHz 16-bit stereo master | −15.7 LUFS | 11.5 LU | −2.2 dBTP |
| 192 kb/s AAC test | −15.8 LUFS | 11.5 LU | −2.0 dBTP |

## Instrument credits

The [Versilian Studios Chamber Orchestra Community Edition](https://versilian-studios.com/vsco-community/) provided the individual orchestral notes. Sam Gossner of Versilian Studios and Simon Dalzell of Ivy Audio recorded the samples. Elan Hickler of Soundemote edited them. The [source library](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) carries a [CC0 dedication](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE).

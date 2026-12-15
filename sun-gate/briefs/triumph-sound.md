# The Triumph · composer and sound designer

## Brief for a new performance

Write for two people with the same ambition. Give each a short musical phrase the other can finish. Introduce them on opposite sides of the stereo field. Let a physical action set each man’s tempo. Make their changing relationship audible without speech, even in mono.

Plan three scales of sound for every wide shot. Start with the largest movement, add a rhythm from the people in it, then find one nearby detail the audience could touch. Check the weight of that sound against the scale of the picture. In a crush, make room for a heel grinding into gravel and a man struggling for breath. On the water, listen for the resistance of a loaded boat. Let each cut change the listener’s position.

Record or synthesize the foreground action separately from the orchestra. Place the first transient on the frame of physical contact. Give moving objects different approach, impact and settling sounds. Save the widest orchestral sound until the meaning of the wreath changes. Check the busiest scene, both quiet passages and the final fade, in stereo and in mono. Deliver a 48 kHz stereo master and English sound captions timed to picture.

## Performance notes

Doros’s flute begins with the rising fifth from the harbour. His five notes are D, A, G, F and E. Cassius answers in the horn with A, C, D, E flat and D. The two men interrupt each other on the terrace. At the end the flute takes over the last two notes of Cassius’s phrase. Only after the wreath passes between them do the horn and flute play a complete melody together in octaves.

The footfalls belong to Cassius. The rowers set Doros’s pulse. On the return to the quay, the drums follow the oar stroke every 1.496 seconds. A smaller drum sounds on the return. The brass drops away before the last leap, leaving the runner’s uneven steps and the sound of his weight landing on timber.

| Screen seconds | Sound and action |
|---|---|
| 0–16 | Aerial choir, wind, gulls, flute and clarinet lead down to the terrace. |
| 16–34 | Flute and horn exchange shorter phrases. The gold leaves rustle at 29 and again, sharply, at 31. |
| 34–44 | Boots strike stone in rows. Oars enter the channel and the flute returns. |
| 44–74 | Birds scatter. Silence precedes the storm. Offshore shocks at 68.25 and 68.70 lead to four bells from 70. |
| 74–94 | Pulling oars, then breaking masonry, side drums and a square march. |
| 94–111 | The formations meet. The orchestra drops away to breath and pulse at 105. |
| 111–130 | A volley and one close fall. The loose shield bounces at 115.48, 115.88 and 116.13, then tips flat at 117.31. Boots scuff before the second volley travels across the street. The horn calls the defenders together. |
| 130–151 | Running feet, one collision, a stumble, then the flagpole hitting the paving at 145.72. The rhythm breaks apart under the crowd. |
| 151–162 | Cloth compresses, a boot dislodges grit, wood clatters and the parapet shifts. A heartbeat and a high ring take over. |
| 162–179 | The column cracks at 163.58, lands at 165.52, rolls faster and breaks the stall at 168.28. Fruit bounces. The bridge breaks at 174.8. Foam and debris follow the sound across the water. |
| 179–195 | Uneven footsteps give way to a single disciplined march. Drum accents at 186.65 and 186.90. Three rope pulls and two sharp snaps of cloth precede the halt at 193.35. |
| 195–219 | Voices carry from the quay. The flute returns as the boats turn. Drum strokes coincide with the pull of the oars. Nine close splashes follow the moving columns of water. |
| 219–245 | Wood strikes stone and ropes pull taut. Boots transfer from stone to hollow boards. The last leap ends at 242 with a hard landing and water slapping the hull. |
| 245–260 | The last beats recede. Only waves, breath and the movement of the boat remain until a low cello enters. |
| 260–284 | The leaves rustle in passing, then settle on the swan at 266. The two melodies join in the sunrise. The title chord resolves to D minor over surf. |

## Rebuild and verify

From the repository root, use the [orchestral session dependencies and CC0 recording credits](../sound/README.md). The first command that renders music verifies the individual sample files in the local cache. An existing four-minute performance from `director.py` can be reused.

```sh
mkdir -p build/triumph
export VSCO_CACHE="$PWD/build/orchestra"
python3 -B sun-gate/sound/director.py build/long.wav
python3 -B sun-gate/sound/triumph.py build/long.wav build/triumph/score.wav
python3 -B sun-gate/sound/triumph.py --verify build/triumph/score.wav
ffmpeg -hide_banner -i build/triumph/score.wav -af ebur128=peak=true -f null -
```

The new performance draws on five passages from the four-minute session. They cover the opening harbour, approaching fleet, landing, two formations and first run. The [score and sound code](../sound/triumph.py) specifies every edit and every newly performed part. Start the WAV at picture frame zero. Its 13,632,000 stereo sample frames span 6,816 picture frames at 24 fps. The [77 sound captions](../../public/sun-gate/triumph/sound.vtt) stay at 12% of the frame height to leave room for lettering.

## Review and revisions

The first shield pass put all the bounces inside a second. The animated rim kept tipping well after the last sound. I spread the contacts over the visible path, letting the last sound fall in pitch as the shield settles. I moved the nearby boots forward to the next close shot. The bridge now splashes while the upper stones are still breaking. A separate pass follows all nine visible plumes on the approach to the quay.

I checked the terrace, the loose shield, falling column, crowd crush, drum accents, rescue and final melody in mono. I also checked the tail of a 192 kb/s AAC encode. The 91 timed level checks measure sound at each mark and report the change from the previous tenth of a second. They complement the listening pass. The crowded street drops 15.9 dB after the parapet gives way. The water scene drops 8.3 dB as the last drums disappear.

| Format | Integrated loudness | Loudness range | True peak |
|---|---:|---:|---:|
| Stereo 48 kHz 16-bit PCM | −15.4 LUFS | 7.7 LU | −2.1 dBTP |
| Stereo 192 kb/s AAC | −15.5 LUFS | 7.8 LU | −2.2 dBTP |

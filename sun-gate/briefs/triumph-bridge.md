# The break in the harbour road

## Specialist prompt

Give the city a crossing that looks worth saving. Build three shallow arches in pale ashlar. Repeat the gate's gold sun on the piers, the keystone and the posts. Let white and navy flags strain in the wind at both ends. Stage two groups of coastguards in rectangular shields on the approaches. They reach the two ends of a road that has ceased to exist.

Carry the geography through all three cuts. To the viewer's left is the island, to the right the high city. Start wide enough for the audience to understand what the crossing connects. Show the flash and the falling centre in one view near water level. Let the heavy masonry enter the sea after the small fragments. Rise above the haze for an unobstructed view of the water between the surviving piers.

## Shot and sound cues

| Local seconds | Image |
|---|---|
| 0–2.46 | Track above the island quay. The gate, blue flags and marching crests mark the road across the harbour. |
| 2.46–3.80 | Cut down to the gold sun on the middle arch. |
| 3.80–5.67 | The centre opens beneath a flash. A brief camera jolt settles as the span falls. Splash crowns rise at different times, starting around 4.5 s. |
| 5.67–8.00 | Rise and retreat. Both parties halt. The channel opens between them as the foam thins. |

## Shared geography

The water surface averages 0 m. Quay paving tops out at 1.24 m. The road runs in X from 0 to 24 m on the Z origin. Its paving rises to 2.94 m in the centre. Keep the first five metres of both quays clear for the other camera crews. The exposed section of water after the cut extends approximately from X 8.8 to X 15.2.

Use `bridge::height(x)` for steps on the road. Independent scenes can draw `bridge::land(detail)` and `bridge::span(progress,detail)`. Progress runs from 0 for intact to 1 for open water. Add `ocean::water(false,{24,0,0})` after placing the camera. Finish the reflection pass after rendering. The dedicated eight-second shot handles the water mesh itself.

## Screening notes

The first crane test left a pale strip at the bottom of the image as the lens looked below the projected water. Lowering the crane and moving the lens farther down the channel kept both quays and their reflections in frame. Smaller runs of paving removed the thin diagonal streaks that crossed the end of the road on the descent. The first gold keystone floated above the broken arch for too long. It now falls with the masonry. The thinner foam trails leave the water between the two parties legible in the final view.

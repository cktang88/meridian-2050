# Asteria's launch

Design a working harbour boat for Doros, taking the long, high-beaked outline of a swan as its signature. Give it a shape the viewer can pick out from water level and from the broken bridge. A blue and ivory meander runs around both sides, ending at a pair of painted eyes. Reserve the brightest gold for the swan's curved neck and feathered cheeks. Reuse the launch on both legs of the rescue. The empty central benches become four bowed Roman helmets on the way back.

Four oarsmen in blue short tunics and white crests face aft. Use the same shaft for the movement of the blade and for the two hand contacts. Stagger the catches slightly between benches. Keep the inboard hands on the grips while the torsos hinge from the hips. The full cycle is a turn in radians. At zero the blade enters the water, at half a turn the blade lifts, and the return stroke feathers it.

| Location | Local coordinates in metres |
| --- | --- |
| Water and forward direction | Y = 0, bow toward positive X |
| Fore and aft standing platforms | Feet at (2.64, 0.48, 0) and (−2.64, 0.48, 0) |
| Painted eyes | (3.37, 0.66, ±0.56) |
| Swan's head | (3.82, 2.06, 0) |
| Evacuation seats | X = ±0.48, Y = 0.56, Z = ±0.51 |
| Rowers | X = ±1.544, Y = 0.56, Z = ±0.49 |
| Beam and oar clearance | 2.32 m at the rail, approximately 6.2 m across at full extension |

Apply position and rotation to the boat and standing actors together. The launch adds no translation or rocking of its own. Use the local clock for the oars so the sound team can match each catch. Keep the water geometry in world coordinates.

For the final approach, animate the optional sixth argument `shipped` from 0 to 1. The crew on positive Z turn both blades aft while releasing their inside hands. Allow room for the blades during the turn and close the remaining distance to stone only after they lie along the rail.

The overhead proof revealed a band of missing water near the camera. For this production the projected ocean now accounts for both the lens angle and the camera roll, extending behind the camera's ground position where necessary. Review a low profile, a steep crane and a rolled, nearly vertical view before locking the shot.

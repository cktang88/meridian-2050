# Ocean lighting and motion

Treat the water as the common ground between the trading port and the invasion fleet. Use the concept painting’s dark troughs, cool charcoal, broken gold highlights and fine strokes of almost white. Leave the horizon pale. Make the lateen sail and ochre hull reflect in the same water the audience will see beneath the British ships.

Place a moving surface at the waterline and clip it against the quay. Concentrate the wave mesh near the camera. Keep each wave moving in world space as the lens tracks, with smaller ripples crossing the long swell. At sea, let the crests grow and catch at the bow. Sweep the foam back along the hull and keep the wake attached when the ship translates.

Reflect actual scene geometry around the waterline in a separate half-resolution pass. Break the reflected forms with ripples, retain dark areas beneath the ships and place a narrow path of warm light directly below the sun. Apply this to water pixels before titles, then inspect at projection size and as a thumbnail.

## Challenge the frame

- In the high opening view the boats lost their waterline. Test a lower angle that shows both boat hulls and the bright track across the harbour.
- In the first fleet view the highlights ran too far across the foreground. Narrow the band, darken the troughs and keep glints under the translucent edges of the reflected sails. Check both ends of the camera arc.
- At 12.2 seconds, inspect the line between the quay and the sea. Dark bars in the first test came from a 400 metre wall face that crossed the camera plane. Divide the wall into shorter sections to keep its projected depth stable.
- Count triangles over several frames of spray. Vary the width of the foam strips while keeping the mesh count fixed, so the variations in the wood and sail inks stay stable.

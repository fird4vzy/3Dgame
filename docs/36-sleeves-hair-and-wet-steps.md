# 36 — Her sleeves, her hair, and her steps in the wet

Two things on the courier that docs/27 left open, and the sound of the rain
under her feet.

## The rolled sleeves

The character sheet has rolled sleeves; the model was a tank top. The
reason was not the texture. Drawing the top's UV layout showed the export
had kept only the tank top's own triangles: none is skinned to an arm, even
though the sleeves' spring bones (`J_Sec_*_LowerSleeve`, `TipSleeve`) are
still in the skeleton. There was nothing to un-hide.

New geometry would have to be skinned, fitted and kept out of the arms. So
the sleeves are painted onto the arms' own skin, the way the top and the
trousers are repainted (`entities/outfit.ts`, `sleeves`). The knit runs from
the shoulder to just above the elbow, with a rolled cuff in a lighter band,
a crease where the roll starts and a darker edge where it ends, and the
skin's own shading kept as the cloth's.

Where the sleeve goes comes from the skeleton, not from guessing in the
texture. Every vertex of the body that is skinned mostly to an arm (upper
arm, forearm, a little of the shoulder) gets its distance from the shoulder
joint toward the elbow, in the bind pose. The arm's triangles are then
filled in UV space with that distance interpolated across them. So the
sleeve ends on one clean line round the arm (`SLEEVE_END`, 0.9 of the way
to the elbow; the cuff from 0.74), wherever the UV seams happen to run.
From the front it reads as one ribbed jumper with the top. A unit test paints
a two-bone arm and checks the upper arm is knit, the forearm bare and the
cuff lighter.

## The hair moves

The hair had been frozen since docs/20. Spring bones assume one fixed down
and a character that does not travel far. Here down points at the middle of
a planet sixty metres across, and she runs round it. With world down and
world space, the solver read her as being flung about and threw every strand
outward into a spiked crown.

Reading the solver (three-vrm 3.5, `VRMSpringBoneJoint.update`) showed how
the parts are laid out. Inertia is worked out in the space of the joint's
`center`; gravity is added in world space. Two changes follow from that
(`VrmCharacter.updateSprings`):

- **Down is her own down**, every frame: the root's −y in the world, not the
  world's. The planet stops pulling her hair sideways.
- **The joints run in a frame of their own.** It sits where she is, a moment
  behind (0.12 s), and never turns. Running steadily round the planet is no
  motion to the hair at all. Turning her head, starting, stopping, a jump and
  a landing are, as they should be. The rest state is taken again in that
  frame after the centre is set. If the centre jumps by more than two metres
  in a frame (a teleport), the hair is put back at rest rather than swung
  from where she was.

Checked in the game standing, running, stopping, jumping and turning, and
standing still on the far sides of the planet. At the Coil her down is
almost at right angles to the world's; at Tidebreak it is nearly upside
down. Both times the hair hangs straight down her back. The model is not
scaled at load, which docs/27 warned spring bones dislike.

## Steps in the wet

When the ground is wet (docs/35), a step splashes:

- the footstep has a wet layer over it, a soft step and two or three tiny
  drops flicked off the sole, at a volume that follows how wet it is;
- the dust puff becomes a little water flicked up and falling back.

Boards are left dry, because they drain. Near a house, drops fall off its
eaves while the ground is wet, one every second or so and faster the wetter
it is. Each is a short rising plink at a point on the roof's edge on her
side (`weather:drip`). Both sounds are made by `tools/generate-audio.mjs`:
the wet step measures a mean of −26 dB with peaks at −6, the drip −22 dB
with peaks at −7, against a grass step's −22 dB and −5.

## Still open

- The sleeves are painted, so they have no silhouette of their own. A VRoid
  re-export with real sleeves would add one.
- The hair does not collide with the lantern she carries.
- The Spire is still bare rock round the lighthouse. Its models need Meshy
  credits.

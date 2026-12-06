# 32 — Small magic: a thread, a feather, a meadow, fireflies, a sky lantern

Five spells for the courier. None of them hurts anything; the game has
nothing to fight. One shows the way, one makes her light enough to reach a
roof, one finds what is lost, one does nothing useful at all, which is the
point of it, and the last is for the festival.

They are our own. Their spirit is the kind of fantasy in which a mage
collects small, everyday spells the way other people collect stamps; their
names, look and rules are this game's.

| Key | Pad | Spell | What it does | Learned |
|---|---|---|---|---|
| 1 | ◀ | **Lantern Thread** 導 | A line of light from her lantern (or hand) to whoever is waiting: the recipient, the giver of the next parcel, the next course lantern, or, with nothing to deliver, the nearest lost shard. Lasts 7 s and follows her. | from the start |
| 2 | ▲ | **Featherstep** 羽 | For 9 s she is light: a held jump rises 3.9 m instead of 1.2 m, she falls no faster than 3.2 m/s and steers more in the air. Feathers drift off her as she goes. | after the first delivery |
| 3 | ▶ | **Meadow Wake** 花 | Flowers open round her feet in a wave, about five hundred in clumps across six metres, in the next colours along each time. They stay. | after the second delivery |
| 4 | ▼ | **Firefly Call** 蛍 | Nine fireflies for each of the five nearest lost things within 40 m (shards, keepsakes, stamps not yet taken) fly out of the lantern and wait over them, blinking, for 22 s, or until the thing is found. With nothing lost nearby it does not go off. | after the third delivery |
| 5 | RB | **Sky Lantern** 灯 | A paper lantern let go from her hands. It drifts off toward the mountain, rising, and goes over the horizon half a minute later. At the festival, in the evenings (docs/33), the residents let theirs go too. | with the last delivery |

On a phone the seals are tapped; with a mouse free of the pointer lock they
can be clicked. Each spell has a sound of its own, synthesised in the
score's key by `tools/generate-audio.mjs --only=sfx_spell`.

## Where things are

- `data/spells.ts` — the five spells (names, seals, cool-downs, durations,
  when each is learned) and the numbers for Featherstep, the meadow, the
  fireflies and the lanterns.
- `game/systems/SpellSystem.ts` — rules only: what she knows, what is cooling,
  what holds. Spells are learned from the number of deliveries made, which
  the save already keeps, so **the save schema did not change**. A cast the
  world refuses costs nothing.
- `game/world/spells/SpellEffects.ts` — asks the world whether a cast can
  happen (a heavy parcel keeps her feet on the ground, as it stops a glide;
  no thread when there is nowhere for it to go; nothing while talking or
  behind the camera) and draws what follows.
- `game/world/spells/LanternThread.ts`, `Meadow.ts`, `Feathers.ts`,
  `FireflyCall.ts`, `SkyLanterns.ts` — the effects. What is lost comes from
  `ShardSystem` and `Activities.hiddenFinds()`, compass or no compass.
- `SphericalCharacterController` takes a `lightness` dependency: gravity,
  jump speed, fall speed and air steering, while Featherstep holds.
- HUD: the spell bar (`ui/hud/Hud.ts`, styles in `ui/theme/tokens.css`), a
  card when a spell is learned, a line when one does not go off.

## What the pictures showed

`node tools/shoot-spells.mjs <outDir>` casts each spell and photographs it.
Four things were only found that way.

**The thread could not be seen.** It first rode a metre over the ground. On a
planet sixty metres round the horizon is about fifteen metres away, and from
behind her the thread runs straight away from the camera, so all of it was
hidden: the near part by her back, the rest by the curve of the ground. A
guide that cannot be seen is no use. It now climbs out of the lantern to
five metres over the first eight, flies at that height, and comes down to
the person waiting. A short span (a neighbour across the square) only
lifts by an eighth of its length. The thread is also never drawn thinner
than about a pixel, so twenty metres off it is a line, not a crawl of dots.

**The meadow did not read as a meadow.** Flowers 26 cm tall, spread evenly at
1.6 a square metre, were lost in grass that reaches her knee. They are now
44 cm and sown in clumps (44 clumps of 7–15, and some loose ones between),
which is what reads as a meadow from a few metres away. Each cast takes the
next palette along — lantern gold, blossom, lavender, sky, coral — so two
meadows side by side never match.

**Featherstep was invisible.** Its light motes are added light, and added light
on a daytime sky is nothing. She now sheds feathers: opaque, paper-white,
outlined like everything else. A freely tumbling feather was edge-on half
the time and read as a scratch; they are drawn turned toward the camera,
and rock and turn from there, as a real one does.

**Scribbles along the thread.** Grass marks itself in the frame's alpha so the
ink leaves it alone (`NO_INK`). Additive blending wrote alpha too, so every
blade behind the thread got an outline. The thread, and the shared particle
system, now add light and leave alpha as it was. The particle fix also
removes faint outlines round grass under any mote: hand-off bursts,
ignition, footstep puffs.

**Fireflies the colour of grass.** Yellow-green, as fireflies are, they could
not be told from the grass they hovered over at midday. The heart of each is
now nearly white, with the green kept in the glow round it, and none is ever
drawn smaller than about five pixels; they hover from 0.9 m up, above the
grass rather than in it.

**Lanterns that left the picture.** The camera's frame reaches about twenty
degrees over the horizon. Rising straight up, the first lanterns were out
of it in ten seconds; climbing at 37 degrees they never came into it at all.
At 23 degrees (0.5 m/s up, 1.2 m/s toward the mountain) the curve of the
planet brings each one down into the top of the picture and carries it on
toward the mountain, and it goes over the horizon about half a minute after
it was let go. Each is turned a few degrees off the line, so a run of them
fans out.

## Measured

- Jump on the Landing, in the game: 1.24–1.27 m on foot, 3.80–3.87 m with
  Featherstep (unit test: over 3.4 m, under 4.5 m, landing under 3.25 m/s).
- Shader programs: 108 at the start, 110 after every spell has been cast;
  the fireflies' and the lanterns' materials compile with the scene, as
  their meshes are in it from the first frame, empty. No light is ever
  added: the lanterns glow with their own paper and a soft added halo.
- About 990 flowers standing after three meadows; capacity 3000, about 63k
  triangles if every slot is full. When the ring is full, the oldest flowers
  close over a second before their slots are reused, so none blinks out.
- With five lanterns let go and the residents' own: ten in the sky at once.
  With every spell learned at the Landing, 45 fireflies at five finds.
- The new sounds sit with the old: mean −18 to −21 dB, peaks −6 to −8 dB
  (the shard chime: −18 dB, −6 dB).
- 299 unit tests. Smoke and playthrough suites pass.

## Still open

- She raises a hand when she casts standing still (the wave clip). A cast
  animation of its own would be better.
- Seen from straight behind, a long thread climbs almost vertically before
  it bends away; from any other angle it reads as an arc. A thread that
  leaned toward the camera's side would read better from behind.
- Meadows are not saved: reloading the game clears them.
- The meadow's wave of light (motes running out over the ground) is, like all
  added light, faint at midday.
- Fireflies waiting over something forty metres off are a few bright dots;
  near, they read as a swarm. Nothing points at finds behind her.
- The festival's residents only let lanterns go within 45 m of her; the
  sky over the far side of the planet stays empty.

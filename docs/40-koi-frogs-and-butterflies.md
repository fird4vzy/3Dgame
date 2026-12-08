# 40 — Koi, frogs and butterflies

The user asked for fish in the water, frogs and butterflies, made with Meshy.
The cats were the only animals on the planet. Now there are:

- koi in four ponds;
- frogs on the ponds' banks;
- butterflies over every district's open ground.

Each kind reacts to the courier.

## The models (Meshy, 45 credits)

They are small props, so each is text-to-3D: a smart-topology mesh (5
credits), then a texture (10). After `optimise-glb` at 512:

| Model | Triangles | Map | File | In the game |
|---|---|---|---|---|
| `koi` | 1,310 | 512 | 77 KB | 55 cm nose to tail |
| `frog` | 1,308 | 512 | 77 KB | 11 cm sitting |
| `butterfly` | 540 | 512 | 80 KB | 18 cm wingtip to wingtip |

The shapes were looked at before paying for textures. The butterfly came out
standing on its tail, wings in the picture plane, as "seen from above" was
read. It is laid flat at load, head forward and patterned side up:
(x, y, z) → (−x, z, y).

Each kind is one InstancedMesh, like the cats, so all of them together are
three draw calls (`game/world/Wildlife.ts`). Only those within 48 m and over
the horizon are drawn. A koi bends as it swims and a butterfly's wings beat
in the vertex shader, from one number per instance. Everything else is the
whole body moving.

Measured on this machine, at the start and by a pond, with them shown and
hidden: 8.1–8.4 ms a frame either way. The shader programs did not change
(118).

## The ponds

A koi pond needs shallow water near a bank someone can stand on, and that is
rarer on this planet than it looks: most shores shelve straight into the
deep. A scan of 9,000 points over the whole planet found 60 such places. The
ponds are the nearest to the districts, kept as data like the stamps
(`data/wildlife.ts`):

| Pond | Where |
|---|---|
| Tidebreak's lagoon | |
| By the Coil | |
| On the far side of Bramblewood | |
| South of the Landing | 55 m out; the Landing has no water nearer |

The first lagoon pond sat on the sea torii, and its koi swam through the
gate's legs. It is now 8 m along the shore from it.

### Koi at the surface

The water is drawn 90% opaque, so a koi a hand's depth under it would not be
there at all. The first ones swam at the surface with their tall fins up,
and from the bank they read as toy sailboats far out on the water.

Now they are flattened to a third of their depth and lie on the surface. A
third of their colour is the water's teal, so from the bank they read as
fish just under it. Where the swell rises over one it goes under for a
moment. Each pond's circle is drawn in toward its nearest bank, a metre off
it, so they are close enough to see.

### Frogs

The frogs sit on that same bank, at the water's edge, facing in. A bank spot
is dry ground less than a metre above the water with water a stride further
in. With the first, tighter rule one pond found room for only one frog.

## What they do

| Who | When she comes near | Otherwise |
|---|---|---|
| Koi | Within 3.2 m, the koi dart three times as fast, tails going, with a plop. | They circle lazily. |
| Frog | Within 2.3 m, it hops a metre away from her. If away is the water, it dives with a plop and comes back to its bank 12–20 s later, once she has gone. | It sits, breathes and now and then turns. |
| Butterfly | Within 1.6 m, one at rest lifts off and one in the air turns away. | It wanders over its patch of ground and every 7–16 s settles on the grass, wings slowly opening and closing. |

The frogs sing in the evening, at night and in the rain: one frog at a time,
every 2.5–7 s, when she is within 24 m of their pond. Its throat fills with
each croak.

The butterflies are only out in dry daylight. They fade away at dusk and in
rain, and the fireflies have the night.

A meadow sown with Meadow Wake in sunshine draws three butterflies to it for
75 s.

The two sounds, a two-note "kerok" and a plop, are made by
`tools/generate-audio.mjs` like the rest. The croak is a nasal tone
clicked about sixty times a second, which is what makes it a frog rather
than a duck.

## Checked

In the game:

- all four koi of a pond darted as she stepped onto its bank;
- a frog beside her hopped 2.2 m into the water and dived;
- a resting butterfly took off;
- at night three croaks came in 12 s and no butterfly was drawn;
- a meadow brought three butterflies.

`tests/unit/wildlife.test.ts` checks:

- every pond is still shallow water with a bank;
- the lagoon's koi keep clear of the gate;
- each koi circle is water and passes near dry ground;
- the frogs sit at the water's edge by the koi;
- the gardens are on dry ground off every house, two per district;
- a startled frog lands farther from her;
- the rules for daylight, rain and song;
- the creatures react with no models loaded at all.

## Still open

- The butterflies do not settle on the Meadow Wake flowers themselves,
  only near them.
- The koi do not see her standing still: they dart only when she comes
  close. Koi in a real pond come up for food.
- Nothing lives in the open sea.

# 37 — The Spire: sea stacks, the keeper's cottage, and a black frame

The Spire was the one district still built from primitives: procedural
boulders round the authored lighthouse. It now has generated stone and a
house of its own, and getting them in turned up two things worth knowing.

## What was made (Meshy, 51 credits)

| Model | How | Size, triangles, texture | Credits |
|---|---|---|---|
| `keeper_cottage` | concept image (nano-banana-2), then image-to-3D, smart topology meshy-t2 + meshy-n1 texture | 3.9 × 3.6 × 4.4 m, 7311 tris, 1024 map, 450 KB | 6 + 15 |
| `sea_stack` | text-to-3D, smart topology meshy-t2, then textured | 1.3 × 4.2 × 1.3 m, 2763 tris, 512 map, 176 KB | 5 + 10 |
| `rock_cluster` | the same | 3.0 × 1.6 × 2.6 m, 3284 tris, 512 map, 134 KB | 5 + 10 |

The cottage followed the house rule for anything the player stands next to:
a concept first (`tools/concepts/keeper_cottage.png`), then image-to-3D. The
concept had smoke rising from the chimney, and a generator would have
modelled it as a grey lump, so it was painted out on a copy first
(`keeper_cottage_nosmoke.png`). Rocks are props, and text-to-3D is good
enough for them. Each output went through `tools/optimise-glb.mjs` (512 for
the rocks, 1024 for the house) and `tools/shoot-model.mjs`.

## Where it all goes

The districts are wide. The Landing's houses reach to within ten metres of
the lighthouse, and the Spire's own scatter had been laid out without
knowing it: one of its boulders stood inside a townhouse. The Spire is now
laid out last, round everything the others placed. Its rocks are kept four
metres from every other district's house, lamp and stall (the nearest ends
up at 4.07 m), and the cottage takes whichever side of the tower is clearest
(14.7 m from the nearest neighbour). The cottage sits 8.4 m from the tower,
door toward it, on its own levelled pad. Tall stacks stand only on the
headland, within 22 m of the tower. Further out, where the Spire's ground
runs into its neighbours', there are only low boulders.

Rocks are bedded into the ground (`sink`, a new option on
`loadInstancedProp`): set down on a slope by its lowest point, a rock stands
on that point with the rest of its foot in the air. `probe-grounding` at the
Spire, which now takes a district to stand in, measures:

- the cottage: a gap of 0.04 m at most;
- the stacks: bedded 0.31 m;
- the boulders: bedded up to 0.39 m, with one corner of one 0.17 m clear of
  the slope, which on a round boulder is just its shape.

The cottage paints its lattice windows a warm cream (2.0% of its texture,
hue 28–56°, saturation 0.18–0.62). A rule in `WindowGlow` lights them at dusk
once the Spire is lit, and the rain gives it a roof like the other houses.

## The black frame

With the new rocks in, every frame near the Spire came out black, and only
with post-processing on. Turning the models off one at a time found it.
Generated meshes carry degenerate triangles, and a vertex that touches only
those has a normal of length zero. The stack had 240 such vertices, the
cottage 27. The shader normalises a zero vector into NaN, so the pixel is NaN,
and bloom's blur spreads one NaN pixel over the whole frame.
`styliseModel` now mends such normals on load (`repairNormals`): each takes
the normal its neighbouring faces give it, or straight up if it has none
worth the name. Every imported model passes through it, so the next
generated model cannot do this.

If a frame goes black near something new, turn post-processing off. If the
frame comes back, look for NaN in what was added.

## Tools on this machine

The model preview page (`tools/model-preview.html`) failed under a dev
server started from Git Bash: Vite's inline-script proxy for HTML pages
other than `index.html` looked the page up under `C:/` while it had been
registered under `c:/`, and the tools timed out. It is the drive letter's
case again (docs/35). A server started from PowerShell serves it; set
`LUMENPOST_PORT` to point the tools at it.

## Still open

- Bea's NPC still stands where she always did. She could be at the cottage
  door when she is not up the tower.
- The stacks are 4.2 m. The lighthouse still dominates, but from the far
  side of the headland one could crowd it.
- The Landing's houses stand right up to the Spire, and that is a layout
  question for the whole planet, not this district.

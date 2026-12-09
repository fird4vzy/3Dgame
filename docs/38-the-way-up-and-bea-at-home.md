# 38 — The way up to the lighthouse, and Bea at home

docs/37 left Bea standing where she always had. Two things were asked for
next: Bea at her cottage door when she is not up the tower, and a stone path
with lanterns to the lighthouse.

## What is there now

- **The path.** 17.6 m of stone from the edge of the Landing to the
  tower's door. It leaves the door, bends once and runs out toward the
  Landing (`layout.ts`, `planSpire`; painted by the terrain like the shrine's
  sandō, 1.7 m wide). The Spire's lamps line it: five along it on alternate
  sides, and one by the keeper's door. A pair of stone lanterns (`ishidoro`)
  stands where it leaves the open ground, and another pair either side of
  the tower's door.
- **The cottage beside it.** The keeper's cottage now stands beside the
  path, 11.1 m from the tower, its door to the stones, with a 1.7 m branch
  from the path to its step.
- **Bea at home.** She waits at the tower's door while the courier carries
  her the last lumen (`c05_spire`), as the contract says. The rest of the
  time she stands at her own door, looking down the path toward whoever is
  coming (`PlanetScene.updateBea`). She is placed at once on load. After
  that she moves only while the courier is more than 20 m from both places,
  so nobody sees her blink across. Postmaster Odd, who hands over the last
  lumen, stands about 40 m away, so she is at the tower before the courier
  can see it. The compass follows her, because it reads her live position.
  Her small talk knows where she is: once the Spire is lit, "I sleep down
  here now."
- **The spinning top.** Its hint says "halfway up the long climb to the
  lighthouse", and it lay by the tower's door, next to a lamp. It is now
  beside the path, halfway up, 0.9 m off the stones.

## The path ran through a house

The first version laid the path out of the tower's door, which faces the
frame's `along` (the model's +Z), toward the Landing. The shots from the
path showed a dark-roofed house with lit windows standing right in front of
the tower. That could have been the keeper's own cottage, so the shots
settled nothing. A top-down map of the ground round the tower settled it.
The map was drawn in text: sea, beach, high ground, and every house, stall,
lamp and rock as a letter. It showed:

- Landing houses 9 to 12 m out in front of the door. One stood on the
  door's own line.
- The path passing 2.6 m from that house's middle, which is through its
  eaves (a Landing house is up to seven metres across).
- The cottage behind the tower, where docs/37 had put it (the clearest side).
  So the branch from the path to its door ran straight through the tower.

Turning the path's way in off the Landing's line did not help, because the
crowded stretch was the one right outside the door, which no turn moves.

So the door, the path and the cottage are now chosen together:

1. Every door bearing (24) is tried against every way in within a quarter
   turn of the Landing's line (19). Each path runs out of the door, bends
   halfway round to the way in at 11 m, and ends 20 m out.
2. A path counts if it stays out of the sea, keeps 1.8 m (half the path and
   a pace) from the edge of every other district's house, stall and lamp,
   and leaves room beside it for the cottage. The cottage needs a spot,
   4.6 m off the path's middle, at least 4 m from the edge of anything.
3. Of the paths that count, the one that comes most nearly from the Landing
   and bends least wins.

The tower turns to face the winner (`approach.doorYaw`). It is round, so
nothing else about it changes. Paths no better than the best so far are
dropped before the sea and the cottage are checked, and the whole search
takes 2 to 5 ms of the layout's 40.

Each thing is measured from its edge, not its middle, and each kind has its
own reach (`Footprint`):

| Thing | Reach |
|---|---|
| Landing house | 3.5 m |
| Other districts' props | 2.5 m |
| Stall or bench | 1.5 m |
| Lamp | 0.4 m |

A single blanket radius is wrong in both directions. Five metres lets the
path run under a big house's eaves, and it forbids squeezing past a lamp
post. Measured on the layout that won:

- the door faces 60° round from `along`;
- the nearest house is 6.66 m from the path's middle, 3.2 m from its eaves;
- the nearest stall is 2.3 m from its edge;
- the nearest lamp is 3.96 m from the path;
- the cottage's nearest neighbour is 6.9 m from its edge.

Seven lamps were planned at first, and on a path this length two of them
stood 1.5 m apart: the one by the keeper's door, and a path lamp on the
cottage's side. There are six now. Any path lamp that would stand in the
branch, or within 2.2 m of the lamp at her door, goes to the far side of the
path instead.

## What the tests could not see

Every number above came out of the layout without complaint. Only the map
showed that the path ran through a house's eaves and the branch through the
tower. Now `tests/unit/spire.test.ts` checks the layout itself:

- the door faces the path;
- the path passes every other district's house, stall and lamp with a pace
  to spare, and stays out of the sea;
- the cottage stands beside the path, facing it, and its branch never
  crosses the tower;
- the lamps stand clear of each other, the lanterns and the stones;
- Bea's two places are at the two doors;
- the spinning top lies beside the path, halfway up.

The top's position is a fixed latitude and longitude taken from this layout,
so if the path ever moves, that test fails first.

## Still open

- Bea is still drawn with Postmaster Odd's model: an old man with glasses.
  She needs a model of her own, an elderly woman in a keeper's coat. That
  means a concept image, then image-to-3D, the way the cottage was made
  (about 21 Meshy credits).
- The path's far end stops in the grass at the Landing's edge. The Landing
  has no streets for it to join; that is the same layout question docs/37
  left open.
- The stamp "The Old Lighthouse" stands on the far side of the tower from
  the door now.

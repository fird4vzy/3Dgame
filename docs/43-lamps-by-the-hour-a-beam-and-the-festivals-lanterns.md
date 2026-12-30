# 43 — Lamps by the hour, a beam for the lighthouse, and the festival's own lanterns

Three things about the light, all of them things a lantern festival ought to
have had from the start. No Meshy credits: everything here is geometry made
in code and light the game already had.

## Lamps by the hour

Lamps in a lit district burned at full strength all day. Noon had yellow pools
round every post, and lighting a district at eleven in the morning changed
nothing you could not have missed.

`lampsBurn(sunHeight, weather)` says how brightly lit lamps burn: nothing
through the day, coming up from about half past four, 0.61 at the festival's
hour, full from sunset to sunrise. A downpour brings them on at noon (0.6), and
so does thick mist (0.4). The paper keeps a sixth of its glow by day, so a lamp
that is lit still differs from one that is out.

A district that has just been brought its light burns at full strength
whatever the hour, and settles to it over seven seconds. The delivery is still
the thing that lights the lamps.

## Grass under a lamp

It was the colour of a highlighter pen: sampled at `135, 111, 0` a few steps
from a lamp. Amber light on spring green leaves red and green and no blue at
all. The lamps are a little redder (`#ffae78`) and dimmer (13 cd, from 16),
and the night paint (`nightPaint`), which decides what stays warm in a blue
night, now knows lamplit grass when it sees it — as much red as green, hardly
any blue — and mixes it to an olive. That has its own amount, how much the
lamps are what lights the ground, because it is needed from sunset, before the
night itself.

The same rule had the edges of every lamp's pool painted as moonlight, since
it went by brightness. By colour, the pools reach as far as the light does.

## The beam

`LighthouseBeam`: two shafts back to back, 62 m long, a turn in 26 seconds.
Each is an open cone drawn as light in the air, brightest where the eye looks
through most of it and nothing at the edge. A little on a clear night, a solid
bar in mist or rain. When a shaft swings across the camera the lamp flares.

- The first version had stripes along it. The triangles are sixty metres long
  and a hand wide at one end, and a normal interpolated across one of those is
  not the cone's. It is worked out per pixel now, from the place on the cone.
- It adds light and leaves the frame's alpha alone, which is where the ink
  line keeps its mask.
- Any `pow` in it is of a clamped value. The power of a negative is not a
  number, and one such pixel is enough for the bloom to black out the frame.

## The strings

There was not a festival lantern on the planet. Now 257 paper lanterns hang on
32 cords between 40 bamboo poles, two in three cream and one red, with 祭 on
two sides, and paper wishes tied to the leaves at the pole tops.

They hang from the first minute, dark, which is the state of the festival the
story opens on. A delivery sends the light running outward from whoever took
the parcel, lantern to lantern. From then on they burn like the lamps.

`garlands.ts` decides where, from the finished layout, so it only fills space
nothing else has taken:

- a mast beside whoever is waiting, with strings down to a ring of poles, in
  the Landing (between Odd and Mara), the Coil and Tidebreak;
- across the shrine's approach, between its gates;
- from side to side up the path to the lighthouse;
- from the tower's gallery down to a ring of poles round its foot;
- one string across the top of the game's first picture, from a pole just out
  of frame on the left to one at its right edge, over Odd, his office and the
  mountain. No pole is planted in the middle of that picture. There is a pond
  on the right, so that pole stands in its shallows.

Every cord hangs with as much sag as there is room for. A lantern never hangs
under 2.5 m, over her head and the camera's, or in a house or a tree. One that
does come up against the lens draws itself in. Tests check all of it.

The lanterns light nothing themselves. Each mast has one light in the lamps'
pool, high and even (`userData.candela`), so the number of lights in the scene
stays what it was.

Cost, high tier, 1600×900, median of eight runs: 2.38 ms a frame with the
strings and 2.30 without at the start of the game; the beam is inside the
noise. Planning them takes about 40 ms at load.

## Two things found on the way

- The glow round a sky lantern and a firefly was a disc of squares: a 32-pixel
  data texture drawn unfiltered, which is what a data texture is unless it is
  told otherwise.
- The opening spot, her heading and the camera's are in `world/opening.ts`
  now, since the strings have to know the first picture too.

## Tools

The layout can be looked at without the game: a page that imports
`world/layout.ts` and `world/garlands.ts` from the dev server draws a map of
all five districts in under two seconds. Every wrong place for a pole was found
on that map and not in a screenshot.

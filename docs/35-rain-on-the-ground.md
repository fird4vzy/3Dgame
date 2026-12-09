# 35 — Rain on the ground, roofs that keep it off, and a film of a day

The weather of docs/34 left two things that a rainy evening shows at once.
The ground stayed as dry as on a fair day, and the rain fell straight
through the roofs. Both are done. There is also a tool now that films a day
going by.

## Wet ground and puddles

The ground darkens as it wets, following `weather.state.wet`. That is
wet within twenty minutes of rain and dry about two and a half hours after
it. On flat bare ground — tracks, sand, the yards, wherever the terrain's
`grass` attribute is low and the surface faces straight up — puddles open
in blobs of world-space noise. A puddle is dark water with the sky in it:

- its own colour drops to a third;
- the colour of the air at that hour is added as reflected light;
- each light near enough to be lent a point light (LightPool) puts a sharp
  glint in it where the angle is right, as the sun or the moon does.

At night that is a lamp's reflection in the wet path. It is all in the
terrain's own shader (`PlanetTerrain`, `wetUniforms`) behind a branch on a
uniform, so a dry day costs nothing. It compiles with the rest: still 112
programs.

The pictures showed one thing on the way: an overcast night was brighter
than a clear one. The deck had been spreading the sky's light about at every
hour, which is right by day. At night it should take the moon and the stars
away, so the sky's light now dims under a deck after dark. A rainy night is
the darkest the game has, and the lamps the warmest thing in it.

## Roofs

Each house that loads, the townhouse, the shop and the shrine, gives the
rain a shelter: a disc a little inside its widest footprint, up to its eaves
(80% of its height). There are 31 at the Landing and the shrine in the wood.
The eight nearest the camera go to the rain's shader each frame, and a
streak inside one of them folds away like a streak past the shower's
amount. Standing at a house's edge, the rain stops at its roof.

## Filming a day

`node tools/film-day.mjs <out.mp4>` stands her at the Landing facing the
mountain and runs the clock 20 times faster from half past six for 24
hours, which takes 48 s. The camera pans slowly either side of the
mountain. The weather is ordered along the way: cloud at half past twelve, a
shower after one, clear for the golden hour and the night, mist before dawn.
Every district is lit, so the fireworks and the lanterns go up and the
windows light.

It records the game's canvas itself, through MediaRecorder at 9 Mbit/s
streamed to disk, so the HUD is not in it. Playwright's own recording was
the alternative, but it is a screencast of JPEG frames. The tool then writes
an H.264 MP4 that plays on a phone (1280×720, 30 fps, about 43 MB; at CRF 27
it is about 14 MB).

The clock and the weather gained one hook each for it: `DayClock.speed`, a
time-lapse factor, and `Weather.forecast(kind, hours)`, which brings a kind
in over the usual half hour.

## Still open

- Rain still falls under trees.
- Puddles do not ripple.
- The houses do not drip from their eaves.

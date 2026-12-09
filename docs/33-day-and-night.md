# 33 — Day and night

The planet had moods, but no hours. The sky went from a pale dormant
morning to an awake afternoon as districts were lit, and to a golden evening
with the last one. Now the day turns. The sun crosses the sky and goes down
beside the mountain. The moon comes up over it, and the stars come out
behind the clouds. A district that is lit is an island of lamplight in a
blue night; one that is not is dark. Progress still picks which day it is.

## The day

A day is about sixteen minutes: 967 s. The hours are not all the same length.

| Hours | Real seconds an hour | What it is |
|---|---|---|
| 07–16 | 42 | the day: about 5.6 minutes with the sun over 25° |
| 16–19:30 | 66 | the long evening: golden hour, sunset, blue hour |
| 19:30–04 | 28 | the night |
| 04–07 | 40 | dawn |

A run starts at 09:00. Sunset comes 7.1 minutes in, and full night (stars
at full) 8.2 minutes in. It lasts 5.1 minutes. The evening's golden hour (sun
under 11°) lasts a minute.

**The sun** rises behind her left shoulder as she faces the mountain. That
is the opening view: the postmaster, his office and Fuji all in the light.
It stands at 56° to the mountain's left at noon, which is where the old
fixed sun was, and sets about 20° to the mountain's right. **The moon**
keeps a lower arc of its own. It is up from 18:30 to 05:30, and at midnight
it stands 27° up, a little left of the summit: the old picture of the two of
them.

Directions live in the sky's own frame, the one carried with her
(docs/30). So walking never moves the sun, the moon or the stars. Only the
hour does, and only turning the camera turns them.

## The light

**Four moods, walked by the sun's height.** Day (dormant or awake, by
progress) → golden hour → blue hour → night. Each is the whole sky at a
height (the sine of the sun's elevation 0.42, 0.16, −0.10, −0.28), and they
blend between. The festival's golden evening became the golden hour. Morning
and evening run through the same moods.

**One light casts the shadows,** as before. It is the sun's until the sun is
2° below the horizon, then the moon's. Neither gives any light at that
moment (`LIGHT_HANDOVER`; a unit test checks the light never steps). No
light is added: shader programs stay at 108 at every hour of the day.

**The clouds and the mountain are lit from one side**: the sun's by day, the
moon's by night. That side would flip from one to the other, so the shading
is flattened to nothing at the blue hour (`skyLightStrength`). The sky is
flat then anyway, and nothing visibly turns over. The sun's glow outlasts its
light by the length of the afterglow: a rose band where it went down, gone
by night.

**Stars, a Milky Way and the moon are painted in the sky shader.** They are
not points in front of it, so the clouds and the far ridges cover them the
way they should. A star is never drawn smaller than about a pixel, so it does
not crawl. Their branch costs nothing by day.

**The sky is captured as light again** when the sun has moved 2° or risen by
a hundredth. By day that is about every six seconds; at dusk, every second
or two.

## What the pictures showed

`node tools/shoot-day.mjs <outDir> [hours]` shoots three views (toward the
mountain, away from it, down a lit street) at any hours, all on one sheet.

**Green grass at night read as afternoon.** Grass under blue moonlight is
still green, only darker. The first night was a navy sky over a bright
yellow-green field. No amount of moonlight colour fixes that: blue light on
a green surface gives dark green. Painted nights are blue because the
painter repaints them. So the grade does the same (`GradeEffect`, `night`).
What the moon lights moves most of the way to a blue of the same
brightness. What a lamp lights keeps its colour, and so does whatever is
blue already, the sky and moonlit snow. A lamp is told from the moon by
brightness, or by a red hue that is not dim. The grade is post-processing,
so the low tier, which has none, keeps green nights.

**A red gate stayed red.** The first lamp test was hue alone, so the sea
torii glowed scarlet under the moon. Gated by brightness as well, it is the
dark red a gate is at night.

**Yellow counted as warm.** Olive grass at dusk passed for lamplight and
stayed yellow. Lamplight now has to be redder than it is green.

**The moon washed out.** At three times the sky's brightness it was a white
disk with no seas. It is drawn at 1.35 now; the glow round it does the
blooming.

**The look tools were photographing the menu.** Since the intro arrived
(docs/30), Begin opens a story page that pauses the world under it. The
tools hide the interface, so nothing ever dismissed it. Every shot was the
frozen frame the menu left behind: a daytime sky with the menu's stars
pasted over it. `tools/lib/game.mjs` now opens the game the way a player
does: Begin through the DOM, then the intro dismissed until the world runs.
It also holds the four moods (dormant, awake, golden, night), each with its
hour. `shoot-moods`, `shoot-lagoon`, `shoot-player`,
`probe-character-light` and `shoot-day` use it. `shoot-spells` holds 11:00
for its shots and 20:12 for the festival.

## The festival keeps the evenings

The last district lit runs the day on to the golden hour. Measured from
noon: 12:05 to 17:18 in six seconds, eased at both ends, then on at the
evening's pace. Fireworks and the residents' lanterns follow the evenings
from then on. Fireworks run from the golden hour into the small hours (7
bursts in 9 s at 20:24, none at noon), and the dawn is left quiet. A save
loaded after the festival just starts at 09:00 and waits for the evening.

## Settings

**Day and night** (on by default). Off, the day stays where it is if it is
day, or runs on to mid-morning if it is night. Once every district is lit,
it holds the festival's golden evening, which is how the game looked before.
The setting is a new field in `SettingsData`. Older saves get it from the
defaults merge in `migrateSave`, so the save version did not change. The
hour itself is not saved: a load starts at 09:00, like a new run.

## Where things are

- `game/world/DayCycle.ts` — the clock (`DayClock`: turning, hurrying,
  held), the pace, the sun's and the moon's arcs, and the handovers.
- `game/world/Environment.ts` — the moods (`TWILIGHT` and `NIGHT` are new;
  the old `DAWN` is `GOLDEN`), the moon's light, and which light casts the
  shadows.
- `game/world/Skydome.ts`, `Fuji.ts` — the moon, stars and Milky Way, and
  clouds and snow lit from the moon's side.
- `engine/render/GradeEffect.ts` — the night grade; `PostFX.setNight`.
- `game/world/Fireflies.ts` — the ambient fireflies are twice as many after
  dark and brighter. They now add light without writing over the ink's mask,
  as the particles do (docs/32).
- `PlanetScene` — the clock (`scene.clock`), the festival evening, and
  `setDayCycle`. Tools stop the hour with `scene.clock.hold(hour)`.

## Measured

- Shader programs 108 at every hour, every view.
- No night cost showed. In one session at the lagoon, the heaviest view
  (the water draws the scene twice), 13:00, 17:18 and 23:00 all ran at
  5.5 ms a frame. That is this display's refresh interval, so any difference
  under it cannot be told apart. Runs made while the GPU was busy with
  something else swung between 4 and 22 ms, at every hour alike. The star
  field is skipped by day, and the Milky Way's noise is worked out only
  inside its band. Not yet measured on integrated graphics.
- The courier, by `probe-character-light` (skirt / back, sRGB):
  - dormant: 65,36,7 / 18,15,12
  - awake: 103,61,11 / 26,16,16
  - golden: 113,51,0 / 56,35,15
  - night: 37,20,25 / 13,13,19

  At night she is a figure against the lamplight, darker than by day but
  not a hole.
- 318 unit tests (19 new: the pace, the arcs, the handovers, the festival's
  hours, the clock). Smoke and playthrough suites pass.

## Still open

Most of this list is done in [docs/34](34-weather-windows-and-the-hour.md):
weather, lit windows, blue nights on the low tier, the hour shown and saved,
and the shadow cost at a low sun, which was counted and does not change.

- No weather.
- Houses have no lit windows of their own. Lamps light their fronts, and the
  machiya's painted windows read as lit, but a lit district at night is lit
  by its street lamps alone.
- The low tier has no post-processing, so its nights are dark green rather
  than blue.
- The hour is not saved, and nothing on screen tells it but the sky.
- A low sun or moon tilts the shadow box through more of the planet, so more
  is drawn into the shadow map. The festival's golden sky always did that;
  now every evening and every night does. Not measured on the laptop.
- Seen from straight behind at night, she is mostly silhouette. Her own
  lantern, when she carries a parcel, is the only light that travels with
  her.

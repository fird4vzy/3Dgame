# 34 — Weather, lit windows, and the hour on the HUD

This picks up the open list of docs/33. Four items are built: weather, lit
windows, blue nights on the low tier, and the hour shown and saved. The fifth
was a question, whether a low sun or moon makes the shadows dearer, and it is
answered by a measurement below.

## The hour

**On screen.** A small pill sits over the minimap: a window on the sky and
the hour beside it, in ten-minute steps (`ui/hud/DayDial.ts`). In the window
the sun or the moon rides its arc over a hill, the sky takes the hour's
colours, a few stars come out after dark, and cloud and rain show when there
is cloud and rain. It is drawn on a 30-pixel canvas only when what it shows
changes. On a phone it fits between the book and pause buttons and the dial.

The first version painted the old sky after a jump in the hour. It read the
sun's height from the sky, which is computed later in the frame than the
HUD, so at the jump it drew the new hour over the old sky. That sky then
stayed until the next ten-minute step. The scene now gives the HUD the sun's
height worked out from the hour itself (`PlanetScene.dayReading`).

**In the save.** `progress.hour` is the hour she left the world at, or null
for a world not yet visited (it opens in the morning). The save is now
version 4. The migration from 3 has nothing to convert, and `fill` supplies
the null, as it supplied the journal in version 3. The hour goes into the
save every ten seconds of play and on quitting to the menu. A reload opens at
the hour it left, with fair weather.

## Lit windows

The houses are generated models with one painted texture each, and no idea
which part of it is a window. But the painter knew. The townhouse's windows
are painted as lit, small cells of warm yellow, and the shrine's walls are
paper. Counted on the textures:

- the townhouse is 1.8% window yellow (hue 38–58°, saturation over 0.6,
  value over 0.8);
- the shrine is 3.2% pale paper;
- the shop with the curtain has neither (0.03%), so it has no rule; its
  lamps light it.

`game/world/WindowGlow.ts` adds a rule to the material's shader. It picks
that colour out of the texture as it is drawn and gives it emissive light,
tinted by the painted colour. They light from about sunset
(`windowsLit`) in a district that is lit. Nothing is added to the scene. The
houses all stand in the Landing, so one level per material is enough; the
shrine in the wood has its own material, lit with Bramblewood.

## Blue nights on the low tier

The night grade (docs/33) is post-processing, and the low tier has none, so
its nights stayed green. The same function (`engine/render/nightPaint.ts`)
now also runs at the end of every material's fog chunk. That is where the
atmosphere already lives, so every material has it. It is switched on only
when there is no grade pass (`atmoNight`). The colour there is
display-encoded; squaring it is near enough to linear for the purpose.
Shader programs on the low tier stay constant: 72 at every hour and in
every weather.

## The shadows at a low sun

The worry was that a low sun or moon tilts the shadow box through more of
the planet, so more would be drawn into the shadow map. That is cost a
laptop would feel. It cannot be timed here: this machine has only the RTX
card, and the laptop with integrated graphics is another machine. The work
itself can be counted, though, and it does not depend on the GPU. A probe
wrapped the shadow pass's draw calls and counted draws and triangles at
seven hours, on the medium tier:

| View | Every hour, 13:00 to 01:00 |
|---|---|
| The Landing | 99–100 draws, 272–276k triangles |
| Tidebreak | 90 draws, 125–128k triangles |
| Bramblewood | 95 draws, 205–218k triangles |

It does not change. What goes into the shadow map is what the horizon
culling left standing near her, whatever the angle of the light.

## Weather

**Kinds.** Fair, cloudy, rain and mist, each a set of three numbers: cloud,
rain and mist. A fourth, wet, follows the rain up in twenty minutes and
dries over two and a half hours (`game/world/Weather.ts`). The forecast is
laid out in game hours, so it keeps to the day:

| Kind | Lasts | May come next |
|---|---|---|
| fair | 3–7 h | cloudy 60%, fair 40% |
| cloudy | 1–2.5 h | rain 50%, fair 50% |
| rain | 0.8–2 h | cloudy 60%, fair 40% |
| mist | 2.5–4 h | fair |

Mist only forms between one and five in the morning. A change takes exactly
half an hour of the clock (15–35 s of play), at an even pace. It rains about
a tenth of the time; a unit test holds it between 3% and 20% over thirty
forecasts. The first morning of a run is always fair until 13:00. The last
delivery clears the sky for the festival, and from then on the evenings stay
clear. Settings can switch the weather off.

**The sky.** The pictures showed three things.

- *A rain sky read as white cumulus on a dark one.* Each colour had been
  greyed toward its own brightness, and the gaps between the clouds were the
  dark of a deep blue zenith. An overcast is one even grey, as bright as the
  air is at that hour. The sky and the cloud deck now go to that grey, and
  the land goes grey toward its own brightness.
- *The mountain stood clear through the rain.* The far country's haze barely
  reaches the summit; that is how it should be on a fair day. Two veils were
  added to the sky shader. In rain the rain veil covers the whole far
  country, summit too. The mist veil lies in the valleys and leaves the
  mountain standing over the mist: Fuji over a sea of cloud at dawn.
- *The grass stayed the green of a sunny day.* The light on it dims, but the
  painted green is the same. The grade now gives an overcast less colour and
  a little less contrast (`GradeEffect.setOvercast`).

The deck also hides the stars, the moon and the moon's light. The night grade
reads the dark, not the stars, so a rainy night is still a blue one.

**The rain** is thin streaks in a box round the camera, 26 m across and 16 m
tall (`game/world/Rain.ts`). There are 700, 1500 or 2400 by tier, and a light
shower draws only the first part of the list. It is all on the GPU. Each
streak is four random numbers, and the vertex shader works out where it is
from the time. It wraps it round the camera but keeps it fixed in the world,
so the rain does not walk with her, and turns it to face the eye, never
thinner than about a pixel. One draw call, nothing written per frame. It
blends without touching the frame's alpha, so it does not outline the grass
for the ink (docs/32). Streaks are pale by day and dim at night. In one
session, a clear frame and a rainy one could not be told apart: 8.3 against
8.3–8.4 ms (median) on the high tier with 2400 streaks, 5.6 against 5.6 on
the low tier with 700.

**The sound** is a rain bed: a steady bright hiss, a softer body under it and
a scatter of close drops, made by `tools/generate-audio.mjs`. It lies over
whichever district's bed is playing, as a layer of the ambience
(`AmbienceDirector.addLayer`, `setLayer`). It measures a mean of −20.5 dB
against the beds' −22.7 to −25.5, so it plays at 0.7 of the rain. It falls
silent with the beds in the menu.

**The rest.** The ambient fireflies keep in out of the rain, and the HUD's
sky window greys over and rains. Tools hold the weather fair unless told
otherwise (`setMood`, `shoot-day --weather=`), so their shots stay
comparable.

## The festival's card waits for the evening

The last district catching now starts the run to the golden hour at once, so
the lamps and the sky turn together. Before, it waited for the ignition to
finish. The route report card used to come down 4.2 s after the last
delivery. That would now be in the middle of the time-lapse, so it waits
until the golden hour arrives, then 2.6 s more for the first fireworks.

## Measured

- Shader programs: 112 on the medium and high tiers and 72 on the low tier,
  at every hour and in every weather. The window rule adds three variants
  and the rain one, all compiled with the scene.
- 331 unit tests (13 new: the forecast, its transitions and its rules, the
  version-4 save, the clock label). Smoke and playthrough suites pass.

## Still open

Puddles and roofs are done in [docs/35](35-rain-on-the-ground.md).

- Puddles and wet surfaces: the ground does not shine when wet (the state
  is there: `weather.state.wet`).
- Rain falls through roofs; there is no occlusion.
- No thunder. Kept out on purpose for now.
- The shop with the curtain has no windows to light.
- Frame time on integrated graphics is still unmeasured; the shadow work is
  counted above, but not timed.

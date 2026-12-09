# 41 — Residents at their size, Bea's lamp, thunder, and koi that come to you

The user sent a screenshot from the path to the lighthouse: Bea beside the
courier, half her height. "From the screenshot you can see you got the sizes
wrong."

## Every resident was the size of its file

Measured in the game, with the courier at 1.69 m:

| Resident | Fitted to | Drawn at | After the fix |
|---|---|---|---|
| Odd | 1.6 m | 1.92 m | 1.59 m |
| Mara | 1.62 m | 1.90 m | 1.63 m |
| Wren | 1.5 m | 1.92 m | 1.5 m |
| Finn | 1.58 m | 1.92 m | 1.58 m |
| Sol | 1.6 m | 1.91 m | 1.62 m |
| Bea | 1.5 m | 0.99 m | 1.49 m |

The loader fits a model to its height by scaling the model's root
(`styliseModel`). Each resident's idle then breathes by setting a scale on
that same root, `1 + sin(t) × 0.011`, every frame. That threw the fitted
scale away and left each model at whatever size its file happened to be.
Four of the old models came out a head taller than the courier, which nobody
caught because they all matched each other. Bea's file, from Meshy in docs/39,
is normalised to one metre, so she came out a child.

The model now keeps its fitted scale, and the breathing and the turn toward
the player move a wrapper round it (`PlanetScene.loadVillagerModels`). A
measure of every body afterwards matches its fitted height to within 2 cm.
The anchoring had survived the bug, because `styliseModel` puts the feet
offset on the children in root-local units. So nobody had sunk into the
ground: they were simply the wrong size.

The street lamps in the same shot look huge too. They are 2.94 m, the same
everywhere, and they loom only because the follow camera stands right
beside them.

## Bea's lamp

The keeper carries a brass oil lamp. There is now a flame in its glass
(`bea-flame`, a small emissive sphere where the model has the glass:
0.66 m up, 0.14 m in front of her). It is faint by day and full from dusk,
every evening, whether or not the Spire is lit: the lamp is hers, not the
district's. It is a child of the wrapper, so it turns with her when she
turns to someone. It adds no light to the pool, only bloom.

## Thunder

docs/34 left the rain without thunder. In a downpour (rain ≥ 0.75; a shower
stays a shower) a strike comes every 14–44 s, the first after 10–22 s
(`game/world/Storm.ts`):

- The sky flickers two or three times in a quarter of a second. The second
  flicker is the weakest, because a strike is not one flash.
- `Environment.flash` lifts the sky's three colours toward a pale cold white
  and the hemisphere light up to sixfold. The flash fades in a fifth of a
  second, and the haze, and so the fog, flashes with the sky.
- The thunder arrives 0.6–3.8 s later, as long as the strike was far. A near
  one is louder (`sfx_thunder`: a crack and a long low roll, made by
  `generate-audio`).

No bolt is drawn: the light is the strike, which is what is seen of most of
them. A night downpour's frame goes from a mean luma of 40 to 60 at the
flash.

## Koi that come to her

docs/40's koi darted whenever she was within 3.2 m, and kept darting for as
long as she stood there. Pond koi do the opposite: they come up to whoever
might feed them. Now:

- They scatter only from someone who comes running, faster than 2.2 m/s.
- When she has stood still on their bank for a second and a half, they swim
  round to the side of the circle facing her, each to its own place in the
  crowd, out to its edge, and turn to face her.
- They go back to circling when she moves off.

In the game all four of the Bramblewood koi were at her feet nine seconds
after she stopped.

## Tests

- `tests/unit/storm.test.ts`:
  - no strikes in a shower;
  - two or three flickers to a strike;
  - the thunder after each flash by the time sound takes over its distance.
- `tests/unit/wildlife.test.ts`:
  - koi scatter from a run down to the bank;
  - koi stop scattering and gather round someone standing.
- The residents' sizes were measured in the browser; there is no unit test
  for them.

## Tools

`openGame(page, { lang: 'ru' })` from docs/39 could not open the game in
Russian: it found the menu's and the intro's buttons by their English
labels. It finds them by their place now (the menu's primary button, the
intro's one button), so either language opens.

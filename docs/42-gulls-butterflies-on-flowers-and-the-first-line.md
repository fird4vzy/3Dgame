# 42 — Gulls over Tidebreak, butterflies on the flowers, and the first line in Russian

The last list of what was left, done in one go, after the branch was merged
into `main`.

## The branch in `main`

`claude/browser-game-design-tm60li` had never been merged: 60 commits, from
the walk cycle to the koi. `main` was an ancestor of it and had not moved,
so the merge is a merge commit (`b0b067a`) whose tree is the branch's. It
was made without checking `main` out, so the running dev server never
served old code. It has not been pushed.

## Gulls (Meshy, 15 credits)

A text-to-3D smart-topology shape (5 credits), looked at, then textured
(10 credits):

- a gliding herring gull: white, pale grey wings with black tips, a yellow
  beak;
- 986 triangles, one 512 map, 62 KB;
- head forward and wings across already, so it is only centred;
- its wings bend at the shoulders in the vertex shader, like the
  butterfly's (the hinge is now a parameter: a butterfly's is a centimetre
  out, a gull's 6–18 cm).

Four gulls wheel over the sea off Tidebreak, all one way round as a flock
does, at about 5 m/s.

- **Where.** The circle is centred 3 m beyond the sea gate. The first
  centre, 12 m beyond it, left them specks from the beach; now the circle
  crosses the shore and they pass over whoever is standing there. Radius
  8–14 m, 5–9 m up, both slowly varying, 1.4 m from wingtip to wingtip.
- **The gate.** It is 8.5 m tall and about as wide. A gull within 6.5 m of
  it along the ground is up at 10.5 m, easing up from 2.5 m further out, so
  none flies through its beams. A test flies them for a minute and checks.
- **Flight.** They glide, banked 0.24 rad into the turn: the left wing,
  the model's +X, drops. Every 3–8 s each beats its wings two to four
  times.
- **Weather and voice.** They are out by day and in light rain, and gone in
  a downpour and at night. By day they cry every 7–17 s when she is within
  60 m (`sfx_gull`: three falling "kee-ow"s, nasal and hoarse, each lower
  than the last, made by `generate-audio`).

Gulls are drawn out to 110 m, not 48 like everything on the ground.

## Butterflies on the flowers

A butterfly coming down picked its landing place afresh every frame. The
target hopped about inside a 2.6 m disc and a butterfly only ever came down
when a new pick happened to land within 8 cm of it, about once in seventeen
seconds. Now the place is chosen once and kept. If it takes over 12 s to get
there, the butterfly gives up and flies on.

The place is an open flower if there is one: `Meadow.flowerTops` gives the
heads of open flowers near a point, a centimetre above the petals, and a
butterfly takes one within 3.5 m of home that no other is on. Only where
there is none does it settle on the grass. So butterflies drawn to a
meadow, and resident ones whose garden it was sown in, sit on its flowers,
wings slowly opening and closing.

The approach is quicker too (0.95 m/s, slowing over the last half metre).
In the game three were sitting on flower heads within half a minute.

A note for the tools: a new save has not learned Meadow Wake, so
`spellEffects.cast('meadow')` is refused there. The probe sows with
`spellEffects.meadow.sow` instead.

## The first line in Russian

"Waking the planet…" is in `index.html` and showed for the moment before
the game's code ran. A few lines of script in the page now make the choice
`main.ts` will make: `?lang=` first, then the saved setting (an old save's
'en' counts as auto, as the v5 migration has it), then the browser's
languages. They set "Будим планету…" and `<html lang>`. Checked with the
game's script removed from the page:

| Browser and address | First line |
|---|---|
| Russian browser | Russian |
| Russian browser with `?lang=en` | English |
| English browser | English |

## Tools on this machine

The model preview needs a dev server started from `C:\`, upper case.
Started from `c:\` it fails its HTML proxy (docs/35, docs/37) even from
PowerShell.

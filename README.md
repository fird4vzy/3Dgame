# LUMENPOST

> *A tiny planet. A bag full of light. Everyone's waiting.*

A cozy 3D browser game: you are a courier on the dimming planet of Fennwick,
and every parcel you deliver relights a piece of the world.

**Play it: <https://fird4vzy.github.io/3Dgame/>**, on a computer or a phone.

**Status: playable start to finish — five deliveries, a festival, and a
journal of things to find — drawn as an anime background is painted: cel
shading, an ink line, paper, and Fuji over the valley
([`docs/30`](docs/30-drawn-not-rendered.md)).**

```bash
npm install
npm run dev          # http://localhost:5173
npm run test         # unit tests (Vitest)
npm run test:e2e     # movement smoke test (needs `npm run dev` running)
npm run test:play    # full delivery playthrough in a browser
npm run test:ending  # the ending, four ways at once, in a browser, one of them by thumb
npm run test:all     # typecheck + lint + unit + build
```

Controls: **WASD** to move (she runs; hold **Shift** to walk — or turn that
round in Settings), **Space** to jump (tap for a hop), **E** to talk and pick
up, **1–5** for her spells (the d-pad and the right bumper on a gamepad), **C** for the postcard
camera, **Tab** for the journal, mouse to look (the
game takes the pointer when you start or click it; **Esc** pauses and gives it
back). Gamepad works, and so does touch: a stick appears under the left thumb,
the right thumb looks, and Jump, Talk, Photo, Journal and Pause have buttons,
whichever way the phone is held
([`docs/45`](docs/45-on-the-web-and-in-one-hand.md)).
Add `?debug` to the address in a dev build for the overlay with frame rate,
locomotion state and your position in the (lat, lon, alt) coordinates level
data is authored in.

## What runs today

- Deterministic displaced-icosphere planet (60 m radius, ±6 m terrain) with a
  BVH built over it for collision and every raycast
- `SphericalCharacterController` — tangent-space movement, capsule
  depenetration, ground snapping, surface-normal orientation, coyote time and
  jump buffering
- `FollowRig` — third-person spring arm using **parallel transport**, so the
  camera never rolls or gimbals as local up rotates underneath you
- Fixed-timestep loop (60 Hz) with interpolated rendering
- Device-agnostic input, adaptive resolution, FOV-based responsive scaling,
  WebGL context-loss recovery
- Asset manager with manifest-driven bundles and reference counting
- Scene manager (a stack, so overlays keep the world loaded behind them)
- Web Audio engine with buses and sample-locked **stem-layered music**
- Versioned save with a migration chain, plus live settings
- DOM-overlay UI with a screen stack, focus management and design tokens
- **Character pipeline**: any character is a JSON manifest — rigged glTF or
  sprite atlas — with directional turnaround support for sprites
- **The delivery loop**: quests with a prerequisite graph, carry and hand-off,
  parcel warmth and ratings, dialogue, and the **illumination system** — every
  delivery lights a district, fades in a music stem and wakes its lamps
- Glide traversal with thermal columns; 25 collectible lumen shards
- Sparse HUD (compass, contract card, prompt, warmth-tinted parcel) and the
  Route Report win screen
- **Audio**: six sample-locked music stems that layer in as districts light,
  plus a full SFX set — all synthesised by `tools/generate-audio.mjs`
- **Particles**: pooled and instanced, one draw call — hand-off bursts, ignition
  motes, footstep puffs, landing dust
- **The look** ([`docs/24`](docs/24-cinematic-look.md)): physically based
  materials lit by the sky as an environment map; height mist, aerial haze and
  sun-glow scattering in every material; the day's moods (the pale dormant
  morning or the awake afternoon, chosen by progress, then golden hour, blue
  hour and night, chosen by the hour); ~190k instanced grass clumps
  with wind; procedural cherry, maple and cedar crowns; mirror-reflecting
  water; MSAA, bloom, AgX and a film grade
- Authored Japanese village (Meshy image-to-3D); collision with every house,
  trunk, gate post and lantern ([`docs/25`](docs/25-solid-world.md))
- The courier: the VRoid model (Aria), dressed in the burgundy and brown she
  likes, with the sheet's rolled sleeves and hair that moves
  ([`docs/36`](docs/36-sleeves-hair-and-wet-steps.md)), moving with captured animation (walk, run, a jump timed to the real arc, a
  jump for joy after each delivery) retargeted onto her rig at load
  ([`docs/27`](docs/27-aria-in-motion.md)). The Meshy model generated from
  the sheet ([`docs/26`](docs/26-the-heroine.md)) is the fallback
- Mount Fuji on the horizon: a backdrop that travels with the camera, the
  same size from anywhere ([`docs/29`](docs/29-frame-rate-fuji-on-the-horizon.md))
- Steady on integrated graphics: every static prop is culled per instance at
  the horizon, street lamps share a fixed pool of lights so no shader ever
  recompiles mid-game, and the quality tier is read from the GPU (override
  with `?quality=low|medium|high`) ([`docs/29`](docs/29-frame-rate-fuji-on-the-horizon.md))
- **A journal** ([`docs/30`](docs/30-drawn-not-rendered.md)): six stamps, eight
  keepsakes, six postcards taken with a camera that checks what is in frame,
  a timed round of lanterns, small talk with every resident — all data in
  [`src/data/activities.ts`](src/data/activities.ts) — and a standing that
  earns two things that change how the game plays
- **Day and night** ([`docs/33`](docs/33-day-and-night.md)): a day of about
  sixteen minutes, with a long golden evening and a night of about five:
  the sun crosses the sky and sets beside the mountain, the moon rises over
  it, stars come out behind the clouds, and the lit districts are islands of
  lamplight in a blue night, their houses' windows lit. The hour is on the
  HUD and in the save. Settings can hold it at day
- **Weather** ([`docs/34`](docs/34-weather-windows-and-the-hour.md)): fair
  days, clouding over, a shower now and then with rain you can hear, mist in
  the valley before dawn with Fuji standing over it, puddles on the paths
  with the lamps in them, dry under the roofs, splashing steps and drips
  off the eaves, and thunder in a downpour, the sky flickering before it
  ([`docs/41`](docs/41-residents-at-their-size-storms-and-koi-that-come.md)).
  The first morning is always
  fair and the festival's evenings are kept clear; Settings can switch it off
  ([`docs/35`](docs/35-rain-on-the-ground.md))
- **The Spire** ([`docs/37`](docs/37-the-spire.md)): sea stacks and weathered
  boulders round the lighthouse, and the keeper's cottage with its windows
  lit at night. A lamplit stone path runs from the Landing up to the tower's
  door, past the cottage, where Bea, the keeper, stands at her door with her
  lamp unless she is waiting for the last lumen at the tower
  ([`docs/38`](docs/38-the-way-up-and-bea-at-home.md), [`docs/39`](docs/39-beas-own-face-and-the-game-in-russian.md))
- **In English and Russian** ([`docs/39`](docs/39-beas-own-face-and-the-game-in-russian.md)):
  every screen, prompt and line of the story, in the browser's language or
  the one chosen in Settings; `?lang=en` or `?lang=ru` in the address pins it
- **Koi, frogs and butterflies** ([`docs/40`](docs/40-koi-frogs-and-butterflies.md)):
  koi just under the surface of four ponds that scatter if she comes running
  and crowd at the bank in front of her if she stands still
  ([`docs/41`](docs/41-residents-at-their-size-storms-and-koi-that-come.md)),
  frogs on the banks that hop away from her feet (into the water, if that is
  the way) and sing at night and in the rain, butterflies over every
  district by day that lift off as she passes and settle on the flowers of
  the meadows she sows, and gulls wheeling and crying over Tidebreak
  ([`docs/42`](docs/42-gulls-butterflies-on-flowers-and-the-first-line.md))
- **Light by the hour** ([`docs/43`](docs/43-lamps-by-the-hour-a-beam-and-the-festivals-lanterns.md)):
  lamps come up at dusk or in a downpour and are out by day; the lighthouse
  has a beam that goes round; and strings of paper lanterns hang in every
  district, dark until the light is brought, which then runs along them
- **The festival**: the last delivery runs the day on to the golden hour, and
  every evening after that there are fireworks over the mountain and the
  residents let sky lanterns go
- **The last letter** ([`docs/44`](docs/44-the-last-letter.md)): a look back
  over the lit planet from above the lighthouse, and then one letter left in
  the bag, addressed to the courier. Whoever shares the game can write it:
  `/tools/letter.html` on the dev server makes a link that carries it
- **Five spells** ([`docs/32`](docs/32-small-magic.md)), learned along the
  round: a thread of light to whoever is waiting, a feather-light jump onto
  the roofs, a meadow that opens round her feet and stays, fireflies that
  find what is lost, and sky lanterns for the festival
- 395 unit tests, three browser suites including a scripted playthrough and
  the ending

Payload today: 0.3 MB gzipped JS, 7.6 MB of models, 16.5 MB for the VRM plus
0.5 MB of captured clips, 2.2 MB of audio. Grass, trees, leaf textures, sky
and water are all generated at load. The 2.9 MB Meshy heroine is only
fetched if the VRM fails to load. GitHub compresses the models, so a first
visit to the published game is 17.4 MB.

Whatever passes on `main` is built and published by CI
([`docs/45`](docs/45-on-the-web-and-in-one-hand.md)).

Not yet built: composed music.
Phase 5 in [`docs/13-roadmap.md`](docs/13-roadmap.md).

## Looking at it

Lighting is judged in pictures, not numbers (dev server running):

```bash
node tools/shoot-moods.mjs out/     # 6 views × 4 moods (dormant, awake, golden, night), with frame times
node tools/shoot-day.mjs out/       # the same three views across a whole day, on one sheet (--weather=rain, --quality=low, --hud)
node tools/film-day.mjs out/day.mp4 # a day at the Landing as a 48 s time-lapse, weather and all
node tools/shoot-lagoon.mjs out/    # the water and its reflections
node tools/shoot-world.mjs out/     # the original fixed viewpoints
node tools/shoot-player.mjs out/    # the courier in the game: back, front, four moods, walk, run, lantern
node tools/shoot-motion.mjs out/m   # her clips as a contact sheet, with foot slide measured
node tools/shoot-spells.mjs out/    # every spell cast and photographed, the jump measured, the bar on a phone
```

`http://localhost:5173/?finale` opens the game one step from the last
delivery, on a save of its own, for looking at the ending.

## Regenerating the audio

```bash
node tools/generate-audio.mjs        # writes public/assets/audio/{music,sfx}
```

Stems are 96 BPM, A minor, 20 s, and must stay identical in length — the
illumination hook depends on them being sample-locked. Replacing them with
composed music means dropping in files with the same names.

## Content

Districts, NPCs, contracts and dialogue all live in
[`src/data/content.ts`](src/data/content.ts). Adding a sixth district or
delivery is a data edit — no system knows how many there are.

## Character assets

See [`docs/15-character-pipeline.md`](docs/15-character-pipeline.md). To slice a
concept sheet into a game-ready atlas:

```bash
node tools/slice-character-sheet.mjs sheet.png tools/ren-cypher-regions.json out/
```

## Documentation

Start at **[`docs/00-index.md`](docs/00-index.md)**.

The full set covers the reference analysis, game design document, gameplay
specification, technical architecture, folder structure, asset specification and
checklist, state machines, scene flow, UI flow, class diagrams, event flow and
the development roadmap.

## Planned stack

| | |
|---|---|
| Renderer | Three.js (WebGL2) |
| Language | TypeScript 5 (strict) |
| Build | Vite 6 |
| Collision | `three-mesh-bvh` (no full physics engine) |
| Post FX | `postprocessing` (pmndrs) |
| UI | Lit 3 web components, DOM overlay |
| Audio | Web Audio API, stem-layered music |
| Test | Vitest + Playwright |

Three.js rather than Phaser 3 or PixiJS because the core mechanic — walking on
the outside of a sphere with a third-person orbit camera — requires a 3D
renderer. See [`docs/04-technical-architecture.md`](docs/04-technical-architecture.md).

## Targets

- 60 FPS desktop, 30 FPS floor on mobile
- ≤ 5.8 MB to first play, ≤ 15 MB total
- Desktop, tablet and phone; keyboard, gamepad and touch
- WCAG AA

## Attribution

Inspired by the *gameplay style and user experience* of
[Messenger](https://messenger.abeto.co/) by Abeto. No assets, code or content
are derived from it — this is an original implementation with original
mechanics, world, characters and art direction.

---
name: lumenpost-look
description: Visually verify LUMENPOST in a real browser — screenshots of the world, a model, the character, ground-gap probing, the full playthrough. Use after any change to art, layout, terrain, sky, lighting, character or camera, and whenever the user says "посмотри", "покажи", "скриншот", "проверь как выглядит", "floating/buried", "check visually".
---

# Look at it

Unit tests in this repo have repeatedly passed while the frame was obviously wrong (a collar burying the face, piping inside the jacket, a white sky, floating houses). **A visual change is not verified until you have opened the PNG with the Read tool and looked at it.**

## Dev server first

All tools hit `http://localhost:5173` (override with `LUMENPOST_PORT`). Start it in the background and wait until it answers:

```bash
npm run dev            # run_in_background: true
curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/   # expect 200
```

Debug hook available in the page: `window.__lumenpost` (`.scene`, `.scene.isMenuMode`, …).

Write shots to the scratchpad directory, not the repo (only `playthrough.png` is committed).

The game follows the browser's language, and Playwright's Chrome on this machine reports `ru-RU`. The tools and both browser suites pin `?lang=en`, because they find buttons by their English labels (`openGame(page, { lang })` in `tools/lib/game.mjs`). To look at the Russian interface, open with `?lang=ru` or pass `lang: 'ru'` (`openGame` finds the menu's and the intro's buttons by their place, so it opens in either language).

Sizes: measure, do not eyeball. A resident fitted to 1.6 m once drew at 1.9 m because an idle animation reset its scale every frame (docs/41); project every vertex of a body onto its local up in the page to get its drawn height, and compare with the courier (1.69 m with her hair). The follow camera exaggerates anything close to it: the 2.94 m street lamps look twice that beside her.

## Pick the tool

| Question | Command |
|---|---|
| Any lighting / sky / atmosphere / material change | `node tools/shoot-moods.mjs <outDir> [dormant,awake,golden,night]` — 6 fixed views × 4 moods, prints ms per frame. Judge against **all four moods**: a tweak that flatters one ruins another. Moods are lit districts + an hour (`tools/lib/game.mjs`) |
| Across the day and the weather (sun, moon, stars, dusk, night grade, rain, mist, lit windows) | `node tools/shoot-day.mjs <outDir> [hours] [--lit=none\|awake\|all] [--weather=clear\|cloudy\|rain\|mist] [--quality=low\|medium\|high] [--hud]` — toward the mountain, away, down a lit street, at each hour, all on `day-sheet.png`; prints ms, shader programs (must not move with the hour or the weather: 112, or 72 on low), sun elevation |
| Show it moving (a day, the weather) | `node tools/film-day.mjs <out.mp4> [--speed=20] [--start=6.5] [--hours=24]` — records the canvas (no HUD) at the Landing while the clock runs and the weather is ordered; writes WebM + H.264 MP4. Check it by tiling frames: `ffmpeg -i out.mp4 -vf fps=1/3,scale=400:-1,tile=4x4 -frames:v 1 sheet.png` (ffmpeg is `@ffmpeg-installer/ffmpeg`, not on PATH) |
| Water, reflections | `node tools/shoot-lagoon.mjs <outDir>` — Tidebreak lagoon through the sea torii, 4 moods |
| Is the player still readable? (after tone mapping / grade / ambient changes) | `node tools/probe-character-light.mjs [port]` — skirt (now the mocha trousers) / back colour in 4 moods. The VRM is MToon and ignores the sky light. Last known (docs/33): awake 103,61,11 / 26,16,16; night 37,20,25 / 13,13,19 — darker than day, never ~0 |
| How does the world look? (districts, menu) | `node tools/shoot-world.mjs <outDir>` — menu shot + fixed viewpoints, comparable between runs |
| Does a new/changed .glb look right, right scale? | `node tools/shoot-model.mjs <name> <heightM> <out.png>` — 4 views + 1.65 m human post + tri/material/texture report |
| Do buildings sit on the ground? | `node tools/probe-grounding.mjs` — worst gap / burial per footprint in metres. Last known good: worst wall gap 0.16 m on the Landing |
| The courier in the game | `node tools/shoot-player.mjs <outDir>` — from behind and in front in all 4 moods, walking, running, carrying the lantern (standing and side-on), and `player-fuji-<mood>.png`: the village looking toward Mount Fuji. Judge whether the top still reads as cloth against her skin from behind under golden light |
| Her motion, cloth, face | `node tools/shoot-motion.mjs <outDir>/m` — contact sheet (stand ×2, walk, run, jump on the real arc, celebrate), planted-foot ratio per gait (must be ~1.00), close-ups front/back/face. In `tools/motion-preview.html`, `__pick(x, y)` names the mesh, material and UV under a pixel |
| Procedural rig (fallback) | `npm run shoot:character` (turnaround + head crop) |
| Gait / hands / icons | `tools/gait-preview.html`, `tools/hand-preview.html`, `tools/icon-preview.html` via the dev server; `node tools/shoot-gait.mjs` (these drive the *generated* gait, which only runs when captured clips are missing) |
| Spells: the thread, Featherstep, a meadow, fireflies, sky lanterns, the bar | `node tools/shoot-spells.mjs <outDir>` — casts all five and photographs them (the thread near and from across the planet, from behind and the side; the top of a feather jump; meadows behind, in front and from above; fireflies going out and waiting over finds; lanterns over the festival toward Fuji; a refusal; the bar on a phone), and prints the jump height on foot and with Featherstep, the fireflies waiting and the lanterns aloft. Additive light vanishes on a daytime sky: judge the thread and the motes in these pictures, not by the numbers |
| Movement still works | `npm run test:e2e` |
| Whole game still completes | `npm run test:play` → writes `playthrough.png` (set `LUMENPOST_SHOT=<path>` to write elsewhere) |
| What stands where; does a path, a pole or a cord run through something? | `node tools/map-districts.mjs <out.png> [landing,spire,…] [metres]` — a map from above, from the layout alone, in two seconds (docs/38, docs/43) |
| The ending | `http://localhost:5173/?finale` opens one step from the last delivery on a throw-away save; `npm run test:ending` walks it four ways (docs/44) |
| On a phone | Playwright with `{ ...devices['Pixel 7'], locale: 'ru-RU' }` and `?quality=low`, taps with `page.tap` / `page.touchscreen.tap`. Look upright and sideways, and at 360 × 560 (a small phone with the browser's bars). Russian words are the long ones (docs/45) |

## Gotchas

- The first page load after starting Vite can take 40+ s (dependency pre-bundling); a timeout on the very first run is not a bug. Retry once.
- `test:e2e` runs on SwiftShader (CPU). The game detects software GL and drops to the low tier — if e2e suddenly crawls, check that detection (`isSoftwareRenderer` in `engine/platform/Viewport`). Even then it runs at 4–8 fps on this machine: a timed walk can end somewhere else, a click can time out, `browser.close()` can hang after every check passed. Re-run before believing a red result.
- Fuji is not a mesh: it is painted by the sky shader (`world/Skydome.ts`, shape in `world/Fuji.ts`) with two ridges and mist in front of it. Its bearing is `scene.environment.landmarkDirection`; the sky frame is carried with the player (`world/skyFrame.ts`) and never turns when she walks — if the sun or clouds slide while walking straight, that is the bug from docs/30 back again. The look is cel-shaded with an ink contour from depth (`engine/render/InkEffect.ts`); grass and leaves opt out of the contour by writing alpha 0.
- Frame rate is only comparable on mains power — on battery this laptop throttles the GPU to about half. Playwright's Chrome on this machine draws on the real GPU (Intel integrated), so fps from these tools is meaningful — read `window.__lumenpost.loop.fps` and `scene.renderer.renderer.info.programs.length`. A program count that climbs while walking means the light count is changing (every material recompiles; second-long frames): lamps share `engine/render/LightPool`, so never add or remove a light at runtime. Static instanced props are culled per instance at the horizon (`engine/render/HorizonInstances`, opted in with `userData.horizonCull`); never write instance matrices on a mesh that carries that flag.
- Anything dark hidden in the VRM's textures shows up once the cloth is light. Before blaming a texture, `__pick` the pixel: the black teeth under her top were MToon cut-outs never being applied (docs/27).
- shoot-moods hides the HUD; with the HUD visible frames cost ~1.3 ms more.
- The day turns (docs/33) and the weather changes (docs/34): a tool that takes minutes sees the light move under it. Stop them with `scene.clock.hold(hour)` and `scene.weather.hold('clear')` (the shared `setMood` does both; it holds fair weather unless asked). Begin opens an intro that **pauses the world**; with the HUD hidden nobody dismisses it and every shot is the menu's frozen frame (stars pasted on a day sky) — open the game with `openGame` from `tools/lib/game.mjs`.
- Night is painted in the grade (`GradeEffect`, `night`), not just lit: what the moon lights goes blue, lamplight (bright, or red and not dim) and blue things keep their colour. The low tier has no post, so its nights stay green.
- The project lives in OneDrive: if files fail to read with `UNKNOWN: unknown error, read` / "cloud file provider is not running", OneDrive is not running and files are cloud-only placeholders. Ask the user before starting it.

## Then

1. Read every PNG you produced. Describe what you see, concretely, before claiming success.
2. If comparing before/after, shoot both with the same tool and viewpoint.
3. Update the committed `playthrough.png` only when the change is meant to ship.
4. Stop the background dev server when finished.

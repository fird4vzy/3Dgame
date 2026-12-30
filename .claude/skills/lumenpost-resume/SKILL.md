---
name: lumenpost-resume
description: Figure out where LUMENPOST development stopped and what to do next. Use at the start of a session, or when the user asks "где остановились", "что дальше", "напомни статус", "what's next", "where were we".
---

# Resume LUMENPOST

Rebuild the current state from the repo itself — never from memory alone, it goes stale.

## 1. Gather (run in parallel)

```bash
git status --short && git branch -vv
git log --format='%h %ad %s' --date=short -15
git log -3 --format='--- %h %s%n%b' --stat     # bodies explain *why*; read them
git diff main --stat | tail -1                  # how far the branch is ahead of main
ls docs/                                        # numbered logs; highest number = latest written log
```

Also look at `playthrough.png` (Read tool) — it is the last screenshot from the full playthrough and shows the current look.

## 2. Health check

```bash
npm run typecheck && npx vitest run
```

Report pass/fail counts. Don't start new work on a red tree without saying so.

## 3. Know where the "plan" lives

- `docs/13-roadmap.md` — phases 0–7. Later work went past the roadmap (VRM player Aria, Japanese village art, Meshy pipeline, the painterly look).
- `docs/14..28-*.md` — per-feature build logs. `docs/24-cinematic-look.md` is the rendering rebuild (PBR, atmosphere, grass, trees, water) and its "Still to do" list; `docs/25` solid world; `docs/26`–`28` the courier, `docs/28` also Fuji and mouse look. Work between 2026-08-01 and 2026-09-20 is documented only in commit messages.
- `public/assets/models/README.md` — the asset pipeline rules.
- `src/data/content.ts` — districts, NPCs, contracts.

## 4. Known open threads (verify each still applies before stating it)

- **The Spire** has generated sea stacks, boulders and the keeper's cottage since docs/37 (51 Meshy credits); it is laid out last, round the other districts' props. Its door, path and cottage are chosen together in `layout.ts` › `planSpire` (docs/38); Bea has her own model since docs/39.
- `villager_child.glb` is retired from the cast until a properly proportioned model exists.
- Look follow-ups in `docs/24` "Still to do": normal maps for Meshy buildings. Day and night (`docs/33`) and weather (`docs/34`) are built.
- The player is Aria (`aria.vrm`), dressed from the character sheet at load (`entities/outfit.ts`) and moving with the Meshy heroine's captured clips retargeted onto her rig (`entities/retarget.ts`, `docs/27`). Clip mapping lives in `src/data/characters/heroine.character.json`; new clips: `tools/meshy.mjs animate <rigTaskId>` (ask before spending credits), then rebuild the clip file with `node tools/motion-only.mjs public/assets/characters/heroine.glb public/assets/characters/heroine-motion.glb src/data/characters/heroine.character.json` (joints + named clips, no mesh). The Meshy mesh `heroine.glb` is only the fallback.
- Her clothes are one palette in `entities/outfit.ts` (`OUTFIT`: burgundy knit, mocha trousers, docs/28). Open on the courier: the sleeves are painted (no silhouette of their own; real ones need a VRoid re-export), the hair moves but does not collide with the lantern, the VRM is a 16.5 MB download.
- `docs/42` is the log before them: the branch merged into `main`, gulls over Tidebreak (`gull.glb`, 15 Meshy credits, rise over the sea gate), butterflies landing on Meadow Wake flowers (`Meadow.flowerTops`; the landing place was re-picked every frame before), and the boot line chosen in `index.html` before the code loads.
- `docs/41` is the log before it: the residents were drawn at their files' sizes (the breathing idle reset the fitted scale every frame; it now moves a wrapper), Bea's lamp has a flame from dusk, thunder and lightning in a downpour (`world/Storm.ts`, `Environment.flash`, `sfx_thunder`), and koi that scatter only from a run and gather in front of someone standing still.
- `docs/40` is the log before it: koi, frogs and butterflies (`game/world/Wildlife.ts`, ponds in `data/wildlife.ts`, 45 Meshy credits; koi flattened and water-tinted at the surface because the water is 90% opaque; frogs croak `sfx_frog`, dive with `sfx_plop`; butterflies only in dry daylight, drawn to Meadow Wake). Its "Still open" list is small.
- `docs/39` is the log before it: Bea's own model (`villager_bea`, concept `tools/concepts/bea.png`, 21 Meshy credits) and the game in Russian — interface keys in `engine/i18n/locales/{en,ru}.json` (`t`, `tp` for plurals, `resolveLocale`), the story by id in `data/locales/ru.ts` laid over the data at boot (`data/localise.ts`), a language choice in Settings (reloads), Nunito for Cyrillic (`:root:lang(ru)` in `tokens.css`), save v5 (`language: 'en'` from before there was a choice becomes `auto`). `?lang=en|ru` pins it; the tools pin English.
- `docs/38` is the log before it: the stone path to the lighthouse and Bea at her cottage door (`planSpire`: every door bearing × every way in, each thing measured from its edge by its own reach; `PlanetScene.updateBea`; `tests/unit/spire.test.ts`). A top-down text map of the ground round the tower is what showed the first path running through a house.
- `docs/37` is the log before it: the Spire's models and layout, and the black frame (zero-length normals → NaN → bloom; `repairNormals` in `stylise.ts`).
- `docs/36` is the log before that: the sheet's rolled sleeves painted onto her arms from the skeleton (`outfit.ts` › `sleeves`), the hair's spring bones running (`VrmCharacter.updateSprings`: her own down, a lagging unturned centre), wet footsteps, splashes and drips off the eaves (`weather:drip`).
- `docs/35` is the log before it: wet ground and puddles in the terrain shader (`PlanetTerrain.wetUniforms`), roofs that keep the rain off (`Rain.setShelters`, from the house instances), overcast nights darker, and `tools/film-day.mjs` (a day as a time-lapse MP4).
- `docs/34` is the log before it: weather (`game/world/Weather.ts` forecast in game hours, `Rain.ts` GPU streaks, overcast deck + rain/mist veils over the far country in `Environment`/`Fuji`, the rain bed as an ambience layer), lit windows picked out of the house textures (`WindowGlow`), the night paint on the low tier (`nightPaint` in the fog chunk), the clock on the HUD (`ui/hud/DayDial`) and the hour in the save (v4). Its "Still open": puddles, rain through roofs, no thunder.
- `docs/33` is the log before it: day and night. `game/world/DayCycle.ts` (the clock `scene.clock`, the pace — a day of ~16 min, nights of ~5 — the sun's and moon's arcs), `Environment` walking day → golden → blue hour → night by the sun's height, moon/stars in the sky shader, the night grade in `GradeEffect`, the festival every evening after the last delivery hurries the day to the golden hour, and a Settings toggle. Its "Still open": weather, lit windows, green nights on the low tier, the hour not saved or shown.
- `docs/32` is the log before it: five spells (`data/spells.ts`, `systems/SpellSystem`, `world/spells/*`), learned from the delivery count, so the save did not change, each with a synthesised sound. Its "Still open" list (a cast clip, the thread seen from straight behind, meadows not saved) is spell work still to do.
- `docs/30` is the log before those: cel shading + ink (`engine/render/WorldMaterial`, `InkEffect`), Fuji painted in the sky (`world/Skydome`, `world/Fuji`), the sky frame carried by parallel transport (`world/skyFrame`), the camera rig that smooths only its pivot (`game/camera/FollowRig`), and the journal — stamps, keepsakes, postcards, the timed round (`data/activities.ts`, `systems/JournalSystem`, `world/Activities`). Its "Still open" list is the next work, and `docs/31-asset-wishlist.md` is what still has to be drawn or recorded. Mouse look is pointer lock in `engine/input/InputManager`, following `setEnabled`.
- Roadmap Phase 5 (accessibility, photo mode, juice pass) and Phase 6 (optimisation, device matrix) not started as such.
- `docs/45` is the latest log: the game is published at <https://fird4vzy.github.io/3Dgame/> by CI from `main` (`gh-pages` branch), the phone held upright got a layout of its own (`TouchControls` lives in the HUD now), and the letter stays in the address until it is read.
- `docs/43` (lamps by the hour, the beam, the lantern strings) and `docs/44` (the look back, the last letter, `?finale`, `/tools/letter.html`) are the logs before it. The letter a person writes lives only in the link: never put its text, a name or a date into the repo, which is public.
- Branch `claude/browser-game-design-tm60li` is merged to `main` from time to time, last on 2026-12-30; see `git log main..` for what came after.

## 5. Report

Answer in the user's language (usually Russian). Short:
1. Last thing done (1–2 lines, from the newest commit body).
2. Health (tests/typecheck).
3. 3–5 concrete next steps, ranked, each naming the files it touches. Recommend one.

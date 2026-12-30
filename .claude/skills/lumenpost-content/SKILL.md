---
name: lumenpost-content
description: Add or change LUMENPOST game content — districts, NPCs/residents, delivery contracts, dialogue, quest order. Use for "добавь квест/доставку/персонажа/район", "измени диалог", "new contract", "new NPC".
---

# Content is data

Everything lives in `src/data/content.ts` (`DISTRICTS`, NPCs, `ContractDef`s with dialogue). The rule from `docs/05-folder-structure.md`: **adding a district, contract or NPC requires zero system changes.** If you find yourself editing a system in `src/game/systems/` to add content, stop and say why.

## Authoring rules

- Positions are `{ lat, lon }` in degrees on a 60 m planet. Use the dev debug overlay (shows lat/lon of the player) to pick spots; districts claim the nearest centre within `radius`.
- Any two districts should be ~90 s of walking apart.
- `DistrictId` is a union type — a new district means extending it, plus a `buildDistrictProps` case in `src/game/entities/districtProps.ts` (TypeScript will force the switch), a music stem name, and a layout entry in `src/game/world/layout.ts`.
- Music stems must stay sample-locked (same length, 96 BPM, A minor, 20 s). New stem = `tools/generate-audio.mjs` or a drop-in file with the same name.
- Contracts: `prerequisites` form a graph — check there's no cycle and the first contract has none. `parcel.warmthSeconds` must be achievable at walk speed; the game has no fail state, ratings never punish.
- Dialogue tone: cozy, short lines, no exposition dumps. Speaker names must match NPC `displayName`.
- Residents get a model by **role**, not at random (`PlanetScene` resident loading).

## Creatures

Koi ponds are `PONDS` in `src/data/wildlife.ts` (lat/lon, koi, frogs): a pond must be water 0.4–2.5 m deep with two metres of it all round and a bank within five, which is rare here, so pick one from a scan (docs/40) and let `tests/unit/wildlife.test.ts` confirm it. Frogs find their own bank spots near the koi; butterflies get two gardens per district, kept off houses, and sit on Meadow Wake's flowers when there are any; the gulls (`GULLS`) wheel round Tidebreak's sea gate and rise over it. Behaviour (how shy each kind is, when frogs sing, when butterflies are out) is in `game/world/Wildlife.ts`.

## Every line in Russian too

The game ships in English and Russian (docs/39). The data files stay in English; `src/data/locales/ru.ts` holds the Russian for every name, hint, note and line **by id**, and `localiseContent` lays it over the data at boot. A new district, resident, contract, stamp, keepsake, postcard, course, small-talk line, rank or spell needs its Russian entry there, or `tests/unit/i18n.test.ts` fails. The courier is a woman: whoever speaks to her says «пришла», «несла».

Interface text is never written in code: it is a key in `src/engine/i18n/locales/en.json` with its twin in `ru.json`, read with `t('key', { params })`; anything counted uses `tp('key', n)` with `.one`/`.other` in English and `.one`/`.few`/`.many`/`.other` in Russian. A number and its unit are joined by a non-breaking space (`{n} м`).

## The last letter

The letter the game comes with, and how Bea hands it over, are `src/data/letter.ts` with their Russian in `ru.ts` (`letter`). Anyone can put their own in the link instead (`tools/letter.html`, docs/44); a personal one never goes into the repo.

## Things to find

Stamps, keepsakes, postcards, timed courses, small talk and ranks are `src/data/activities.ts`. A new entry needs no code; points off the coast are moved ashore at build (`landPoint`). `tests/unit/activities.test.ts` checks ids are unique, every blank has a hint, and a course can be run inside its bronze time.

## Spells

The five spells are `SPELLS` in `src/data/spells.ts`: name, seal, card text, cool-down, duration, and `learnedAfter` (deliveries finished before she knows it — never more than the number of contracts; the Sky Lantern is learned with the last one; a test checks both). Names, looks and rules are the game's own; take a mood from other fantasy, never a named spell. A sixth spell is not data alone: it needs an input slot (`spell6` in `engine/input/actions.ts`, a key and a pad button), a case in `game/world/spells/SpellEffects.ts`, a glyph in the HUD's `SPELL_GLYPHS`, a sound (`tools/generate-audio.mjs --only=sfx_spell_<id>`, then the manifest), and room on a phone (five seals just fit between the stick and the camera button). See `docs/32`.

## Verify

```bash
npx vitest run                 # phase3 tests cover quest graph / delivery
npm run test:play              # scripted full playthrough — must still complete all contracts
```

The playthrough script (`tests/e2e/playthrough.mjs`) walks contracts in order — new contracts may need it updated. Then `lumenpost-ship`.

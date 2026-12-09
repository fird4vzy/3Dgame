# 39 — Bea's own face, and the game in Russian

Two things that docs/38 and the user asked for next: Bea, the lighthouse
keeper, was still drawn with Postmaster Odd's model (an old man with
glasses), and the game was only in English.

## Bea (Meshy, 21 credits)

She was made the way the keeper's cottage was:

1. A concept image first (nano-banana-2, 6 credits, `tools/concepts/bea.png`).
   The prompt asked for an elderly woman in a moss-green quilted hanten over
   a cream jumper, a knitted shawl, grey work trousers, tabi and geta, holding
   a brass oil lamp in both hands. It also asked for realistic proportions,
   three-quarter view, a plain white background, and the Ghibli look the
   other residents have.
2. Image-to-3D with smart topology (meshy-t2 at 4,500 triangles) and the
   meshy-n1 texture from that picture (15 credits).
3. `optimise-glb` to a 512 map.

The result is 4,784 triangles, one material, 226 KB. `shoot-model` flagged
nothing. The other residents are 4,146 and 4,166 triangles with 512 maps, so
she sits in the same family.

The green jacket keeps her apart from Odd's navy coat and from the salmon
kimonos of Mara, Wren and Sol, by day and under the lamps at night. She is
1.5 m tall (Odd is 1.6), and like every resident she breathes and turns to
face whoever walks up. The cast is now four models across six residents.

Her contract changed with her. The last delivery's hint said she was "at the
top of the old lighthouse", but since docs/38 she waits at its door. The hint
now says so, and her line on delivery is "Look back", not "Look down".

## The game in Russian

### Interface strings

The engine already had a string table, `t('key')` over
`engine/i18n/locales/en.json`, with a `language` setting that nothing could
change. It held 67 strings. About a hundred more were written straight into
the code:

- the HUD's captions, controls bar and spell notes;
- the journal, the intro and the festival card;
- the in-world prompts ("Talk", "Pick up", "Ring the bell");
- the touch buttons.

All of them are now keys, with `ru.json` beside `en.json`: 174 Russian
strings. Counted things use a new `tp('key', n)`, which picks the plural form
by `Intl.PluralRules`. English has `.one` and `.other`; Russian adds `.few`
and `.many`: «1 кошка, 3 кошки, 5 кошек». The festival card's "24 pages"
needed the same, and code used to glue an "s" onto the noun instead.

A number and its unit are joined by a non-breaking space. Before that, the
journal broke "Bronze is 60 s" with the "с" alone on the next line.

### The story text

The story stays in the data files, in English, the language it is written in.
`data/locales/ru.ts` holds the Russian for every piece of it, by id:

- the five district names and six residents;
- every contract's title, hint and lines;
- the stamps, keepsakes, postcards and the course;
- every line of small talk;
- the ranks and their rewards;
- the spells.

At boot, before anything reads it, `localiseContent` lays the table over
the data. So no system knows there is more than one language: the quest
system, the HUD and the journal read `contract.title` as before. Speakers are
mapped through the residents' names, so «Почтмейстер Одд» on a line is the
same «Почтмейстер Одд» in the cast. The English as authored is kept, so
going back to English is exact, and a line the table lacks stays English
rather than going blank.

The courier is a woman, and Russian shows it in the verbs: «Пришла.
Хорошо.», «ты несла его всю дорогу?», «И всё это ты прошла пешком.» Names
were chosen to mean something:

| English | Russian | Why |
|---|---|---|
| The Landing | Пристань | the jetty |
| Bramblewood | Ежевичный лес | bramble is ежевика |
| The Coil | Змеевик | a coil of pipe |
| Tidebreak | Волнорез | a breakwater |
| The Spire | Шпиль | |

### Choosing a language

Settings has a language at the top: as the browser, English, Русский. Each
language is named in itself, so a player who cannot read the screen can still
find their own. Choosing one saves the hour, flushes the save and reloads the
page, because every screen, prompt and registered interaction is then built
again in the new language. Re-rendering them live would mean finding all of
them, every time something new is added.

Saves go to version 5. An older save says `language: 'en'` only because that
was the default and there was nothing to choose, so the migration turns it
into `auto`: a Russian browser now opens the game in Russian.

`?lang=en` or `?lang=ru` in the address wins over both.

### The font

Fredoka, the interface face, has no Cyrillic. Letter-by-letter fallback to
the system face would set every Russian word in a different typeface from
its digits. So a Russian page is set wholly in Nunito. It is rounded and
friendly like Fredoka, is under the SIL OFL like Fredoka, and has 400–900
weights. Its Latin and Cyrillic subsets (60 KB) are fetched only when the
page is Russian (`:root:lang(ru)` in `tokens.css`; the game sets
`<html lang>`).

## What the tests could not see, and what broke

Playwright's Chrome on this machine reports `ru-RU` first. With the new
`auto`, every tool and both browser suites would have opened the game in
Russian. They find "Begin" and "Step off the boat" by their English labels,
so nothing would have clicked. They now pin `?lang=en`: `openGame` in
`tools/lib/game.mjs` (with a `lang` option to shoot Russian on purpose), the
smoke test, the playthrough, `shoot-world` and `shoot-spells`.

`tests/unit/i18n.test.ts` checks:

- every English key has a Russian twin with the same placeholders, and
  Russian adds only plural forms;
- every Russian string is in Cyrillic, apart from the game's name;
- the plural forms for 1, 3, 5, 11 and 21;
- the browser rule;
- the v4 → v5 migration;
- the story table covers every id, with as many lines as the English;
- every word of the story comes out Cyrillic, speakers included, and comes
  back to the authored English exactly.

Two older tests pinned the save at version 4 and now accept the current one.

What only a look could check: whether the Russian fits. It does, measured on
these screens:

- the menu and the intro panels;
- the HUD, including the controls bar with «Пробел» and «Заклинания»;
- the dialogue box and the journal's five tabs;
- the pause menu with its settings;
- a stamp card, a new-spell card and the district banner;
- the festival card.

Switching back to English from the pause menu reloaded the game in English
with the run intact (1/5 delivered, journal 2/26).

## Still open

- The boot screen's first line ("Waking the planet…") is in `index.html`
  and shows in English for the moment before the code runs.
- Key names stay as the keyboard prints them (E, Tab, Shift). Only «Пробел»
  is translated, as Russian keyboards label it.
- A third language is a `xx.json` and a `data/locales/xx.ts`, plus its name
  in the Settings list.

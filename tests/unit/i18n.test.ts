import { describe, it, expect, afterAll } from 'vitest';
import en from '../../src/engine/i18n/locales/en.json';
import ru from '../../src/engine/i18n/locales/ru.json';
import { resolveLocale, setLocale, t, tp } from '../../src/engine/i18n/Localization';
import { migrate } from '../../src/engine/save/migrations';
import { localiseContent } from '../../src/data/localise';
import { RU } from '../../src/data/locales/ru';
import { CONTRACTS, DISTRICTS, NPCS } from '../../src/data/content';
import { COURSES, POSTCARDS, RANKS, SMALL_TALK, SOUVENIRS, STAMPS } from '../../src/data/activities';
import { SPELLS } from '../../src/data/spells';
import { LETTER, LETTER_SCENE } from '../../src/data/letter';

const EN = en as Record<string, string>;
const RU_UI = ru as Record<string, string>;
const placeholders = (text: string): string[] => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
const CYRILLIC = /[а-яё]/i;

/** Every word of the story the data files carry, in one list. */
function storyText(): string[] {
  return [
    ...DISTRICTS.map((d) => d.displayName),
    ...NPCS.map((n) => n.displayName),
    ...CONTRACTS.flatMap((c) => [c.title, c.hint, ...[...c.onAccept, ...c.onDeliver].flatMap((l) => [l.speaker, l.text])]),
    ...STAMPS.flatMap((s) => [s.name, s.hint, s.note]),
    ...SOUVENIRS.flatMap((s) => [s.name, s.hint, s.note]),
    ...POSTCARDS.flatMap((p) => [p.title, p.brief]),
    ...COURSES.map((c) => c.name),
    ...Object.values(SMALL_TALK).flatMap((talk) => [...talk.dark, ...talk.lit]),
    ...RANKS.flatMap((r) => [r.title, ...(r.reward ? [r.reward.name, r.reward.note] : [])]),
    ...SPELLS.flatMap((s) => [s.name, s.note, s.from]),
    ...[LETTER.to, ...LETTER.lines, LETTER.from, ...LETTER.answers.map((a) => a.label)],
    ...LETTER_SCENE.flatMap((line) => [line.speaker, line.text]),
  ];
}

describe('the interface in Russian', () => {
  afterAll(() => setLocale('en'));

  it('has every English string, and nothing English does not, but the extra plural forms', () => {
    for (const key of Object.keys(EN)) expect(RU_UI[key], key).toBeTypeOf('string');
    for (const key of Object.keys(RU_UI)) {
      if (EN[key] !== undefined) continue;
      // Russian counts in three forms where English has two.
      expect(key, key).toMatch(/\.(few|many)$/);
      expect(EN[key.replace(/\.(few|many)$/, '.other')], key).toBeDefined();
    }
  });

  it('keeps every placeholder', () => {
    for (const [key, english] of Object.entries(EN)) {
      const twin = RU_UI[key];
      if (twin === undefined) continue;
      expect(placeholders(twin), key).toEqual(placeholders(english));
    }
  });

  it('is in Russian, but for the game’s name', () => {
    for (const [key, text] of Object.entries(RU_UI)) {
      if (key === 'game.title' || key === 'report.behindBest') continue;
      expect(text, key).toMatch(CYRILLIC);
    }
  });

  it('counts in three forms', () => {
    setLocale('ru');
    expect(tp('journal.cats.note', 1)).toMatch(/^1 кошка /);
    expect(tp('journal.cats.note', 3)).toMatch(/^3 кошки /);
    expect(tp('journal.cats.note', 5)).toMatch(/^5 кошек /);
    expect(tp('journal.cats.note', 11)).toMatch(/^11 кошек /);
    expect(tp('journal.cats.note', 21)).toMatch(/^21 кошка /);
    expect(tp('report.blank', 2)).toContain('2 пустые страницы');
    setLocale('en');
    expect(tp('journal.cats.note', 1)).toBe('1 cat has decided you are acceptable.');
    expect(tp('journal.cats.note', 2)).toBe('2 cats have decided you are acceptable.');
    // A number and its unit never part at a line break.
    expect(t('hud.metres', { n: 12 })).toBe('12 m');
  });

  it('follows the browser when asked to, and English otherwise', () => {
    expect(resolveLocale('auto', ['ru-RU', 'ru', 'en-US'])).toBe('ru');
    expect(resolveLocale('auto', ['de-DE', 'en-GB'])).toBe('en');
    expect(resolveLocale('auto', ['de-DE', 'fr'])).toBe('en');
    expect(resolveLocale('auto', [])).toBe('en');
    expect(resolveLocale('ru', ['en-US'])).toBe('ru');
    expect(resolveLocale('en', ['ru-RU'])).toBe('en');
    expect(resolveLocale('xx', ['ru-RU'])).toBe('en');
  });

  it('turns a save that never chose a language over to the browser’s', () => {
    const old = migrate({ schemaVersion: 4, settings: { language: 'en', masterVolume: 0.3 } });
    expect(old.save.settings.language).toBe('auto');
    expect(old.save.settings.masterVolume).toBe(0.3);
    expect(migrate({ schemaVersion: 4, settings: { language: 'ru' } }).save.settings.language).toBe('ru');
  });
});

describe('the story in Russian', () => {
  const authored = storyText();
  afterAll(() => localiseContent('en'));

  it('has a line for every line the story has', () => {
    for (const d of DISTRICTS) expect(RU.districts[d.id], d.id).toBeTruthy();
    for (const n of NPCS) expect(RU.npcs[n.id], n.id).toBeTruthy();
    for (const c of CONTRACTS) {
      const words = RU.contracts[c.id];
      expect(words, c.id).toBeDefined();
      expect(words!.onAccept, c.id).toHaveLength(c.onAccept.length);
      expect(words!.onDeliver, c.id).toHaveLength(c.onDeliver.length);
    }
    for (const s of STAMPS) expect(RU.stamps[s.id], s.id).toBeDefined();
    for (const s of SOUVENIRS) expect(RU.souvenirs[s.id], s.id).toBeDefined();
    for (const p of POSTCARDS) expect(RU.postcards[p.id], p.id).toBeDefined();
    for (const c of COURSES) expect(RU.courses[c.id], c.id).toBeDefined();
    for (const [id, talk] of Object.entries(SMALL_TALK)) {
      expect(RU.smallTalk[id]?.dark, id).toHaveLength(talk.dark.length);
      expect(RU.smallTalk[id]?.lit, id).toHaveLength(talk.lit.length);
    }
    expect(RU.ranks).toHaveLength(RANKS.length);
    RANKS.forEach((rank, i) => expect(Boolean(RU.ranks[i]?.reward), rank.title).toBe(Boolean(rank.reward)));
    for (const s of SPELLS) expect(RU.spells[s.id], s.id).toBeDefined();
  });

  it('puts every word of it into Russian, speakers included, and back', () => {
    localiseContent('ru');
    for (const text of storyText()) expect(text).toMatch(CYRILLIC);
    const names = new Set(NPCS.map((n) => n.displayName));
    for (const line of CONTRACTS.flatMap((c) => [...c.onAccept, ...c.onDeliver])) {
      expect(names.has(line.speaker), line.speaker).toBe(true);
    }
    // Twice is the same as once: it always starts from the English.
    localiseContent('ru');
    expect(CONTRACTS[0]!.onAccept[0]!.speaker).toBe('Почтмейстер Одд');

    localiseContent('en');
    expect(storyText()).toEqual(authored);
  });
});

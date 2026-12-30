import { CONTRACTS, DISTRICTS, NPCS, type DialogueNode, type DistrictId } from './content';
import { COURSES, POSTCARDS, RANKS, SMALL_TALK, SOUVENIRS, STAMPS } from './activities';
import { SPELLS, type SpellId } from './spells';
import { LETTER, LETTER_SCENE } from './letter';
import { RU } from './locales/ru';

/**
 * The story's words in another language, by id. The data files stay written
 * in English, the language the game is authored in; a table like this one
 * overlays them when the game starts, so every system that reads a name, a
 * hint or a line of dialogue reads it in the player's language without
 * knowing there is more than one.
 */
export interface ContentLocale {
  districts: Record<DistrictId, string>;
  npcs: Record<string, string>;
  contracts: Record<string, { title: string; hint: string; onAccept: string[]; onDeliver: string[] }>;
  stamps: Record<string, { name: string; hint: string; note: string }>;
  souvenirs: Record<string, { name: string; hint: string; note: string }>;
  postcards: Record<string, { title: string; brief: string }>;
  courses: Record<string, { name: string }>;
  smallTalk: Record<string, { dark: string[]; lit: string[] }>;
  /** In the order of `RANKS`. */
  ranks: Array<{ title: string; reward?: { name: string; note: string } }>;
  spells: Record<SpellId, { name: string; note: string; from: string }>;
  /** The letter the game comes with, its answers in order, and how Bea hands it over. */
  letter: { to: string; lines: string[]; from: string; answers: string[]; scene: string[] };
}

export const CONTENT_LOCALES: Record<string, ContentLocale> = { ru: RU };

/** Every translatable field, as authored, taken the first time it is needed. */
let english: ContentLocale | null = null;
/** Who says each line, as authored. */
const speakers = new Map<DialogueNode, string>();

function snapshot(): ContentLocale {
  for (const contract of CONTRACTS) {
    for (const line of [...contract.onAccept, ...contract.onDeliver]) speakers.set(line, line.speaker);
  }
  for (const line of LETTER_SCENE) speakers.set(line, line.speaker);
  const byId = <T extends { id: string }, V>(list: readonly T[], pick: (item: T) => V): Record<string, V> =>
    Object.fromEntries(list.map((item) => [item.id, pick(item)]));
  return {
    districts: byId(DISTRICTS, (d) => d.displayName) as Record<DistrictId, string>,
    npcs: byId(NPCS, (n) => n.displayName),
    contracts: byId(CONTRACTS, (c) => ({
      title: c.title,
      hint: c.hint,
      onAccept: c.onAccept.map((line) => line.text),
      onDeliver: c.onDeliver.map((line) => line.text),
    })),
    stamps: byId(STAMPS, (s) => ({ name: s.name, hint: s.hint, note: s.note })),
    souvenirs: byId(SOUVENIRS, (s) => ({ name: s.name, hint: s.hint, note: s.note })),
    postcards: byId(POSTCARDS, (p) => ({ title: p.title, brief: p.brief })),
    courses: byId(COURSES, (c) => ({ name: c.name })),
    smallTalk: Object.fromEntries(
      Object.entries(SMALL_TALK).map(([id, talk]) => [id, { dark: [...talk.dark], lit: [...talk.lit] }]),
    ),
    ranks: RANKS.map((rank) => ({
      title: rank.title,
      ...(rank.reward ? { reward: { name: rank.reward.name, note: rank.reward.note } } : {}),
    })),
    spells: byId(SPELLS, (s) => ({ name: s.name, note: s.note, from: s.from })) as Record<
      SpellId,
      { name: string; note: string; from: string }
    >,
    letter: {
      to: LETTER.to,
      lines: [...LETTER.lines],
      from: LETTER.from,
      answers: LETTER.answers.map((answer) => answer.label),
      scene: LETTER_SCENE.map((line) => line.text),
    },
  };
}

/**
 * Put the story into `code`'s words, or back into English for any language
 * without a table. Safe to call more than once: it always starts from the
 * English as authored. A line the table lacks stays in English rather than
 * going blank.
 */
export function localiseContent(code: string): void {
  english ??= snapshot();
  const base = english;
  const table = CONTENT_LOCALES[code];

  // Who is speaking is a resident's name; the dialogue carries it as text.
  const speakerName = new Map<string, string>();
  for (const npc of NPCS) {
    const authored = base.npcs[npc.id] ?? npc.displayName;
    npc.displayName = table?.npcs[npc.id] ?? authored;
    speakerName.set(authored, npc.displayName);
  }
  for (const district of DISTRICTS) {
    district.displayName = table?.districts[district.id] ?? base.districts[district.id] ?? district.displayName;
  }

  for (const contract of CONTRACTS) {
    const authored = base.contracts[contract.id];
    if (!authored) continue;
    const local = table?.contracts[contract.id];
    contract.title = local?.title ?? authored.title;
    contract.hint = local?.hint ?? authored.hint;
    contract.onAccept.forEach((line, i) => {
      line.text = local?.onAccept[i] ?? authored.onAccept[i] ?? line.text;
    });
    contract.onDeliver.forEach((line, i) => {
      line.text = local?.onDeliver[i] ?? authored.onDeliver[i] ?? line.text;
    });
    for (const line of [...contract.onAccept, ...contract.onDeliver]) {
      const authored = speakers.get(line) ?? line.speaker;
      line.speaker = speakerName.get(authored) ?? authored;
    }
  }

  for (const stamp of STAMPS) {
    const words = table?.stamps[stamp.id] ?? base.stamps[stamp.id];
    if (words) Object.assign(stamp, words);
  }
  for (const item of SOUVENIRS) {
    const words = table?.souvenirs[item.id] ?? base.souvenirs[item.id];
    if (words) Object.assign(item, words);
  }
  for (const card of POSTCARDS) {
    const words = table?.postcards[card.id] ?? base.postcards[card.id];
    if (words) Object.assign(card, words);
  }
  for (const course of COURSES) {
    const words = table?.courses[course.id] ?? base.courses[course.id];
    if (words) course.name = words.name;
  }
  for (const [id, talk] of Object.entries(SMALL_TALK)) {
    const words = table?.smallTalk[id] ?? base.smallTalk[id];
    if (!words) continue;
    talk.dark = [...words.dark];
    talk.lit = [...words.lit];
  }
  RANKS.forEach((rank, i) => {
    const words = table?.ranks[i] ?? base.ranks[i];
    if (!words) return;
    rank.title = words.title;
    if (rank.reward && words.reward) {
      rank.reward.name = words.reward.name;
      rank.reward.note = words.reward.note;
    }
  });
  for (const spell of SPELLS) {
    const words = table?.spells[spell.id] ?? base.spells[spell.id];
    if (words) Object.assign(spell, words);
  }

  const letter = table?.letter ?? base.letter;
  LETTER.to = letter.to;
  LETTER.lines = [...letter.lines];
  LETTER.from = letter.from;
  LETTER.answers.forEach((answer, i) => {
    answer.label = letter.answers[i] ?? base.letter.answers[i] ?? answer.label;
  });
  LETTER_SCENE.forEach((line, i) => {
    line.text = letter.scene[i] ?? base.letter.scene[i] ?? line.text;
    const authored = speakers.get(line) ?? line.speaker;
    line.speaker = speakerName.get(authored) ?? authored;
  });
}

import type { Letter, LetterAnswer } from '../../data/letter';

/**
 * A letter, carried in a link.
 *
 * Whoever shares the game can write the last letter themselves. It travels in
 * the part of the address after the `#`, which a browser keeps to itself: it
 * is never sent to the server the game is on, is in no log there, and is
 * nowhere in the game's code. The game keeps it on the device, and takes it out
 * of the address bar once it has been read.
 *
 * Written small. A letter in Russian is two bytes a character in UTF-8, and
 * base64 makes that nearly three; so the characters a letter is made of get a
 * byte each, and anything else (a kanji, an emoji) three. A checksum at the
 * end tells a link that lost its tail on the way from one that did not.
 */

/** What follows the `#`. */
const KEY = 'letter=';
/** The first character of a code: how the rest is written. */
const VERSION = '1';

/** Between the letter's fields, and between the things in a list. */
const FIELD = '\u001f';
const ITEM = '\u001e';

/** One byte each, by where they stand in this string. */
const COMMON =
  `${FIELD}${ITEM}\n` +
  Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') +
  Array.from({ length: 64 }, (_, i) => String.fromCharCode(0x410 + i)).join('') +
  'Ёё«»„“”‘’—–…№•·×°♥';
/** Before a character that is not: two more bytes follow. */
const ESCAPE = 255;

/** More than any letter needs; a longer field is somebody's joke. */
const LIMITS = { name: 80, paragraph: 700, paragraphs: 14, answers: 4, label: 60, message: 600 } as const;

const codes = new Map<string, number>([...COMMON].map((character, i) => [character, i]));

/** Two running sums (Fletcher): cheap, and they notice a swapped or missing byte. */
function checksum(bytes: readonly number[]): [number, number] {
  let a = 0;
  let b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 255;
    b = (b + a) % 255;
  }
  return [a, b];
}

function pack(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = codes.get(text[i]!);
    if (code !== undefined) bytes.push(code);
    else bytes.push(ESCAPE, text.charCodeAt(i) >> 8, text.charCodeAt(i) & 255);
  }
  bytes.push(...checksum(bytes));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function unpack(code: string): string | null {
  let raw: string;
  try {
    raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  } catch {
    return null;
  }
  const bytes = Array.from(raw, (character) => character.charCodeAt(0));
  if (bytes.length < 3) return null;
  const body = bytes.slice(0, -2);
  const [a, b] = checksum(body);
  if (bytes[bytes.length - 2] !== a || bytes[bytes.length - 1] !== b) return null;

  let text = '';
  for (let i = 0; i < body.length; i++) {
    if (body[i] === ESCAPE) {
      if (i + 2 >= body.length) return null;
      text += String.fromCharCode((body[i + 1]! << 8) | body[i + 2]!);
      i += 2;
      continue;
    }
    const character = COMMON[body[i]!];
    if (character === undefined) return null;
    text += character;
  }
  return text;
}

const trimmed = (text: string | undefined, most: number): string =>
  (text ?? '').replace(new RegExp(`[${FIELD}${ITEM}]`, 'g'), ' ').trim().slice(0, most);

/** A Telegram name as people write one: with an @, as a link, with spaces. Empty if it is not one. */
export function telegramName(written: string): string {
  const name = written
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  return /^[a-z][a-z0-9_]{3,31}$/i.test(name) ? name : '';
}

/** The letter with nothing in it that should not be: what both ends of a link agree on. */
export function tidyLetter(letter: Letter): Letter {
  return {
    to: trimmed(letter.to, LIMITS.name),
    lines: letter.lines
      .map((line) => trimmed(line, LIMITS.paragraph))
      .filter((line) => line !== '')
      .slice(0, LIMITS.paragraphs),
    from: trimmed(letter.from, LIMITS.name),
    seal: [...trimmed(letter.seal, 8)][0] ?? '灯',
    answers: letter.answers
      .map((answer) => ({ label: trimmed(answer.label, LIMITS.label), message: trimmed(answer.message, LIMITS.message) }))
      .filter((answer) => answer.label !== '')
      .slice(0, LIMITS.answers),
    telegram: telegramName(letter.telegram),
    fireworks: letter.fireworks === 'heart' ? 'heart' : 'round',
  };
}

export function encodeLetter(letter: Letter): string {
  const { to, lines, from, seal, answers, telegram, fireworks } = tidyLetter(letter);
  const fields = [
    to,
    lines.join(ITEM),
    from,
    seal,
    telegram,
    fireworks === 'heart' ? 'h' : 'r',
    answers.flatMap(({ label, message }) => [label, message]).join(ITEM),
  ];
  return VERSION + pack(fields.join(FIELD));
}

/** The letter in a code, or null if there is none whole in it. */
export function decodeLetter(code: string): Letter | null {
  if (!code.startsWith(VERSION)) return null;
  const text = unpack(code.slice(VERSION.length));
  if (text === null) return null;
  const fields = text.split(FIELD);
  if (fields.length !== 7) return null;
  const [to, lines, from, seal, telegram, fireworks, answers] = fields as [string, string, string, string, string, string, string];
  const said = answers === '' ? [] : answers.split(ITEM);
  const letter = tidyLetter({
    to,
    lines: lines.split(ITEM),
    from,
    seal,
    telegram,
    fireworks: fireworks === 'h' ? 'heart' : 'round',
    answers: Array.from({ length: Math.floor(said.length / 2) }, (_, i): LetterAnswer => ({
      label: said[i * 2]!,
      message: said[i * 2 + 1]!,
    })),
  });
  return letter.lines.length > 0 ? letter : null;
}

/** The address that opens the game with this letter in the bag. */
export function letterUrl(game: string, letter: Letter): string {
  return `${game.replace(/#.*$/, '')}#${KEY}${encodeLetter(letter)}`;
}

/** The code in an address's `#`, if it carries a letter. */
export function codeInHash(hash: string): string | null {
  const parts = hash.replace(/^#/, '').split('&');
  const found = parts.find((part) => part.startsWith(KEY));
  return found ? found.slice(KEY.length) : null;
}

/** Where pressing an answer goes: Telegram, open on the right person with the words written. */
export function answerLink(letter: Letter, answer: LetterAnswer): string | null {
  const name = telegramName(letter.telegram);
  if (!name) return null;
  return `https://t.me/${name}?text=${encodeURIComponent(answer.message || answer.label)}`;
}

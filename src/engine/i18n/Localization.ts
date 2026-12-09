import en from './locales/en.json';
import ru from './locales/ru.json';

type Locale = Record<string, string>;

const locales: Record<string, Locale> = { en: en as Locale, ru: ru as Locale };
let current = 'en';

/**
 * String lookup.
 *
 * Every player-visible string lives in a locale file from the start —
 * retrofitting i18n means auditing every template literal in the codebase, and
 * it never gets done properly after the fact.
 *
 * A missing key returns the key itself rather than throwing or rendering blank:
 * a visible `menu.settings` is a fixable bug, an empty button is a mystery.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  let value = locales[current]?.[key] ?? locales.en?.[key];

  if (value === undefined) {
    if (import.meta.env?.DEV) console.warn(`[i18n] missing key "${key}"`);
    return key;
  }

  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}

/**
 * A string that counts something: `key.one`, `key.few`, `key.many` or
 * `key.other`, whichever the language's plural rule picks for `count`
 * (`Intl.PluralRules`). English has two forms and Russian three — «1 кошка,
 * 2 кошки, 5 кошек» — so a count is never glued onto one noun in code.
 * `{n}` in the string is the count.
 */
export function tp(key: string, count: number, params?: Record<string, string | number>): string {
  const form = new Intl.PluralRules(current).select(count);
  const table = locales[current] ?? {};
  const chosen = table[`${key}.${form}`] !== undefined ? `${key}.${form}` : `${key}.other`;
  return t(chosen, { n: count, ...params });
}

export function setLocale(code: string): void {
  if (locales[code]) current = code;
  else if (import.meta.env?.DEV) console.warn(`[i18n] locale "${code}" not loaded`);
}

export const getLocale = (): string => current;

/**
 * The locale a setting means. `auto` takes the first of the browser's
 * languages the game has (`ru-RU` is Russian), and English if none; a code the
 * game does not have is English too.
 */
export function resolveLocale(setting: string, browser: readonly string[] = browserLanguages()): string {
  if (setting !== 'auto') return locales[setting] ? setting : 'en';
  for (const language of browser) {
    const code = language.toLowerCase().split('-')[0] ?? '';
    if (locales[code]) return code;
  }
  return 'en';
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

/** Register a locale loaded at runtime. */
export function registerLocale(code: string, table: Locale): void {
  locales[code] = table;
}

export const availableLocales = (): string[] => Object.keys(locales);

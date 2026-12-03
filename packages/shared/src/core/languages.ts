// The interface's languages and their direction: the one piece of language configuration
// (docs/frontend/localisation.md §2). Direction always follows the language.

export const LANGUAGES = ['en', 'ar'] as const;

export type Language = (typeof LANGUAGES)[number];

export type Direction = 'ltr' | 'rtl';

/** The primary language, and the fallback when no language is given. */
export const DEFAULT_LANGUAGE: Language = 'en';

/** The languages written right to left. */
export const RIGHT_TO_LEFT_LANGUAGES: readonly Language[] = ['ar'];

/** Whether `value` is one of the interface's languages. */
export function isLanguage(value: string): value is Language {
  return (LANGUAGES as readonly string[]).includes(value);
}

/**
 * A page's language, from its path's first segment: `/ar` or `/ar/…` is Arabic, `/en/…` English,
 * and anything else the default. The server and the web read it by this one rule
 * (docs/frontend/localisation.md §3).
 */
export function languageOfPath(path: string): Language {
  const segment = path.split('/')[1] ?? '';
  return isLanguage(segment) ? segment : DEFAULT_LANGUAGE;
}

/** The direction a language is written in. */
export function directionOf(language: Language): Direction {
  return RIGHT_TO_LEFT_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
}

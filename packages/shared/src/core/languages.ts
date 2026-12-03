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

/** The direction a language is written in. */
export function directionOf(language: Language): Direction {
  return RIGHT_TO_LEFT_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
}

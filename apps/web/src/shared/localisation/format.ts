import type { Language } from '@portfolio/shared/core';

// The locale every Intl object is given for each language (docs/frontend/localisation.md §6).
// Arabic names its Latin digits explicitly, never plain `ar`, so digits stay Western (0–9) whatever
// the runtime's default for Arabic; its calendar is Gregorian. Keyed by every language core
// declares, so a new language without a locale fails the typecheck.
const LOCALES = {
  en: 'en',
  ar: 'ar-u-nu-latn',
} as const satisfies Record<Language, string>;

/** The locale the `Intl` APIs are given for a language. */
export function localeOf(language: Language): string {
  return LOCALES[language];
}

/** A date in the language's own format, with Western digits. */
export function formatDate(
  date: Date,
  language: Language,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(localeOf(language), options).format(date);
}

/** A number in the language's own format, with Western digits. */
export function formatNumber(
  value: number,
  language: Language,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(localeOf(language), options).format(value);
}

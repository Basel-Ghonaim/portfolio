import { describe, expect, it } from 'vitest';

import { formatDate, formatNumber, localeOf } from './format.ts';

// A fixed instant, read in UTC, so the expectations do not depend on the machine's time zone.
const PI_DAY = new Date(Date.UTC(2026, 2, 14));
const LONG_DATE = { dateStyle: 'long', timeZone: 'UTC' } as const;

// Arabic-Indic (U+0660–U+0669) and Extended Arabic-Indic (U+06F0–U+06F9) digits.
const EASTERN_DIGITS = /[٠-٩۰-۹]/u;

describe('localeOf', () => {
  it('names Latin digits for Arabic, so no runtime default can swap them', () => {
    expect(localeOf('ar')).toBe('ar-u-nu-latn');
  });

  it('gives English its plain locale', () => {
    expect(localeOf('en')).toBe('en');
  });
});

describe('formatDate', () => {
  it.each([
    ['en', 'March 14, 2026'],
    ['ar', '14 مارس 2026'],
  ] as const)('writes a long date in %s as "%s"', (language, expected) => {
    expect(formatDate(PI_DAY, language, LONG_DATE)).toBe(expected);
  });

  it('writes an Arabic numeric date in Western digits', () => {
    const numeric = formatDate(PI_DAY, 'ar', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    });

    expect(numeric).not.toMatch(EASTERN_DIGITS);
    expect(numeric).toMatch(/14.*03.*2026/u);
  });
});

describe('formatNumber', () => {
  it.each([
    ['en', '1,234,567.5'],
    ['ar', '1,234,567.5'],
  ] as const)('writes a number in %s as "%s"', (language, expected) => {
    expect(formatNumber(1234567.5, language)).toBe(expected);
  });

  it('writes Arabic numbers in Western digits', () => {
    expect(formatNumber(9876543210, 'ar')).not.toMatch(EASTERN_DIGITS);
  });
});

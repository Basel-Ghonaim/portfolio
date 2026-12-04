import { describe, expect, it } from 'vitest';

import { arabicPlural, englishPlural } from './plural.ts';

// Each form names its own category, so a case reads which one a count takes.
const CATEGORY_NAMES = {
  zero: 'zero',
  one: 'one',
  two: 'two',
  few: 'few',
  many: 'many',
  other: 'other',
} as const;

describe('arabicPlural', () => {
  it.each([
    [0, 'zero'],
    [1, 'one'],
    [2, 'two'],
    [3, 'few'],
    [10, 'few'],
    [11, 'many'],
    [99, 'many'],
    [100, 'other'],
    [102, 'other'],
  ])('gives %i its %s form', (count, category) => {
    expect(arabicPlural(count, CATEGORY_NAMES)).toBe(category);
  });

  it.each([
    [0, 'لا ملفات'],
    [1, 'ملف واحد'],
    [2, 'ملفان'],
    [3, '3 ملفات'],
    [11, '11 ملفًا'],
    [100, '100 ملف'],
  ])('reads %i files in Arabic as «%s»', (count, line) => {
    expect(
      arabicPlural(count, {
        zero: 'لا ملفات',
        one: 'ملف واحد',
        two: 'ملفان',
        few: `${String(count)} ملفات`,
        many: `${String(count)} ملفًا`,
        other: `${String(count)} ملف`,
      }),
    ).toBe(line);
  });
});

describe('englishPlural', () => {
  it.each([
    [1, '1 file'],
    [2, '2 files'],
    [0, '0 files'],
  ])('reads %i files in English as "%s"', (count, line) => {
    expect(
      englishPlural(count, { one: `${String(count)} file`, other: `${String(count)} files` }),
    ).toBe(line);
  });
});

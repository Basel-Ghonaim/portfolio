import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  directionOf,
  isLanguage,
  languageOfPath,
} from './languages.ts';

describe('languages', () => {
  it('has English and Arabic, with English as the fallback', () => {
    expect(LANGUAGES).toEqual(['en', 'ar']);
    expect(DEFAULT_LANGUAGE).toBe('en');
  });

  it('writes Arabic right to left and English left to right', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it.each([
    ['en', true],
    ['ar', true],
    ['fr', false],
    ['EN', false],
    ['', false],
  ])('knows whether %j is a language', (value, expected) => {
    expect(isLanguage(value)).toBe(expected);
  });

  it.each([
    ['/ar', 'ar'],
    ['/ar/', 'ar'],
    ['/ar/projects/x', 'ar'],
    ['/', 'en'],
    ['', 'en'],
    ['/en', 'en'],
    ['/en/projects', 'en'],
    ['/admin', 'en'],
    ['/arabic', 'en'],
    ['/AR', 'en'],
  ])('reads the path %j as %s', (path, language) => {
    expect(languageOfPath(path)).toBe(language);
  });
});

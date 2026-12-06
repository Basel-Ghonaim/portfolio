import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LanguageSource } from './localisation.ts';

type Words = { weather: string };

const CATALOGUES = {
  en: { weather: 'Sunny' },
  ar: { weather: 'مشمس' },
} satisfies Record<string, Words>;

/** A source naming whatever language the test sets. */
function sourceNaming(initial: string) {
  let language = initial;
  const source: LanguageSource = {
    current: () => language,
    subscribe: () => () => undefined,
  };
  return {
    source,
    set: (next: string) => {
      language = next;
    },
  };
}

// The registration is module state, so each case starts from a fresh import.
beforeEach(() => {
  vi.resetModules();
});

const mechanism = () => import('./localisation.ts');

describe('the localisation mechanism', () => {
  it('refuses a read before the catalogues are registered', async () => {
    const { currentCatalogue, currentLanguage } = await mechanism();

    expect(() => currentCatalogue()).toThrow(/setupLocalisation must run/);
    expect(() => currentLanguage()).toThrow(/setupLocalisation must run/);
  });

  it('does not compile a set of catalogues that leaves a language out', async () => {
    const { setupLocalisation } = await mechanism();
    const source = sourceNaming('en').source;

    // The typecheck lane is the proof: the directive fails it unless the line under it errs.
    const register = () => {
      setupLocalisation({
        // @ts-expect-error Arabic has no catalogue
        catalogues: { en: CATALOGUES.en },
        language: source,
      });
    };

    expect(register).toBeTypeOf('function');
  });

  it("gives the source's language and its catalogue, read again at each call", async () => {
    const { currentCatalogue, currentLanguage, setupLocalisation } = await mechanism();
    const language = sourceNaming('en');
    setupLocalisation({ catalogues: CATALOGUES, language: language.source });

    expect(currentLanguage()).toBe('en');
    expect((currentCatalogue() as Words).weather).toBe('Sunny');

    language.set('ar');

    expect(currentLanguage()).toBe('ar');
    expect((currentCatalogue() as Words).weather).toBe('مشمس');
  });

  it.each(['fr', 'AR', 'ar-EG', 'en-GB', ''])(
    'falls back to English when the source names "%s", which is no interface language',
    async (named) => {
      const { currentCatalogue, currentLanguage, setupLocalisation } = await mechanism();
      setupLocalisation({ catalogues: CATALOGUES, language: sourceNaming(named).source });

      expect(currentLanguage()).toBe('en');
      expect((currentCatalogue() as Words).weather).toBe('Sunny');
    },
  );
});

import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupLocalisation, useCatalogue, useLanguage, type LanguageSource } from './index.ts';

type Words = { weather: string };

const CATALOGUES = {
  en: { weather: 'Sunny' },
  ar: { weather: 'مشمس' },
} satisfies Record<string, Words>;

function Forecast() {
  const language = useLanguage();
  return <p lang={language}>{(useCatalogue() as Words).weather}</p>;
}

/** A source naming whatever language the test sets, which tells its listeners. */
function sourceNaming(initial: string) {
  let language = initial;
  const listeners = new Set<() => void>();
  const source: LanguageSource = {
    current: () => language,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    source,
    set: (next: string) => {
      language = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
}

let language: ReturnType<typeof sourceNaming>;

beforeEach(() => {
  language = sourceNaming('en');
  setupLocalisation({ catalogues: CATALOGUES, language: language.source });
});

describe('the catalogue in a component', () => {
  it("is the one registered for the source's language", () => {
    render(<Forecast />);

    expect(screen.getByText('Sunny').getAttribute('lang')).toBe('en');
  });

  it('is read again, and rendered again, when the source changes language', () => {
    render(<Forecast />);

    act(() => {
      language.set('ar');
    });

    expect(screen.getByText('مشمس').getAttribute('lang')).toBe('ar');
    expect(screen.queryByText('Sunny')).toBeNull();
  });
});

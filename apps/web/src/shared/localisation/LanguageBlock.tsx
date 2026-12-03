import type { ReactNode } from 'react';

import { directionOf, type Language } from '@portfolio/shared/core';

/** The block elements a passage in another language is set in. */
export type LanguageBlockElement = 'div' | 'section' | 'article' | 'p' | 'blockquote' | 'li';

type LanguageBlockProps = {
  language: Language;
  as?: LanguageBlockElement;
  children: ReactNode;
};

/**
 * A passage in a language other than the page's, such as English inside an Arabic page, set as its
 * own block: `lang` names the language, so it takes that language's font, and `dir` follows from
 * it (docs/frontend/localisation.md §7; D6-05). It holds no text; the passage arrives as children.
 */
export function LanguageBlock({ language, as: Element = 'div', children }: LanguageBlockProps) {
  return (
    <Element lang={language} dir={directionOf(language)}>
      {children}
    </Element>
  );
}

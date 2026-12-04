import type { Language } from '@portfolio/shared/core';
import { currentCatalogue, useCatalogue } from '@shared/localisation';

import { ARABIC } from './arabic.ts';
import { ENGLISH } from './english.ts';
import type { Catalogue } from './shape.ts';

/**
 * One catalogue per interface language, keyed by its code. Keyed by every language core declares,
 * so a language added there without a catalogue here fails the typecheck
 * (docs/frontend/localisation.md §2, §4). The composition root registers this record.
 */
export const CATALOGUES = { en: ENGLISH, ar: ARABIC } satisfies Record<Language, Catalogue>;

// The mechanism returns whichever catalogue the composition root registered, which is CATALOGUES.

/** The page language's words; the component renders again when the language changes. */
export function useCopy(): Catalogue {
  return useCatalogue() as Catalogue;
}

/** The page language's words, for code that is not a component; read them when they are needed. */
export function currentCopy(): Catalogue {
  return currentCatalogue() as Catalogue;
}

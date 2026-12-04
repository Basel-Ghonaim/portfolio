import { useSyncExternalStore } from 'react';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@portfolio/shared/core';

/**
 * Where the page's language comes from: its value now, and a way to hear it change. The
 * composition root builds it from the URL (docs/frontend/localisation.md §3), so this mechanism
 * knows no router. The value is read as untrusted text and checked against the interface's languages.
 */
export type LanguageSource = {
  current: () => string;
  subscribe: (listener: () => void) => () => void;
};

type Localisation = {
  /**
   * One catalogue per interface language. The record is keyed by every language core declares, so a
   * language without a catalogue fails the typecheck rather than a reader at runtime.
   */
  catalogues: Readonly<Record<Language, object>>;
  language: LanguageSource;
};

// Handed in by the composition root, never imported: the words travel into the platform, so this
// mechanism knows a catalogue only as an object keyed by language (docs/frontend/localisation.md §4).
let localisation: Localisation | undefined;

/** Registers the catalogues and the language source. Runs once, at bootstrap, before any read. */
export function setupLocalisation(next: Localisation): void {
  localisation = next;
}

function registered(): Localisation {
  if (!localisation) {
    throw new Error('setupLocalisation must run before the language or a catalogue is read.');
  }
  return localisation;
}

/**
 * The page's language: the source's, when it names an interface language, else English, the
 * fallback (docs/frontend/localisation.md §2).
 */
export function currentLanguage(): Language {
  const candidate = registered().language.current();
  return isLanguage(candidate) ? candidate : DEFAULT_LANGUAGE;
}

function activeCatalogue(): object {
  return registered().catalogues[currentLanguage()];
}

function subscribe(listener: () => void): () => void {
  return registered().language.subscribe(listener);
}

// Both readers return the catalogue untyped: its shape belongs to the words (shared/copy), which
// type what they registered.

/**
 * The page language's catalogue, for code that is not a component. Read it when the words are
 * needed, never while a module loads, or it keeps one language's words for the life of the page.
 */
export function currentCatalogue(): object {
  return activeCatalogue();
}

/** The page language's catalogue; the component renders again when the language changes. */
export function useCatalogue(): object {
  return useSyncExternalStore(subscribe, activeCatalogue);
}

/** The page's language; the component renders again when it changes. */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage);
}

/**
 * Every key the app keeps in the browser's storage, in one place (docs/frontend/architecture.md §5).
 * A key's name never changes once shipped, or every visitor loses what it held. The pre-paint script
 * in index.html reads the theme by this name, and a test holds the two to the same key.
 */
export const STORAGE_KEYS = {
  theme: 'portfolio.theme',
} as const;

/** A key `STORAGE_KEYS` declares; the storage module takes no other. */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

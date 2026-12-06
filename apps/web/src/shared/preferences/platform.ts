/** The one property of a `storage` event the theme store reads: which key changed (`null` when cleared). */
export type StorageChange = Pick<StorageEvent, 'key'>;

/**
 * What the theme store reads and writes in the browser, besides the stored choice, which persists
 * through shared/storage. The store takes these dependencies in one place, so a test can pass a
 * stand-in; production passes `browserPlatform()`.
 */
export type Platform = {
  /** The element that carries `data-theme`: `<html>`. */
  root: { dataset: Record<string, string | undefined> };
  /** The device's `(prefers-color-scheme: dark)` query. */
  prefersDark: {
    readonly matches: boolean;
    addEventListener: (type: 'change', listener: () => void) => void;
    removeEventListener: (type: 'change', listener: () => void) => void;
  };
  /** Where another tab's writes to storage are heard. */
  events: {
    addEventListener: (type: 'storage', listener: (event: StorageChange) => void) => void;
    removeEventListener: (type: 'storage', listener: (event: StorageChange) => void) => void;
  };
};

/** The real browser: `<html>`, the colour-scheme query, and the window. */
export function browserPlatform(): Platform {
  return {
    root: document.documentElement,
    prefersDark: window.matchMedia('(prefers-color-scheme: dark)'),
    events: window,
  };
}

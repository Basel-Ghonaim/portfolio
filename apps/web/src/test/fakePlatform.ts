import { blockLocalStorage, stubLocalStorage } from './fakeStorage.ts';

type Browser = {
  /** What storage holds when the page loads. */
  stored?: Record<string, string>;
  prefersDark?: boolean;
  /** Every storage access throws, as when the browser blocks site data. */
  storageThrows?: boolean;
};

type Listener<Event> = (event: Event) => void;
type StorageChange = { key: string | null };

/**
 * A stand-in browser for the theme store, for the unit lane, which runs in Node. Its `platform` has
 * the shape of shared/preferences' `Platform`, which the store checks where it receives it. Its
 * storage is the global `localStorage`, stubbed as `fakeStorage` does, since the store reaches it
 * through shared/storage: restore it with `vi.unstubAllGlobals()`.
 */
export function fakePlatform({
  stored = {},
  prefersDark = false,
  storageThrows = false,
}: Browser = {}) {
  const storage = new Map(Object.entries(stored));
  if (storageThrows) {
    blockLocalStorage();
  } else {
    stubLocalStorage(storage);
  }
  const root: { dataset: Record<string, string | undefined> } = { dataset: {} };
  const deviceListeners = new Set<() => void>();
  const storageListeners = new Set<Listener<StorageChange>>();
  const device = { dark: prefersDark };
  const platform = {
    root,
    prefersDark: {
      get matches() {
        return device.dark;
      },
      addEventListener: (_: 'change', listener: () => void) => {
        deviceListeners.add(listener);
      },
      removeEventListener: (_: 'change', listener: () => void) => {
        deviceListeners.delete(listener);
      },
    },
    events: {
      addEventListener: (_: 'storage', listener: Listener<StorageChange>) => {
        storageListeners.add(listener);
      },
      removeEventListener: (_: 'storage', listener: Listener<StorageChange>) => {
        storageListeners.delete(listener);
      },
    },
  };

  return {
    platform,
    root,
    /** How many listeners the store has left on the device and on storage events. */
    listeners: () => deviceListeners.size + storageListeners.size,
    /** What storage holds now. */
    stored: () => Object.fromEntries(storage),
    /** The device switches its colour scheme. */
    setDeviceDark: (dark: boolean) => {
      device.dark = dark;
      deviceListeners.forEach((listener) => {
        listener();
      });
    },
    /** Another tab sets a key, removes it (`null`), or clears storage (key `null`); this tab hears it. */
    otherTabWrites: (key: string | null, value: string | null) => {
      if (key === null) {
        storage.clear();
      } else if (value === null) {
        storage.delete(key);
      } else {
        storage.set(key, value);
      }
      storageListeners.forEach((listener) => {
        listener({ key });
      });
    },
  };
}

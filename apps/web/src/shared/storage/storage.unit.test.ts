import { afterEach, describe, expect, it, vi } from 'vitest';

import { blockLocalStorage, stubLocalStorage } from '../../test/fakeStorage.ts';
import { STORAGE_KEYS } from './keys.ts';
import { storage } from './storage.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const KEY = STORAGE_KEYS.theme;

describe('the storage module', () => {
  it('reads the value stored at a key, and nothing for a key with none', () => {
    stubLocalStorage(new Map([[KEY, 'dark']]));
    expect(storage.read(KEY)).toBe('dark');

    stubLocalStorage();
    expect(storage.read(KEY)).toBeNull();
  });

  it('writes a value as the plain string at its key', () => {
    const items = stubLocalStorage();

    storage.write(KEY, 'dark');

    expect([...items]).toEqual([[KEY, 'dark']]);
  });

  it('removes a key', () => {
    const items = stubLocalStorage(new Map([[KEY, 'dark']]));

    storage.remove(KEY);

    expect(items.size).toBe(0);
  });

  it('reads nothing, and writes and removes harmlessly, when the browser blocks storage', () => {
    blockLocalStorage();

    expect(storage.read(KEY)).toBeNull();
    expect(() => {
      storage.write(KEY, 'dark');
      storage.remove(KEY);
    }).not.toThrow();
  });

  it('writes harmlessly when storage is full', () => {
    const items = stubLocalStorage();
    vi.spyOn(globalThis.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });

    expect(() => {
      storage.write(KEY, 'dark');
    }).not.toThrow();
    expect(items.size).toBe(0);
  });
});

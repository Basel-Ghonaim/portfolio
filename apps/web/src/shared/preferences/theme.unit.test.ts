import { afterEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_KEYS } from '@shared/storage';

import { fakePlatform } from '../../test/fakePlatform.ts';
import { currentTheme, setThemeChoice, setupTheme } from './theme.ts';

const KEY = STORAGE_KEYS.theme;

afterEach(() => {
  vi.unstubAllGlobals();
});

function start(browser: Parameters<typeof fakePlatform>[0] = {}) {
  const fake = fakePlatform(browser);
  setupTheme(fake.platform);
  return fake;
}

describe('the theme at bootstrap', () => {
  it.each([
    { stored: 'dark', prefersDark: false, theme: 'dark' },
    { stored: 'light', prefersDark: true, theme: 'light' },
  ] as const)('shows a stored $stored theme over the device', ({ stored, prefersDark, theme }) => {
    const { root } = start({ stored: { [KEY]: stored }, prefersDark });

    expect(currentTheme()).toEqual({ choice: stored, theme });
    expect(root.dataset.theme).toBe(theme);
  });

  it.each([
    { prefersDark: true, theme: 'dark' },
    { prefersDark: false, theme: 'light' },
  ] as const)('follows the device when nothing is stored: $theme', ({ prefersDark, theme }) => {
    const { root } = start({ prefersDark });

    expect(currentTheme()).toEqual({ choice: 'system', theme });
    expect(root.dataset.theme).toBe(theme);
  });

  it('ignores a stored value that is not a theme, and stores nothing', () => {
    const fake = start({ stored: { [KEY]: 'sepia' }, prefersDark: true });

    expect(currentTheme()).toEqual({ choice: 'system', theme: 'dark' });
    expect(fake.stored()).toEqual({ [KEY]: 'sepia' });
  });

  it('follows the device when the browser blocks storage', () => {
    start({ storageThrows: true, prefersDark: true });

    expect(currentTheme()).toEqual({ choice: 'system', theme: 'dark' });
  });
});

describe('choosing a theme', () => {
  it.each(['light', 'dark'] as const)('stores and shows %s', (theme) => {
    const fake = start({ prefersDark: theme === 'light' });

    setThemeChoice(theme);

    expect(fake.stored()).toEqual({ [KEY]: theme });
    expect(fake.root.dataset.theme).toBe(theme);
    expect(currentTheme()).toEqual({ choice: theme, theme });
  });

  it('removes the stored theme for system, and shows the device', () => {
    const fake = start({ stored: { [KEY]: 'light' }, prefersDark: true });

    setThemeChoice('system');

    expect(fake.stored()).toEqual({});
    expect(currentTheme()).toEqual({ choice: 'system', theme: 'dark' });
  });

  it('still shows the choice when the browser blocks storage', () => {
    const fake = start({ storageThrows: true });

    setThemeChoice('dark');

    expect(fake.root.dataset.theme).toBe('dark');
  });
});

describe('the theme while the page is open', () => {
  it('follows the device live while the choice is system', () => {
    const fake = start({ prefersDark: false });

    fake.setDeviceDark(true);

    expect(fake.root.dataset.theme).toBe('dark');
  });

  it('keeps a chosen theme when the device changes', () => {
    const fake = start({ stored: { [KEY]: 'light' } });

    fake.setDeviceDark(true);

    expect(fake.root.dataset.theme).toBe('light');
  });

  it("applies another tab's choice, and its return to system, without writing", () => {
    const fake = start({ prefersDark: true });

    fake.otherTabWrites(KEY, 'light');
    expect(currentTheme()).toEqual({ choice: 'light', theme: 'light' });

    fake.otherTabWrites(KEY, null);
    expect(currentTheme()).toEqual({ choice: 'system', theme: 'dark' });
    expect(fake.stored()).toEqual({});
  });

  it('ignores another key changing in another tab', () => {
    const fake = start({ stored: { [KEY]: 'dark' }, prefersDark: false });
    const before = currentTheme();

    fake.otherTabWrites('another.key', 'x');

    expect(currentTheme()).toBe(before);
  });

  it('stops the previous listeners when set up again', () => {
    const first = start();
    start();

    expect(first.listeners()).toBe(0);
  });
});

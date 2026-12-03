import { useSyncExternalStore } from 'react';

import { THEMES } from '@shared/design-system';
import type { Theme } from '@shared/design-system';
import { STORAGE_KEYS, storage } from '@shared/storage';

import { browserPlatform } from './platform.ts';
import type { Platform, StorageChange } from './platform.ts';

/** Every theme the design system defines, and `system`: follow the device, live, storing nothing. */
export const THEME_CHOICES = [...THEMES, 'system'] as const;

export type ThemeChoice = (typeof THEME_CHOICES)[number];

export type ThemeState = {
  /** What the visitor chose. */
  choice: ThemeChoice;
  /** The theme shown: the choice, or the device's while the choice is `system`. */
  theme: Theme;
};

type Setup = { platform: Platform; state: ThemeState; stop: () => void };

let setup: Setup | undefined;
const listeners = new Set<() => void>();

function active(): Setup {
  if (!setup) {
    throw new Error('setupTheme must run before the theme is read or set: call it at bootstrap.');
  }
  return setup;
}

function isTheme(value: string | null): value is Theme {
  return THEMES.some((theme) => theme === value);
}

/**
 * The stored theme, else `system`. The choice persists as a plain string at its key, which the
 * pre-paint script in index.html reads before the bundle loads; a test holds the two to the same key
 * and values (docs/frontend/design-system/tokens.md).
 */
function storedChoice(): ThemeChoice {
  const theme = storage.read(STORAGE_KEYS.theme);
  return isTheme(theme) ? theme : 'system';
}

function resolve(platform: Platform, choice: ThemeChoice): ThemeState {
  const device = platform.prefersDark.matches ? 'dark' : 'light';
  return { choice, theme: choice === 'system' ? device : choice };
}

/** Shows `state` on <html> and tells every subscriber. */
function apply(state: ThemeState): void {
  const current = active();
  current.state = state;
  current.platform.root.dataset.theme = state.theme;
  listeners.forEach((listener) => {
    listener();
  });
}

/**
 * Starts the theme at bootstrap, from what the pre-paint script resolved: the stored choice, else
 * the device's setting (D3-11). It writes nothing to storage. While the choice is `system`, the theme
 * follows the device as it changes, and a choice made in another tab is applied here too. A second
 * call replaces the first and stops its listeners.
 */
export function setupTheme(platform: Platform = browserPlatform()): void {
  setup?.stop();

  const onDeviceChange = () => {
    if (active().state.choice === 'system') {
      apply(resolve(platform, 'system'));
    }
  };
  // Another tab changed the choice: it is read back from storage (a cleared key reports null) and
  // applied here without being written again.
  const onStorage = ({ key }: StorageChange) => {
    if (key === null || key === STORAGE_KEYS.theme) {
      apply(resolve(platform, storedChoice()));
    }
  };

  platform.prefersDark.addEventListener('change', onDeviceChange);
  platform.events.addEventListener('storage', onStorage);
  setup = {
    platform,
    state: resolve(platform, storedChoice()),
    stop: () => {
      platform.prefersDark.removeEventListener('change', onDeviceChange);
      platform.events.removeEventListener('storage', onStorage);
    },
  };
  apply(setup.state);
}

/** The theme now, for code that is not a component. */
export function currentTheme(): ThemeState {
  return active().state;
}

/**
 * Stores a theme and shows it; `system` removes the stored theme and follows the device. Blocked
 * storage loses the choice on reload, but the page still shows it now.
 */
export function setThemeChoice(choice: ThemeChoice): void {
  const { platform } = active();
  if (choice === 'system') {
    storage.remove(STORAGE_KEYS.theme);
  } else {
    storage.write(STORAGE_KEYS.theme, choice);
  }
  apply(resolve(platform, choice));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The theme choice and the theme shown; the component renders again when either changes. */
export function useTheme(): ThemeState {
  return useSyncExternalStore(subscribe, currentTheme);
}

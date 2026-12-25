import { useSyncExternalStore } from 'react';

import { isStill } from '../motion.ts';

// The page's light and dark modes. It follows the device until the visitor chooses the other one. The
// first choice is made in index.html, before the first paint, by the same rule and the same key.

type Theme = 'light' | 'dark';

const KEY = 'theme';
const NIGHT = '(prefers-color-scheme: dark)';

const listeners = new Set<() => void>();

const isDark = () => document.documentElement.dataset.theme === 'dark';

const themeOfDevice = (): Theme => (window.matchMedia(NIGHT).matches ? 'dark' : 'light');

/** What the visitor chose, if it is not the device's own. A browser may refuse to keep or to tell it. */
function chosen(): Theme | null {
  try {
    const kept = localStorage.getItem(KEY);
    return kept === 'dark' || kept === 'light' ? kept : null;
  } catch {
    return null;
  }
}

function keep(theme: Theme) {
  try {
    // The device's own mode is no choice: the page goes back to following it.
    if (theme === themeOfDevice()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // The page still changes; only the next visit forgets.
  }
}

function show(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // The browser's own bar takes the page's ground.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--site-ground').trim());
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useIsDark = () => useSyncExternalStore(subscribe, isDark);

/** Keeps the page in the device's mode as it changes, unless the visitor chose. Returns what stops it. */
export function followDevice() {
  const night = window.matchMedia(NIGHT);
  const follow = () => {
    show(chosen() ?? themeOfDevice());
  };
  // The back button may bring this page as it was left, before a choice on the other language's page.
  const comeBack = ({ persisted }: PageTransitionEvent) => {
    if (persisted) follow();
  };
  night.addEventListener('change', follow);
  window.addEventListener('pageshow', comeBack);
  return () => {
    night.removeEventListener('change', follow);
    window.removeEventListener('pageshow', comeBack);
  };
}

/** Changes the mode. The new one opens from the switch, a keyframe that grows as large as the screen. */
export function switchTheme(from: Element) {
  const next = isDark() ? 'light' : 'dark';
  const change = () => {
    keep(next);
    show(next);
  };
  if (isStill() || !('startViewTransition' in document)) {
    change();
    return;
  }
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // A diamond reaches the farthest corner once its half is as long as the way there, across and down.
  const reach = Math.max(x, window.innerWidth - x) + Math.max(y, window.innerHeight - y);
  const gem = (half: number) =>
    `polygon(${[
      [x, y - half],
      [x + half, y],
      [x, y + half],
      [x - half, y],
    ]
      .map((corner) => corner.map((place) => `${String(place)}px`).join(' '))
      .join(', ')})`;
  document
    .startViewTransition(change)
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [gem(0), gem(reach)] },
        {
          duration: 620,
          easing: 'cubic-bezier(0.6, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    // A page that is not on the screen skips the movement: the mode has changed all the same.
    .catch(() => undefined);
}

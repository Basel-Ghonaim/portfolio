import { afterEach, describe, expect, it, vi } from 'vitest';

import { THEMES } from '@shared/design-system';
import { setThemeChoice, setupTheme } from '@shared/preferences';
import type { ThemeChoice } from '@shared/preferences';
import { STORAGE_KEYS } from '@shared/storage';

// index.html is the page template, in no zone, so the boundary rule cannot place it.
// eslint-disable-next-line boundaries/no-unknown-dependencies
import indexHtml from '../../index.html?raw';
import { fakePlatform } from '../test/fakePlatform.ts';

// The inline pre-paint script in index.html paints the theme before the bundle exists
// (docs/frontend/architecture.md §3), so it shares no code with the app. These run it exactly as it
// ships, against a stand-in browser, and hold it to the app's themes, key, and store.

type Browser = {
  stored?: Record<string, string>;
  storageThrows?: boolean;
  prefersDark?: boolean;
};

/**
 * The body of the first inline classic script in our own index.html, found by its exact tags. This
 * reads a file we write; it filters no untrusted HTML.
 */
function inlineScriptOf(html: string): string | undefined {
  const open = '<script>';
  const start = html.indexOf(open);
  const end = html.indexOf('</script>', start);
  return start === -1 || end === -1 ? undefined : html.slice(start + open.length, end);
}

const script = inlineScriptOf(indexHtml);

// The server stamps lang and dir before the script runs; the script must leave both alone.
const SERVED = [
  { lang: 'en', dir: 'ltr' },
  { lang: 'ar', dir: 'rtl' },
] as const;

/** Runs the shipped script against a browser whose <html> the server already stamped. */
function prePaint(
  served: (typeof SERVED)[number],
  { stored = {}, storageThrows = false, prefersDark = false }: Browser,
) {
  if (!script) {
    throw new Error('index.html has no inline pre-paint script: restore it in its <head>.');
  }
  const root = { dataset: {} as Record<string, string>, lang: served.lang, dir: served.dir };
  const window = {
    localStorage: {
      getItem: (key: string) => {
        if (storageThrows) {
          throw new Error('SecurityError');
        }
        return stored[key] ?? null;
      },
    },
    matchMedia: (query: string) => ({
      matches: prefersDark && query === '(prefers-color-scheme: dark)',
    }),
  };
  // The script is plain JavaScript inside index.html, so it is evaluated rather than imported.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const run = new Function('window', 'document', script) as (w: unknown, d: unknown) => void;
  run(window, { documentElement: root });
  return root;
}

const KEY = STORAGE_KEYS.theme;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(SERVED)('the pre-paint script on a page served $lang, $dir', (served) => {
  /** The theme painted, after checking that lang and dir were left as the server set them. */
  function themeOf(browser: Browser) {
    const root = prePaint(served, browser);
    expect({ lang: root.lang, dir: root.dir }).toEqual(served);
    return root.dataset.theme;
  }

  it.each([
    { stored: 'dark', prefersDark: false, theme: 'dark' },
    { stored: 'light', prefersDark: true, theme: 'light' },
  ])('paints a stored $stored theme over the device', ({ stored, prefersDark, theme }) => {
    expect(themeOf({ stored: { [KEY]: stored }, prefersDark })).toBe(theme);
  });

  it.each([
    { prefersDark: true, theme: 'dark' },
    { prefersDark: false, theme: 'light' },
  ])('follows the device when nothing is stored: $theme', ({ prefersDark, theme }) => {
    expect(themeOf({ prefersDark })).toBe(theme);
  });

  it('ignores a stored value that is not a theme', () => {
    expect(themeOf({ stored: { [KEY]: 'sepia' }, prefersDark: true })).toBe('dark');
  });

  it('follows the device when storage cannot be read', () => {
    expect(themeOf({ storageThrows: true, prefersDark: true })).toBe('dark');
  });
});

/** What storage holds after the theme store makes these choices, as the app would. */
function storedByTheApp(choose: () => void): Record<string, string> {
  const browser = fakePlatform();
  setupTheme(browser.platform);
  choose();
  return browser.stored();
}

describe('the pre-paint script runs before the first paint', () => {
  // A classic inline script in <head> runs before the body is parsed, and ahead of the
  // render-blocking stylesheet, so the first paint already has the theme
  // (docs/frontend/design-system/tokens.md §3, §6).
  const at = {
    script: indexHtml.indexOf('<script>'),
    headEnd: indexHtml.indexOf('</head>'),
    stylesheet: indexHtml.indexOf('<link rel="stylesheet"'),
  };

  it('sits inside <head>', () => {
    expect(at.script).toBeGreaterThan(indexHtml.indexOf('<head>'));
    expect(at.script).toBeLessThan(at.headEnd);
  });

  it('comes before the stylesheet link', () => {
    expect(at.stylesheet).toBeGreaterThan(-1);
    expect(at.script).toBeLessThan(at.stylesheet);
  });
});

describe('the pre-paint script agrees with the app', () => {
  it('lists exactly the themes the design-system layer defines', () => {
    const listed = /const THEMES = (\[[^\]]*\]);/.exec(script ?? '')?.[1];
    if (!listed) {
      throw new Error('the pre-paint script declares no THEMES');
    }

    expect(JSON.parse(listed.replaceAll("'", '"'))).toEqual([...THEMES]);
  });

  it('reads the key the storage module declares', () => {
    expect(script).toContain(`getItem('${KEY}')`);
  });

  // A round trip: the store writes a choice, and the shipped script reads it back on the next load.
  // A renamed key, a changed value format, or a theme the script does not list fails here.

  it.each(THEMES)('paints the %s theme the app stores, over the device', (theme) => {
    const stored = storedByTheApp(() => {
      setThemeChoice(theme);
    });

    for (const served of SERVED) {
      expect(prePaint(served, { stored, prefersDark: theme === 'light' }).dataset.theme).toBe(
        theme,
      );
    }
  });

  it.each([
    { prefersDark: true, theme: 'dark' },
    { prefersDark: false, theme: 'light' },
  ])('follows the device once the app stores system: $theme', ({ prefersDark, theme }) => {
    const choices: ThemeChoice[] = ['dark', 'system'];
    const stored = storedByTheApp(() => {
      choices.forEach(setThemeChoice);
    });

    for (const served of SERVED) {
      expect(prePaint(served, { stored, prefersDark }).dataset.theme).toBe(theme);
    }
  });
});

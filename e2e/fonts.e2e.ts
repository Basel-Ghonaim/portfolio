import { expect, test } from '@playwright/test';

// The self-hosted font (docs/frontend/design-system/typography.md): a page fetches only the woff2
// subsets its text needs, and the swap from the fallback stays within CLS 0.1 (D11-01). Fonts on a
// local server arrive before the first paint, so every font response is held back: the swap then
// certainly happens after the page is painted, and the layout shift it causes is measured.

const FONT_DELAY_MS = 1500;
const CLS_LIMIT = 0.1;
const FONT_FILE =
  /\/ibm-plex-sans-arabic-(arabic|latin-ext|latin)-(400|500|600)-normal-[\w-]+\.woff2$/;

// Code run in the page is passed as text, since this lane's TypeScript has no browser types.

// Records each layout shift not caused by input, as CLS counts them. A browser without layout-shift
// entries leaves the list undefined, so the test fails rather than passing on an empty sum.
const RECORD_SHIFTS = `
  if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) window.layoutShifts = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.layoutShifts.push(entry.value);
    }
  }).observe({ type: 'layout-shift', buffered: true });
`;

// Once the fonts are ready, and a shift has had a frame to be reported: whether the family loaded,
// when the page first painted, when the first font arrived, and the summed shift.
const MEASURE = `(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => setTimeout(resolve, 500));
  const fontEnds = performance
    .getEntriesByType('resource')
    .filter((entry) => entry.name.endsWith('.woff2'))
    .map((entry) => entry.responseEnd);
  return {
    loaded: [...document.fonts].some(
      (face) => face.family.includes('IBM Plex Sans Arabic') && face.status === 'loaded',
    ),
    paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    firstFontEnd: Math.min(...fontEnds),
    cls: window.layoutShifts?.reduce((sum, value) => sum + value, 0) ?? null,
  };
})()`;

type Measured = { loaded: boolean; paint: number; firstFontEnd: number; cls: number | null };

for (const { path, subsets } of [
  { path: '/en', subsets: ['latin'] },
  { path: '/ar', subsets: ['arabic', 'latin'] },
]) {
  test(`${path} swaps in the font after the first paint, within CLS ${String(CLS_LIMIT)}`, async ({
    page,
  }) => {
    const fonts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'font') fonts.push(request.url());
    });
    await page.route('**/*.woff2', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, FONT_DELAY_MS));
      await route.continue();
    });
    await page.addInitScript(RECORD_SHIFTS);

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const measured = await page.evaluate<Measured>(MEASURE);

    expect(measured.loaded, 'IBM Plex Sans Arabic has loaded').toBe(true);
    expect(measured.firstFontEnd, 'the font arrives after the first paint').toBeGreaterThan(
      measured.paint,
    );
    expect(measured.cls, 'the browser reports layout shifts').not.toBeNull();
    expect(measured.cls, 'the summed layout shift').toBeLessThanOrEqual(CLS_LIMIT);

    // Only woff2 files of the allowed subsets and weights, and only the subsets the page's text uses.
    for (const url of fonts) expect(url).toMatch(FONT_FILE);
    const fetched = new Set(fonts.map((url) => FONT_FILE.exec(url)?.[1]));
    expect([...fetched].sort()).toEqual(subsets);
  });
}

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The placeholder page in a real browser: the server's language and direction, noindex, the theme
// painted before the bundle, and axe with the WCAG 2.2 AA rules, which here also measure real
// contrast and target sizes, in both themes and both directions (docs/development/testing.md §5).

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('/en is English, left to right, and not indexed', async ({ page }) => {
  await page.goto('/en');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('heading', { level: 1, name: 'Basel Ghoneim' })).toBeVisible();
  await expect(page.getByText('This site is being built.')).toBeVisible();
});

test('/ar is Arabic, right to left', async ({ page }) => {
  await page.goto('/ar');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'ar');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(page.getByText('هذا الموقع قيد الإنشاء.')).toBeVisible();
});

// The pre-paint script (docs/frontend/architecture.md §3): the stored choice, else the device's.
// The bundle is blocked, since the app paints the theme too once it starts: only the inline script
// can set it here.
test.describe('the theme painted before the bundle, on a dark device', () => {
  test.use({ colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort());
  });

  for (const path of ['/en', '/ar']) {
    test(`${path} follows the device when nothing is stored`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test(`${path} shows a stored light theme over the device`, async ({ page }) => {
      // Run in the page, as text: this lane's TypeScript has no browser types.
      await page.addInitScript("window.localStorage.setItem('portfolio.theme', 'light');");
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of ['/en', '/ar']) {
    test(`${path} in the ${colorScheme} theme has no accessibility violation`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(WCAG_22_AA)
        .options({ rules: { 'target-size': { enabled: true } } })
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

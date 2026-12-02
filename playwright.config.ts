import { defineConfig, devices } from '@playwright/test';

// The end-to-end lane (docs/development/testing.md §2): the built app on one origin, as online.
// Chromium runs on every pull request; Firefox and WebKit run in the weekly workflow.
const BASE_URL = 'http://localhost:3400';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // The built server; it needs `npm run build` first, and DATABASE_URL (docs/development/setup.md).
  webServer: {
    command: 'npm start',
    url: `${BASE_URL}/en`,
    reuseExistingServer: !process.env.CI,
  },
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defaultServerConditions, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

import { openingShell } from './src/pages/site/openingShell.ts';

// The API's port in development (docs/development/setup.md).
const API_ORIGIN = 'http://127.0.0.1:3400';

const ROOT = '<div id="root"></div>';

/**
 * Puts the public page's opening in index.html itself, so a visitor sees the name as soon as the
 * stylesheet has come, before the script has run. The page then draws itself in its place.
 */
const openingInPage = (): Plugin => ({
  name: 'opening-in-page',
  transformIndexHtml(html) {
    if (!html.includes(ROOT)) {
      throw new Error(`index.html has no ${ROOT}: restore it in the body.`);
    }
    return html.replace(ROOT, () => `<div id="root">${openingShell()}</div>`);
  },
});

export default defineConfig({
  // Tailwind builds the design-system layer's stylesheet.
  plugins: [react(), tailwindcss(), openingInPage()],
  // The zone aliases (@app, @pages, @features, @shared) are defined in tsconfig.app.json.
  // @portfolio/shared is read from its source, so it need not be built first. Vite resolves for the
  // browser (the dev server, the build, the component lane) and as a server (the unit lane), and a
  // custom condition list replaces the defaults, so they are repeated after it.
  resolve: {
    tsconfigPaths: true,
    conditions: ['@portfolio/source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['@portfolio/source', ...defaultServerConditions] } },
  // The manifest lets the budget check measure the site's initial JavaScript (scripts/checkBudget.ts).
  build: { manifest: true },
  // One origin in development too: the web on its own port, failing rather than moving if the port
  // is taken, with /api and /health forwarded to the API.
  server: {
    port: 5400,
    strictPort: true,
    proxy: { '/api': API_ORIGIN, '/health': API_ORIGIN },
  },
  test: {
    // One project per test lane; the file suffix picks the lane.
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.unit.test.ts', 'scripts/**/*.unit.test.ts'],
          // Vitest empties every CSS import, ?raw included, unless the file is listed here. The token
          // tests read the token files, and Tailwind's own stylesheet, as text.
          css: {
            include: [/\/design-system\/tokens\/[^/?]+\.css\b/, /\/tailwindcss\/index\.css\b/],
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'component',
          environment: 'jsdom',
          include: ['src/**/*.component.test.tsx'],
          setupFiles: ['./src/test/componentSetup.ts'],
        },
      },
    ],
  },
});

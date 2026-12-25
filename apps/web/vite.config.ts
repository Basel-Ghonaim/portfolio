import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defaultServerConditions, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

import { pageHtml } from './src/pages/site/pageHtml.ts';

// The API's port in development (docs/development/setup.md).
const API_ORIGIN = 'http://127.0.0.1:3400';

/**
 * Makes each language's page from index.html: its head, and its opening in the HTML itself, so a
 * visitor sees the name as soon as the stylesheet has come, before the script has run. The build
 * writes the Arabic page over index.html and the English one beside it, as en.html.
 */
const languagePages = (): Plugin => ({
  name: 'language-pages',
  transformIndexHtml(html, { server, originalUrl = '/' }) {
    if (server === undefined) return html;
    return pageHtml(html, /^\/en([/?#]|$)/.test(originalUrl) ? 'en' : 'ar');
  },
  writeBundle({ dir = '' }) {
    const template = readFileSync(join(dir, 'index.html'), 'utf8');
    writeFileSync(join(dir, 'index.html'), pageHtml(template, 'ar'));
    writeFileSync(join(dir, 'en.html'), pageHtml(template, 'en'));
  },
});

export default defineConfig({
  // Tailwind builds the design-system layer's stylesheet.
  plugins: [react(), tailwindcss(), languagePages()],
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

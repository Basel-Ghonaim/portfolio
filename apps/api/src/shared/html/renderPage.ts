import { DEFAULT_LANGUAGE, directionOf } from '@portfolio/shared/core';
import type { Language } from '@portfolio/shared/core';

// The tag that opens a line, so a comment that mentions it is left alone.
const HTML_START_TAG = /^(\s*)<html\b[^>]*>/im;

/** The page's language, from its path prefix: `/ar` or `/ar/…` is Arabic; anything else English. */
export function languageOfPath(path: string): Language {
  return /^\/ar(?:\/|$)/.test(path) ? 'ar' : DEFAULT_LANGUAGE;
}

/**
 * The built page for `language`: `lang` and `dir` on `<html>`, so the first paint has the right
 * direction (docs/frontend/localisation.md §3), and `noindex` while the site is a placeholder.
 */
export function renderPage(template: string, { language }: { language: Language }): string {
  if (!HTML_START_TAG.test(template) || !template.includes('</head>')) {
    throw new Error(
      'The page template has no <html> start tag or no </head>: rebuild the web app (npm run build).',
    );
  }
  return template
    .replace(HTML_START_TAG, `$1<html lang="${language}" dir="${directionOf(language)}">`)
    .replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>');
}

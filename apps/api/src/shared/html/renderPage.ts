import type { PublicWork } from '@portfolio/shared/works';

/**
 * The public page with its works inside, so the browser draws them without another request. Every `<`
 * in the data is escaped, so no text in it can close the script element (docs/backend/security.md).
 */
export function renderPage(template: string, works: PublicWork[]): string {
  if (!template.includes('</head>')) {
    throw new Error('The page template has no </head>: rebuild the web app (npm run build).');
  }
  const data = JSON.stringify(works).replaceAll('<', String.raw`\u003c`);
  // A function, so a `$` in the data is never read as a replacement pattern.
  return template.replace(
    '</head>',
    () => `  <script id="works-data" type="application/json">${data}</script>\n  </head>`,
  );
}

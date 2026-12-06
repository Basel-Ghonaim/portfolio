import { languageOfPath } from '@portfolio/shared/core';
import type { RequestHandler } from 'express';

import { renderPage } from './renderPage.ts';

/**
 * Serves the application page for every GET outside /api (docs/frontend/architecture.md §3), in the
 * language of its path. Both languages are rendered once, from the built template. Without a build
 * (the API alone in development, where Vite serves the pages), it says how to get one.
 */
export function pageHandler(template: string | undefined): RequestHandler {
  const pages =
    template === undefined
      ? undefined
      : {
          en: renderPage(template, { language: 'en' }),
          ar: renderPage(template, { language: 'ar' }),
        };
  return (request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();
      return;
    }
    if (pages === undefined) {
      response
        .status(404)
        .type('text')
        .send(
          'The web app is not built. Run `npm run build`, or open the Vite server on port 5400.',
        );
      return;
    }
    response.type('html').send(pages[languageOfPath(request.path)]);
  };
}

import type { PublicWork } from '@portfolio/shared/works';
import type { RequestHandler, Response } from 'express';

import { describeError, requestIdOf } from '../http/index.ts';
import { PAGES_TAG } from './pagesTag.ts';
import { renderPage } from './renderPage.ts';

// The CDN answers visitors from its copy and refreshes it behind them, so a sleeping database never
// slows a visit. A change made in the dashboard deletes the copies, by their tag, so the next visitor
// never gets a page from before it.
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400';

/** Whether `path` is `address`, or anything under it. */
const isUnder = (address: string, path: string) =>
  path === address || path.startsWith(`${address}/`);

/** The built pages, one for each language, or undefined without a build. */
export type PageTemplates = {
  /** index.html, which serves the dashboard too. */
  arabic: string | undefined;
  /** en.html. */
  english: string | undefined;
};

export type PageSources = {
  templates: PageTemplates;
  listWorks: () => Promise<PublicWork[]>;
};

/**
 * Serves the public page, with its works inside, in Arabic at / and in English at /en, and the
 * dashboard at /admin, which holds no data until the owner signs in. Any other address leads to the
 * page: to the English one from under /en. No visitor is sent to a language by their browser's own: a
 * link opens what was sent to them, and the CDN keeps one copy of each address.
 */
export function pageHandler({ templates, listWorks }: PageSources): RequestHandler {
  /** The works, or none when the database does not answer: that page is never kept by the CDN. */
  const sendPublicPage = async (response: Response, html: string) => {
    let works: PublicWork[] = [];
    let cache = PUBLIC_CACHE;
    try {
      works = await listWorks();
    } catch (error) {
      cache = 'no-store';
      console.error(`[${requestIdOf(response)}] ${describeError(error, { withStack: true })}`);
    }
    response
      .set({ 'Cache-Control': cache, 'Vercel-Cache-Tag': PAGES_TAG })
      .type('html')
      .send(renderPage(html, works));
  };

  return async (request, response, next) => {
    const { method, path } = request;
    if (method !== 'GET' && method !== 'HEAD') {
      next();
      return;
    }
    const isEnglish = isUnder('/en', path);
    const template = isEnglish ? templates.english : templates.arabic;
    if (template === undefined) {
      response
        .status(404)
        .type('text')
        .send('The web app is not built. Run `npm run build` first.');
      return;
    }
    if (isUnder('/admin', path)) {
      response.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      response.type('html').send(template);
      return;
    }
    const address = isEnglish ? '/en' : '/';
    if (path !== address) {
      response.redirect(address);
      return;
    }
    await sendPublicPage(response, template);
  };
}

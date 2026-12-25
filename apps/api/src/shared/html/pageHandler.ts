import type { PublicWork } from '@portfolio/shared/works';
import type { RequestHandler, Response } from 'express';

import { describeError, requestIdOf } from '../http/index.ts';
import { PAGES_TAG } from './pagesTag.ts';
import { renderPage } from './renderPage.ts';

// The CDN answers visitors from its copy and refreshes it behind them, so a sleeping database never
// slows a visit. A change made in the dashboard deletes the copies, by their tag, so the next visitor
// never gets a page from before it.
const FRESH_SECONDS = 60;
const STALE_SECONDS = 86_400;

/** How long the CDN may keep a page whose works change by themselves at `changesAt`: never past it. */
function cacheUntil(changesAt: Date | null): string {
  const left = changesAt === null ? Infinity : (changesAt.getTime() - Date.now()) / 1000;
  const fresh = Math.max(1, Math.min(FRESH_SECONDS, Math.ceil(left)));
  const stale = Math.max(0, Math.min(STALE_SECONDS, Math.ceil(left) - fresh));
  return `public, max-age=0, s-maxage=${String(fresh)}, stale-while-revalidate=${String(stale)}`;
}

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
  /** The works a visitor sees now, and when that list next changes by itself. */
  readWorks: () => Promise<{ works: PublicWork[]; changesAt: Date | null }>;
};

/**
 * Serves the public page, with its works inside, in Arabic at / and in English at /en, and the
 * dashboard at /admin, which holds no data until the owner signs in. Any other address leads to the
 * page: to the English one from under /en. No visitor is sent to a language by their browser's own: a
 * link opens what was sent to them, and the CDN keeps one copy of each address.
 */
export function pageHandler({ templates, readWorks }: PageSources): RequestHandler {
  /** The works, or none when the database does not answer: that page is never kept by the CDN. */
  const sendPublicPage = async (response: Response, html: string) => {
    let works: PublicWork[] = [];
    let cache = 'no-store';
    try {
      const list = await readWorks();
      works = list.works;
      cache = cacheUntil(list.changesAt);
    } catch (error) {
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

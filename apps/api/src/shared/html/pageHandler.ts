import type { PublicWork } from '@portfolio/shared/works';
import type { RequestHandler, Response } from 'express';

import { describeError, requestIdOf } from '../http/index.ts';
import { renderPage } from './renderPage.ts';

// The CDN answers visitors from its copy and refreshes it behind them, so a sleeping database never
// slows a visit. A change made in the dashboard shows within about a minute.
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400';

const isDashboard = (path: string) => path === '/admin' || path.startsWith('/admin/');

export type PageSources = {
  /** The built index.html, or undefined without a build. */
  template: string | undefined;
  listWorks: () => Promise<PublicWork[]>;
};

/**
 * Serves the two pages: the public one at /, with its works inside, and the dashboard at /admin,
 * which holds no data until the owner signs in. Any other address leads to /.
 */
export function pageHandler({ template, listWorks }: PageSources): RequestHandler {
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
    response.set('Cache-Control', cache).type('html').send(renderPage(html, works));
  };

  return async (request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();
      return;
    }
    if (template === undefined) {
      response
        .status(404)
        .type('text')
        .send('The web app is not built. Run `npm run build` first.');
      return;
    }
    if (isDashboard(request.path)) {
      response.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      response.type('html').send(template);
      return;
    }
    if (request.path !== '/') {
      response.redirect('/');
      return;
    }
    await sendPublicPage(response, template);
  };
}

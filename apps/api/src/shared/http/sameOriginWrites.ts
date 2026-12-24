import type { Request, RequestHandler } from 'express';

import { sendError } from './sendError.ts';

const READS = new Set(['GET', 'HEAD']);

/** Whether the browser says the request comes from this site. Without either header, it does not. */
function isFromThisSite(request: Request): boolean {
  const site = request.get('Sec-Fetch-Site');
  const origin = request.get('Origin');
  if (site === undefined && origin === undefined) return false;
  if (site !== undefined && site !== 'same-origin') return false;
  if (origin === undefined) return true;
  const from = URL.parse(origin);
  return from !== null && from.host !== '' && from.host === request.get('Host');
}

/** Refuses a write from any other site, so a page elsewhere cannot use the owner's session. */
export const sameOriginWrites: RequestHandler = (request, response, next) => {
  if (READS.has(request.method) || isFromThisSite(request)) {
    next();
    return;
  }
  sendError(response, 'forbidden', "A write must come from the site's own origin.");
};

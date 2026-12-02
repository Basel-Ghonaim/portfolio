import { randomUUID } from 'node:crypto';

import type { RequestHandler, Response } from 'express';

// Every response carries X-Request-Id, a UUID the server generates; an id sent by the client is
// ignored (docs/api/api-contract.md §1).

/** Gives the request its id, in the response's header and its locals. */
export const requestId: RequestHandler = (_request, response, next) => {
  const id = randomUUID();
  response.locals.requestId = id;
  response.setHeader('X-Request-Id', id);
  next();
};

/** The id `requestId` gave this response. */
export function requestIdOf(response: Response): string {
  const id: unknown = response.locals.requestId;
  return typeof id === 'string' ? id : '';
}

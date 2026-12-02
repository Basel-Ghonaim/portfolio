import type { ErrorRequestHandler } from 'express';

import { errorEnvelope } from './envelope.ts';
import { requestIdOf } from './requestId.ts';

/**
 * The last handler: an unexpected error is logged with its request id and answered as `server`
 * (500), never with its details (docs/backend/security.md §8).
 */
export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const id = requestIdOf(response);
  console.error(`[${id}]`, error);
  response.status(500).json(errorEnvelope('server', 'An unexpected error occurred.', id));
};

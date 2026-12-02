import type { RequestHandler } from 'express';

import { errorEnvelope } from './envelope.ts';
import { requestIdOf } from './requestId.ts';

/** Answers `not_found` (404) for any API path no router handled. */
export const notFound: RequestHandler = (_request, response) => {
  response.status(404).json(errorEnvelope('not_found', 'No such endpoint.', requestIdOf(response)));
};

import type { ErrorType, FieldErrorCode } from '@portfolio/shared/core';
import type { Response } from 'express';

import { errorEnvelope } from './envelope.ts';
import { requestIdOf } from './requestId.ts';

const STATUS: Record<ErrorType, number> = {
  bad_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  unsupported_media_type: 415,
  validation: 422,
  rate_limit: 429,
  server: 500,
  service_unavailable: 503,
};

/** Refuses the request with the envelope of `type`, at its status. */
export function sendError(
  response: Response,
  type: ErrorType,
  message: string,
  errors?: Record<string, FieldErrorCode[]>,
): void {
  response.status(STATUS[type]).json(errorEnvelope(type, message, requestIdOf(response), errors));
}

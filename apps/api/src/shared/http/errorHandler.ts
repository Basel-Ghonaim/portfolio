import type { ErrorType } from '@portfolio/shared/core';
import type { ErrorRequestHandler } from 'express';

import { errorEnvelope } from './envelope.ts';
import { requestIdOf } from './requestId.ts';

// The last handler (docs/backend/conventions.md §5). A request body is never logged
// (docs/backend/security.md §6): an error's own properties, such as a parse error's `body`, never
// reach the log, nor does the message of a body error, which quotes the body.

// The JSON parser's errors: the client's mistake, answered with its own type
// (docs/api/api-contract.md §3).
const BODY_ERRORS: Record<string, { status: number; type: ErrorType; message: string }> = {
  'entity.parse.failed': {
    status: 400,
    type: 'bad_request',
    message: 'The request body is not valid JSON.',
  },
  'entity.too.large': {
    status: 413,
    type: 'payload_too_large',
    message: 'The request body is over the limit.',
  },
};

/** A field of an unknown error, as text, or undefined. */
function fieldOf(error: unknown, name: 'name' | 'type' | 'status' | 'stack'): string | undefined {
  if (typeof error !== 'object' || error === null || !(name in error)) return undefined;
  const value: unknown = (error as Record<string, unknown>)[name];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
}

/** What the log says of an error: its name, type, and status, and its stack only when asked. */
export function describeError(error: unknown, { withStack }: { withStack: boolean }): string {
  const fields = (['name', 'type', 'status'] as const)
    .map((name) => [name, fieldOf(error, name)] as const)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${String(value)}`);
  const stack = withStack ? fieldOf(error, 'stack') : undefined;
  return [fields.join(' '), stack].filter(Boolean).join('\n');
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const id = requestIdOf(response);
  const bodyError = BODY_ERRORS[fieldOf(error, 'type') ?? ''];
  if (bodyError) {
    console.warn(`[${id}] ${describeError(error, { withStack: false })}`);
    response.status(bodyError.status).json(errorEnvelope(bodyError.type, bodyError.message, id));
    return;
  }
  // Answered as `server` (500), never with its details (docs/backend/security.md §8).
  console.error(`[${id}] ${describeError(error, { withStack: true })}`);
  response.status(500).json(errorEnvelope('server', 'An unexpected error occurred.', id));
};

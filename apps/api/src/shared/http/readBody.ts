import type { FieldErrorCode } from '@portfolio/shared/core';
import type { Request, Response } from 'express';
import type { z } from 'zod';

import { sendError } from './sendError.ts';

// A schema gives each of its rules a FieldErrorCode as its message, so an issue already says what the
// response must.

const CODES: ReadonlySet<string> = new Set<FieldErrorCode>([
  'required',
  'too_long',
  'invalid_format',
  'out_of_range',
  'invalid_choice',
]);
const isCode = (message: string): message is FieldErrorCode => CODES.has(message);

/** For a schema's `error`: `required` when there is no value, or `code` when it is the wrong one. */
export const missingOr =
  (code: FieldErrorCode) =>
  (issue: { input?: unknown }): FieldErrorCode =>
    issue.input === undefined || issue.input === null ? 'required' : code;

/** The first code of each refused field. An unknown field is an `invalid_choice`. */
function fieldErrors(issues: z.core.$ZodIssue[]): Record<string, FieldErrorCode[]> {
  const codes = new Map<string, FieldErrorCode>();
  const refuse = (field: string, code: FieldErrorCode) => {
    if (!codes.has(field)) codes.set(field, code);
  };
  for (const issue of issues) {
    const field = issue.path[0];
    if (field !== undefined) {
      refuse(String(field), isCode(issue.message) ? issue.message : 'invalid_format');
    } else if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) refuse(key, 'invalid_choice');
    }
  }
  return Object.fromEntries([...codes].map(([field, code]) => [field, [code]]));
}

/** The request's body as `schema` reads it, or undefined once the request has been refused. */
export function readBody<T>(
  schema: z.ZodType<T>,
  request: Request,
  response: Response,
): T | undefined {
  const result = schema.safeParse(request.body);
  if (result.success) return result.data;
  const errors = fieldErrors(result.error.issues);
  if (Object.keys(errors).length === 0) {
    sendError(response, 'bad_request', 'The request body must be a JSON object.');
  } else {
    sendError(response, 'validation', 'A field of the request body fails its rule.', errors);
  }
  return undefined;
}

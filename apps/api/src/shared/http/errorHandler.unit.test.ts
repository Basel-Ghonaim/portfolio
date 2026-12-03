import { format } from 'node:util';

import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from './errorHandler.ts';

// The error handler never logs a request body, which security §6 forbids (review finding H-4), and
// answers a client's malformed or oversized body as the client's error (review finding M-6).

const SECRET = 'hunter2-secret';
const BODY = `{"password":"${SECRET}"`;

/** An error shaped as Express's JSON parser makes it: its message quotes the body, and so does `body`. */
const parseError = () =>
  Object.assign(new SyntaxError(`Unexpected end of JSON input, in "${BODY}"`), {
    status: 400,
    statusCode: 400,
    expose: true,
    type: 'entity.parse.failed',
    body: BODY,
  });

/** A response that records what the handler sends. */
function fakeResponse() {
  const sent: { status?: number; body?: unknown } = {};
  const response = {
    headersSent: false,
    locals: { requestId: '00000000-0000-4000-8000-000000000001' },
    status(code: number) {
      sent.status = code;
      return response;
    },
    json(body: unknown) {
      sent.body = body;
      return response;
    },
  };
  return { response: response as unknown as Response, sent };
}

/** Everything the handler wrote to the console, formatted as the console formats it. */
function capturedLogs() {
  const lines: string[] = [];
  for (const level of ['error', 'warn', 'log', 'info'] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      lines.push(format(...args));
    });
  }
  return () => lines.join('\n');
}

afterEach(() => {
  vi.restoreAllMocks();
});

const handle = (error: unknown) => {
  const { response, sent } = fakeResponse();
  const logs = capturedLogs();
  // The handler never reads the request.
  errorHandler(error, null as unknown as Request, response, (() => undefined) as NextFunction);
  return { sent, logs: logs() };
};

describe('errorHandler', () => {
  it('never logs the body of a malformed request, nor a message that quotes it', () => {
    const { logs } = handle(parseError());
    expect(logs).not.toContain(SECRET);
    expect(logs).toContain('entity.parse.failed');
    expect(logs).toContain('00000000-0000-4000-8000-000000000001');
  });

  it('answers a malformed body with bad_request (400)', () => {
    expect(handle(parseError()).sent).toEqual({
      status: 400,
      body: {
        success: false,
        error: {
          type: 'bad_request',
          message: 'The request body is not valid JSON.',
          requestId: '00000000-0000-4000-8000-000000000001',
        },
      },
    });
  });

  it('answers an oversized body with payload_too_large (413)', () => {
    const error = Object.assign(new Error('request entity too large'), {
      status: 413,
      type: 'entity.too.large',
      expected: 20_000,
      length: 20_000,
      limit: 16_384,
    });
    const { sent } = handle(error);
    expect(sent.status).toBe(413);
    expect(sent.body).toMatchObject({ error: { type: 'payload_too_large' } });
  });

  it('logs an unexpected error with its stack, but never its own properties', () => {
    const error = Object.assign(new Error('boom'), { body: SECRET, config: { password: SECRET } });
    const { sent, logs } = handle(error);
    expect(sent.status).toBe(500);
    expect(logs).toContain('Error: boom');
    expect(logs).not.toContain(SECRET);
  });
});

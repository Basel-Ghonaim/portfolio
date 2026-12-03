import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import handler, { createFunctionHandler } from './function.ts';

// The Vercel entry (docs/development/deployment.md), against the real test database. The lane sets
// DATABASE_URL from TEST_DATABASE_URL (vitest.config.ts), so the default export is the online app.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('the default export', () => {
  it('answers /health while the database answers', async () => {
    const response = await request(handler).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers an unknown API path with the not_found envelope', async () => {
    const response = await request(handler).get('/api/v1/nothing');
    expect(response.status).toBe(404);
    expect(response.headers['x-request-id']).toMatch(UUID);
    expect(response.body).toMatchObject({ success: false, error: { type: 'not_found' } });
  });
});

describe('an invalid environment', () => {
  const PLANTED = 'mysql://admin:planted-secret-value@db.example.com/app';
  const written: string[] = [];
  beforeEach(() => {
    written.length = 0;
    vi.spyOn(process.stderr, 'write').mockImplementation((chunk: string | Uint8Array) => {
      written.push(String(chunk));
      return true;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers every request with the server envelope and a new request id', async () => {
    const misconfigured = createFunctionHandler({ DATABASE_URL: PLANTED });
    const responses = await Promise.all([
      request(misconfigured).get('/health'),
      request(misconfigured).get('/en'),
      request(misconfigured).post('/api/v1/x').send({ name: 'x' }),
    ]);
    for (const response of responses) {
      const id = response.headers['x-request-id'];
      expect(response.status).toBe(500);
      expect(id).toMatch(UUID);
      expect(response.body).toEqual({
        success: false,
        error: { type: 'server', message: 'An unexpected error occurred.', requestId: id },
      });
    }
  });

  it('names the variable on stderr once, and never its value', () => {
    createFunctionHandler({ DATABASE_URL: PLANTED });
    const log = written.join('');
    expect(written).toHaveLength(1);
    expect(log).toContain('DATABASE_URL must be a postgres:// or postgresql:// URL');
    expect(log).not.toContain('planted-secret-value');
  });
});

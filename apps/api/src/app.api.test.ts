import { resolve } from 'node:path';
import { format } from 'node:util';

import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createApp } from './app.ts';
import { createPrismaClient, isDatabaseUp } from './db/index.ts';

// The real app against the real test database (docs/development/testing.md §2). The lane sets
// DATABASE_URL from TEST_DATABASE_URL (vitest.config.ts).

const databaseUrl = process.env.DATABASE_URL ?? '';
if (databaseUrl === '') {
  throw new Error(
    'TEST_DATABASE_URL is not set: set it in apps/api/.env (docs/development/setup.md).',
  );
}

const WEB_ROOT = resolve(import.meta.dirname, '../test/fixtures/web');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const db = createPrismaClient(databaseUrl);
// Nothing listens on port 1, so this client's database is unreachable: a real dependency, down.
const unreachable = createPrismaClient('postgresql://portfolio@127.0.0.1:1/portfolio_test');

const app = createApp({
  checkDatabase: () => isDatabaseUp(db),
  webRoot: WEB_ROOT,
  serveAssets: true,
});

afterAll(async () => {
  await Promise.all([db.$disconnect(), unreachable.$disconnect()]);
});

describe('GET /health', () => {
  it('answers 200 while the database answers', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers 503 when the database is unreachable', async () => {
    const down = createApp({
      checkDatabase: () => isDatabaseUp(unreachable),
      webRoot: WEB_ROOT,
      serveAssets: true,
    });
    const response = await request(down).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error' });
  });
});

describe('the request id', () => {
  it('is a new UUID on every response', async () => {
    const [first, second] = await Promise.all([
      request(app).get('/health'),
      request(app).get('/en'),
    ]);
    expect(first.headers['x-request-id']).toMatch(UUID);
    expect(second.headers['x-request-id']).toMatch(UUID);
    expect(first.headers['x-request-id']).not.toBe(second.headers['x-request-id']);
  });

  it('ignores the id a client sends', async () => {
    const sent = '00000000-0000-4000-8000-000000000000';
    const response = await request(app).get('/health').set('X-Request-Id', sent);
    expect(response.headers['x-request-id']).toMatch(UUID);
    expect(response.headers['x-request-id']).not.toBe(sent);
  });
});

describe('an unknown API path', () => {
  it('answers the not_found envelope, with the request id', async () => {
    const response = await request(app).get('/api/v1/nothing');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        type: 'not_found',
        message: 'No such endpoint.',
        requestId: response.headers['x-request-id'],
      },
    });
  });
});

describe('the page', () => {
  it('is Arabic, right to left, under /ar', async () => {
    const response = await request(app).get('/ar/x');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.text).toContain('<html lang="ar" dir="rtl">');
    expect(response.text).toContain('<meta name="robots" content="noindex" />');
  });

  it('is English, left to right, under /en', async () => {
    const response = await request(app).get('/en');
    expect(response.text).toContain('<html lang="en" dir="ltr">');
    expect(response.text).toContain('<meta name="robots" content="noindex" />');
  });
});

// Online, the CDN serves the assets and the function only the pages (docs/development/deployment.md).
describe('a built asset', () => {
  it('is served as itself when the app serves the assets', async () => {
    const response = await request(app).get('/assets/probe.js');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/javascript/);
    expect(response.text).toContain('the asset itself');
  });

  it('is never served when the app does not serve the assets: the page answers', async () => {
    const pagesOnly = createApp({
      checkDatabase: () => isDatabaseUp(db),
      webRoot: WEB_ROOT,
      serveAssets: false,
    });
    const response = await request(pagesOnly).get('/assets/probe.js');
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.text).not.toContain('the asset itself');
    expect(response.text).toContain('<html lang="en" dir="ltr">');
  });
});

// The JSON parser's errors used to answer `server` (500), and to log the body.
describe('a body the server cannot read', () => {
  const warnings: string[] = [];
  beforeEach(() => {
    warnings.length = 0;
    vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      warnings.push(format(...args));
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers bad_request (400) to malformed JSON, and never logs the body', async () => {
    const response = await request(app)
      .post('/api/v1/sign-in')
      .set('Content-Type', 'application/json')
      .send('{"password":"hunter2-secret"');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error: {
        type: 'bad_request',
        message: 'The request body is not valid JSON.',
        requestId: response.headers['x-request-id'],
      },
    });
    expect(warnings.join('\n')).toContain('entity.parse.failed');
    expect(warnings.join('\n')).not.toContain('hunter2-secret');
  });

  it('answers payload_too_large (413) to a body over 16 KB', async () => {
    const response = await request(app)
      .post('/en')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(20_000) }));
    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({ success: false, error: { type: 'payload_too_large' } });
  });
});

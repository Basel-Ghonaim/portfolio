import { resolve } from 'node:path';
import { format } from 'node:util';

import type { PublicWork } from '@portfolio/shared/works';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeGitHub, SETTINGS } from '../test/admin.ts';
import { createApp } from './app.ts';
import { createPrismaClient } from './db/index.ts';

// The real app against the real test database, already migrated. The lane sets DATABASE_URL from
// TEST_DATABASE_URL (vitest.config.ts).

const databaseUrl = process.env.DATABASE_URL ?? '';
if (databaseUrl === '') {
  throw new Error('TEST_DATABASE_URL is not set (docs/development/setup.md).');
}

const WEB_ROOT = resolve(import.meta.dirname, '../test/fixtures/web');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const db = createPrismaClient(databaseUrl);
// Nothing listens on port 1, so this client's database is unreachable: a real dependency, down.
const unreachable = createPrismaClient('postgresql://portfolio@127.0.0.1:1/portfolio_test');

const ports = {
  webRoot: WEB_ROOT,
  serveAssets: true,
  admin: SETTINGS,
  github: fakeGitHub,
  forgetPages: () => Promise.resolve(),
};
const app = createApp({ ...ports, db });
const down = createApp({ ...ports, db: unreachable });

const row = (title: string, position: number, visible: boolean) => ({
  title,
  position,
  visible,
  kind: 'motion' as const,
  videoUrl: '/media/v.mp4',
  coverUrl: '/media/c.jpg',
  width: 720,
  height: 1280,
});

/** The works a browser would read from the page. */
const worksIn = (html: string) =>
  JSON.parse(/<script id="works-data"[^>]*>(.*)<\/script>/.exec(html)?.[1] ?? 'null') as
    PublicWork[] | null;

beforeEach(async () => {
  await db.work.deleteMany();
  await db.work.createMany({
    data: [row('second', 2, true), row('hidden', 0, false), row('first', 1, true)],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await Promise.all([db.$disconnect(), unreachable.$disconnect()]);
});

describe('GET /health', () => {
  it('answers 200 while the database answers, and 503 when it does not', async () => {
    const [up, failed] = await Promise.all([
      request(app).get('/health'),
      request(down).get('/health'),
    ]);
    expect([up.status, up.body]).toEqual([200, { status: 'ok' }]);
    expect([failed.status, failed.body]).toEqual([503, { status: 'error' }]);
  });
});

describe('the public works', () => {
  it('are the visible ones only, in order, with no private field', async () => {
    const response = await request(app).get('/api/v1/works');
    expect(response.status).toBe(200);
    const { data } = response.body as { data: PublicWork[] };
    expect(data.map(({ title }) => title)).toEqual(['first', 'second']);
    expect(Object.keys(data[0] ?? {}).sort()).toEqual(
      [
        'client',
        'clipUrl',
        'coverUrl',
        'description',
        'descriptionEn',
        'height',
        'id',
        'kind',
        'title',
        'titleEn',
        'videoUrl',
        'width',
      ].sort(),
    );
    expect(response.text).not.toContain('hidden');
  });
});

describe('the pages', () => {
  it.each([
    { path: '/', lang: 'ar' },
    { path: '/en', lang: 'en' },
  ])('embeds the visible works in $path, which the CDN may keep', async ({ path, lang }) => {
    const response = await request(app).get(path);
    expect(response.status).toBe(200);
    expect(response.text).toContain(`<html lang="${lang}"`);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.headers['cache-control']).toBe(
      'public, max-age=0, s-maxage=60, stale-while-revalidate=86400',
    );
    expect(response.headers['vercel-cache-tag']).toBe('public-page');
    expect(worksIn(response.text)?.map(({ title }) => title)).toEqual(['first', 'second']);
    expect(response.text).not.toContain('hidden');
  });

  it('is never kept past the date a work shows on, and says nothing of that work', async () => {
    const showAt = new Date(Date.now() + 600_000);
    await db.work.create({
      data: { ...row('awaited', 3, false), showAt, note: 'a private word' },
    });
    const response = await request(app).get('/');
    const { 'cache-control': cache } = response.headers;
    expect(cache).toContain('s-maxage=60, ');
    const stale = Number(/stale-while-revalidate=(\d+)/.exec(String(cache))?.[1]);
    expect(stale).toBeGreaterThan(500);
    expect(stale).toBeLessThanOrEqual(540);
    for (const text of ['awaited', 'a private word', 'showAt', 'note"']) {
      expect(response.text).not.toContain(text);
    }
  });

  it('serves the public page without works, uncached, when the database is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const response = await request(down).get('/');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(worksIn(response.text)).toEqual([]);
  });

  it('serves the dashboard with no data in it, uncached and unindexed', async () => {
    const response = await request(app).get('/admin');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-robots-tag']).toBe('noindex');
    expect(response.text).not.toContain('works-data');
  });

  it.each([
    { path: '/projects', to: '/' },
    { path: '/english', to: '/' },
    { path: '/en/', to: '/en' },
    { path: '/en/projects', to: '/en' },
  ])('leads $path to $to', async ({ path, to }) => {
    const response = await request(app).get(path);
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(to);
  });
});

describe('every response', () => {
  it('carries a new request id, never the one a client sends', async () => {
    const sent = '00000000-0000-4000-8000-000000000000';
    const response = await request(app).get('/health').set('X-Request-Id', sent);
    expect(response.headers['x-request-id']).toMatch(UUID);
    expect(response.headers['x-request-id']).not.toBe(sent);
  });

  it('is the not_found envelope for an unknown API path', async () => {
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

describe('a body the server cannot read', () => {
  it('answers bad_request to malformed JSON, and never logs the body', async () => {
    const warnings: string[] = [];
    vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      warnings.push(format(...args));
    });
    const response = await request(app)
      .post('/api/v1/works')
      .set('Content-Type', 'application/json')
      .send('{"password":"hunter2-secret"');
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ success: false, error: { type: 'bad_request' } });
    expect(warnings.join('\n')).not.toContain('hunter2-secret');
  });
});

import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

import type { AdminSession, UploadTicket } from '@portfolio/shared/admin';
import type { Work, WorkFields } from '@portfolio/shared/works';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cookiePair,
  cookiesOf,
  fakeGitHub,
  HOST,
  OWN_ORIGIN,
  SESSION_COOKIE,
  sessionCookie,
  SETTINGS,
} from '../test/admin.ts';
import { createApp } from './app.ts';
import { createPrismaClient } from './db/index.ts';

// What the owner does in the dashboard, against the real test database (docs/product.md §4).

const db = createPrismaClient(process.env.DATABASE_URL ?? '');
const forgetPages = vi.fn(() => Promise.resolve());
const ports = {
  db,
  webRoot: resolve(import.meta.dirname, '../test/fixtures/web'),
  serveAssets: false,
  github: fakeGitHub,
  forgetPages,
};
const app = createApp({ ...ports, admin: SETTINGS });
const notSetUp = createApp({
  ...ports,
  admin: { ownerId: SETTINGS.ownerId, oauthApp: undefined, cloudinary: undefined },
});

const ADMIN = '/api/v1/admin';
const FILES = `https://res.cloudinary.com/${SETTINGS.cloudinary.cloudName}`;

const work = (title: string): WorkFields => ({
  title,
  client: 'client',
  kind: 'editing',
  description: 'description',
  titleEn: 'English title',
  descriptionEn: 'English description',
  videoUrl: `${FILES}/video/upload/v1/portfolio/videos/a.mp4`,
  clipUrl: `${FILES}/video/upload/v1/portfolio/videos/a-clip.mp4`,
  coverUrl: `${FILES}/image/upload/v1/portfolio/covers/a.jpg`,
  width: 1080,
  height: 1920,
  visible: false,
  showAt: null,
  note: null,
});

/** Sends one request as the dashboard's page does, and answers its status and body. */
async function asOwner(
  method: 'get' | 'post' | 'patch' | 'put',
  path: string,
  body?: object,
  cookie = sessionCookie(),
) {
  const headers = { ...OWN_ORIGIN, Cookie: cookie };
  const pending = request(app)[method](`${ADMIN}${path}`).set(headers);
  const response = await (body ? pending.send(body) : pending);
  const answer = response.body as { data?: unknown; error?: { type: string; errors?: unknown } };
  return { status: response.status, data: answer.data, error: answer.error };
}

const titles = (data: unknown) => (data as Work[]).map(({ title }) => title);

async function add(title: string): Promise<Work> {
  const { status, data } = await asOwner('post', '/works', work(title));
  expect(status).toBe(201);
  return data as Work;
}

beforeEach(async () => {
  forgetPages.mockClear();
  await db.work.deleteMany();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await db.$disconnect();
});

describe('signing in and out', () => {
  it('gives the owner a session, which sign-out clears', async () => {
    const start = await request(app).get(`${ADMIN}/sign-in`).set('Host', HOST);
    expect(start.status).toBe(302);
    const github = new URL(String(start.headers.location));
    expect(github.origin + github.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(github.searchParams.get('redirect_uri')).toBe(`https://${HOST}${ADMIN}/callback`);
    expect(github.searchParams.has('scope')).toBe(false);

    const end = await request(app)
      .get(`${ADMIN}/callback`)
      .query({ code: 'owner-code', state: github.searchParams.get('state') ?? '' })
      .set({ Host: HOST, Cookie: cookiePair(start, '__Host-sign-in-state') });
    expect([end.status, end.headers.location]).toEqual([302, '/admin']);
    const cookie = cookiesOf(end).find((value) => value.startsWith(SESSION_COOKIE)) ?? '';
    for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=604800']) {
      expect(cookie.split('; ')).toContain(attribute);
    }

    const session = cookiePair(end, SESSION_COOKIE);
    const ready = { signInReady: true, uploadsReady: true };
    expect((await asOwner('get', '/session', undefined, session)).data).toEqual({
      signedIn: true,
      ...ready,
    } satisfies AdminSession);
    expect((await asOwner('get', '/works', undefined, session)).status).toBe(200);

    const out = await request(app)
      .post(`${ADMIN}/sign-out`)
      .set({ ...OWN_ORIGIN, Cookie: session });
    expect(out.status).toBe(204);
    const cleared = cookiePair(out, SESSION_COOKIE);
    expect(cleared).toBe(`${SESSION_COOKIE}=`);
    expect((await asOwner('get', '/session', undefined, cleared)).data).toEqual({
      signedIn: false,
      ...ready,
    } satisfies AdminSession);
  });

  it('says what is missing before the services are set up', async () => {
    const session = await request(notSetUp).get(`${ADMIN}/session`);
    expect((session.body as { data: AdminSession }).data).toEqual({
      signedIn: false,
      signInReady: false,
      uploadsReady: false,
    });
    const signIn = await request(notSetUp).get(`${ADMIN}/sign-in`);
    expect(signIn.headers.location).toBe('/admin?error=setup');
    const noUploads = createApp({ ...ports, admin: { ...SETTINGS, cloudinary: undefined } });
    const upload = await request(noUploads)
      .post(`${ADMIN}/uploads`)
      .set({ ...OWN_ORIGIN, Cookie: sessionCookie() })
      .send({ kind: 'cover' });
    expect(upload.status).toBe(503);
    expect(upload.body).toMatchObject({ error: { type: 'service_unavailable' } });
  });
});

describe('the works', () => {
  it('are added first, trimmed, edited, shown, and hidden', async () => {
    await add('older');
    const { status, data } = await asOwner('post', '/works', {
      ...work('  newer '),
      client: ' ',
      description: null,
      titleEn: ' ',
      descriptionEn: null,
    });
    expect(status).toBe(201);
    const added = data as Work;
    expect(added).toMatchObject({
      title: 'newer',
      client: null,
      description: null,
      titleEn: null,
      descriptionEn: null,
    });
    expect(new Date(added.createdAt).toISOString()).toBe(added.createdAt);
    expect(titles((await asOwner('get', '/works')).data)).toEqual(['newer', 'older']);

    const path = `/works/${String(added.id)}`;
    const edited = await asOwner('patch', path, { title: 'edited', visible: true });
    expect(edited.status).toBe(200);
    expect(edited.data).toEqual({
      ...added,
      title: 'edited',
      visible: true,
      updatedAt: (edited.data as Work).updatedAt,
    });
    const visible = async () => {
      const response = await request(app).get('/api/v1/works');
      return titles((response.body as { data: unknown }).data);
    };
    expect(await visible()).toEqual(['edited']);
    await asOwner('patch', path, { visible: false });
    expect(await visible()).toEqual([]);
  });

  it('tell the CDN to forget its pages after each change, and after nothing else', async () => {
    const a = await add('a');
    expect(forgetPages).toHaveBeenCalledTimes(1);
    await asOwner('patch', `/works/${String(a.id)}`, { visible: true });
    expect(forgetPages).toHaveBeenCalledTimes(2);
    await asOwner('put', '/works/order', { ids: [a.id] });
    expect(forgetPages).toHaveBeenCalledTimes(3);
    await asOwner('get', '/works');
    await asOwner('patch', '/works/2147483647', { visible: true });
    await asOwner('put', '/works/order', { ids: [] });
    await asOwner('post', '/works', { ...work('b'), title: '' });
    expect(forgetPages).toHaveBeenCalledTimes(3);
  });

  it('are saved even when the CDN does not answer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    forgetPages.mockRejectedValueOnce(new Error('No answer.'));
    await add('a');
    expect(await db.work.count()).toBe(1);
  });

  it('show by themselves once their date has come', async () => {
    const inAnHour = new Date(Date.now() + 3_600_000).toISOString();
    const anHourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const visible = async () => {
      const response = await request(app).get('/api/v1/works');
      return titles((response.body as { data: unknown }).data);
    };
    const { data } = await asOwner('post', '/works', {
      ...work('dated'),
      showAt: inAnHour,
      note: ' after the client ',
    });
    const dated = data as Work;
    expect(dated).toMatchObject({ visible: false, showAt: inAnHour, note: 'after the client' });
    expect(await visible()).toEqual([]);

    // Its date has come: visitors see it, and the owner reads it as a visible work.
    const path = `/works/${String(dated.id)}`;
    const come = await asOwner('patch', path, { showAt: anHourAgo });
    expect(come.data).toMatchObject({ visible: true, showAt: null });
    expect(await visible()).toEqual(['dated']);

    // Hiding it is final: the date that has passed does not bring it back.
    await asOwner('patch', path, { visible: false });
    expect(await visible()).toEqual([]);
    expect(await db.work.findFirst()).toMatchObject({ visible: false, showAt: null });

    // Showing it now takes away a date still to come.
    await asOwner('patch', path, { showAt: inAnHour });
    await asOwner('patch', path, { visible: true });
    expect(await db.work.findFirst()).toMatchObject({ visible: true, showAt: null });
  });

  it('answers 404 to a change of a work that is not there', async () => {
    for (const id of ['2147483647', '99999999999', '0', 'x']) {
      const { status, error } = await asOwner('patch', `/works/${id}`, { visible: true });
      expect([status, error?.type]).toEqual([404, 'not_found']);
    }
  });

  it('take a new order only when it holds every id once', async () => {
    const a = await add('a');
    const b = await add('b');
    const c = await add('c');
    const { status, data } = await asOwner('put', '/works/order', { ids: [b.id, c.id, a.id] });
    expect(status).toBe(200);
    expect(titles(data)).toEqual(['b', 'c', 'a']);
    for (const ids of [[], [a.id, b.id], [a.id, a.id, b.id], [a.id, b.id, c.id, 0]]) {
      const refused = await asOwner('put', '/works/order', { ids });
      expect([refused.status, refused.error?.type]).toEqual([409, 'conflict']);
    }
    await add('d');
    expect(titles((await asOwner('get', '/works')).data)).toEqual(['d', 'b', 'c', 'a']);
  });

  it.each([
    { field: 'title', value: '  ', code: 'required' },
    { field: 'title', value: 'x'.repeat(81), code: 'too_long' },
    { field: 'titleEn', value: 'x'.repeat(81), code: 'too_long' },
    { field: 'descriptionEn', value: 'x'.repeat(201), code: 'too_long' },
    { field: 'visible', value: 'yes', code: 'invalid_format' },
    { field: 'showAt', value: 'tomorrow', code: 'invalid_format' },
    { field: 'note', value: 'x'.repeat(201), code: 'too_long' },
    { field: 'width', value: 10_001, code: 'out_of_range' },
    { field: 'kind', value: 'music', code: 'invalid_choice' },
    { field: 'position', value: 1, code: 'invalid_choice' },
    { field: 'videoUrl', value: 'https://evil.example/a.mp4', code: 'invalid_format' },
    { field: 'videoUrl', value: 'https://res.cloudinary.com/other/a.mp4', code: 'invalid_format' },
    { field: 'clipUrl', value: 'https://evil.example/a.mp4', code: 'invalid_format' },
    { field: 'coverUrl', value: '/media/../admin', code: 'invalid_format' },
    { field: 'coverUrl', value: `${FILES}/a.jpg?x=1`, code: 'invalid_format' },
  ])('refuse $field when it is $value: $code', async ({ field, value, code }) => {
    const { status, error } = await asOwner('post', '/works', { ...work('a'), [field]: value });
    expect(status).toBe(422);
    expect(error).toMatchObject({ type: 'validation', errors: { [field]: [code] } });
    expect(await db.work.count()).toBe(0);
  });
});

describe('an upload ticket', () => {
  it.each([
    {
      name: 'a video',
      body: { kind: 'video' },
      type: 'video',
      signed: 'allowed_formats=mp4&folder=portfolio/videos',
    },
    {
      name: 'a large video, with its lighter versions,',
      body: { kind: 'video', light: true },
      type: 'video',
      signed:
        'allowed_formats=mp4' +
        '&eager=c_limit,h_1280,q_auto,vc_h264,w_1280|so_1,du_4,w_432,ac_none,q_auto' +
        '&eager_async=true&folder=portfolio/videos',
    },
    {
      name: 'a cover, which has no lighter version,',
      body: { kind: 'cover', light: true },
      type: 'image',
      signed: 'allowed_formats=jpg,png,webp&folder=portfolio/covers',
    },
  ])('for $name is signed, and never holds the secret', async ({ body, type, signed }) => {
    const { status, data } = await asOwner('post', '/uploads', body);
    expect(status).toBe(201);
    const { url, fields } = data as UploadTicket;
    const { cloudName, apiKey, apiSecret } = SETTINGS.cloudinary;
    expect(url).toBe(`https://api.cloudinary.com/v1_1/${cloudName}/${type}/upload`);
    const { signature, api_key: sentKey, ...rest } = fields;
    expect(sentKey).toBe(apiKey);
    const text = `${signed}&timestamp=${rest.timestamp ?? ''}`;
    const sent = Object.entries(rest).map(([name, value]) => `${name}=${value}`);
    expect(sent.sort().join('&')).toBe(text);
    expect(signature).toBe(createHash('sha1').update(`${text}${apiSecret}`).digest('hex'));
    expect(JSON.stringify(data)).not.toContain(apiSecret);
  });
});

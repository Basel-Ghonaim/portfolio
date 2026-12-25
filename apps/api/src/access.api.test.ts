import { resolve } from 'node:path';

import type { Express } from 'express';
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
  STRANGER_ID,
} from '../test/admin.ts';
import { createApp } from './app.ts';
import { createPrismaClient } from './db/index.ts';

// Nobody but the owner enters the dashboard or changes anything (docs/backend/security.md §1–§3).
// The real app, against the real test database; only GitHub is replaced.

const db = createPrismaClient(process.env.DATABASE_URL ?? '');
const build = () =>
  createApp({
    db,
    webRoot: resolve(import.meta.dirname, '../test/fixtures/web'),
    serveAssets: false,
    admin: SETTINGS,
    github: fakeGitHub,
    forgetPages: () => Promise.resolve(),
  });
const app = build();

const ADMIN = '/api/v1/admin';
const WORK = {
  title: 'changed',
  client: null,
  kind: 'motion',
  description: null,
  titleEn: null,
  descriptionEn: null,
  videoUrl: '/media/v.mp4',
  clipUrl: null,
  coverUrl: '/media/c.jpg',
  width: 720,
  height: 1280,
  visible: true,
  showAt: null,
  note: null,
};

type Method = 'get' | 'post' | 'patch' | 'put';
type Endpoint = { method: Method; path: string; body?: (ids: number[]) => object };

// Every endpoint behind the guard, with a body that the owner's session makes succeed. An endpoint
// that is missing here fails "knows every endpoint" below.
const GUARDED: Endpoint[] = [
  { method: 'get', path: `${ADMIN}/works` },
  { method: 'post', path: `${ADMIN}/works`, body: () => WORK },
  { method: 'patch', path: `${ADMIN}/works/:id`, body: () => ({ title: 'changed' }) },
  { method: 'put', path: `${ADMIN}/works/order`, body: (ids) => ({ ids: ids.toReversed() }) },
  { method: 'post', path: `${ADMIN}/uploads`, body: () => ({ kind: 'video' }) },
];

// Every endpoint anyone may call. Adding one here is a decision to leave it open.
const OPEN = [
  'GET /health',
  'GET /api/v1/works',
  `GET ${ADMIN}/session`,
  `GET ${ADMIN}/sign-in`,
  `GET ${ADMIN}/callback`,
  `POST ${ADMIN}/sign-out`,
];

const nameOf = ({ method, path }: Endpoint) => `${method.toUpperCase()} ${path}`;
const EACH_GUARDED = GUARDED.map((endpoint) => ({ name: nameOf(endpoint), endpoint }));
const EACH_WRITE = EACH_GUARDED.filter(({ endpoint }) => endpoint.method !== 'get');

type Layer = Express['router']['stack'][number];

/** Every endpoint of a router and of the routers mounted in it, as `METHOD /full/path`. */
function endpointsOf(stack: Layer[], prefix = ''): string[] {
  return stack.flatMap((layer) => {
    if (layer.route) {
      const path = `${prefix}${layer.route.path}`;
      const methods = new Set(layer.route.stack.map(({ method }) => method.toUpperCase()));
      return [...methods].map((method) => `${method} ${path}`);
    }
    if (!('stack' in layer.handle)) return [];
    // The path a router is mounted at: Express keeps it, but its types do not name it.
    const { rawPath } = layer as Layer & { rawPath?: unknown };
    if (typeof rawPath !== 'string') throw new Error('Cannot tell where a router is mounted.');
    return endpointsOf(layer.handle.stack as Layer[], prefix + (rawPath === '/' ? '' : rawPath));
  });
}

const works = () => db.work.findMany({ orderBy: { id: 'asc' } });

/** Sends the endpoint's request with these headers. */
async function call({ method, path, body }: Endpoint, headers: Record<string, string>) {
  const ids = (await works()).map(({ id }) => id);
  const url = path.replace(':id', String(ids[0]));
  const pending = request(app)[method](url).set(headers);
  return body ? pending.send(body(ids)) : pending;
}

beforeEach(async () => {
  await db.work.deleteMany();
  const row = { ...WORK, kind: 'motion' as const };
  await db.work.createMany({
    data: [
      { ...row, title: 'first', position: 1 },
      { ...row, title: 'second', position: 2, visible: false },
    ],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await db.$disconnect();
});

describe('the table of guarded endpoints', () => {
  it('knows every endpoint of the app that is not open on purpose', () => {
    expect(endpointsOf(app.router.stack).sort()).toEqual([...OPEN, ...GUARDED.map(nameOf)].sort());
  });

  it('would notice a new one, wherever it is mounted', () => {
    const grown = build();
    const [dashboard] = grown.router.stack.filter(
      (layer) => (layer as Layer & { rawPath?: unknown }).rawPath === ADMIN,
    );
    if (!dashboard || !('stack' in dashboard.handle)) throw new Error('No dashboard router.');
    (dashboard.handle as unknown as Express['router']).delete('/works/:id', () => undefined);
    expect(endpointsOf(grown.router.stack)).toContain(`DELETE ${ADMIN}/works/:id`);
  });
});

const payloadAndSignature = (cookie: string) => {
  const end = cookie.lastIndexOf('.');
  return [cookie.slice(0, end), cookie.slice(end + 1)] as const;
};

const INTRUDERS: { who: string; cookie: () => string | undefined }[] = [
  { who: 'no cookie', cookie: () => undefined },
  { who: 'an empty session', cookie: () => `${SESSION_COOKIE}=` },
  {
    who: 'a session with no signature',
    cookie: () => payloadAndSignature(sessionCookie())[0],
  },
  {
    who: 'a forged signature',
    cookie: () => `${payloadAndSignature(sessionCookie())[0]}.${'A'.repeat(43)}`,
  },
  {
    who: "another session's signature",
    cookie: () => {
      const [, signature] = payloadAndSignature(sessionCookie({ accountId: STRANGER_ID }));
      return `${payloadAndSignature(sessionCookie())[0]}.${signature}`;
    },
  },
  { who: 'an expired session', cookie: () => sessionCookie({ expiresIn: -1 }) },
  { who: "another account's session", cookie: () => sessionCookie({ accountId: STRANGER_ID }) },
  {
    who: 'a session signed before the secret changed',
    cookie: () => sessionCookie({ secret: 'made-up-github-secret-0' }),
  },
];

describe.each(EACH_GUARDED)('$name', ({ endpoint }) => {
  // Without this, a refusal below could come from a broken request and prove nothing.
  it("answers the owner's session", async () => {
    const response = await call(endpoint, { ...OWN_ORIGIN, Cookie: sessionCookie() });
    expect([200, 201]).toContain(response.status);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it.each(INTRUDERS)('answers 401 to $who, and changes nothing', async ({ cookie }) => {
    const before = await works();
    const value = cookie();
    const response = await call(endpoint, { ...OWN_ORIGIN, ...(value && { Cookie: value }) });
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ success: false, error: { type: 'unauthorized' } });
    expect(response.body).not.toHaveProperty('data');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(await works()).toEqual(before);
  });
});

const ELSEWHERE: { from: string; headers: Record<string, string> }[] = [
  {
    from: 'another site',
    headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' },
  },
  { from: 'another site, by Origin alone', headers: { Origin: 'https://evil.example' } },
  { from: 'another subdomain', headers: { 'Sec-Fetch-Site': 'same-site' } },
  { from: 'a page with no origin', headers: { Origin: 'null' } },
  {
    from: 'two headers that disagree',
    headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'same-origin' },
  },
  { from: 'no stated origin', headers: {} },
];

describe.each(EACH_WRITE)("$name, with the owner's session", ({ endpoint }) => {
  it.each(ELSEWHERE)('answers 403 to $from, and changes nothing', async ({ headers }) => {
    const before = await works();
    const response = await call(endpoint, { Host: HOST, Cookie: sessionCookie(), ...headers });
    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ success: false, error: { type: 'forbidden' } });
    expect(await works()).toEqual(before);
  });
});

describe('POST /api/v1/admin/sign-out', () => {
  it.each(ELSEWHERE)('answers 403 to $from, and keeps the session', async ({ headers }) => {
    const response = await request(app)
      .post(`${ADMIN}/sign-out`)
      .set({ Host: HOST, Cookie: sessionCookie(), ...headers });
    expect(response.status).toBe(403);
    expect(cookiesOf(response)).toEqual([]);
  });
});

describe('GET /api/v1/admin/callback', () => {
  /** Starts a sign-in: the state GitHub would send back, and the browser's cookie. */
  async function startSignIn() {
    const response = await request(app).get(`${ADMIN}/sign-in`).set('Host', HOST);
    const state = new URL(String(response.headers.location)).searchParams.get('state') ?? '';
    return { state, cookie: cookiePair(response, '__Host-sign-in-state') };
  }

  const returnFromGitHub = (query: Record<string, string>, cookie?: string) =>
    request(app)
      .get(`${ADMIN}/callback`)
      .query(query)
      .set({ Host: HOST, ...(cookie && { Cookie: cookie }) });

  const expectNoSession = (
    response: Awaited<ReturnType<typeof returnFromGitHub>>,
    error: string,
  ) => {
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(`/admin?error=${error}`);
    expect(cookiesOf(response).filter((value) => value.startsWith(SESSION_COOKIE))).toEqual([]);
  };

  it('refuses another account', async () => {
    const { state, cookie } = await startSignIn();
    expectNoSession(await returnFromGitHub({ code: 'stranger-code', state }, cookie), 'refused');
  });

  it("refuses a state that is wrong, missing, or not this browser's, before asking GitHub", async () => {
    const asked = vi.spyOn(fakeGitHub, 'readAccountId');
    const mine = await startSignIn();
    const other = await startSignIn();
    const code = 'owner-code';
    expectNoSession(await returnFromGitHub({ code, state: other.state }, mine.cookie), 'failed');
    expectNoSession(await returnFromGitHub({ code, state: '' }, mine.cookie), 'failed');
    expectNoSession(await returnFromGitHub({ code }, mine.cookie), 'failed');
    expectNoSession(await returnFromGitHub({ code, state: mine.state }), 'failed');
    expectNoSession(await returnFromGitHub({ code }), 'failed');
    expect(asked).not.toHaveBeenCalled();
  });

  it('gives no session when the owner cancels, or GitHub refuses the code', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { state, cookie } = await startSignIn();
    expectNoSession(await returnFromGitHub({ error: 'access_denied', state }, cookie), 'failed');
    expectNoSession(await returnFromGitHub({ code: 'unknown-code', state }, cookie), 'failed');
  });
});

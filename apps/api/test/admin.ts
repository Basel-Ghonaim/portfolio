import { createHmac, hkdfSync } from 'node:crypto';

import type { AdminSettings } from '../src/config/index.ts';
import type { GitHubIdentity } from '../src/shared/github/index.ts';

// What the dashboard's tests share. Every value here is made up.

export const HOST = 'portfolio.test';
export const OWNER_ID = 1001;
export const STRANGER_ID = 2002;

export const SETTINGS = {
  ownerId: OWNER_ID,
  oauthApp: { clientId: 'test-client', clientSecret: 'made-up-github-secret-1' },
  cloudinary: { cloudName: 'test-cloud', apiKey: '123456', apiSecret: 'made-up-cloudinary-secret' },
} satisfies AdminSettings;

/** The headers a browser adds to a request the site's own page makes. */
export const OWN_ORIGIN = {
  Host: HOST,
  Origin: `https://${HOST}`,
  'Sec-Fetch-Site': 'same-origin',
};

/** A GitHub that knows two codes: the owner's and a stranger's. */
export const fakeGitHub: GitHubIdentity = {
  readAccountId: ({ code }) => {
    if (code === 'owner-code') return Promise.resolve(OWNER_ID);
    if (code === 'stranger-code') return Promise.resolve(STRANGER_ID);
    return Promise.reject(new Error('GitHub gave no token (200).'));
  },
};

export const SESSION_COOKIE = '__Host-session';

type SessionParts = { accountId?: number; expiresIn?: number; secret?: string };

/**
 * A session's cookie, signed here and not by the server's own code, so the tests hold the format too.
 * By default it is the owner's valid session.
 */
export function sessionCookie({
  accountId = OWNER_ID,
  expiresIn = 3600,
  secret = SETTINGS.oauthApp.clientSecret,
}: SessionParts = {}): string {
  const payload = `${String(accountId)}.${String(Math.floor(Date.now() / 1000) + expiresIn)}`;
  const key = Buffer.from(hkdfSync('sha256', secret, '', 'portfolio/admin-session/v1', 32));
  const signature = createHmac('sha256', key).update(payload).digest('base64url');
  return `${SESSION_COOKIE}=${payload}.${signature}`;
}

/** The cookies a response sets, each as `name=value; attributes`. */
export const cookiesOf = (response: { headers: Record<string, unknown> }): string[] => {
  const cookies = response.headers['set-cookie'];
  return Array.isArray(cookies) ? cookies.map(String) : [];
};

/** What the browser sends back for the cookie `name` that `response` sets. */
export function cookiePair(response: { headers: Record<string, unknown> }, name: string): string {
  const cookie = cookiesOf(response).find((value) => value.startsWith(`${name}=`));
  if (cookie === undefined) throw new Error(`The response sets no ${name}.`);
  return cookie.split(';')[0] ?? '';
}

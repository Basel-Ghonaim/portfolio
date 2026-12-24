import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

import type { SignInError } from '@portfolio/shared/admin';

import type { AdminSettings } from '../../config/index.ts';
import type { GitHubIdentity } from '../../shared/github/index.ts';

// A session is `<account id>.<expiry>.<signature>`, held by the browser only (docs/backend/security.md
// §2). The expiry is in seconds since 1970.

/** How long a session lives. */
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const SESSION = /^((\d{1,15})\.(\d{1,15}))\.([\w-]+)$/;

// Ties the key to this one use of the secret. Changing it ends every session.
const KEY_LABEL = 'portfolio/admin-session/v1';

const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** Whether two texts are equal, in a time that does not tell where they differ. */
function isSameText(one: string, other: string): boolean {
  const [a, b] = [Buffer.from(one), Buffer.from(other)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** What GitHub sent back to the callback, and the state this browser was given. */
export type SignInReturn = {
  host: string;
  code: string | undefined;
  state: string | undefined;
  expectedState: string | undefined;
};

/** The owner's sign-in and session. */
export function createSessionService(
  { ownerId, oauthApp }: AdminSettings,
  { readAccountId }: GitHubIdentity,
) {
  // The session's key comes from GitHub's secret, so there is no second secret to set up, and
  // rotating that one ends every session.
  const key = oauthApp && Buffer.from(hkdfSync('sha256', oauthApp.clientSecret, '', KEY_LABEL, 32));

  const sign = (payload: string, withKey: Buffer) =>
    createHmac('sha256', withKey).update(payload).digest('base64url');

  const callbackOf = (host: string) => `https://${host}/api/v1/admin/callback`;

  return {
    isSignInReady: oauthApp !== undefined,

    /** Whether `session` is one this server signed, still valid, for the account that owns the site. */
    isOwner: (session: string | undefined): boolean => {
      const [, payload, accountId, expiry, signature] = SESSION.exec(session ?? '') ?? [];
      if (key === undefined || payload === undefined || signature === undefined) return false;
      return (
        isSameText(signature, sign(payload, key)) &&
        Number(expiry) > nowInSeconds() &&
        Number(accountId) === ownerId
      );
    },

    /** Where the sign-in starts, and the state to check when it comes back; undefined if not set up. */
    startSignIn: (host: string): { state: string; address: string } | undefined => {
      if (oauthApp === undefined) return undefined;
      const state = randomBytes(32).toString('base64url');
      const query = new URLSearchParams({
        client_id: oauthApp.clientId,
        redirect_uri: callbackOf(host),
        state,
      });
      return { state, address: `https://github.com/login/oauth/authorize?${query.toString()}` };
    },

    /** The owner's new session, or why there is none. Throws when GitHub does not answer. */
    finishSignIn: async ({
      host,
      code,
      state,
      expectedState,
    }: SignInReturn): Promise<{ session: string } | { error: SignInError }> => {
      if (oauthApp === undefined || key === undefined) return { error: 'setup' };
      if (!state || !expectedState || !isSameText(state, expectedState)) return { error: 'failed' };
      // The owner pressed Cancel on GitHub's page.
      if (!code) return { error: 'failed' };
      const accountId = await readAccountId({ ...oauthApp, code, redirectUri: callbackOf(host) });
      if (accountId !== ownerId) return { error: 'refused' };
      const payload = `${String(accountId)}.${String(nowInSeconds() + SESSION_SECONDS)}`;
      return { session: `${payload}.${sign(payload, key)}` };
    },
  };
}

export type SessionService = ReturnType<typeof createSessionService>;

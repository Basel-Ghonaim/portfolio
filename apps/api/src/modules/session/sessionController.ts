import type { AdminSession, SignInError } from '@portfolio/shared/admin';
import type { CookieOptions, RequestHandler } from 'express';

import {
  dataEnvelope,
  describeError,
  readCookie,
  requestIdOf,
  sendError,
} from '../../shared/http/index.ts';
import { SESSION_SECONDS } from './sessionService.ts';
import type { SessionService } from './sessionService.ts';

// The `__Host-` prefix makes the browser refuse a cookie that is not Secure, or that another
// subdomain set.
const SESSION_COOKIE = '__Host-session';
const STATE_COOKIE = '__Host-sign-in-state';
const STATE_SECONDS = 10 * 60;

// Lax, not Strict: the browser must send the state when GitHub leads it back to the callback.
const COOKIE: CookieOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

const failure = (error: SignInError) => `/admin?error=${error}`;

const textOf = (value: unknown) => (typeof value === 'string' ? value : undefined);

/** The session's request handlers. */
export function createSessionController(service: SessionService, uploadsReady: boolean) {
  /** GET /api/v1/admin/session: whether this browser is signed in, and what is set up. */
  const show: RequestHandler = (request, response) => {
    const session: AdminSession = {
      signedIn: service.isOwner(readCookie(request, SESSION_COOKIE)),
      signInReady: service.isSignInReady,
      uploadsReady,
    };
    response.json(dataEnvelope(session));
  };

  /** GET /api/v1/admin/sign-in: leads to GitHub. */
  const signIn: RequestHandler = (request, response) => {
    const start = service.startSignIn(request.host);
    if (start === undefined) {
      response.redirect(failure('setup'));
      return;
    }
    response.cookie(STATE_COOKIE, start.state, { ...COOKIE, maxAge: STATE_SECONDS * 1000 });
    response.redirect(start.address);
  };

  /** GET /api/v1/admin/callback: where GitHub leads back to. */
  const callback: RequestHandler = async (request, response) => {
    const expectedState = readCookie(request, STATE_COOKIE);
    response.clearCookie(STATE_COOKIE, COOKIE);
    try {
      const result = await service.finishSignIn({
        host: request.host,
        code: textOf(request.query.code),
        state: textOf(request.query.state),
        expectedState,
      });
      if ('error' in result) {
        response.redirect(failure(result.error));
        return;
      }
      response.cookie(SESSION_COOKIE, result.session, {
        ...COOKIE,
        maxAge: SESSION_SECONDS * 1000,
      });
      response.redirect('/admin');
    } catch (error) {
      console.error(`[${requestIdOf(response)}] ${describeError(error, { withStack: true })}`);
      response.redirect(failure('failed'));
    }
  };

  /** POST /api/v1/admin/sign-out: clears the session. */
  const signOut: RequestHandler = (_request, response) => {
    response.clearCookie(SESSION_COOKIE, COOKIE);
    response.status(204).end();
  };

  /** Lets only the owner through. */
  const requireOwner: RequestHandler = (request, response, next) => {
    if (service.isOwner(readCookie(request, SESSION_COOKIE))) {
      next();
      return;
    }
    sendError(response, 'unauthorized', "This needs the owner's session.");
  };

  return { show, signIn, callback, signOut, requireOwner };
}

export type SessionController = ReturnType<typeof createSessionController>;

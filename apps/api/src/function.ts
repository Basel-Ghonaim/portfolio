import type { RequestListener } from 'node:http';
import { resolve } from 'node:path';

import { dangerouslyDeleteByTag } from '@vercel/functions';
import express from 'express';

import { createApp } from './app.ts';
import { adminSettings, loadEnv } from './config/index.ts';
import type { Env } from './config/index.ts';
import { createPrismaClient } from './db/index.ts';
import { gitHubIdentity } from './shared/github/index.ts';
import { PAGES_TAG } from './shared/html/index.ts';
import { errorEnvelope, requestId, requestIdOf } from './shared/http/index.ts';

// The entry on Vercel, one function (docs/development/deployment.md):
// the same app as server.ts builds, with no listen, no signal handler, and no work after a response.
// The CDN serves the assets, so the app serves only the pages. The environment is validated once per
// instance, when Vercel loads this module; the database is checked by /health, never at load.

// The web app's build, beside this app: apps/web/dist, from src/ and dist/ alike. Online, only its
// pages, index.html and en.html, are included in the function (vercel.json).
const WEB_ROOT = resolve(import.meta.dirname, '../../web/dist');

/** Every request's answer when the environment is invalid: `server` (500), in the envelope. */
function misconfigured(): RequestListener {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestId);
  app.use((_request, response) => {
    const id = requestIdOf(response);
    response.status(500).json(errorEnvelope('server', 'An unexpected error occurred.', id));
  });
  return app;
}

/** The function's handler for the environment `source`. */
export function createFunctionHandler(source: Record<string, string | undefined>): RequestListener {
  let env: Env;
  try {
    env = loadEnv(source);
  } catch (error) {
    // The message names each variable and its rule, never a value (config/env.ts).
    process.stderr.write(`${(error as Error).message}\n`);
    return misconfigured();
  }
  // The pooled connection: one client per instance, reused across its requests.
  const db = createPrismaClient(env.DATABASE_URL);
  return createApp({
    db,
    webRoot: WEB_ROOT,
    serveAssets: false,
    admin: adminSettings(env),
    github: gitHubIdentity,
    // Deleted, not invalidated: an invalidated copy is still served once more.
    forgetPages: () => dangerouslyDeleteByTag(PAGES_TAG),
  });
}

export default createFunctionHandler(process.env);

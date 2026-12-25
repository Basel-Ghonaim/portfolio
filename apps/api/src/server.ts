import { resolve } from 'node:path';

import { createApp } from './app.ts';
import { adminSettings, loadEnv } from './config/index.ts';
import type { Env } from './config/index.ts';
import { createPrismaClient } from './db/index.ts';
import { gitHubIdentity } from './shared/github/index.ts';

// The long-running local server. It starts even when the database
// is down: /health reports that.

let env: Env;
try {
  env = loadEnv();
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exit(1);
}

const db = createPrismaClient(env.DATABASE_URL);

const app = createApp({
  db,
  // The web app's build, beside this app: apps/web/dist, from src/ and dist/ alike.
  webRoot: resolve(import.meta.dirname, '../../web/dist'),
  serveAssets: true,
  admin: adminSettings(env),
  github: gitHubIdentity,
  // No CDN stands before the local server.
  forgetPages: () => Promise.resolve(),
});

// On the loopback by default, as the local database is (docs/development/setup.md). The log names the
// address the socket is bound to, never a value read from the environment.
const server = app.listen(env.PORT, env.HOST, () => {
  const bound = server.address();
  if (bound === null || typeof bound === 'string') return;
  const host = bound.family === 'IPv6' ? `[${bound.address}]` : bound.address;
  console.log(`API listening on http://${host}:${String(bound.port)}`);
});

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server.close(() => {
      void db.$disconnect().finally(() => process.exit(0));
    });
  });
}

import { resolve } from 'node:path';

import { createApp } from './app.ts';
import { loadEnv } from './config/index.ts';
import type { Env } from './config/index.ts';
import { createPrismaClient, isDatabaseUp } from './db/index.ts';

// The long-running local server (docs/backend/conventions.md §1). It starts even when the database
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
  checkDatabase: () => isDatabaseUp(db),
  // The web app's build, beside this app: apps/web/dist, from src/ and dist/ alike.
  webRoot: resolve(import.meta.dirname, '../../web/dist'),
});

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${String(env.PORT)}`);
});

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server.close(() => {
      void db.$disconnect().finally(() => process.exit(0));
    });
  });
}

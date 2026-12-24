import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import express from 'express';
import type { Express } from 'express';

import { isDatabaseUp } from './db/index.ts';
import type { Database } from './db/index.ts';
import { createWorksModule } from './modules/works/index.ts';
import { pageHandler } from './shared/html/index.ts';
import { errorHandler, notFound, requestId } from './shared/http/index.ts';

/** What the app receives from its entry. */
export type AppPorts = {
  db: Database;
  /** The built web app's folder: its assets and its index.html. */
  webRoot: string;
  /** Whether the app serves the assets itself: locally yes; online the CDN does. */
  serveAssets: boolean;
};

/** The composition root. It never listens: the entry does. */
export function createApp({ db, webRoot, serveAssets }: AppPorts): Express {
  const works = createWorksModule(db);

  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(express.json({ limit: '16kb' }));

  // Outside /api/v1: 200 while the database answers, 503 when it does not.
  app.get('/health', async (_request, response) => {
    const up = await isDatabaseUp(db);
    response.status(up ? 200 : 503).json({ status: up ? 'ok' : 'error' });
  });

  app.use('/api/v1', works.publicRoutes);
  app.use('/api', notFound);

  if (serveAssets) app.use(express.static(webRoot, { index: false }));
  const templatePath = join(webRoot, 'index.html');
  app.use(
    pageHandler({
      template: existsSync(templatePath) ? readFileSync(templatePath, 'utf8') : undefined,
      listWorks: works.listPublic,
    }),
  );

  app.use(errorHandler);
  return app;
}

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import express, { Router } from 'express';
import type { Express } from 'express';

import type { AdminSettings } from './config/index.ts';
import { isDatabaseUp } from './db/index.ts';
import type { Database } from './db/index.ts';
import { createSessionModule } from './modules/session/index.ts';
import { createUploadsModule } from './modules/uploads/index.ts';
import { createWorksModule } from './modules/works/index.ts';
import type { GitHubIdentity } from './shared/github/index.ts';
import { pageHandler } from './shared/html/index.ts';
import { describeError, errorHandler, notFound, requestId } from './shared/http/index.ts';

/** What the app receives from its entry. */
export type AppPorts = {
  db: Database;
  /** The built web app's folder: its assets, and its page in each language. */
  webRoot: string;
  /** Whether the app serves the assets itself: locally yes; online the CDN does. */
  serveAssets: boolean;
  /** Who may enter the dashboard, and the services it uses. */
  admin: AdminSettings;
  github: GitHubIdentity;
  /** Deletes the CDN's copies of the public page, so a change shows on the next visit. */
  forgetPages: () => Promise<void>;
};

/** A file's text, or undefined when there is no such file. */
const textOf = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : undefined);

/** The composition root. It never listens: the entry does. */
export function createApp(ports: AppPorts): Express {
  const { db, webRoot, serveAssets, admin, github } = ports;
  // The change is saved by then: copies that could not be deleted only show it later.
  const onChange = async () => {
    try {
      await ports.forgetPages();
    } catch (error) {
      console.error(`The CDN kept its pages. ${describeError(error, { withStack: true })}`);
    }
  };
  const works = createWorksModule(db, { cloudName: admin.cloudinary?.cloudName, onChange });
  const session = createSessionModule(admin, github);
  const uploads = createUploadsModule(admin.cloudinary);

  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(express.json({ limit: '16kb' }));

  // Outside /api/v1: 200 while the database answers, 503 when it does not.
  app.get('/health', async (_request, response) => {
    const up = await isDatabaseUp(db);
    response.status(up ? 200 : 503).json({ status: up ? 'ok' : 'error' });
  });

  const dashboard = Router();
  dashboard.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });
  dashboard.use(session.routes);
  // Everything mounted below this line is the owner's alone (docs/backend/security.md §3).
  dashboard.use(session.guard);
  dashboard.use(works.adminRoutes);
  dashboard.use(uploads.adminRoutes);

  app.use('/api/v1/admin', dashboard);
  app.use('/api/v1', works.publicRoutes);
  app.use('/api', notFound);

  if (serveAssets) app.use(express.static(webRoot, { index: false }));
  app.use(
    pageHandler({
      templates: {
        arabic: textOf(join(webRoot, 'index.html')),
        english: textOf(join(webRoot, 'en.html')),
      },
      readWorks: works.readPublic,
    }),
  );

  app.use(errorHandler);
  return app;
}

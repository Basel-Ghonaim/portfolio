import type { RequestHandler, Router } from 'express';

import type { AdminSettings } from '../../config/index.ts';
import type { GitHubIdentity } from '../../shared/github/index.ts';
import { sameOriginWrites } from '../../shared/http/index.ts';
import { createSessionController } from './sessionController.ts';
import { sessionRoutes } from './sessionRoutes.ts';
import { createSessionService } from './sessionService.ts';

/** The session module, as the app mounts it. */
export type SessionModule = {
  routes: Router;
  /** The one guard: the owner's session, and the site's own origin for a write. */
  guard: RequestHandler[];
};

export function createSessionModule(
  settings: AdminSettings,
  github: GitHubIdentity,
): SessionModule {
  const service = createSessionService(settings, github);
  const controller = createSessionController(service, settings.cloudinary !== undefined);
  return { routes: sessionRoutes(controller), guard: [controller.requireOwner, sameOriginWrites] };
}

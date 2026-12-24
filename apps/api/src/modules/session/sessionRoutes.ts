import { Router } from 'express';

import { sameOriginWrites } from '../../shared/http/index.ts';
import type { SessionController } from './sessionController.ts';

/** The session's own endpoints, under /api/v1/admin: the only ones there that anyone may call. */
export function sessionRoutes(controller: SessionController): Router {
  const router = Router();
  router.get('/session', controller.show);
  router.get('/sign-in', controller.signIn);
  router.get('/callback', controller.callback);
  router.post('/sign-out', sameOriginWrites, controller.signOut);
  return router;
}

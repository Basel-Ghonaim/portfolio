import { Router } from 'express';

import type { WorksController } from './worksController.ts';

/** The public endpoints, under /api/v1. */
export function publicWorksRoutes(controller: WorksController): Router {
  const router = Router();
  router.get('/works', controller.listPublic);
  return router;
}

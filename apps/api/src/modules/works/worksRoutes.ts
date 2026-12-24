import { Router } from 'express';

import type { WorksController } from './worksController.ts';

/** The public endpoints, under /api/v1. */
export function publicWorksRoutes(controller: WorksController): Router {
  const router = Router();
  router.get('/works', controller.listPublic);
  return router;
}

/** The owner's endpoints, under /api/v1/admin, behind its guard. */
export function adminWorksRoutes(controller: WorksController): Router {
  const router = Router();
  router.get('/works', controller.listAll);
  router.post('/works', controller.create);
  router.put('/works/order', controller.reorder);
  router.patch('/works/:id', controller.update);
  return router;
}

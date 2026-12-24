import { Router } from 'express';

import type { UploadsController } from './uploadsController.ts';

/** The owner's endpoint, under /api/v1/admin, behind its guard. */
export function uploadsRoutes(controller: UploadsController): Router {
  const router = Router();
  router.post('/uploads', controller.createTicket);
  return router;
}

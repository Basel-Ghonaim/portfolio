import type { PublicWork } from '@portfolio/shared/works';
import type { Router } from 'express';

import type { Database } from '../../db/index.ts';
import { createWorksController } from './worksController.ts';
import { createWorksRepository } from './worksRepository.ts';
import { publicWorksRoutes } from './worksRoutes.ts';
import { createWorksService } from './worksService.ts';

/** The works module, as the app mounts it. */
export type WorksModule = {
  publicRoutes: Router;
  /** The visible works, for the public page's HTML. */
  listPublic: () => Promise<PublicWork[]>;
};

export function createWorksModule(db: Database): WorksModule {
  const service = createWorksService(createWorksRepository(db));
  const controller = createWorksController(service);
  return { publicRoutes: publicWorksRoutes(controller), listPublic: service.listPublic };
}

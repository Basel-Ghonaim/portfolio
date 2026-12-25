import type { PublicWork } from '@portfolio/shared/works';
import type { Router } from 'express';

import type { Database } from '../../db/index.ts';
import { createWorksController } from './worksController.ts';
import { createWorksRepository } from './worksRepository.ts';
import { adminWorksRoutes, publicWorksRoutes } from './worksRoutes.ts';
import { createWorksService } from './worksService.ts';

/** The works module, as the app mounts it. */
export type WorksModule = {
  publicRoutes: Router;
  adminRoutes: Router;
  /** The visible works, for the public page's HTML. */
  listPublic: () => Promise<PublicWork[]>;
};

type WorksPorts = {
  /** The Cloudinary account a work's files may come from, if it is set up. */
  cloudName: string | undefined;
  /** Called after every change of the works, and waited for. */
  onChange: () => Promise<void>;
};

export function createWorksModule(db: Database, { cloudName, onChange }: WorksPorts): WorksModule {
  const service = createWorksService(createWorksRepository(db), onChange);
  const controller = createWorksController(service, cloudName);
  return {
    publicRoutes: publicWorksRoutes(controller),
    adminRoutes: adminWorksRoutes(controller),
    listPublic: service.listPublic,
  };
}

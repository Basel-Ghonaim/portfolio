import type { Router } from 'express';

import type { AdminSettings } from '../../config/index.ts';
import { createUploadsController } from './uploadsController.ts';
import { uploadsRoutes } from './uploadsRoutes.ts';
import { createUploadsService } from './uploadsService.ts';

/** The uploads module, as the app mounts it. */
export type UploadsModule = { adminRoutes: Router };

export function createUploadsModule(cloudinary: AdminSettings['cloudinary']): UploadsModule {
  const controller = createUploadsController(createUploadsService(cloudinary));
  return { adminRoutes: uploadsRoutes(controller) };
}

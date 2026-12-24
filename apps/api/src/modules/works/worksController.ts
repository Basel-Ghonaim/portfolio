import type { DataEnvelope } from '@portfolio/shared/core';
import type { PublicWork } from '@portfolio/shared/works';
import type { RequestHandler } from 'express';

import type { WorksService } from './worksService.ts';

/** The works' request handlers. */
export function createWorksController(service: WorksService) {
  /** GET /api/v1/works: the visible works, in order. */
  const listPublic: RequestHandler = async (_request, response) => {
    const body: DataEnvelope<PublicWork[]> = { success: true, data: await service.listPublic() };
    response.json(body);
  };
  return { listPublic };
}

export type WorksController = ReturnType<typeof createWorksController>;

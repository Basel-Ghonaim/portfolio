import type { PublicWork } from '@portfolio/shared/works';

import type { WorksRepository } from './worksRepository.ts';

/** What the site does with works. */
export function createWorksService(repository: WorksRepository) {
  return {
    /** The works a visitor may see, in order. */
    listPublic: (): Promise<PublicWork[]> => repository.listVisible(),
  };
}

export type WorksService = ReturnType<typeof createWorksService>;

import type { PublicWork, Work, WorkFields } from '@portfolio/shared/works';

import type { WorksRepository } from './worksRepository.ts';

/** What the site does with works. */
export function createWorksService(repository: WorksRepository) {
  return {
    /** The works a visitor may see, in order. */
    listPublic: (): Promise<PublicWork[]> => repository.listVisible(),
    /** Every work, hidden ones included, in order. */
    listAll: (): Promise<Work[]> => repository.listAll(),
    /** Adds a work, placed first. */
    create: (fields: WorkFields): Promise<Work> => repository.create(fields),
    /** The changed work, or undefined when there is no such work. */
    update: (id: number, fields: Partial<WorkFields>): Promise<Work | undefined> =>
      repository.update(id, fields),
    /** The works in their new order, or undefined when `ids` is not every work's id, once. */
    reorder: (ids: number[]): Promise<Work[] | undefined> => repository.reorder(ids),
  };
}

export type WorksService = ReturnType<typeof createWorksService>;

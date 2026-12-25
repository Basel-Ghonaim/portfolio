import type { PublicWork, Work, WorkFields } from '@portfolio/shared/works';

import type { WorksRepository } from './worksRepository.ts';
import { withDate } from './worksRules.ts';

export type PublicList = { works: PublicWork[]; changesAt: Date | null };

/** What the site does with works. `onChange` runs after each change, before its answer. */
export function createWorksService(repository: WorksRepository, onChange: () => Promise<void>) {
  /** The result of a write, once the change is told. Undefined is a write that changed nothing. */
  const told = async <T>(write: Promise<T>): Promise<T> => {
    const result = await write;
    if (result !== undefined) await onChange();
    return result;
  };

  return {
    /** The works a visitor may see, in order. */
    listPublic: (): Promise<PublicWork[]> => repository.listVisible(new Date()),
    /** The same, and when that list next changes by itself: null when no work waits for a date. */
    readPublic: async (): Promise<PublicList> => {
      const now = new Date();
      const [works, changesAt] = await Promise.all([
        repository.listVisible(now),
        repository.nextDate(now),
      ]);
      return { works, changesAt };
    },
    /** Every work, hidden ones included, in order. */
    listAll: (): Promise<Work[]> => repository.listAll(),
    /** Adds a work, placed first. */
    create: (fields: WorkFields): Promise<Work> => told(repository.create(withDate(fields))),
    /** The changed work, or undefined when there is no such work. */
    update: (id: number, fields: Partial<WorkFields>): Promise<Work | undefined> =>
      told(repository.update(id, withDate(fields))),
    /** The works in their new order, or undefined when `ids` is not every work's id, once. */
    reorder: (ids: number[]): Promise<Work[] | undefined> => told(repository.reorder(ids)),
  };
}

export type WorksService = ReturnType<typeof createWorksService>;

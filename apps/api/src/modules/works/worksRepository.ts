import type { PublicWork } from '@portfolio/shared/works';

import type { Database } from '../../db/index.ts';

// The columns the public may read. A column added to the table stays private until it is named here.
const PUBLIC_FIELDS = {
  id: true,
  title: true,
  client: true,
  sector: true,
  description: true,
  videoUrl: true,
  coverUrl: true,
  width: true,
  height: true,
} as const;

/** The works table's queries. */
export function createWorksRepository(db: Database) {
  return {
    /** The visible works, in order. */
    listVisible: (): Promise<PublicWork[]> =>
      db.work.findMany({
        where: { visible: true },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: PUBLIC_FIELDS,
      }),
  };
}

export type WorksRepository = ReturnType<typeof createWorksRepository>;

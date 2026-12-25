import type { PublicWork, Work, WorkFields } from '@portfolio/shared/works';

import type { Database } from '../../db/index.ts';
import { isEveryIdOnce } from './worksRules.ts';

// The columns the public may read. A column added to the table stays private until it is named here.
const PUBLIC_FIELDS = {
  id: true,
  title: true,
  client: true,
  kind: true,
  description: true,
  titleEn: true,
  descriptionEn: true,
  videoUrl: true,
  clipUrl: true,
  coverUrl: true,
  width: true,
  height: true,
} as const;

// The dashboard's columns: the public ones, and the owner's own.
const FIELDS = {
  ...PUBLIC_FIELDS,
  position: true,
  visible: true,
  createdAt: true,
  updatedAt: true,
} as const;

const IN_ORDER: { position?: 'asc'; id?: 'asc' }[] = [{ position: 'asc' }, { id: 'asc' }];

type WorkRow = Omit<Work, 'createdAt' | 'updatedAt'> & { createdAt: Date; updatedAt: Date };

const toWork = (row: WorkRow): Work => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/** Makes other writes wait until this transaction ends, so two of them never mix their positions. */
const lockWorks = (tx: Pick<Database, '$executeRaw'>) =>
  tx.$executeRaw`LOCK TABLE "works" IN SHARE ROW EXCLUSIVE MODE`;

/** The works table's queries. */
export function createWorksRepository(db: Database) {
  return {
    /** The visible works, in order. */
    listVisible: (): Promise<PublicWork[]> =>
      db.work.findMany({
        where: { visible: true },
        orderBy: IN_ORDER,
        select: PUBLIC_FIELDS,
      }),

    /** Every work, in order. */
    listAll: async (): Promise<Work[]> =>
      (await db.work.findMany({ orderBy: IN_ORDER, select: FIELDS })).map(toWork),

    /** Adds a work before every other. */
    create: (fields: WorkFields): Promise<Work> =>
      db.$transaction(async (tx) => {
        await lockWorks(tx);
        const { _min: lowest } = await tx.work.aggregate({ _min: { position: true } });
        const position = (lowest.position ?? 1) - 1;
        return toWork(await tx.work.create({ data: { ...fields, position }, select: FIELDS }));
      }),

    /** Changes the given fields of a work, or answers undefined when there is no such work. */
    update: async (id: number, fields: Partial<WorkFields>): Promise<Work | undefined> => {
      const [row] = await db.work.updateManyAndReturn({
        where: { id },
        data: fields,
        select: FIELDS,
      });
      return row && toWork(row);
    },

    /** Puts the works in the order of `ids`, or answers undefined when they are not the works' ids. */
    reorder: (ids: number[]): Promise<Work[] | undefined> =>
      db.$transaction(async (tx) => {
        await lockWorks(tx);
        const existing = await tx.work.findMany({ select: { id: true } });
        const isWhole = isEveryIdOnce(
          ids,
          existing.map(({ id }) => id),
        );
        if (!isWhole) return undefined;
        // One statement, however many works there are.
        await tx.$executeRaw`
          UPDATE "works" SET "position" = "wanted"."position"
          FROM unnest(${ids}::int[]) WITH ORDINALITY AS "wanted" ("id", "position")
          WHERE "works"."id" = "wanted"."id"`;
        return (await tx.work.findMany({ orderBy: IN_ORDER, select: FIELDS })).map(toWork);
      }),
  };
}

export type WorksRepository = ReturnType<typeof createWorksRepository>;

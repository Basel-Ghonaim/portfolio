import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/prisma/client.ts';

// An unreachable host fails within this time instead of hanging the request.
const CONNECTION_TIMEOUT_MS = 5_000;

/** The database, as the modules receive it: only their repositories query it. */
export type Database = PrismaClient;

/** A Prisma client over its own PostgreSQL connection pool, which connects lazily. */
export function createPrismaClient(connectionString: string): Database {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: CONNECTION_TIMEOUT_MS }),
  });
}

/** Whether `db` can run a query right now. */
export async function isDatabaseUp(db: Database): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

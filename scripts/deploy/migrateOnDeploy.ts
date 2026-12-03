import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

// The deployment's migration step (docs/development/deployment.md), run by vercel.json's
// buildCommand once the build and the CDN output have succeeded. Production and preview deployments
// migrate their own Neon branch over its direct connection, DATABASE_URL_UNPOOLED: the app keeps the
// pooled DATABASE_URL, whose transaction pooling migrations do not support. Prisma reads DATABASE_URL
// (apps/api/prisma.config.ts), so the migration's own process gets the direct string under that
// name; nothing else changes. A failed migration exits non-zero, which fails the deployment. A
// connection failure (Prisma's P1001 or P1002, a waking compute) is retried: four attempts in all,
// after waits of 5, 10, and 20 seconds. Any other failure fails at once. Locally and in CI this never
// runs: the lanes migrate their own databases. No line it writes holds a value of the environment.

export type MigrationStep =
  | { kind: 'skip'; message: string }
  | { kind: 'fail'; message: string }
  | { kind: 'migrate'; env: NodeJS.ProcessEnv };

const MIGRATING = new Set(['production', 'preview']);

/** What this build does to the database, from its environment. Never names a URL's value. */
export function migrationStep(env: NodeJS.ProcessEnv): MigrationStep {
  const target = env.VERCEL_ENV;
  if (target === undefined || target === '') {
    return { kind: 'skip', message: 'Not a Vercel deployment: no migration.' };
  }
  if (!MIGRATING.has(target)) {
    return {
      kind: 'skip',
      message: `A ${target} deployment: only production and preview migrate.`,
    };
  }
  if (!env.DATABASE_URL_UNPOOLED) {
    return {
      kind: 'fail',
      message: `FAIL  DATABASE_URL_UNPOOLED is not set for this ${target} deployment  →  set Neon's direct connection string in Vercel (docs/development/deployment.md).`,
    };
  }
  return { kind: 'migrate', env: { ...env, DATABASE_URL: env.DATABASE_URL_UNPOOLED } };
}

/** Prisma's connection-failure codes, matched as whole words: P1001 and P1002 only. */
const CONNECTION_FAILURE_CODES = /\bP100[12]\b/;

/** Whether Prisma's output names a connection failure (P1001 or P1002). */
export function isConnectionFailure(output: string): boolean {
  return CONNECTION_FAILURE_CODES.test(output);
}

/** The waits between migration attempts, in milliseconds: four attempts in all. */
export const RETRY_WAITS_MS: readonly number[] = [5_000, 10_000, 20_000];

/**
 * Runs `run` until an attempt succeeds, retrying only connection failures. Returns whether one
 * succeeded. Its own log lines never quote the output, a URL, or any value of the environment.
 */
export async function migrateWithRetry(
  run: () => { ok: boolean; output: string },
  wait: (ms: number) => Promise<void>,
  log: (line: string) => void,
): Promise<boolean> {
  const attempts = RETRY_WAITS_MS.length + 1;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const result = run();
    if (result.ok) return true;
    const code = CONNECTION_FAILURE_CODES.exec(result.output)?.[0];
    if (code === undefined) return false;
    const waitMs = RETRY_WAITS_MS[attempt - 1];
    if (waitMs === undefined) {
      log(
        `FAIL  the database is unreachable (${code}) after ${String(attempts)} attempts  →  check the Neon project and DATABASE_URL_UNPOOLED in Vercel.`,
      );
      return false;
    }
    log(
      `The database is unreachable (${code}): attempt ${String(attempt)} of ${String(attempts)} failed; retrying in ${String(waitMs / 1000)} s.`,
    );
    await wait(waitMs);
  }
  return false;
}

/** One `npx prisma migrate deploy` attempt, in apps/api; its output goes to the build log. */
function runMigration(env: NodeJS.ProcessEnv): { ok: boolean; output: string } {
  const result = spawnSync('npx prisma migrate deploy', {
    cwd: join(import.meta.dirname, '../../apps/api'),
    env,
    encoding: 'utf8',
    shell: true,
  });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  return { ok: result.status === 0, output: result.stdout + result.stderr };
}

async function main() {
  const step = migrationStep(process.env);
  if (step.kind === 'skip') {
    console.log(step.message);
    return;
  }
  if (step.kind === 'fail') {
    console.error(step.message);
    process.exitCode = 1;
    return;
  }
  const ok = await migrateWithRetry(
    () => runMigration(step.env),
    (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    console.error,
  );
  if (!ok) process.exitCode = 1;
}

if (import.meta.main) {
  await main();
}

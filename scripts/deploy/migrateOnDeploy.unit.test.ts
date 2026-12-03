import { describe, expect, it } from 'vitest';

import {
  RETRY_WAITS_MS,
  isConnectionFailure,
  migrateWithRetry,
  migrationStep,
} from './migrateOnDeploy.ts';

const POOLED = 'postgresql://owner:planted-pooled-secret@ep-x-pooler.example.com/neondb';
const DIRECT = 'postgresql://owner:planted-direct-secret@ep-x.example.com/neondb';

describe('migrationStep', () => {
  it('skips outside Vercel', () => {
    expect(migrationStep({ DATABASE_URL_UNPOOLED: DIRECT })).toEqual({
      kind: 'skip',
      message: 'Not a Vercel deployment: no migration.',
    });
  });

  it('skips a development deployment', () => {
    expect(migrationStep({ VERCEL_ENV: 'development', DATABASE_URL_UNPOOLED: DIRECT })).toEqual({
      kind: 'skip',
      message: 'A development deployment: only production and preview migrate.',
    });
  });

  it.each(['production', 'preview'])('fails a %s deployment with no direct string', (target) => {
    const step = migrationStep({ VERCEL_ENV: target, DATABASE_URL: POOLED });
    expect(step.kind).toBe('fail');
    expect(step.kind === 'fail' && step.message).toContain('DATABASE_URL_UNPOOLED is not set');
    expect(JSON.stringify(step)).not.toContain('planted-pooled-secret');
  });

  it.each(['production', 'preview'])(
    'migrates a %s deployment over the direct string, never the pooled one',
    (target) => {
      const step = migrationStep({
        VERCEL_ENV: target,
        DATABASE_URL: POOLED,
        DATABASE_URL_UNPOOLED: DIRECT,
      });
      expect(step.kind).toBe('migrate');
      expect(step.kind === 'migrate' && step.env.DATABASE_URL).toBe(DIRECT);
    },
  );
});

describe('isConnectionFailure', () => {
  it('matches P1001 and P1002 as whole words', () => {
    expect(isConnectionFailure("Error: P1001: Can't reach database server")).toBe(true);
    expect(isConnectionFailure('Error: P1002: The database server timed out')).toBe(true);
  });

  it('matches no other code', () => {
    expect(isConnectionFailure('Error: P3009: migrate found failed migrations')).toBe(false);
    expect(isConnectionFailure('Error: P10010')).toBe(false);
    expect(isConnectionFailure('XP1001')).toBe(false);
  });
});

describe('migrateWithRetry', () => {
  const runs = (outcomes: { ok: boolean; output: string }[]) => {
    let calls = 0;
    const run = () => {
      const outcome = outcomes[Math.min(calls, outcomes.length - 1)];
      calls += 1;
      if (outcome === undefined) throw new Error('no outcome');
      return outcome;
    };
    return { run, calls: () => calls };
  };
  /** A wait that records its time and resolves at once. */
  const recordWait = (waits: number[]) => (ms: number) => {
    waits.push(ms);
    return Promise.resolve();
  };
  const unreachable = { ok: false, output: `P1001: Can't reach database server at ${DIRECT}` };

  it('succeeds at once', async () => {
    const waits: number[] = [];
    const { run, calls } = runs([{ ok: true, output: 'No pending migrations to apply.' }]);
    const ok = await migrateWithRetry(run, recordWait(waits), () => undefined);
    expect(ok).toBe(true);
    expect(calls()).toBe(1);
    expect(waits).toEqual([]);
  });

  it('retries a connection failure, then succeeds', async () => {
    const waits: number[] = [];
    const { run, calls } = runs([unreachable, unreachable, { ok: true, output: '' }]);
    const ok = await migrateWithRetry(run, recordWait(waits), () => undefined);
    expect(ok).toBe(true);
    expect(calls()).toBe(3);
    expect(waits).toEqual([5_000, 10_000]);
  });

  it('gives up after four attempts, and never logs the output or a URL', async () => {
    const waits: number[] = [];
    const lines: string[] = [];
    const { run, calls } = runs([unreachable]);
    const ok = await migrateWithRetry(run, recordWait(waits), (line) => lines.push(line));
    expect(ok).toBe(false);
    expect(calls()).toBe(RETRY_WAITS_MS.length + 1);
    expect(waits).toEqual([5_000, 10_000, 20_000]);
    expect(lines.at(-1)).toContain('after 4 attempts');
    expect(lines.join('\n')).not.toContain('planted-direct-secret');
    expect(lines.join('\n')).not.toContain('ep-x');
  });

  it('stops at once on any other failure', async () => {
    const waits: number[] = [];
    const { run, calls } = runs([{ ok: false, output: 'P3009: failed migrations' }]);
    const ok = await migrateWithRetry(run, recordWait(waits), () => undefined);
    expect(ok).toBe(false);
    expect(calls()).toBe(1);
    expect(waits).toEqual([]);
  });
});

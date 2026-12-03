import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

// The wiring: each entry runs as Claude Code runs it, through run.mjs, as a Node process that reads
// the tool call on stdin and answers on stdout, or blocks with exit code 2
// (docs/development/harness.md §5).

const RUN = join(import.meta.dirname, 'run.mjs');
const scratch = mkdtempSync(join(tmpdir(), 'hooks-'));
const folder = join(scratch, 'read-only');

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

function runHook(runner: string, args: string[], input: string) {
  const result = spawnSync(process.execPath, [runner, ...args], { input, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
}

const shellCall = (command: string) =>
  JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: process.cwd() });

const decisionIn = (stdout: string) =>
  (
    JSON.parse(stdout) as {
      hookSpecificOutput: { hookEventName: string; permissionDecision: string };
    }
  ).hookSpecificOutput;

describe('guardShell, as a process', () => {
  it('denies git add -A', () => {
    const { status, stdout } = runHook(RUN, ['guardShell'], shellCall('git add -A'));
    expect(status).toBe(0);
    expect(decisionIn(stdout)).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
    });
  });

  it('prints nothing for git status, and exits 0', () => {
    expect(runHook(RUN, ['guardShell'], shellCall('git status'))).toMatchObject({
      status: 0,
      stdout: '',
    });
  });

  it('asks before gh pr merge', () => {
    const { status, stdout } = runHook(RUN, ['guardShell'], shellCall('gh pr merge 3 --merge'));
    expect(status).toBe(0);
    expect(decisionIn(stdout).permissionDecision).toBe('ask');
  });

  it('asks, never passes in silence, on malformed input', () => {
    const { status, stdout } = runHook(RUN, ['guardShell'], '{not json');
    expect(status).toBe(0);
    expect(decisionIn(stdout).permissionDecision).toBe('ask');
  });
});

describe('guardReadOnlyFolder, as a process', () => {
  it('denies a write inside the folder it is given', () => {
    const input = JSON.stringify({
      tool_name: 'Write',
      tool_input: { file_path: join(folder, 'x.txt') },
      cwd: process.cwd(),
    });
    const { stdout } = runHook(RUN, ['guardReadOnlyFolder', folder], input);
    expect(decisionIn(stdout).permissionDecision).toBe('deny');
  });

  it('prints nothing for a read inside the folder', () => {
    const input = shellCall(`cat ${join(folder, 'package.json')}`);
    expect(runHook(RUN, ['guardReadOnlyFolder', folder], input)).toMatchObject({
      status: 0,
      stdout: '',
    });
  });

  it('asks when its folder argument is missing', () => {
    const { stdout } = runHook(RUN, ['guardReadOnlyFolder'], shellCall('git status'));
    expect(decisionIn(stdout).permissionDecision).toBe('ask');
  });
});

// A hook that cannot load used to exit 1, which Claude Code treats as a non-blocking error, so the
// call ran (review finding L-1).
describe('run.mjs, when a hook cannot run', () => {
  it('blocks with exit 2 when a rule module does not load', () => {
    const copy = join(scratch, 'hooks');
    cpSync(import.meta.dirname, copy, {
      recursive: true,
      filter: (source) => !source.endsWith('.test.ts'),
    });
    writeFileSync(join(copy, 'rules', 'stageByPath.ts'), 'export const = ;\n');

    const { status, stdout, stderr } = runHook(
      join(copy, 'run.mjs'),
      ['guardShell'],
      shellCall('git add -A'),
    );
    expect(status).toBe(2);
    expect(stdout).toBe('');
    expect(stderr).toContain('A safety hook could not run, so the call is blocked');
  });

  it('blocks with exit 2 for an unknown entry', () => {
    const { status, stderr } = runHook(RUN, ['noSuchHook'], shellCall('git status'));
    expect(status).toBe(2);
    expect(stderr).toContain('unknown hook entry "noSuchHook"');
  });
});

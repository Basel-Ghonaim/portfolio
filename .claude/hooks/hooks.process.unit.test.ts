import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

// The wiring: each entry runs as Claude Code runs it, a Node process reading the tool call on stdin,
// and answers on stdout (docs/development/harness.md §5).

const SHELL_GUARD = join(import.meta.dirname, 'guardShell.ts');
const FOLDER_GUARD = join(import.meta.dirname, 'guardReadOnlyFolder.ts');
const folder = mkdtempSync(join(tmpdir(), 'read-only-'));

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function runHook(script: string, input: string, args: string[] = []) {
  const result = spawnSync(process.execPath, [script, ...args], { input, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout.trim() };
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
    const { status, stdout } = runHook(SHELL_GUARD, shellCall('git add -A'));
    expect(status).toBe(0);
    expect(decisionIn(stdout)).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
    });
  });

  it('prints nothing for git status, and exits 0', () => {
    expect(runHook(SHELL_GUARD, shellCall('git status'))).toEqual({ status: 0, stdout: '' });
  });

  it('asks before gh pr merge', () => {
    const { status, stdout } = runHook(SHELL_GUARD, shellCall('gh pr merge 3 --merge'));
    expect(status).toBe(0);
    expect(decisionIn(stdout).permissionDecision).toBe('ask');
  });

  it('asks, never passes in silence, on malformed input', () => {
    const { status, stdout } = runHook(SHELL_GUARD, '{not json');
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
    expect(decisionIn(runHook(FOLDER_GUARD, input, [folder]).stdout).permissionDecision).toBe(
      'deny',
    );
  });

  it('prints nothing for a read inside the folder', () => {
    const input = shellCall(`cat ${join(folder, 'package.json')}`);
    expect(runHook(FOLDER_GUARD, input, [folder])).toEqual({ status: 0, stdout: '' });
  });

  it('asks when its folder argument is missing', () => {
    const input = shellCall('git status');
    expect(decisionIn(runHook(FOLDER_GUARD, input).stdout).permissionDecision).toBe('ask');
  });
});

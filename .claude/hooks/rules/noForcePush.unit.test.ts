import { describe, expect, it } from 'vitest';

import { parseCommandLine } from '../shellCommand.ts';
import { noForcePush } from './noForcePush.ts';
import type { Context } from './rule.ts';

const contextOn = (branch: string): Context => ({
  cwd: 'C:/repo',
  currentBranch: () => branch,
  repositoryRoot: () => 'C:/repo',
  readFile: () => undefined,
});
const decisionOf = (line: string, branch = 'feat/x') => {
  const context = contextOn(branch);
  return noForcePush({ raw: line, commands: parseCommandLine(line, context.cwd) }, context)
    ?.decision;
};

// Each line is written as Bash and as PowerShell would send it.
describe('H2 noForcePush', () => {
  it.each([
    'git push --force',
    'git push -f origin feat/x',
    'git push -uf origin feat/x',
    'git push --force-with-lease',
    'git push --force-with-lease=feat/x:abc123',
    'git push --force-if-includes origin feat/x',
    'git push origin +feat/x',
    'git push origin main',
    'git push origin HEAD:main',
    'git push origin feat/x:refs/heads/main',
    "cd 'app' && git push -f",
    'Set-Location app; git push -f',
    '& git.exe push --force',
    // Each line used to pass from a task branch (review finding H-2).
    'git push --mirror',
    'git push --all origin',
    'git push origin --branches',
  ])('denies %s', (line) => {
    expect(decisionOf(line)).toBe('deny');
  });

  it.each([
    'git push',
    'git push origin',
    'git push -u origin',
    // Each line used to pass on main (review finding H-2).
    'git push origin HEAD',
    'git push -u origin HEAD',
    'git push origin @',
  ])('denies %s while main is checked out', (line) => {
    expect(decisionOf(line, 'main')).toBe('deny');
  });

  it.each([
    'git push',
    'git push -u origin feat/x',
    'git push -u origin HEAD',
    'git push origin @',
    'git push origin feat/main-menu',
    'git commit -m "never use --force"',
    "git commit -m 'git push --force is banned'",
    'git status',
  ])('allows %s on a task branch', (line) => {
    expect(decisionOf(line)).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';

import { parseCommandLine } from '../shellCommand.ts';
import type { Context } from './rule.ts';
import { stageByPath } from './stageByPath.ts';

const contextIn = (cwd: string): Context => ({
  cwd,
  currentBranch: () => 'feat/x',
  repositoryRoot: () => 'C:/repo',
  readFile: () => undefined,
});
const decisionOf = (line: string, cwd = 'C:/repo') => {
  const context = contextIn(cwd);
  return stageByPath({ raw: line, commands: parseCommandLine(line, cwd) }, context)?.decision;
};

// Each line is written as Bash and as PowerShell would send it.
describe('H1 stageByPath', () => {
  it.each([
    'git add -A',
    'git add --all',
    'git add .',
    'git add :/',
    'git add -- .',
    'git -C app add --all',
    "cd 'app' && git add -A",
    'Set-Location app; git add -A',
    '& git.exe add .',
    'git add -Av',
    'git commit -a -m "x"',
    'git commit -am "x"',
    "git commit --all -m 'x'",
  ])('denies %s', (line) => {
    expect(decisionOf(line)).toBe('deny');
  });

  // Each line used to pass (review finding M-2).
  it.each([
    ['git stage -A', 'C:/repo'],
    ['git stage .', 'C:/repo'],
    ['git add .\\', 'C:/repo'],
    ['git add ./', 'C:/repo'],
    ['git add -u', 'C:/repo'],
    ['git add --update', 'C:/repo'],
    ['git add C:/repo', 'C:/repo'],
    ['git add C:\\repo\\', 'C:/repo/apps'],
    ['git add ..', 'C:/repo/apps'],
    ['git add ../..', 'C:/repo/apps'],
    ['git commit -m x .', 'C:/repo'],
    ['git commit -m "x" -- C:/repo', 'C:/repo'],
  ])('denies %s, run in %s', (line, cwd) => {
    expect(decisionOf(line, cwd)).toBe('deny');
  });

  it('says how to stage instead', () => {
    const line = 'git add -A';
    const verdict = stageByPath(
      { raw: line, commands: parseCommandLine(line, 'C:/repo') },
      contextIn('C:/repo'),
    );
    expect(verdict?.reason).toContain('Stage by path: `git add <path>`');
  });

  it.each([
    ['git add apps/web/index.html', 'C:/repo'],
    ['git add "apps/web/index.html" package.json', 'C:/repo'],
    ["git add 'apps/web/index.html'", 'C:/repo'],
    ['git add ..\\README.md', 'C:/repo/apps'],
    ['git stage apps/a.ts', 'C:/repo'],
    ['git status', 'C:/repo'],
    ['git commit -m "feat: x"', 'C:/repo'],
    ['git commit -m "-a is not a flag here"', 'C:/repo'],
    ['git commit -m "." ', 'C:/repo'],
    ['git commit -F message.txt', 'C:/repo'],
    ['git commit -m x apps/a.ts', 'C:/repo'],
    ['npm run lint -- --all', 'C:/repo'],
  ])('allows %s, run in %s', (line, cwd) => {
    expect(decisionOf(line, cwd)).toBeUndefined();
  });
});

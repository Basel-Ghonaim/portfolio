import { describe, expect, it } from 'vitest';

import { parseCommandLine } from '../shellCommand.ts';
import type { Context } from './rule.ts';
import { stageByPath } from './stageByPath.ts';

const context: Context = {
  cwd: 'C:/repo',
  currentBranch: () => 'feat/x',
  readFile: () => undefined,
};
const decisionOf = (line: string) =>
  stageByPath({ raw: line, commands: parseCommandLine(line, context.cwd) }, context)?.decision;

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

  it('says how to stage instead', () => {
    const line = 'git add -A';
    const verdict = stageByPath(
      { raw: line, commands: parseCommandLine(line, 'C:/repo') },
      context,
    );
    expect(verdict?.reason).toContain('Stage by path: `git add <path>`');
  });

  it.each([
    'git add apps/web/index.html',
    'git add "apps/web/index.html" package.json',
    "git add 'apps/web/index.html'",
    'git status',
    'git commit -m "feat: x"',
    'git commit -m "-a is not a flag here"',
    'git commit -F message.txt',
    'npm run lint -- --all',
  ])('allows %s', (line) => {
    expect(decisionOf(line)).toBeUndefined();
  });
});

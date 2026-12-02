import { describe, expect, it } from 'vitest';

import { parseCommandLine } from '../shellCommand.ts';
import { askBeforeMerge } from './askBeforeMerge.ts';
import type { Context } from './rule.ts';

const context: Context = {
  cwd: 'C:/repo',
  currentBranch: () => 'feat/x',
  readFile: () => undefined,
};
const decisionOf = (line: string) =>
  askBeforeMerge({ raw: line, commands: parseCommandLine(line, context.cwd) }, context)?.decision;

// Each line is written as Bash and as PowerShell would send it.
describe('H4 askBeforeMerge', () => {
  it.each([
    'gh pr merge 3 --merge',
    'gh pr merge --auto',
    'gh pr merge',
    '& gh.exe pr merge 3 --merge --delete-branch',
    "cd 'app' && gh pr merge 3",
    'gh api graphql -f query="mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }"',
    'gh api -X PUT repos/owner/name/pulls/3/merge',
  ])('asks before %s', (line) => {
    expect(decisionOf(line)).toBe('ask');
  });

  it.each([
    'gh pr view 3',
    'gh pr create --title x --body y',
    'gh pr checks 3',
    'gh api repos/owner/name/pulls/3',
    'git merge main',
  ])('allows %s', (line) => {
    expect(decisionOf(line)).toBeUndefined();
  });
});

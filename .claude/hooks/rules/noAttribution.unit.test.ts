import { describe, expect, it } from 'vitest';

import { parseCommandLine } from '../shellCommand.ts';
import { noAttribution } from './noAttribution.ts';
import type { Context } from './rule.ts';

// The attribution lines are assembled, so this file never holds one whole.
const TRAILER = ['Co-Authored', 'By: Claude <noreply@anthropic.com>'].join('-');
const TRAILER_EQUALS = ['Co-authored', 'by=Claude <noreply@anthropic.com>'].join('-');
const GENERATED = ['Generated', 'with [Claude Code](https://claude.com/claude-code)'].join(' ');

const FILES: Record<string, string> = {
  'C:/repo/message.txt': `feat: x\n\n${TRAILER}\n`,
  'C:/repo/body.md': `## Summary\n\n${GENERATED}\n`,
  'C:/repo/clean.md': '## Summary\n\nA clean body.\n',
};
const context: Context = {
  cwd: 'C:/repo',
  currentBranch: () => 'feat/x',
  repositoryRoot: () => 'C:/repo',
  readFile: (path) => FILES[path],
};
const decisionOf = (line: string) =>
  noAttribution({ raw: line, commands: parseCommandLine(line, context.cwd) }, context)?.decision;

// Each line is written as Bash and as PowerShell would send it.
describe('H3 noAttribution', () => {
  it.each([
    ['a Bash here-document', `git commit -F - <<'EOF'\nfeat: x\n\n${TRAILER}\nEOF`],
    ['a PowerShell here-string', `git commit -m @'\nfeat: x\n\n${TRAILER}\n'@`],
    ['a second -m', `git commit -m "feat: x" -m "${TRAILER}"`],
    ['a message file', 'git commit -F message.txt'],
    ['a pull request body', `gh pr create --title "x" --body "${GENERATED}"`],
    ['a pull request body file', 'gh pr create --title x --body-file body.md'],
    ['a pull request edit', `gh pr edit 3 --body '${GENERATED}'`],
    ['an issue comment', `gh issue comment 4 --body "${GENERATED}"`],
    ['a bot trailer', 'git commit -m "x" -m "Co-Authored-By: renovate[bot] <bot@example.com>"'],
    // Each line used to pass (review finding M-3).
    ['a body through gh api', `gh api repos/o/r/pulls -f title=x -f body="${GENERATED}"`],
    ['a body file through gh api', 'gh api repos/o/r/issues -F body=@body.md'],
    ['a review', `gh pr review 3 --comment --body "${GENERATED}"`],
    ['a merge commit', `git merge --no-ff f -m "x" -m "${TRAILER}"`],
    ['a trailer with =', `git commit -m x --trailer "${TRAILER_EQUALS}"`],
    ['an annotated tag', `git tag -a v1 -m "${TRAILER}"`],
    ['a note', `git notes add -m "${GENERATED}"`],
  ])('denies %s', (_case, line) => {
    expect(decisionOf(line)).toBe('deny');
  });

  it.each([
    ['a plain commit', 'git commit -m "feat: x"'],
    ['a human co-author', 'git commit -m "x" -m "Co-Authored-By: Jane Doe <jane@example.com>"'],
    ['a clean body file', 'gh pr create --title x --body-file clean.md'],
    ['an echo, which is no message', `echo "${GENERATED}"`],
    ['a pull request view', `gh pr view 3 --comments`],
    ['a clean body through gh api', 'gh api repos/o/r/pulls -f title="feat: x" -f body=done'],
  ])('allows %s', (_case, line) => {
    expect(decisionOf(line)).toBeUndefined();
  });
});

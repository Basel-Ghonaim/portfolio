import { describe, expect, it } from 'vitest';

import { absolutePath, gitCall, parseCommandLine, tokenize } from './shellCommand.ts';

describe('tokenize', () => {
  it.each([
    [
      'Bash quotes',
      `git commit -m 'a "b" c' -m "d 'e'"`,
      [['git', 'commit', '-m', 'a "b" c', '-m', "d 'e'"]],
    ],
    [
      'escaped quotes',
      String.raw`echo "a \"b\"" "c ` + '`"' + 'd`""',
      [['echo', 'a "b"', 'c "d"']],
    ],
    [
      'Bash chains',
      'cd app && git status; git log | head || true',
      [['cd', 'app'], ['git', 'status'], ['git', 'log'], ['head'], ['true']],
    ],
    [
      'PowerShell chains',
      'Set-Location app; if ($?) { git status }',
      [
        ['Set-Location', 'app'],
        ['if', '($?)', '{', 'git', 'status', '}'],
      ],
    ],
    [
      'the call operator',
      '& "C:\\Program Files\\Git\\cmd\\git.exe" push',
      [['C:\\Program Files\\Git\\cmd\\git.exe', 'push']],
    ],
    ['a redirect', 'git status 2>&1 > out.txt', [['git', 'status', '2>&1', '>', 'out.txt']]],
    [
      'a background job',
      'npm start & git push',
      [
        ['npm', 'start'],
        ['git', 'push'],
      ],
    ],
    [
      'several lines',
      'git add a.ts\ngit add b.ts',
      [
        ['git', 'add', 'a.ts'],
        ['git', 'add', 'b.ts'],
      ],
    ],
    ['a Bash line continuation', 'git push \\\n  --force', [['git', 'push', '--force']]],
    ['a PowerShell line continuation', 'git push `\n  --force', [['git', 'push', '--force']]],
    [
      'a Windows path',
      String.raw`git -C D:\work\app status`,
      [['git', '-C', String.raw`D:\work\app`, 'status']],
    ],
  ])('reads %s', (_case, line, expected) => {
    expect(tokenize(line)).toEqual(expected);
  });

  it('skips a here-document body, so its lines are not commands', () => {
    const line = "git commit -F - <<'EOF'\nfeat: x\n\ngit push --force\nEOF\ngit status";
    expect(tokenize(line)).toEqual([
      ['git', 'commit', '-F', '-', '<<EOF'],
      ['git', 'status'],
    ]);
  });

  it('reads a PowerShell here-string as one token', () => {
    const line = "git commit -m @'\nfeat: it's\ngit push --force\n'@\ngit status";
    expect(tokenize(line)).toEqual([
      ['git', 'commit', '-m', "feat: it's\ngit push --force"],
      ['git', 'status'],
    ]);
  });
});

describe('parseCommandLine', () => {
  it('names each program without its folder, case, or extension', () => {
    const commands = parseCommandLine('& "C:\\Program Files\\Git\\cmd\\GIT.EXE" push', 'C:/repo');
    expect(commands).toEqual([{ program: 'git', args: ['push'], directory: undefined }]);
  });

  it('skips leading variable assignments', () => {
    expect(parseCommandLine('GIT_EDITOR=true git rebase', '/repo')[0]?.program).toBe('git');
  });

  it.each([
    ['Bash', "cd 'apps/api' && git status"],
    ['PowerShell', 'Set-Location "apps/api"; git status'],
  ])('carries a cd forward, in %s', (_shell, line) => {
    expect(parseCommandLine(line, 'C:/repo')[1]?.directory).toBe('C:/repo/apps/api');
  });
});

describe('gitCall', () => {
  const callOf = (line: string) => {
    const [command] = parseCommandLine(line, 'C:/repo');
    return command && gitCall(command);
  };

  it('reaches the subcommand past -C and -c', () => {
    expect(callOf('git -C app -c core.pager=cat add --all')).toEqual({
      subcommand: 'add',
      args: ['--all'],
      directory: 'app',
    });
  });

  it('is undefined for another program, or git with no subcommand', () => {
    expect(callOf('npm run lint')).toBeUndefined();
    expect(callOf('git --version')).toBeUndefined();
  });
});

describe('absolutePath', () => {
  it.each([
    ['C:/repo', 'apps/api', 'C:/repo/apps/api'],
    ['C:\\repo', '..\\other', 'C:/other'],
    ['C:/repo', 'D:\\data', 'D:/data'],
    ['C:/repo', '/d/work/x', 'd:/work/x'],
    ['/home/me', 'repo', '/home/me/repo'],
  ])('makes %s + %s into %s', (base, path, expected) => {
    expect(absolutePath(base, path)).toBe(expected);
  });
});

import { describe, expect, it } from 'vitest';

import { decideReadOnly, namesFolder } from './guardReadOnlyFolder.ts';

const FOLDER = 'D:\\work\\reference\\app';
const decisionOf = (tool: string, input: Record<string, string>, cwd = 'D:/work/portfolio') =>
  decideReadOnly({ tool_name: tool, tool_input: input, cwd }, FOLDER)?.decision;

describe('H5 guardReadOnlyFolder', () => {
  it.each([
    ['Write', 'D:\\work\\reference\\app\\x.txt'],
    ['Edit', 'd:/work/reference/app/package.json'],
    ['MultiEdit', 'D:/WORK/Reference/App/src/a.ts'],
  ])('denies %s inside the folder', (tool, path) => {
    expect(decisionOf(tool, { file_path: path })).toBe('deny');
  });

  it('denies a notebook edit inside the folder', () => {
    expect(decisionOf('NotebookEdit', { notebook_path: 'D:/work/reference/app/n.ipynb' })).toBe(
      'deny',
    );
  });

  it.each([
    ['Write', 'D:\\work\\portfolio\\x.txt'],
    ['Edit', 'D:/work/reference/app-copy/x.txt'],
  ])('allows %s outside the folder', (tool, path) => {
    expect(decisionOf(tool, { file_path: path })).toBeUndefined();
  });

  // Each shell line is written as Bash and as PowerShell would send it.
  it.each([
    ['Bash', 'git -C /d/work/reference/app status'],
    ['PowerShell', 'git -C D:\\work\\reference\\app status'],
    ['Bash', "cd '/d/work/reference/app' && git log -1"],
    ['PowerShell', 'Set-Location D:\\work\\reference\\app; git status'],
    ['Bash', 'echo x > /d/work/reference/app/x.txt'],
    ['Bash', 'cp a.ts /d/work/reference/app/src/'],
    ['Bash', "sed -i 's/a/b/' /d/work/reference/app/a.ts"],
    ['PowerShell', 'Set-Content -Path D:\\work\\reference\\app\\x.txt -Value x'],
    ['PowerShell', 'New-Item D:\\work\\reference\\app\\x.txt'],
    ['PowerShell', 'Remove-Item -Recurse "D:/work/reference/app/dist"'],
  ])('denies a write or git in the folder, in %s: %s', (tool, command) => {
    expect(decisionOf(tool, { command })).toBe('deny');
  });

  it('denies any git command run with the folder as the working directory', () => {
    expect(decisionOf('Bash', { command: 'git status' }, 'D:/work/reference/app/src')).toBe('deny');
  });

  it.each([
    ['Bash', 'cat /d/work/reference/app/package.json'],
    ['Bash', 'ls -la /d/work/reference/app 2>/dev/null'],
    ['Bash', 'grep -rn x /d/work/reference/app/src | head'],
    ['PowerShell', 'Get-Content D:\\work\\reference\\app\\package.json'],
    ['PowerShell', 'Get-ChildItem D:\\work\\reference\\app 2>$null'],
    ['Bash', 'git status'],
    ['PowerShell', 'Set-Content x.txt -Value y'],
  ])('allows reading, or work elsewhere, in %s: %s', (tool, command) => {
    expect(decisionOf(tool, { command })).toBeUndefined();
  });
});

describe('namesFolder', () => {
  it.each([
    ['D:\\work\\reference\\app\\x', true],
    ['/d/work/reference/app', true],
    ['"d:/WORK/reference/app/"', true],
    ['D:/work/reference/app-copy/x', false],
    ['D:/work/reference/apps', false],
  ])('reads %s as %s', (text, expected) => {
    expect(namesFolder(text, FOLDER)).toBe(expected);
  });
});

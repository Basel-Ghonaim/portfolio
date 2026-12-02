import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findConflictMarkers, scanRepository } from './checkConflicts.ts';

const hitsOf = (text: string) =>
  findConflictMarkers(text).map((h) => `${String(h.line)}:${h.marker}`);

describe('findConflictMarkers', () => {
  it('finds a real conflict block', () => {
    const text = '<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> branch\n';
    expect(hitsOf(text)).toEqual(['1:<<<<<<<', '3:=======', '5:>>>>>>>']);
  });

  it('ignores a setext heading underline', () => {
    const text = '# Title\n=======\n\nBody\n';
    expect(hitsOf(text)).toEqual([]);
  });

  it('ignores a marker not at column 0', () => {
    const text = "const x = '<<<<<<< HEAD';\n";
    expect(hitsOf(text)).toEqual([]);
  });

  it('passes a clean file', () => {
    const text = '# Hello\n\nWorld\n';
    expect(hitsOf(text)).toEqual([]);
  });

  it('finds a minimal conflict block', () => {
    const text = '<<<<<<< HEAD\n=======\n>>>>>>> branch\n';
    expect(hitsOf(text)).toEqual(['1:<<<<<<<', '2:=======', '3:>>>>>>>']);
  });

  it('finds multiple conflict blocks', () => {
    const text =
      '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> b1\n\n<<<<<<< HEAD\nc\n=======\nd\n>>>>>>> b2\n';
    expect(hitsOf(text)).toEqual([
      '1:<<<<<<<',
      '3:=======',
      '5:>>>>>>>',
      '7:<<<<<<<',
      '9:=======',
      '11:>>>>>>>',
    ]);
  });

  it('finds a conflict with CRLF line endings', () => {
    const text = '<<<<<<< HEAD\r\nours\r\n=======\r\ntheirs\r\n>>>>>>> branch\r\n';
    expect(hitsOf(text)).toEqual(['1:<<<<<<<', '3:=======', '5:>>>>>>>']);
  });

  it('finds a diff3 conflict with base marker', () => {
    const text = '<<<<<<< HEAD\nours\n||||||| base\nbase\n=======\ntheirs\n>>>>>>> branch\n';
    expect(hitsOf(text)).toEqual(['1:<<<<<<<', '3:|||||||', '5:=======', '7:>>>>>>>']);
  });
});

describe('scanRepository', () => {
  it('finds markers across the whole repository from a subfolder, new files included', () => {
    const root = mkdtempSync(join(tmpdir(), 'check-conflicts-'));
    try {
      const run = (...args: string[]) => execFileSync('git', ['-C', root, ...args]);
      run('init', '--quiet');
      mkdirSync(join(root, 'notes'));
      mkdirSync(join(root, 'apps', 'api'), { recursive: true });
      writeFileSync(join(root, 'notes', 'a.md'), '# A\n\n<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> b\n');
      writeFileSync(join(root, 'apps', 'api', 'clean.ts'), 'export {};\n');
      run('add', 'notes/a.md', 'apps/api/clean.ts');
      // Not staged: a new file in another folder.
      writeFileSync(join(root, 'apps', 'b.ts'), 'a\n<<<<<<< ours\n');

      const hits = scanRepository(join(root, 'apps', 'api'))
        .map((hit) => `${hit.file}:${String(hit.line)}:${hit.marker}`)
        .sort();
      expect(hits).toEqual([
        'apps/b.ts:2:<<<<<<<',
        'notes/a.md:3:<<<<<<<',
        'notes/a.md:5:=======',
        'notes/a.md:7:>>>>>>>',
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

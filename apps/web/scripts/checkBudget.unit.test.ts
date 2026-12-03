import { describe, expect, it } from 'vitest';

import { BUDGET_BYTES, initialFiles, measure } from './checkBudget.ts';
import type { Manifest } from './checkBudget.ts';

const MANIFEST: Manifest = {
  'index.html': {
    file: 'assets/index.js',
    imports: ['_react.js', '_shared.js'],
    dynamicImports: ['src/pages/dashboard/index.ts'],
  },
  '_react.js': { file: 'assets/react.js' },
  '_shared.js': { file: 'assets/shared.js', imports: ['_react.js', '_tiny.js'] },
  '_tiny.js': { file: 'assets/tiny.js' },
  'src/pages/dashboard/index.ts': { file: 'assets/dashboard.js', imports: ['_heavy.js'] },
  '_heavy.js': { file: 'assets/heavy.js' },
};

describe('initialFiles', () => {
  it('counts the entry and its static imports, each once, and never a dynamic import', () => {
    expect(initialFiles(MANIFEST)).toEqual([
      'assets/index.js',
      'assets/react.js',
      'assets/shared.js',
      'assets/tiny.js',
    ]);
  });

  it('says how to fix a manifest without the entry', () => {
    expect(() => initialFiles({})).toThrow('rebuild the web app');
  });
});

describe('measure', () => {
  it('is within the budget at exactly 150 KB', () => {
    expect(BUDGET_BYTES).toBe(150_000);
    expect(measure({ 'a.js': 100_000, 'b.js': 50_000 })).toEqual({ total: 150_000, within: true });
  });

  it('is over the budget one byte past it', () => {
    expect(measure({ 'a.js': 100_000, 'b.js': 50_001 })).toEqual({
      total: 150_001,
      within: false,
    });
  });
});

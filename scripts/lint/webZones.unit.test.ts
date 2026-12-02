import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FIXTURES, importing, problemsOf } from './probe.ts';

// L1–L3 (docs/frontend/architecture.md §1, §2, §8) and L7 (no cycles), on the fixture's web app.

const ZONES = 'boundaries/dependencies';

describe('the web zone rule', () => {
  it.each([
    ['shared → page', 'shared/format/probe.ts', '@pages/site', 'shared → page (index.ts)'],
    ['a sibling feature', 'features/projects/probe.ts', '@features/contact', 'feature → feature'],
    [
      'a sibling feature, by relative path',
      'features/projects/probe.ts',
      '../contact/index.ts',
      'feature → feature (index.ts)',
    ],
    ['the dashboard, from the site', 'pages/site/probe.ts', '@pages/dashboard', 'page → page'],
    [
      'a file past a zone’s index.ts',
      'pages/site/probe.ts',
      '@features/projects/projectCard.ts',
      'page → feature (projectCard.ts)',
    ],
    ['feature → page', 'features/projects/probe.ts', '@pages/site', 'feature → page'],
    ['feature → app', 'features/projects/probe.ts', '@app/main.ts', 'feature → app (main.ts)'],
    [
      'the design-system layer → shared',
      'shared/design-system/probe.ts',
      '@shared/format',
      'design-system → shared (index.ts)',
    ],
    [
      'the design-system layer → a feature',
      'shared/design-system/probe.ts',
      '@features/projects',
      'design-system → feature (index.ts)',
    ],
  ])('refuses %s', async (_case, file, source, verdict) => {
    const problems = await problemsOf(`apps/web/src/${file}`, importing(source));
    expect(problems).toEqual([expect.stringContaining(`${ZONES}: ${verdict}`)]);
    expect(problems[0]).toContain('docs/frontend/architecture.md');
  });

  it.each([
    ['app → a page group', 'app/probe.ts', '@pages/site'],
    ['a page → a feature', 'pages/site/probe.ts', '@features/projects'],
    ['a page → shared', 'pages/site/probe.ts', '@shared/format'],
    ['a feature → shared', 'features/projects/probe.ts', '@shared/format'],
    ['shared → the design-system layer', 'shared/format/probe.ts', '@shared/design-system'],
    ['shared → another shared module', 'shared/cycle/probe.ts', '@shared/format'],
    ['a file of its own zone', 'features/projects/probe.ts', './projectCard.ts'],
  ])('allows %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/web/src/${file}`, importing(source))).toEqual([]);
  });
});

describe('the cycle rule', () => {
  it('refuses an import cycle', async () => {
    const file = 'apps/web/src/shared/cycle/first.ts';
    const problems = await problemsOf(file, readFileSync(resolve(FIXTURES, file), 'utf8'));
    expect(problems).toEqual([expect.stringMatching(/^import-x\/no-cycle: /)]);
  });
});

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

// A file outside the five zones used to be checked by no rule, so it could relay any import
// (review finding H-3).
describe('files outside the zones', () => {
  it.each([
    ['a file in a folder no zone names', 'lib/probe.ts', '@pages/dashboard'],
    ['a file at the root of src', 'probe.ts', '@features/projects/projectCard.ts'],
  ])('refuses %s', async (_case, file, source) => {
    const problems = await problemsOf(`apps/web/src/${file}`, importing(source));
    expect(problems).toContainEqual(expect.stringMatching(/^boundaries\/no-unknown-files: /));
  });

  it.each([
    ['the site, through a relay folder', 'pages/site/probe.ts', '../../lib/helper.ts'],
    [
      'the design-system layer, through a relay folder',
      'shared/design-system/probe.ts',
      '../../lib/index.ts',
    ],
  ])('refuses %s', async (_case, file, source) => {
    const problems = await problemsOf(`apps/web/src/${file}`, importing(source));
    expect(problems).toContainEqual(
      expect.stringMatching(/^boundaries\/no-unknown-dependencies: /),
    );
  });

  it('lets a test, and only a test, import the test support', async () => {
    const setup = '../../test/setup.ts';
    expect(
      await problemsOf('apps/web/src/pages/site/probe.component.test.tsx', importing(setup)),
    ).toEqual([]);
    expect(await problemsOf('apps/web/src/pages/site/probe.ts', importing(setup))).toEqual([
      expect.stringContaining('boundaries/dependencies: page → test-support'),
    ]);
  });
});

// A dynamic import() used to pass the import rules (review finding M-5).
describe('dynamic imports', () => {
  it.each([
    ['the API', 'app/probe.ts', '@portfolio/api', 'never import each other'],
    [
      'another workspace by relative path',
      'app/probe.ts',
      '../../../api/src/app.ts',
      'Never reach into another workspace',
    ],
    ['the shared package’s root', 'app/probe.ts', '@portfolio/shared', 'no root barrel'],
  ])('refuses %s', async (_case, file, source, fix) => {
    const code = `export const probe = import('${source}');\n`;
    expect(await problemsOf(`apps/web/src/${file}`, code)).toContainEqual(
      expect.stringMatching(new RegExp(`^no-restricted-syntax: .*${fix}`)),
    );
  });
});

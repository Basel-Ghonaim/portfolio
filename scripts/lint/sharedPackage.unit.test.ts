import { describe, expect, it } from 'vitest';

import { importing, problemsOf } from './probe.ts';

// L8 (docs/architecture/shared-package.md §3, rule 3) on the fixture's shared package, and L9 (rule 4,
// and the apps never import each other) on the fixture's apps.

const BOUNDARIES = 'boundaries/dependencies';
const RESTRICTED = 'no-restricted-imports';

describe('the shared package rule', () => {
  it.each([
    [
      'core → a capability',
      'core/probe.ts',
      '../projects/index.ts',
      'core → capability (index.ts)',
    ],
    [
      'a file past another capability’s index.ts',
      'contact/probe.ts',
      '../projects/requests.ts',
      'capability → capability (requests.ts)',
    ],
    ['a Node module, in core', 'core/probe.ts', 'node:fs', 'core → node:fs'],
    ['a package other than zod, in core', 'core/probe.ts', 'react', 'core → react'],
    [
      'the package by its own name',
      'projects/probe.ts',
      '@portfolio/shared/core',
      'capability → @portfolio/shared/core',
    ],
  ])('refuses %s', async (_case, file, source, verdict) => {
    const problems = await problemsOf(`packages/shared/src/${file}`, importing(source));
    expect(problems).toEqual([expect.stringContaining(`${BOUNDARIES}: ${verdict}`)]);
    expect(problems[0]).toContain('docs/architecture/shared-package.md');
  });

  it.each([
    ['zod, in core', 'core/probe.ts', 'zod'],
    ['core, from a capability', 'projects/probe.ts', '../core/index.ts'],
    ['another capability’s index.ts', 'contact/probe.ts', '../projects/index.ts'],
    ['a file of its own folder', 'core/probe.ts', './languages.ts'],
    ['a package, in a test', 'core/probe.unit.test.ts', 'node:fs'],
  ])('allows %s', async (_case, file, source) => {
    expect(await problemsOf(`packages/shared/src/${file}`, importing(source))).toEqual([]);
  });
});

describe('the apps’ import rule', () => {
  it.each([
    ['the root barrel', 'web/src/app/probe.ts', '@portfolio/shared', 'no root barrel'],
    [
      'a deep path',
      'api/src/probe.ts',
      '@portfolio/shared/core/languages',
      'never a file inside it',
    ],
    [
      'the shared package by relative path',
      'api/src/probe.ts',
      '../../../packages/shared/src/core/index.ts',
      'Never reach into another workspace',
    ],
    ['the API, from the web', 'web/src/app/probe.ts', '@portfolio/api', 'never import each other'],
    ['the web, from the API', 'api/src/probe.ts', '@portfolio/web', 'never import each other'],
    [
      'the other app by relative path',
      'api/src/probe.ts',
      '../../web/src/app/main.ts',
      'Never reach into another workspace',
    ],
  ])('refuses %s', async (_case, file, source, fix) => {
    expect(await problemsOf(`apps/${file}`, importing(source))).toContainEqual(
      expect.stringMatching(new RegExp(`^${RESTRICTED}: .*${fix}`)),
    );
  });

  it.each([
    ['a capability subpath, in the web', 'web/src/app/probe.ts'],
    ['a capability subpath, in the API', 'api/src/probe.ts'],
  ])('allows %s', async (_case, file) => {
    expect(await problemsOf(`apps/${file}`, importing('@portfolio/shared/core'))).toEqual([]);
  });
});

// A file directly under src/ is neither core nor a capability, and used to be checked by no rule
// (review finding H-3).
describe('files outside the shared package’s folders', () => {
  it('refuses a file directly under src/', async () => {
    const problems = await problemsOf('packages/shared/src/probe.ts', importing('node:fs'));
    expect(problems).toContainEqual(expect.stringMatching(/^boundaries\/no-unknown-files: /));
  });
});

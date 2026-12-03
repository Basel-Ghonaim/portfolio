import { describe, expect, it } from 'vitest';

import { importing, problemsOf } from './probe.ts';

// L4–L6 (docs/backend/conventions.md §1–3, docs/development/engineering-principles.md §4), on the
// fixture's API.

const BOUNDARIES = 'boundaries/dependencies';
const RESTRICTED = '@typescript-eslint/no-restricted-imports';
const MODULE = 'modules/projects';

describe('the module rule', () => {
  it.each([
    [
      'a file past another module’s index.ts',
      `${MODULE}/probeController.ts`,
      '../contact/contactService.ts',
      'module → module (contactService.ts)',
    ],
    [
      'shared/ → a module',
      'shared/http/probe.ts',
      '../../modules/projects/index.ts',
      'platform → module',
    ],
    ['db → a module', 'db/probe.ts', '../modules/projects/index.ts', 'infrastructure → module'],
    [
      'a file past config’s index.ts',
      `${MODULE}/probeController.ts`,
      '../../config/env.ts',
      'module → infrastructure (env.ts)',
    ],
    [
      'the root, from a module',
      `${MODULE}/probeController.ts`,
      '../../app.ts',
      'module → root (app.ts)',
    ],
    ['the root, from shared/', 'shared/http/probe.ts', '../../app.ts', 'platform → root (app.ts)'],
  ])('refuses %s', async (_case, file, source, verdict) => {
    const problems = await problemsOf(`apps/api/src/${file}`, importing(source));
    expect(problems).toEqual([expect.stringContaining(`${BOUNDARIES}: ${verdict}`)]);
    expect(problems[0]).toContain('docs/backend/conventions.md');
  });

  it.each([
    ['another module’s index.ts', `${MODULE}/probeController.ts`, '../contact/index.ts'],
    ['a module, from the root', 'probe.ts', './modules/projects/index.ts'],
    ['db’s index.ts, from a module', `${MODULE}/probeController.ts`, '../../db/index.ts'],
    ['the root, from a test', `${MODULE}/probe.unit.test.ts`, '../../app.ts'],
  ])('allows %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/api/src/${file}`, importing(source))).toEqual([]);
  });
});

describe('the layer rule', () => {
  it.each([
    ['routes → a service', 'otherRoutes.ts', './projectsService.ts', 'routes', 'controller'],
    ['routes → a repository', 'otherRoutes.ts', './projectsRepository.ts', 'routes', 'controller'],
    [
      'a controller → a repository',
      'otherController.ts',
      './projectsRepository.ts',
      'controller',
      'service',
    ],
    ['a controller → routes', 'otherController.ts', './projectsRoutes.ts', 'controller', 'service'],
    [
      'a service → a controller',
      'otherService.ts',
      './projectsController.ts',
      'service',
      'repository',
    ],
    ['a repository → a service', 'otherRepository.ts', './projectsService.ts', 'repository', ''],
  ])('refuses %s', async (_case, file, source, layer, below) => {
    const problems = await problemsOf(`apps/api/src/${MODULE}/${file}`, importing(source));
    const allowed = below === '' ? 'no other layer' : `the ${below} layer below it`;
    expect(problems).toEqual([
      expect.stringContaining(`${BOUNDARIES}: A ${layer} file imports only ${allowed}`),
    ]);
    expect(problems[0]).toContain('docs/backend/conventions.md §2');
  });

  it.each([
    ['routes → a controller', 'otherRoutes.ts', './projectsController.ts'],
    ['a controller → a service', 'otherController.ts', './projectsService.ts'],
    ['a service → a repository', 'otherService.ts', './projectsRepository.ts'],
    ['a service → its rules', 'otherService.ts', './projectsRules.ts'],
    ['a repository → its rules', 'otherRepository.ts', './projectsRules.ts'],
  ])('allows %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/api/src/${MODULE}/${file}`, importing(source))).toEqual([]);
  });
});

describe('the Prisma and Express rule', () => {
  it.each([
    ['Prisma, in a service', `${MODULE}/otherService.ts`, '@prisma/client'],
    ['pg, in a controller', `${MODULE}/otherController.ts`, 'pg'],
    ['Prisma, in shared/', 'shared/http/probe.ts', '@prisma/adapter-pg'],
    ['the generated client, in the root', 'probe.ts', './generated/prisma/client.ts'],
    ['Express, in a service', `${MODULE}/otherService.ts`, 'express'],
    ['Express, in a repository', `${MODULE}/otherRepository.ts`, 'express'],
  ])('refuses %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/api/src/${file}`, importing(source))).toEqual([
      expect.stringMatching(new RegExp(`^${RESTRICTED}: .*(Call a repository|Keep HTTP)`)),
    ]);
  });

  it('refuses db/prisma.ts outside db', async () => {
    const problems = await problemsOf(
      `apps/api/src/${MODULE}/probe.ts`,
      importing('../../db/prisma.ts'),
    );
    expect(problems).toContainEqual(
      expect.stringMatching(new RegExp(`^${RESTRICTED}: .*Call a repository`)),
    );
  });

  it.each([
    ['Prisma, in a repository', `${MODULE}/otherRepository.ts`, '@prisma/client'],
    ['Prisma, in db', 'db/probe.ts', '@prisma/client'],
    ['Express, in a controller', `${MODULE}/otherController.ts`, 'express'],
  ])('allows %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/api/src/${file}`, importing(source))).toEqual([]);
  });
});

// A module file with no layer used to be checked by no layer policy, so it could relay a layer skip,
// and the pure rule files could import anything (review finding M-4).
describe('module files with no layer', () => {
  it('refuses a module file named for no layer', async () => {
    const problems = await problemsOf(
      `apps/api/src/${MODULE}/projectsHelpers.ts`,
      importing('./projectsRepository.ts'),
    );
    expect(problems).toContainEqual(
      expect.stringMatching(/^no-restricted-syntax: .*Name each module file for its layer/),
    );
  });

  it.each([
    ['a repository', 'otherRules.ts', './projectsRepository.ts'],
    ['a service', 'otherTypes.ts', './projectsService.ts'],
    ['Express', 'otherRules.ts', 'express'],
    ['zod', 'otherRules.ts', 'zod'],
    ['another module', 'otherRules.ts', '../contact/index.ts'],
  ])('refuses a rule or type file importing %s', async (_case, file, source) => {
    const problems = await problemsOf(`apps/api/src/${MODULE}/${file}`, importing(source));
    expect(problems).toContainEqual(
      expect.stringMatching(/^boundaries\/dependencies: A rule or type file imports only/),
    );
  });

  it.each([
    ['its module’s types', 'otherRules.ts', './projectsTypes.ts'],
    ['its module’s rules', 'otherTypes.ts', './projectsRules.ts'],
    ['the shared package', 'otherRules.ts', '@portfolio/shared/core'],
  ])('allows a rule or type file importing %s', async (_case, file, source) => {
    expect(await problemsOf(`apps/api/src/${MODULE}/${file}`, importing(source))).toEqual([]);
  });
});

// A dynamic import() used to pass the Prisma and Express rule (review finding M-5).
describe('dynamic imports in the API', () => {
  it.each([
    ['Prisma, in a service', `${MODULE}/otherService.ts`, '@prisma/client', 'Call a repository'],
    ['Express, in a service', `${MODULE}/otherService.ts`, 'express', 'Keep HTTP'],
    [
      'the generated client, in a controller',
      `${MODULE}/otherController.ts`,
      '../../generated/prisma/client.ts',
      'Call a repository',
    ],
    ['the web, in the API', 'probe.ts', '@portfolio/web', 'never import each other'],
  ])('refuses %s', async (_case, file, source, fix) => {
    const code = `export const probe = import('${source}');\n`;
    expect(await problemsOf(`apps/api/src/${file}`, code)).toContainEqual(
      expect.stringMatching(new RegExp(`^no-restricted-syntax: .*${fix}`)),
    );
  });

  it('allows Prisma in a repository, dynamically', async () => {
    const code = "export const probe = import('@prisma/client');\n";
    expect(await problemsOf(`apps/api/src/${MODULE}/otherRepository.ts`, code)).toEqual([]);
  });
});

import { readdirSync } from 'node:fs';
import { join, matchesGlob, posix } from 'node:path';

import { describe, expect, it } from 'vitest';

// Every test file runs in a lane (docs/development/testing.md §2). A test that no Vitest project
// includes would never run, and its lane would stay green. This reads the lanes from the real Vitest
// configurations, so a new folder or suffix fails here until a lane includes it.

const ROOT = join(import.meta.dirname, '..');
// Where tests may live, and what is never a source.
const TEST_ROOTS = ['apps', 'packages', 'scripts', '.claude'];
const NOT_WALKED = new Set(['node_modules', 'dist', 'coverage', 'generated', 'fixtures']);
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

type Lane = { name: string; include: string[]; exclude: string[] };
type TestConfig = {
  include?: string[];
  exclude?: string[];
  name?: string;
  projects?: { test?: TestConfig }[];
};

/** The lanes one Vitest configuration defines, with its patterns made relative to the root. */
function lanesOf(folder: string, test: TestConfig | undefined): Lane[] {
  const prefix = (pattern: string) => (folder === '' ? pattern : posix.join(folder, pattern));
  const lane = (config: TestConfig, name: string): Lane => ({
    name: `${folder || 'root'}:${config.name ?? name}`,
    include: (config.include ?? []).map(prefix),
    exclude: [...(test?.exclude ?? []), ...(config.exclude ?? [])].map(prefix),
  });
  if (test === undefined) return [];
  if (test.projects === undefined) return [lane(test, 'default')];
  return test.projects.flatMap((project) =>
    project.test === undefined ? [] : [lane(project.test, 'project')],
  );
}

/** The test files among `files` that no lane includes. */
export function testsWithNoLane(files: string[], lanes: Lane[]): string[] {
  return files.filter(
    (file) =>
      TEST_FILE.test(file) &&
      !lanes.some(
        (lane) =>
          lane.include.some((pattern) => matchesGlob(file, pattern)) &&
          !lane.exclude.some((pattern) => matchesGlob(file, pattern)),
      ),
  );
}

/** The repository's files under the test roots, by root-relative path with `/`. */
function walk(folder: string): string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    if (NOT_WALKED.has(entry.name)) return [];
    const path = posix.join(folder, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** The lanes of every Vitest configuration in the repository. */
async function repositoryLanes(): Promise<Lane[]> {
  const configs: [folder: string, file: string][] = [
    ['', 'vitest.config.ts'],
    ['packages/shared', 'packages/shared/vitest.config.ts'],
    ['apps/api', 'apps/api/vitest.config.ts'],
    ['apps/web', 'apps/web/vite.config.ts'],
  ];
  const lanes = await Promise.all(
    configs.map(async ([folder, file]) => {
      const config = (await import(join(ROOT, file))) as { default: { test?: TestConfig } };
      return lanesOf(folder, config.default.test);
    }),
  );
  return lanes.flat();
}

describe('the test lanes', () => {
  it('include every test file in the repository', async () => {
    const files = TEST_ROOTS.flatMap((root) => walk(root));
    expect(testsWithNoLane(files, await repositoryLanes())).toEqual([]);
  });

  // The web's unit lane used to include only its scripts/, so a unit test in its src/ (the catalogue
  // parity test, the token contrast test) would never have run (review finding H-5).
  it.each([
    'apps/web/src/shared/i18n/catalogues.unit.test.ts',
    'apps/web/scripts/checkBudget.unit.test.ts',
    'apps/web/src/pages/site/x.component.test.tsx',
    'apps/api/src/modules/projects/projectsRules.unit.test.ts',
    'apps/api/src/app.api.test.ts',
    'packages/shared/src/core/languages.unit.test.ts',
    'scripts/checkLinks.unit.test.ts',
    '.claude/hooks/rules/stageByPath.unit.test.ts',
  ])('runs %s in a lane', async (file) => {
    expect(testsWithNoLane([file], await repositoryLanes())).toEqual([]);
  });

  it.each([
    'apps/web/src/x.test.ts',
    'apps/api/src/x.unit.spec.ts',
    'scripts/lint/x.test.tsx',
    'packages/shared/test/x.unit.test.ts',
  ])('reports %s, which no lane runs', async (file) => {
    expect(testsWithNoLane([file], await repositoryLanes())).toEqual([file]);
  });
});

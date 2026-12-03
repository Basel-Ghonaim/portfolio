import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import {
  createTypeScriptImportResolver,
  defaultConditionNames,
} from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// The repository's lint rules. Each builder below takes the repository's root, so the rule tests in
// scripts/lint/ apply the same rules to a fixture tree that mirrors the workspaces. Every message
// says what failed, how to fix it, and the rule's document (docs/development/harness.md §6).

// The workspaces read @portfolio/shared from its source, as development and the typecheck do.
const CONDITION_NAMES = ['@portfolio/source', ...defaultConditionNames];

/** Resolves imports through a workspace's tsconfig: its aliases, and the shared package's exports. */
const typescriptResolver = (project) => ({
  typescript: { project, conditionNames: CONDITION_NAMES },
});

/** The web zones a zone may import, each only through its index.ts. */
const zoneEntries = (types) => [{ element: { type: types, fileInternalPath: 'index.ts' } }];

/**
 * L1–L3: the web's zones (docs/frontend/architecture.md §1, §2, §8). Imports go one way (app →
 * pages → features → shared), never to a sibling (so the site never imports the dashboard), and only
 * through an index.ts. No policy lets the design-system layer import any other zone.
 */
export function webZones(root) {
  return [
    {
      files: ['apps/web/src/**/*.{ts,tsx}'],
      plugins: { boundaries },
      settings: {
        'import/resolver': typescriptResolver(`${root}/apps/web/tsconfig.app.json`),
        'boundaries/root-path': root,
        // Re-exports and lazy imports count too, so a barrel cannot route around the rule.
        'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
        'boundaries/elements': [
          { type: 'app', pattern: 'apps/web/src/app' },
          { type: 'page', pattern: 'apps/web/src/pages/*', capture: ['group'] },
          { type: 'feature', pattern: 'apps/web/src/features/*', capture: ['capability'] },
          // Before shared, whose pattern also matches it: the first matching element wins.
          { type: 'design-system', pattern: 'apps/web/src/shared/design-system' },
          { type: 'shared', pattern: 'apps/web/src/shared/*', capture: ['module'] },
        ],
      },
      rules: {
        'boundaries/dependencies': [
          'error',
          {
            default: 'disallow',
            message:
              '{{ from.type }} → {{ to.type }} ({{ to.internalPath }}) is not allowed. Import one way only (app → pages → features → shared), never a sibling, and only through the zone’s index.ts with its alias; the design-system layer imports nothing outside itself (docs/frontend/architecture.md §1, §2, §8).',
            policies: [
              {
                from: { element: { type: 'app' } },
                allow: { to: zoneEntries(['page', 'feature', 'shared', 'design-system']) },
              },
              {
                from: { element: { type: 'page' } },
                allow: { to: zoneEntries(['feature', 'shared', 'design-system']) },
              },
              {
                from: { element: { type: ['feature', 'shared'] } },
                allow: { to: zoneEntries(['shared', 'design-system']) },
              },
            ],
          },
        ],
      },
    },
  ];
}

// The API's layers, by file name (docs/backend/conventions.md §2).
const LAYER_FILES = [
  { category: 'routes', pattern: 'apps/api/src/modules/*/**/*Routes.ts' },
  { category: 'controller', pattern: 'apps/api/src/modules/*/**/*Controller.ts' },
  { category: 'service', pattern: 'apps/api/src/modules/*/**/*Service.ts' },
  { category: 'service', pattern: 'apps/api/src/modules/*/service/**/*.ts' },
  { category: 'repository', pattern: 'apps/api/src/modules/*/**/*Repository.ts' },
];
const LAYERS = ['routes', 'controller', 'service', 'repository'];

/** The API's dependency policies. The last matching policy decides. */
function apiDependencies({ guardRoot }) {
  return {
    default: 'allow',
    // A module's own files are checked too, for the layer rule (L5).
    checkInternals: true,
    message:
      '{{ from.type }} → {{ to.type }} ({{ to.internalPath }}) is not allowed. A module reaches another only through its index.ts, shared/, db and config import no module, db and config are entered through their index.ts, and only the root imports app.ts or server.ts (docs/backend/conventions.md §1, §3).',
    policies: [
      // L4: no one reaches a module, except as allowed next.
      { disallow: { to: { element: { type: 'module' } } } },
      {
        from: { element: { type: ['module', 'root'] } },
        allow: { to: { element: { type: 'module', fileInternalPath: 'index.ts' } } },
      },
      // An element's own files may import each other, unless the layer rule below says otherwise.
      { allow: { dependency: { relationship: { to: 'internal' } } } },
      {
        from: { element: { type: ['module', 'platform'] } },
        disallow: { to: { element: { type: 'infrastructure', fileInternalPath: '!index.ts' } } },
      },
      ...(guardRoot
        ? [
            {
              from: { element: { type: ['module', 'platform', 'infrastructure', 'generated'] } },
              disallow: { to: { element: { type: 'root' } } },
            },
          ]
        : []),
      // L5: inside a module, each layer imports only the one below it (routes → controller →
      // service → repository), plus its module's pure rule files and types.
      ...LAYERS.map((layer, index) => ({
        from: { file: { categories: layer } },
        disallow: {
          to: {
            file: {
              categories: LAYERS.filter((_, other) => other !== index + 1 && other !== index),
            },
          },
        },
        message: `A ${layer} file imports only ${
          index + 1 < LAYERS.length ? `the ${LAYERS[index + 1]} layer below it` : 'no other layer'
        }, plus its module’s pure rule files and types. Move the call into the right layer (docs/backend/conventions.md §2).`,
      })),
    ],
  };
}

// L6: only repositories and src/db reach Prisma and pg (docs/development/engineering-principles.md
// §4), and services and repositories never import Express (docs/backend/conventions.md §2).
const PRISMA_PATTERN = {
  group: ['@prisma/*', 'pg', '**/generated/**', '**/db/prisma', '**/db/prisma.ts'],
  message:
    'Only repositories and src/db import Prisma, pg, or the generated client. Call a repository instead (docs/development/engineering-principles.md §4).',
};
const EXPRESS_PATTERN = {
  group: ['express'],
  message:
    'A service or a repository never imports Express. Keep HTTP in the routes and controllers (docs/backend/conventions.md §2).',
};
// One block of a rule replaces another's options for the files both match, so each block lists
// every pattern its files are held to.
const restrictImports = (patterns) => ['error', { patterns }];

/** L4–L6: the API's modules, layers, and its Prisma and Express imports. */
export function apiLayers(root) {
  return [
    {
      files: ['apps/api/src/**/*.ts'],
      plugins: { boundaries },
      settings: {
        'import/resolver': typescriptResolver(`${root}/apps/api/tsconfig.json`),
        'boundaries/root-path': root,
        'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
        'boundaries/elements': [
          { type: 'module', pattern: 'apps/api/src/modules/*', capture: ['module'] },
          { type: 'platform', pattern: 'apps/api/src/shared/*' },
          { type: 'infrastructure', pattern: 'apps/api/src/{db,config}' },
          { type: 'generated', pattern: 'apps/api/src/generated' },
          // Last, so it takes only what no element above did: app.ts, server.ts, and their tests.
          { type: 'root', pattern: 'apps/api/src' },
        ],
        'boundaries/files': LAYER_FILES,
      },
      rules: {
        'boundaries/dependencies': ['error', apiDependencies({ guardRoot: true })],
        '@typescript-eslint/no-restricted-imports': restrictImports([PRISMA_PATTERN]),
      },
    },
    {
      // Tests may compose the application they test: the root is open to them.
      files: ['apps/api/src/**/*.test.ts'],
      rules: { 'boundaries/dependencies': ['error', apiDependencies({ guardRoot: false })] },
    },
    {
      files: ['apps/api/src/modules/*/**/*Service.ts', 'apps/api/src/modules/*/service/**/*.ts'],
      rules: {
        '@typescript-eslint/no-restricted-imports': restrictImports([
          PRISMA_PATTERN,
          EXPRESS_PATTERN,
        ]),
      },
    },
    {
      files: ['apps/api/src/modules/*/**/*Repository.ts'],
      rules: { '@typescript-eslint/no-restricted-imports': restrictImports([EXPRESS_PATTERN]) },
    },
    {
      files: ['apps/api/src/db/**/*.ts'],
      rules: { '@typescript-eslint/no-restricted-imports': 'off' },
    },
  ];
}

/** The shared package's dependency policies. The last matching policy decides. */
function sharedDependencies({ guardPackages }) {
  return {
    default: 'allow',
    // Packages, its own name included, are checked only when every origin is.
    checkAllOrigins: true,
    message:
      '{{ from.type }} → {{ to.type }} ({{ to.internalPath }}) is not allowed. Core imports no capability, and a capability imports core and other capabilities only through their index.ts (docs/architecture/shared-package.md §3, rule 3).',
    policies: [
      { disallow: { to: { element: { type: ['core', 'capability'] } } } },
      {
        from: { element: { type: 'capability' } },
        allow: { to: { element: { type: ['core', 'capability'], fileInternalPath: 'index.ts' } } },
      },
      // Core imports no package but zod: no Node module either, since the web runs it too.
      ...(guardPackages
        ? [
            {
              from: { element: { type: 'core' } },
              disallow: { to: { module: { origin: ['external', 'core'] } } },
              message:
                'core → {{ dependency.source }} is not allowed. Core imports nothing but zod; move the code to a capability, or into the app that needs it (docs/architecture/shared-package.md §3, rule 3).',
            },
            { from: { element: { type: 'core' } }, allow: { to: { module: { source: 'zod' } } } },
          ]
        : []),
      // The package never imports itself by name, which would reach past the rule (and its dist).
      {
        disallow: { to: { module: { source: '@portfolio/shared' } } },
        message:
          '{{ from.type }} → {{ dependency.source }} is not allowed. Inside the package, import its files by relative path, through their index.ts (docs/architecture/shared-package.md §3, rule 3).',
      },
    ],
  };
}

/** L8: the shared package's folders. */
export function sharedPackage(root) {
  return [
    {
      files: ['packages/shared/src/**/*.ts'],
      plugins: { boundaries },
      settings: {
        'import/resolver': typescriptResolver(`${root}/packages/shared/tsconfig.json`),
        'boundaries/root-path': root,
        'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
        // Its own name is a package wherever it resolves, so the rule below matches it by name.
        'boundaries/flag-as-external': {
          customSourcePatterns: ['@portfolio/shared', '@portfolio/shared/**'],
        },
        'boundaries/elements': [
          { type: 'core', pattern: 'packages/shared/src/core' },
          { type: 'capability', pattern: 'packages/shared/src/*', capture: ['capability'] },
        ],
      },
      rules: { 'boundaries/dependencies': ['error', sharedDependencies({ guardPackages: true })] },
    },
    {
      // Tests import their runner: core's tests may import packages.
      files: ['packages/shared/src/**/*.test.ts'],
      rules: { 'boundaries/dependencies': ['error', sharedDependencies({ guardPackages: false })] },
    },
  ];
}

// L9: the apps import the shared package by capability subpath only, and never each other
// (docs/architecture/shared-package.md §3, rule 4; docs/development/engineering-principles.md §3).
const SHARED_SUBPATHS = {
  paths: [
    {
      name: '@portfolio/shared',
      message:
        'The shared package has no root barrel. Import a capability by its subpath, such as @portfolio/shared/core (docs/architecture/shared-package.md §3, rule 4).',
    },
  ],
  patterns: [
    {
      group: ['@portfolio/shared/*/**'],
      message:
        'Import the shared package by capability subpath only, such as @portfolio/shared/core, never a file inside it (docs/architecture/shared-package.md §3, rule 4).',
    },
    {
      regex: String.raw`^(\.\./)+(packages|apps)(/|$)|^(\.\./)+(web|api)/src(/|$)`,
      message:
        'Never reach into another workspace by relative path. Import @portfolio/shared/<capability>; the apps never import each other (docs/development/engineering-principles.md §3).',
    },
  ],
};
const otherApp = (name) => ({
  name,
  message:
    'The apps never import each other. Move what both need into @portfolio/shared (docs/development/engineering-principles.md §3).',
});

/** L9: what the apps import from the other workspaces. */
export function appImports() {
  return [
    {
      files: ['apps/web/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          { ...SHARED_SUBPATHS, paths: [...SHARED_SUBPATHS.paths, otherApp('@portfolio/api')] },
        ],
      },
    },
    {
      files: ['apps/api/**/*.ts'],
      rules: {
        'no-restricted-imports': [
          'error',
          { ...SHARED_SUBPATHS, paths: [...SHARED_SUBPATHS.paths, otherApp('@portfolio/web')] },
        ],
      },
    },
  ];
}

/** L7: no import cycle in any workspace's source (docs/backend/conventions.md §3). */
export function noCycles(root) {
  return [
    {
      files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.ts'],
      plugins: { 'import-x': importX },
      settings: {
        // TypeScript's extensions and parser, so the rule follows imports between .ts files.
        ...importX.flatConfigs.typescript.settings,
        'import-x/resolver': undefined,
        'import-x/resolver-next': [
          createTypeScriptImportResolver({
            project: [
              `${root}/apps/web/tsconfig.app.json`,
              `${root}/apps/api/tsconfig.json`,
              `${root}/packages/shared/tsconfig.json`,
            ],
            conditionNames: CONDITION_NAMES,
            noWarnOnMultipleProjects: true,
          }),
        ],
      },
      rules: { 'import-x/no-cycle': 'error' },
    },
  ];
}

/** L1–L9, for the repository at `root`. */
export function architectureRules(root) {
  return [
    ...webZones(root),
    ...apiLayers(root),
    ...sharedPackage(root),
    ...appImports(),
    ...noCycles(root),
  ];
}

export default defineConfig([
  globalIgnores([
    '**/dist/',
    '**/coverage/',
    'apps/api/src/generated/',
    'scripts/lint/fixtures/',
    'playwright-report/',
    'test-results/',
    '.lighthouseci/',
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // L11: types are PascalCase (docs/development/engineering-principles.md §9).
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
      ],
    },
  },
  {
    // Plain JS config files sit outside every tsconfig, so they get syntax-only linting.
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  ...architectureRules(import.meta.dirname),
]);

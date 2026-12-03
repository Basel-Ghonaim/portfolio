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

// Every source a workspace may hold, so no file escapes the rules by its extension.
const SOURCES = '{ts,tsx,mts,cts,js,jsx,mjs,cjs}';

// A file in no element, and an import of one, are errors: a folder outside the zones would
// otherwise relay any import past the rules.
const NO_UNKNOWN = {
  'boundaries/no-unknown-files': 'error',
  'boundaries/no-unknown-dependencies': 'error',
};

/**
 * L1–L3: the web's zones (docs/frontend/architecture.md §1, §2, §8). Imports go one way (app →
 * pages → features → shared), never to a sibling (so the site never imports the dashboard), and only
 * through an index.ts. No policy lets the design-system layer import any other zone. Every file
 * belongs to a zone, or to the tests' support in src/test/, which only tests import.
 */
export function webZones(root) {
  return [
    {
      files: [`apps/web/src/**/*.${SOURCES}`],
      plugins: { boundaries },
      settings: {
        'import/resolver': typescriptResolver(`${root}/apps/web/tsconfig.app.json`),
        'boundaries/root-path': root,
        // Re-exports and lazy imports count too, so a barrel cannot route around the rule.
        'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
        // The shared package resolves to its source, outside every zone; it is a package.
        'boundaries/flag-as-external': {
          customSourcePatterns: ['@portfolio/shared', '@portfolio/shared/**'],
        },
        'boundaries/elements': [
          { type: 'app', pattern: 'apps/web/src/app' },
          { type: 'page', pattern: 'apps/web/src/pages/*', capture: ['group'] },
          { type: 'feature', pattern: 'apps/web/src/features/*', capture: ['capability'] },
          // Before shared, whose pattern also matches it: the first matching element wins.
          { type: 'design-system', pattern: 'apps/web/src/shared/design-system' },
          { type: 'shared', pattern: 'apps/web/src/shared/*', capture: ['module'] },
          { type: 'test-support', pattern: 'apps/web/src/test' },
        ],
        'boundaries/files': [{ category: 'test', pattern: 'apps/web/src/**/*.test.{ts,tsx}' }],
      },
      rules: {
        ...NO_UNKNOWN,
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
              {
                from: { file: { categories: 'test' } },
                allow: { to: { element: { type: 'test-support' } } },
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
  // A module's pure rule files and its types, which every layer may import.
  { category: 'rules', pattern: 'apps/api/src/modules/*/**/*Rules.ts' },
  { category: 'types', pattern: 'apps/api/src/modules/*/**/*Types.ts' },
];
const LAYERS = ['routes', 'controller', 'service', 'repository'];
const PURE = ['rules', 'types'];
// Every other file a module may hold. Any file not named for one of these is an error.
const MODULE_FILES_NAMED = [
  'apps/api/src/modules/*/index.ts',
  ...LAYER_FILES.map(({ pattern }) => pattern),
  'apps/api/src/modules/**/*.test.ts',
];

/** The API's dependency policies. The last matching policy decides. */
function apiDependencies({ guardRoot }) {
  return {
    default: 'allow',
    // A module's own files are checked too, for the layer rule (L5), and packages too, for the rule
    // and type files (M-4).
    checkInternals: true,
    checkAllOrigins: true,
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
      // M-4: a rule or type file stays pure. It imports its own module's rule and type files and
      // the shared package, and nothing else: no layer, no other module, and no other package.
      {
        from: { file: { categories: PURE } },
        disallow: {
          to: { element: { type: ['module', 'platform', 'infrastructure', 'generated', 'root'] } },
        },
        message: PURE_MESSAGE,
      },
      {
        from: { file: { categories: PURE } },
        disallow: { to: { module: { origin: ['external', 'core'] } } },
        message: PURE_MESSAGE,
      },
      {
        from: { file: { categories: PURE } },
        allow: {
          to: { file: { categories: PURE } },
          dependency: { relationship: { to: 'internal' } },
        },
      },
      {
        from: { file: { categories: PURE } },
        allow: { to: { module: { source: ['@portfolio/shared', '@portfolio/shared/**'] } } },
      },
    ],
  };
}

const PURE_MESSAGE =
  'A rule or type file imports only its module’s other rule and type files, and @portfolio/shared. Keep it pure: move the call into a service (docs/backend/conventions.md §2).';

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
        // The shared package is a package wherever it resolves, so the rule and type files' policy
        // matches it by name.
        'boundaries/flag-as-external': {
          customSourcePatterns: ['@portfolio/shared', '@portfolio/shared/**'],
        },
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
      files: [`packages/shared/src/**/*.${SOURCES}`],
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
      rules: {
        ...NO_UNKNOWN,
        'boundaries/dependencies': ['error', sharedDependencies({ guardPackages: true })],
      },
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

// M-5: the restricted-import rules read import declarations only, so a dynamic import() of the same
// targets is refused by its syntax. A selector's regex cannot hold a slash: `[^\w.]` and `.` stand
// for one.
const dynamicImport = (pattern, message) => ({
  selector: `ImportExpression[source.value=${pattern}]`,
  message,
});
const DYNAMIC_SHARED = [
  dynamicImport(String.raw`/^@portfolio.shared$/`, SHARED_SUBPATHS.paths[0].message),
  dynamicImport(
    String.raw`/^@portfolio.shared.[\w-]+[^\w-]./`,
    SHARED_SUBPATHS.patterns[0].message,
  ),
  dynamicImport(
    String.raw`/^(\.\.[^\w.])+(packages|apps)([^\w]|$)|^(\.\.[^\w.])+(web|api)[^\w.]src([^\w]|$)/`,
    SHARED_SUBPATHS.patterns[1].message,
  ),
];
const DYNAMIC_WEB = dynamicImport(String.raw`/^@portfolio.web$/`, otherApp('').message);
const DYNAMIC_API = dynamicImport(String.raw`/^@portfolio.api$/`, otherApp('').message);
const DYNAMIC_PRISMA = dynamicImport(
  String.raw`/^@prisma.|^pg$|generated.prisma|(^|[^\w])db.prisma(\.ts)?$/`,
  PRISMA_PATTERN.message,
);
const DYNAMIC_EXPRESS = dynamicImport(String.raw`/^express$/`, EXPRESS_PATTERN.message);
// M-4: a module file named for no layer, and for neither rules nor types, escapes the layer rule.
const UNNAMED_MODULE_FILE = {
  selector: 'Program',
  message:
    'Name each module file for its layer (<module>Routes.ts, <module>Controller.ts, <module>Service.ts or a service/ folder, <module>Repository.ts) or as pure <module>Rules.ts or <module>Types.ts, so the layer rule can check it (docs/backend/conventions.md §2).',
};
const restrictSyntax = (selectors) => ['error', ...selectors];

/** M-4 and M-5: dynamic imports, by the same rules as L6 and L9, and module files named for no layer. */
export function importExpressions() {
  const api = [...DYNAMIC_SHARED, DYNAMIC_WEB];
  return [
    {
      files: [`apps/web/**/*.${SOURCES}`],
      rules: { 'no-restricted-syntax': restrictSyntax([...DYNAMIC_SHARED, DYNAMIC_API]) },
    },
    {
      files: [`apps/api/**/*.${SOURCES}`],
      rules: { 'no-restricted-syntax': restrictSyntax(api) },
    },
    {
      files: [`apps/api/src/**/*.${SOURCES}`],
      rules: { 'no-restricted-syntax': restrictSyntax([...api, DYNAMIC_PRISMA]) },
    },
    {
      files: ['apps/api/src/modules/*/**/*Service.ts', 'apps/api/src/modules/*/service/**/*.ts'],
      rules: {
        'no-restricted-syntax': restrictSyntax([...api, DYNAMIC_PRISMA, DYNAMIC_EXPRESS]),
      },
    },
    {
      files: ['apps/api/src/modules/*/**/*Repository.ts'],
      rules: { 'no-restricted-syntax': restrictSyntax([...api, DYNAMIC_EXPRESS]) },
    },
    {
      files: [`apps/api/src/db/**/*.${SOURCES}`],
      rules: { 'no-restricted-syntax': restrictSyntax(api) },
    },
    {
      files: [`apps/api/src/modules/**/*.${SOURCES}`],
      ignores: MODULE_FILES_NAMED,
      rules: {
        'no-restricted-syntax': restrictSyntax([...api, DYNAMIC_PRISMA, UNNAMED_MODULE_FILE]),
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
    ...importExpressions(),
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
    // A directive that silences no problem is an error, so a stale one cannot hide a later one.
    linterOptions: { reportUnusedDisableDirectives: 'error' },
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

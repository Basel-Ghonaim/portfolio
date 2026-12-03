import { resolve } from 'node:path';

import { ESLint } from 'eslint';
import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { architectureRules } from '../../eslint.config.js';

// The architecture rules of eslint.config.js, applied to the fixture tree in fixtures/, which mirrors
// the workspaces. A probe exists only in memory: its path gives it its zone, layer, or folder, and
// it imports the fixture's real files. Type-aware rules are left out, since a probe belongs to no
// TypeScript project.

export const FIXTURES = resolve(import.meta.dirname, 'fixtures');

const eslint = new ESLint({
  cwd: FIXTURES,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.{ts,tsx}'],
      languageOptions: { parser: tseslint.parser },
      plugins: { '@typescript-eslint': tseslint.plugin },
    },
    ...(architectureRules(FIXTURES) as Linter.Config[]),
  ],
});

/** Each problem the rules find in `code` at `file` (from the fixture's root), as "rule: message". */
export async function problemsOf(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: resolve(FIXTURES, file) });
  return (result?.messages ?? []).map(({ ruleId, message }) => `${ruleId ?? 'parser'}: ${message}`);
}

/** A probe's code: one import of `source`, used so no other rule fires. */
export const importing = (source: string) =>
  `import * as probe from '${source}';\n\nexport { probe };\n`;

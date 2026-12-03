import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The root's unit lane (docs/development/testing.md §2): the check scripts, the lint rules, and
    // the agent hooks. Each workspace runs its own lanes.
    include: ['scripts/**/*.unit.test.ts', '.claude/hooks/**/*.unit.test.ts'],
    exclude: ['scripts/lint/fixtures/**'],
    environment: 'node',
    // The lint rule tests load ESLint and its plugins once per file.
    testTimeout: 60_000,
  },
});

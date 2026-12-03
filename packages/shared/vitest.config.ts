import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The unit lane (docs/development/testing.md): the shared code depends on its inputs only.
    include: ['src/**/*.unit.test.ts'],
    environment: 'node',
  },
});

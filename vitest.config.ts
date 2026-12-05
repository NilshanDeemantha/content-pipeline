import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/*',
      'apps/*',
      { test: { name: 'scripts', include: ['scripts/**/*.test.ts'], testTimeout: 30_000 } },
    ],
    coverage: {
      provider: 'v8',
      include: ['apps/api/src/domain/**', 'apps/api/src/services/**'],
      exclude: ['**/*.test.ts'],
      thresholds: { lines: 80 },
    },
  },
});

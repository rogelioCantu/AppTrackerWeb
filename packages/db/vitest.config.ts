import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['./src/test/global-setup.ts'],
    exclude: ['**/node_modules/**', '**/*.checkpoint.test.ts'],
    hookTimeout: 120_000, // first run pulls the postgres image
  },
});

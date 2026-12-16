import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['./src/test/global-setup.ts'],
    hookTimeout: 120_000, // first run pulls the postgres image
  },
});

import { defineConfig } from 'vitest/config';

// Runs only *.checkpoint.test.ts: tests for a 🧑‍💻 checkpoint that is still in progress.
export default defineConfig({
  test: {
    globalSetup: ['./src/test/global-setup.ts'],
    include: ['src/**/*.checkpoint.test.ts'],
    hookTimeout: 120_000,
  },
});

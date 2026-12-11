import { defineConfig } from 'vitest/config';
import { loadTestEnv } from './test/test-env';

export default defineConfig({
  test: {
    env: loadTestEnv(),
    globalSetup: ['./test/global-setup.ts'],
    include: ['test/**/*.test.ts'],
    // One suite at a time: the tests share geoassets_test.
    fileParallelism: false,
  },
});

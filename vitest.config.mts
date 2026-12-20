import { defineConfig } from 'vitest/config';

// Not src/pages: Next.js would turn a test file there into a page.
const exclude = ['src/pages/**'];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    mockReset: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'logic',
          environment: 'node',
          include: ['{src,scripts}/**/*.test.ts'],
          exclude,
        },
      },
      {
        extends: true,
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          exclude,
          setupFiles: ['src/test-utils/setupDom.ts'],
          // The review form is slow to render on a busy machine.
          testTimeout: 20_000,
        },
      },
    ],
  },
});

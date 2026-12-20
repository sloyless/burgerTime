import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    // Not src/pages: Next.js would turn a test file there into a page.
    include: ['{src,scripts}/**/*.test.{ts,tsx}'],
    exclude: ['src/pages/**'],
    restoreMocks: true,
  },
});

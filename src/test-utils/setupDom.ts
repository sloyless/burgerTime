import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

/** Browser features antd and the nav bar use that jsdom doesn't have. */
class NoopObserver {
  disconnect() {}
  observe() {}
  takeRecords() {
    return [];
  }
  unobserve() {}
}

Object.assign(window, {
  IntersectionObserver: NoopObserver,
  ResizeObserver: NoopObserver,
  matchMedia: (media: string) => ({
    addEventListener: () => undefined,
    addListener: () => undefined,
    dispatchEvent: () => false,
    matches: false,
    media,
    onchange: null,
    removeEventListener: () => undefined,
    removeListener: () => undefined,
  }),
});

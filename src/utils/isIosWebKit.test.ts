import { expect, test, vi } from 'vitest';

import { isIosWebKit } from 'utils/isIosWebKit';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

test.each([
  ['iPhone', IPHONE, 'iPhone', 5, true],
  ['iPad, which says it is a Mac', MAC, 'MacIntel', 5, true],
  ['Mac', MAC, 'MacIntel', 0, false],
  ['Android', 'Mozilla/5.0 (Linux; Android 16)', 'Linux', 5, false],
])('%s', (_name, userAgent, platform, maxTouchPoints, expected) => {
  vi.stubGlobal('navigator', { maxTouchPoints, platform, userAgent });
  expect(isIosWebKit()).toBe(expected);
});

test('is false on the server', () => {
  vi.stubGlobal('navigator', undefined);
  expect(isIosWebKit()).toBe(false);
});

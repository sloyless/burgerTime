import { expect, test, vi } from 'vitest';

import { storage } from 'utils/firebaseStorage';

vi.mock('utils/firebaseApp', () => ({ app: 'app' }));
vi.mock('firebase/storage', () => ({
  getStorage: (...args: unknown[]) => ({ args }),
}));

test('uses the bucket from the app config', () => {
  expect(storage).toEqual({ args: ['app'] });
});

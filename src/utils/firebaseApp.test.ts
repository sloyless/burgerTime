import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getApps: vi.fn((): unknown[] => []),
  initializeApp: vi.fn((..._args: unknown[]) => 'new'),
}));

vi.mock('firebase/app', () => ({ ...mocks, getApp: () => 'existing' }));
vi.mock('utils/firebaseConfig', () => ({
  getFirebaseWebConfig: () => ({ projectId: 'p' }),
}));

const load = async () => (await import('utils/firebaseApp')).app;

beforeEach(() => vi.resetModules());

test('starts Firebase with the site config', async () => {
  expect(await load()).toBe('new');
  expect(mocks.initializeApp).toHaveBeenCalledWith({ projectId: 'p' });
});

test('reuses a running app', async () => {
  mocks.getApps.mockReturnValue(['existing']);
  expect(await load()).toBe('existing');
  expect(mocks.initializeApp).not.toHaveBeenCalled();
});

import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuth: vi.fn(() => 'existing'),
  initializeAuth: vi.fn((..._args: unknown[]) => 'new'),
}));

vi.mock('utils/firebaseApp', () => ({ app: 'app' }));
vi.mock('firebase/auth', () => ({
  ...mocks,
  browserLocalPersistence: 'local',
  inMemoryPersistence: 'memory',
  indexedDBLocalPersistence: 'indexedDB',
}));

const load = async () => (await import('utils/firebaseAuth')).auth;

beforeEach(() => vi.resetModules());

test('the server uses the default auth', async () => {
  expect(await load()).toBe('existing');
  expect(mocks.initializeAuth).not.toHaveBeenCalled();
});

test('the browser does not load the sign-in popup code up front', async () => {
  vi.stubGlobal('window', {});
  expect(await load()).toBe('new');
  expect(mocks.initializeAuth).toHaveBeenCalledWith('app', {
    persistence: ['indexedDB', 'local', 'memory'],
  });
});

test('the browser reuses auth that was already set up', async () => {
  vi.stubGlobal('window', {});
  mocks.initializeAuth.mockImplementation(() => {
    throw new Error('already initialized');
  });
  expect(await load()).toBe('existing');
});

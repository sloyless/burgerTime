import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getFirestore: vi.fn(() => 'existing'),
  initializeFirestore: vi.fn((..._args: unknown[]) => 'new'),
  isIosWebKit: vi.fn(() => false),
}));

vi.mock('utils/firebaseApp', () => ({ app: 'app' }));
vi.mock('utils/isIosWebKit', () => ({ isIosWebKit: mocks.isIosWebKit }));
vi.mock('firebase/firestore', () => ({
  getFirestore: mocks.getFirestore,
  initializeFirestore: mocks.initializeFirestore,
  memoryLocalCache: () => 'memory',
  persistentLocalCache: () => 'persistent',
  persistentMultipleTabManager: () => 'tabs',
}));

const load = async () => (await import('utils/firebase')).database;

beforeEach(() => vi.resetModules());

test('the server uses the default database', async () => {
  expect(await load()).toBe('existing');
  expect(mocks.initializeFirestore).not.toHaveBeenCalled();
});

describe('in the browser', () => {
  beforeEach(() => vi.stubGlobal('window', {}));

  test('keeps data between visits', async () => {
    expect(await load()).toBe('new');
    expect(mocks.initializeFirestore).toHaveBeenCalledWith(
      'app',
      expect.objectContaining({ localCache: 'persistent' })
    );
  });

  test('keeps data in memory on iPhones, where saving it is slow', async () => {
    mocks.isIosWebKit.mockReturnValue(true);
    await load();
    expect(mocks.initializeFirestore).toHaveBeenCalledWith(
      'app',
      expect.objectContaining({ localCache: 'memory' })
    );
  });

  test('reuses the database if it was already set up', async () => {
    mocks.initializeFirestore.mockImplementation(() => {
      throw new Error('already started');
    });
    expect(await load()).toBe('existing');
  });
});

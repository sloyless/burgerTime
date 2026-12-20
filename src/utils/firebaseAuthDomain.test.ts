import { beforeEach, describe, expect, test, vi } from 'vitest';

const load = () => import('utils/firebaseAuthDomain');
const visit = (hostname: string) =>
  vi.stubGlobal('window', { location: { hostname } });

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', undefined);
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', undefined);
});

describe('resolveClientAuthDomain', () => {
  test.each(['burgertime.app', 'www.burgertime.app'])(
    'sign-in on %s stays on burgertime.app',
    async (hostname) => {
      vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'other.example');
      visit(hostname);
      expect((await load()).resolveClientAuthDomain()).toBe('burgertime.app');
    }
  );

  test('other sites use the configured domain', async () => {
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'other.example');
    visit('localhost');
    expect((await load()).resolveClientAuthDomain()).toBe('other.example');
  });

  test('falls back to the Firebase project', async () => {
    expect((await load()).resolveClientAuthDomain()).toBe(
      'burgertime-48011.firebaseapp.com'
    );
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'p');
    expect((await load()).resolveClientAuthDomain()).toBe('p.firebaseapp.com');
  });
});

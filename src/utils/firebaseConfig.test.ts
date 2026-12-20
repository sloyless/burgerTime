import { expect, test, vi } from 'vitest';

import { getFirebaseWebConfig } from 'utils/firebaseConfig';

test('the web config comes from the environment', () => {
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'key');
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_APP_ID', 'app');
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'auth.example');
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'sender');
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'project');
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'bucket');

  expect(getFirebaseWebConfig()).toEqual({
    apiKey: 'key',
    appId: 'app',
    authDomain: 'auth.example',
    messagingSenderId: 'sender',
    projectId: 'project',
    storageBucket: 'bucket',
  });
});

test('visitors to the site sign in on its own domain', () => {
  vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'auth.example');
  vi.stubGlobal('window', { location: { hostname: 'www.burgertime.app' } });
  expect(getFirebaseWebConfig().authDomain).toBe('burgertime.app');
});

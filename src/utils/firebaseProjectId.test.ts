import { beforeEach, expect, test, vi } from 'vitest';

import { getFirebaseProjectId } from 'utils/firebaseProjectId';

const NAMES = [
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'GCLOUD_PROJECT',
  'GOOGLE_CLOUD_PROJECT',
];

beforeEach(() => {
  for (const name of NAMES) vi.stubEnv(name, undefined);
});

test('falls back to the live project', () => {
  expect(getFirebaseProjectId()).toBe('burgertime-48011');
});

test('earlier settings win over later ones', () => {
  for (const name of NAMES.toReversed()) {
    vi.stubEnv(name, name);
    expect(getFirebaseProjectId()).toBe(name);
  }
});

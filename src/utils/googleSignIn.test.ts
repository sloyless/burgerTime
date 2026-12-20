import { expect, test, vi } from 'vitest';

import { signInWithGoogle } from 'utils/googleSignIn';

const mocks = vi.hoisted(() => ({
  markAuthRedirectPending: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
}));

vi.mock('utils/firebaseAuth', () => ({ auth: 'auth' }));
vi.mock('utils/authRedirectPending', () => ({
  markAuthRedirectPending: mocks.markAuthRedirectPending,
}));
vi.mock('firebase/auth', () => ({
  browserPopupRedirectResolver: 'resolver',
  GoogleAuthProvider: class {},
  signInWithPopup: mocks.signInWithPopup,
  signInWithRedirect: mocks.signInWithRedirect,
}));

test('returns the signed-in user from the popup', async () => {
  mocks.signInWithPopup.mockResolvedValue({ user: 'me' });
  expect(await signInWithGoogle()).toEqual({ user: 'me' });
  expect(mocks.signInWithPopup).toHaveBeenCalledWith(
    'auth',
    expect.anything(),
    'resolver'
  );
  expect(mocks.signInWithRedirect).not.toHaveBeenCalled();
});

test.each([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/operation-not-supported-in-this-environment',
])('after %s it redirects to Google instead', async (code) => {
  mocks.signInWithPopup.mockRejectedValue({ code });
  expect(await signInWithGoogle()).toBeUndefined();
  expect(mocks.signInWithRedirect).toHaveBeenCalledWith(
    'auth',
    expect.anything(),
    'resolver'
  );
  // Marked first: the page is gone once the redirect starts.
  expect(
    mocks.markAuthRedirectPending.mock.invocationCallOrder[0]
  ).toBeLessThan(mocks.signInWithRedirect.mock.invocationCallOrder[0]);
});

test('other errors are passed on', async () => {
  const error = { code: 'auth/unauthorized-domain' };
  mocks.signInWithPopup.mockRejectedValue(error);
  await expect(signInWithGoogle()).rejects.toBe(error);
  expect(mocks.signInWithRedirect).not.toHaveBeenCalled();
});

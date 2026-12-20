import { expect, test } from 'vitest';

import {
  getAuthErrorCode,
  getGoogleSignInHelpMessage,
  isSignInCancellationError,
} from 'utils/googleSignInErrors';

test('reads the code from Firebase errors only', () => {
  expect(getAuthErrorCode({ code: 'auth/x' })).toBe('auth/x');
  expect(getAuthErrorCode(new Error('x'))).toBeUndefined();
  expect(getAuthErrorCode('auth/x')).toBeUndefined();
  expect(getAuthErrorCode(null)).toBeUndefined();
});

test('closing the popup counts as cancelling', () => {
  expect(isSignInCancellationError({ code: 'auth/popup-closed-by-user' })).toBe(
    true
  );
  expect(isSignInCancellationError({ code: 'auth/popup-blocked' })).toBe(false);
});

test.each([
  ['auth/unauthorized-domain', 'Authorized domains'],
  ['auth/popup-blocked', 'popup was blocked'],
  ['auth/popup-closed-by-user', 'closed before finishing'],
  ['auth/operation-not-allowed', 'not enabled'],
  ['auth/invalid-api-key', 'Invalid Firebase API key'],
  ['auth/invalid-credential', 'could not be completed'],
  ['auth/missing-or-invalid-nonce', 'could not be completed'],
  ['auth/anything-else', 'Google sign-in failed'],
])('%s explains what to do', (code, text) => {
  expect(getGoogleSignInHelpMessage({ code })).toContain(text);
});

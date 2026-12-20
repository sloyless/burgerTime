import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  type UserCredential,
} from 'firebase/auth';

import { markAuthRedirectPending } from 'utils/authRedirectPending';
import { auth } from 'utils/firebaseAuth';
import { getAuthErrorCode } from 'utils/googleSignInErrors';

const provider = new GoogleAuthProvider();

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
  'auth/popup-closed-by-user',
]);

async function redirectSignIn(): Promise<void> {
  markAuthRedirectPending();
  await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
}

export async function signInWithGoogle(): Promise<UserCredential | void> {
  try {
    return await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  } catch (error) {
    const code = getAuthErrorCode(error);
    if (code && POPUP_FALLBACK_CODES.has(code)) {
      await redirectSignIn();
      return;
    }
    throw error;
  }
}

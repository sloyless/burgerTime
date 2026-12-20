import {
  browserLocalPersistence,
  getAuth,
  inMemoryPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';

import { app } from 'utils/firebaseApp';

function initAuth(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(app);
  }

  try {
    /**
     * No `popupRedirectResolver` here: on mobile it loads Google's sign-in
     * iframe for every visitor. Sign-in calls pass the resolver themselves.
     */
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        inMemoryPersistence,
      ],
    });
  } catch {
    // Already initialized (e.g. hot reload).
    return getAuth(app);
  }
}

export const auth = initAuth();

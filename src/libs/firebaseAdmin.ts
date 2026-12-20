import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { getFirebaseProjectId } from 'utils/firebaseProjectId';

/**
 * Unconditional init — conditional checks are tree-shaken in Firebase Hosting SSR bundles.
 * @see https://github.com/firebase/firebase-tools/issues/8244
 */
try {
  initializeApp({ projectId: getFirebaseProjectId() });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  if (!message.includes('already exists')) {
    throw error;
  }
}

/** Import only from server code (e.g. `getServerSideProps`), never from client components. */
export function getAdminFirestore() {
  return getFirestore();
}

import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

import { app } from 'utils/firebaseApp';
import { isIosWebKit } from 'utils/isIosWebKit';

/** Firestore only. Auth and Storage live in `firebaseAuth` / `firebaseStorage`. */
function initDatabase(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app);
  }

  try {
    const localCache = isIosWebKit()
      ? memoryLocalCache()
      : persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        });

    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      localCache,
    });
  } catch {
    return getFirestore(app);
  }
}

export const database = initDatabase();

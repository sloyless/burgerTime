import { getStorage } from 'firebase/storage';

import { app } from 'utils/firebaseApp';

/** Use the bucket from Firebase config so upload URLs match `storageBucket` in the console. */
export const storage = getStorage(app);

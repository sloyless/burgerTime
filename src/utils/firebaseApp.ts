import { getApp, getApps, initializeApp } from 'firebase/app';

import { getFirebaseWebConfig } from 'utils/firebaseConfig';

export const app = getApps().length
  ? getApp()
  : initializeApp(getFirebaseWebConfig());

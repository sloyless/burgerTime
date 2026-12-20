import type { DocumentData } from 'firebase-admin/firestore';

import {
  extractLegacyDocumentIdFromSlug,
  looksLikeFirestoreDocumentId,
} from 'utils/burgerUrlSegment';
import { docToServerBurger, type ServerBurger } from 'utils/serverBurger';

import { getAdminFirestore } from './firebaseAdmin';

const BURGERS = 'burgers';

/**
 * Finds a review by URL (Admin SDK + ADC). Every review stores its `slug`, so
 * unknown URLs cost one lookup rather than a scan.
 */
export async function resolveBurgerByUrlSegment(
  urlSegment: string
): Promise<ServerBurger | null> {
  const db = getAdminFirestore();

  if (looksLikeFirestoreDocumentId(urlSegment)) {
    const snap = await db.collection(BURGERS).doc(urlSegment).get();
    return snap.exists ? docToServerBurger(snap.id, snap.data()!) : null;
  }

  const legacyId = extractLegacyDocumentIdFromSlug(urlSegment);
  if (legacyId && legacyId !== urlSegment) {
    const legacySnap = await db.collection(BURGERS).doc(legacyId).get();
    if (legacySnap.exists) {
      return docToServerBurger(legacySnap.id, legacySnap.data()!);
    }
  }

  const slugSnap = await db
    .collection(BURGERS)
    .where('slug', '==', urlSegment)
    .limit(1)
    .get();

  if (!slugSnap.empty) {
    const doc = slugSnap.docs[0];
    return docToServerBurger(doc.id, doc.data() as DocumentData);
  }

  return null;
}

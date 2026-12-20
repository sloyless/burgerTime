import {
  collection,
  deleteField,
  doc,
  runTransaction,
  type Transaction,
} from 'firebase/firestore';

import { burgerImageReferencesEqual } from 'libs/burgerPhotoRefs';
import { prepareCollectionSummarySave } from 'libs/collectionSummary';
import { markReviewSaved } from 'libs/recentSave';
import { prepareSearchIndexSave } from 'libs/searchIndex';
import { database } from 'utils/firebase';
import type { Burger } from 'utils/types';

/**
 * A review, the home page stats and the search index are saved in one
 * transaction: either all of them change or none do. Firestore needs every read
 * before the first write, so this reads now and returns the writes to run later.
 */
async function prepareMetaSave(
  transaction: Transaction,
  before: Burger | null,
  after: Burger
): Promise<() => void> {
  const [writeSummary, writeSearchIndex] = await Promise.all([
    prepareCollectionSummarySave(transaction, before, after),
    prepareSearchIndexSave(transaction, after),
  ]);
  return () => {
    writeSummary();
    writeSearchIndex();
  };
}

export async function createBurger(burger: Burger): Promise<Burger> {
  const ref = doc(collection(database, 'burgers'));
  const saved: Burger = { ...burger, id: ref.id };

  await runTransaction(database, async (transaction) => {
    const writeMeta = await prepareMetaSave(transaction, null, saved);
    transaction.set(ref, burger);
    writeMeta();
  });
  markReviewSaved();

  return saved;
}

export async function updateBurger(
  burgerId: string,
  changes: Burger
): Promise<void> {
  const ref = doc(database, 'burgers', burgerId);

  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) {
      throw new Error(`Review ${burgerId} no longer exists.`);
    }

    const before: Burger = { ...(snapshot.data() as Burger), id: burgerId };
    const writeMeta = await prepareMetaSave(transaction, before, {
      ...before,
      ...changes,
    });

    const photoReplaced =
      Boolean(changes.image) &&
      !burgerImageReferencesEqual(changes.image, before.image);
    transaction.update(ref, {
      ...changes,
      // The medium copy belongs to the old photo.
      ...(photoReplaced ? { imageMedium: deleteField() } : {}),
    });
    writeMeta();
  });
  markReviewSaved();
}

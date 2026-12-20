/**
 * Speed up existing burger photos:
 *   1. Create a small `imageCard` for reviews that only have a full-size photo,
 *      or whose card is far too heavy (Safari uploads used to be large PNGs).
 *   2. Create an `imageMedium` for the review page when the photo is large.
 *   3. Set a long cache header on every photo a review uses.
 *
 * Original photos and old cards are never overwritten or deleted. Safe to run
 * again: finished reviews are skipped.
 *
 * Prerequisites:
 *   - .env.local with NEXT_PUBLIC_FIREBASE_PROJECT_ID and
 *     NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
 *   - Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS
 *
 * Usage:
 *   yarn backfill:photos                      # dry run (reads only)
 *   yarn backfill:photos --apply --limit=1    # try one review first
 *   yarn backfill:photos --apply              # write to Storage and Firestore
 *
 * Afterwards run `yarn rebuild:meta` so search results use the new cards.
 */
import { randomUUID } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';

import { fetchAllBurgers, getDb } from './lib/admin-init.mjs';
import {
  cardObjectPath,
  createCardImage,
  createMediumImage,
  downloadUrl,
  HEAVY_CARD_BYTES,
  HEAVY_PHOTO_BYTES,
  mediumObjectPath,
  PHOTO_CACHE_CONTROL,
  photoObjectPath,
} from './lib/burger-photos.mjs';

const CONCURRENCY = 4;

const args = process.argv.slice(2);
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const LIMIT = limitArg ? Number(limitArg.slice('--limit='.length)) : Infinity;
const APPLY = args.includes('--apply');

const unknownArgs = args.filter((arg) => arg !== '--apply' && arg !== limitArg);
if (unknownArgs.length > 0) {
  console.error(`Unknown option: ${unknownArgs.join(' ')}`);
  process.exit(1);
}
if (limitArg && !(Number.isInteger(LIMIT) && LIMIT > 0)) {
  console.error('--limit must be a whole number above 0.');
  process.exit(1);
}

const db = getDb();
const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
if (!bucketName) {
  console.error('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET is not set.');
  process.exit(1);
}
const bucket = getStorage().bucket(bucketName);

const failures = [];
const kilobytes = (bytes) => `${Math.round(bytes / 1024)} KB`;
const megabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Runs `worker` over `items`, a few at a time; one failure doesn't stop the rest. */
async function forEachLimited(items, worker) {
  const queue = [...items];
  const runNext = async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      try {
        await worker(item);
      } catch (error) {
        failures.push(item.id);
        console.error(`  ${item.id}: failed: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, runNext));
}

async function setCacheHeader(file, currentValue) {
  if (currentValue === PHOTO_CACHE_CONTROL) return;
  await file.setMetadata({ cacheControl: PHOTO_CACHE_CONTROL });
}

async function saveImage(path, contents) {
  const token = randomUUID();
  await bucket.file(path).save(contents, {
    resumable: false,
    metadata: {
      cacheControl: PHOTO_CACHE_CONTROL,
      contentType: 'image/webp',
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });
  return downloadUrl(bucketName, path, token);
}

async function createSmallerImages(review) {
  const [original] = await bucket.file(review.photoPath).download();
  const fields = {};
  const sizes = [];

  if (review.needsCard) {
    const card = await createCardImage(original);
    const path = cardObjectPath(review.photoPath, {
      replacement: Boolean(review.imageCard),
    });
    fields.imageCard = await saveImage(path, card);
    sizes.push(`card ${kilobytes(card.length)}`);
  }
  if (review.needsMedium) {
    const medium = await createMediumImage(original);
    const path = mediumObjectPath(review.photoPath);
    fields.imageMedium = await saveImage(path, medium);
    sizes.push(`medium ${kilobytes(medium.length)}`);
  }

  // Only link the new images if nobody changed the photo while this was running.
  const ref = db.collection('burgers').doc(review.id);
  const linked = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    if (
      !current ||
      current.image !== review.image ||
      current.imageCard !== review.imageCard ||
      current.imageMedium !== review.imageMedium
    ) {
      return false;
    }
    transaction.update(ref, fields);
    return true;
  });

  console.log(
    linked
      ? `  ${review.id}: ${megabytes(original.length)} → ${sizes.join(', ')}`
      : `  ${review.id}: photo changed during the run; left alone`
  );
}

const docs = await fetchAllBurgers();
const reviews = [];
let withoutPhoto = 0;
const unsupported = [];

for (const { id, data } of docs) {
  if (!data.image && !data.imageCard) {
    withoutPhoto += 1;
    continue;
  }
  const photoPath = photoObjectPath(data.image, bucketName);
  if (!photoPath) {
    unsupported.push(id);
    continue;
  }
  reviews.push({
    id,
    image: data.image,
    imageCard: data.imageCard,
    imageMedium: data.imageMedium,
    photoPath,
    cardPath: photoObjectPath(data.imageCard, bucketName),
  });
}

// Read current file details up front, so the dry run reports real numbers.
await forEachLimited(reviews, async (review) => {
  const [photo, card] = await Promise.all([
    bucket.file(review.photoPath).getMetadata(),
    review.cardPath ? bucket.file(review.cardPath).getMetadata() : null,
  ]);
  review.photoBytes = Number(photo[0].size);
  review.photoCache = photo[0].cacheControl;
  review.cardCache = card?.[0].cacheControl;
  const cardBytes = card ? Number(card[0].size) : 0;
  review.needsCard = !review.imageCard || cardBytes > HEAVY_CARD_BYTES;
  review.needsMedium =
    review.photoBytes > HEAVY_PHOTO_BYTES &&
    photoObjectPath(review.imageMedium, bucketName) !==
      mediumObjectPath(review.photoPath);
  review.needsCache =
    review.photoCache !== PHOTO_CACHE_CONTROL ||
    (review.cardPath != null && review.cardCache !== PHOTO_CACHE_CONTROL);
  review.ready = true;
});

const readable = reviews.filter((review) => review.ready);
const pending = readable.filter(
  (r) => r.needsCard || r.needsMedium || r.needsCache
);
const needCards = readable.filter((r) => r.needsCard);
const needMedium = readable.filter((r) => r.needsMedium);
const totalSize = (list) =>
  megabytes(list.reduce((sum, r) => sum + r.photoBytes, 0));

console.log(
  `Scanned ${docs.length} reviews (${withoutPhoto} without a photo).`
);
console.log(
  `  ${needCards.length} need a new card image (${totalSize(needCards)} of originals)`
);
console.log(
  `  ${needMedium.length} need a medium image (${totalSize(needMedium)} of originals)`
);
console.log(
  `  ${readable.filter((r) => r.needsCache).length} need a cache header`
);
if (unsupported.length > 0) {
  console.log(
    `  ${unsupported.length} skipped, photo not in ${bucketName}: ${unsupported.join(', ')}`
  );
}

const selected = pending.slice(0, LIMIT);

if (!APPLY) {
  console.log(
    `\nDry run, nothing written. Pass --apply to update ${selected.length} review(s).`
  );
} else if (selected.length > 0) {
  console.log(`\nUpdating ${selected.length} review(s)…`);
  await forEachLimited(selected, async (review) => {
    if (review.needsCard || review.needsMedium) {
      await createSmallerImages(review);
    }
    await setCacheHeader(bucket.file(review.photoPath), review.photoCache);
    if (review.cardPath) {
      await setCacheHeader(bucket.file(review.cardPath), review.cardCache);
    }
  });
  console.log('\nDone. Run `yarn rebuild:meta` to refresh search results.');
}

if (failures.length > 0) {
  console.error(
    `\n${failures.length} review(s) failed: ${failures.join(', ')}. Run again to retry.`
  );
  process.exitCode = 1;
}

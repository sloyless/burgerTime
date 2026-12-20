import sharp from 'sharp';

/** Keep in sync with PHOTO_CACHE_CONTROL in src/libs/storage.ts. */
export const PHOTO_CACHE_CONTROL = 'public, max-age=31536000, immutable';

/** Keep in sync with DEFAULT_CARD in src/utils/prepareImageForUpload.ts. */
const CARD_MAX_DIMENSION = 640;
const CARD_QUALITY = 78;

/** Cards are normally 15–90 KB; anything above this is worth recreating. */
export const HEAVY_CARD_BYTES = 150 * 1024;

/** Review pages show photos up to about 1000px wide; 1600 stays sharp on phones and laptops. */
const MEDIUM_MAX_DIMENSION = 1600;
const MEDIUM_QUALITY = 80;

/** Photos under this size are fine to show as they are. */
export const HEAVY_PHOTO_BYTES = 400 * 1024;

const PHOTO_PREFIX = 'burgers/';

/**
 * Object path for a stored photo: a `burgers/...` path, or a download URL for
 * `bucketName`. Returns null for anything else (external URLs, other buckets).
 */
export function photoObjectPath(reference, bucketName) {
  const value = typeof reference === 'string' ? reference.trim() : '';
  if (!value) return null;
  if (value.startsWith(PHOTO_PREFIX)) return value;

  try {
    const url = new URL(value);
    if (url.hostname !== 'firebasestorage.googleapis.com') return null;
    const match = url.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match || decodeURIComponent(match[1]) !== bucketName) return null;
    const path = decodeURIComponent(match[2]);
    return path.startsWith(PHOTO_PREFIX) ? path : null;
  } catch {
    return null;
  }
}

/**
 * `burgers/abc.jpeg` → `burgers/abc_card.webp`. A replacement card gets its own
 * name, so pages still using the old one keep working.
 */
export function cardObjectPath(photoPath, { replacement = false } = {}) {
  const base = photoPath.replace(/\.[^./]+$/, '');
  return `${base}${replacement ? '-small' : ''}_card.webp`;
}

/** `burgers/abc.jpeg` → `burgers/abc_medium.webp` (matched in src/libs/burgerPhotoRefs.ts). */
export function mediumObjectPath(photoPath) {
  return `${photoPath.replace(/\.[^./]+$/, '')}_medium.webp`;
}

export function downloadUrl(bucketName, path, token) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

/** `rotate()` applies the camera's EXIF orientation. */
function resizeToWebp(original, maxDimension, quality) {
  return sharp(original)
    .rotate()
    .resize({
      width: maxDimension,
      height: maxDimension,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality })
    .toBuffer();
}

/** Small copy for lists. */
export function createCardImage(original) {
  return resizeToWebp(original, CARD_MAX_DIMENSION, CARD_QUALITY);
}

/** Larger copy for the review page. */
export function createMediumImage(original) {
  return resizeToWebp(original, MEDIUM_MAX_DIMENSION, MEDIUM_QUALITY);
}

import { collection, getDocs, query, where } from 'firebase/firestore';

import { generateBurgerSlugBase } from 'utils/burgerPaths';
import { database } from 'utils/firebase';

export {
  extractLegacyDocumentIdFromSlug,
  generateBurgerSlugBase,
  getBurgerPath,
  getCanonicalBurgerSlug,
  isValidBurgerUrlSegment,
  looksLikeFirestoreDocumentId,
} from 'utils/burgerPaths';

/**
 * Slugs that start with `base` and belong to other reviews. Slugs only hold
 * lowercase letters, digits and dashes, so `base` up to `base.` covers `base`
 * and every `base-…`.
 */
async function slugsTakenByOthers(
  base: string,
  excludeDocumentId?: string
): Promise<Set<string>> {
  const snapshot = await getDocs(
    query(
      collection(database, 'burgers'),
      where('slug', '>=', base),
      where('slug', '<', `${base}.`)
    )
  );
  return new Set(
    snapshot.docs
      .filter((doc) => doc.id !== excludeDocumentId)
      .map((doc) => doc.get('slug') as string)
  );
}

/** Picks a unique slug; appends `-2`, `-3`, … when venue/name/date collide. */
export async function allocateBurgerSlug(
  venue: string | undefined,
  burgerName: string | undefined,
  reviewDateYmd: string,
  excludeDocumentId?: string
): Promise<string> {
  const base = generateBurgerSlugBase(venue, burgerName, reviewDateYmd);
  const taken = await slugsTakenByOthers(base, excludeDocumentId);

  let candidate = base;
  let suffix = 2;
  while (taken.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export type { Burger } from 'utils/types';

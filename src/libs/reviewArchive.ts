import { getDisplayScore } from 'functions';
import { getBurgerPath } from 'utils/burgerPaths';
import type { ServerBurger } from 'utils/serverBurger';
import { serverBurgerToBurger } from 'utils/serverBurger';

/** Fields the archive page reads from Firestore. */
export const REVIEW_ARCHIVE_FIELDS = [
  'address',
  'burgerName',
  'slug',
  'timestamp',
  'total',
  'venue',
] as const satisfies readonly (keyof ServerBurger)[];

export type ArchiveReview = {
  address: string | null;
  burgerName: string | null;
  /** e.g. "Nov 22" */
  dateLabel: string | null;
  path: string;
  score: number;
  venue: string;
};

export type ArchiveYear = {
  /** `null` holds reviews without a date. */
  year: number | null;
  reviews: ArchiveReview[];
};

function toArchiveReview(burger: ServerBurger): ArchiveReview {
  const seconds = burger.timestamp?.seconds;
  return {
    address: burger.address?.trim() || null,
    burgerName: burger.burgerName?.trim() || null,
    dateLabel:
      seconds == null
        ? null
        : new Date(seconds * 1000).toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
          }),
    path: getBurgerPath(serverBurgerToBurger(burger)),
    score: getDisplayScore(serverBurgerToBurger(burger)),
    venue: burger.venue?.trim() || 'Unknown venue',
  };
}

/** Every review, newest first, grouped by the year it was eaten. */
export function buildReviewArchive(burgers: ServerBurger[]): ArchiveYear[] {
  const sorted = [...burgers].sort(
    (a, b) => (b.timestamp?.seconds ?? -1) - (a.timestamp?.seconds ?? -1)
  );

  const years: ArchiveYear[] = [];
  for (const burger of sorted) {
    const seconds = burger.timestamp?.seconds;
    const year =
      seconds == null ? null : new Date(seconds * 1000).getUTCFullYear();
    const group = years.at(-1);
    if (group?.year === year) {
      group.reviews.push(toArchiveReview(burger));
    } else {
      years.push({ year, reviews: [toArchiveReview(burger)] });
    }
  }
  return years;
}

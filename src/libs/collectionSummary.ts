import { doc, getDoc, Timestamp, type Transaction } from 'firebase/firestore';

import { calculateTimestamp, getDisplayScore } from 'functions';
import { database } from 'utils/firebase';
import type { Burger } from 'utils/types';

import type { BurgerCollectionStats } from './burgerStats';

const SUMMARY_DOC_PATH = 'meta/collectionSummary';

export type CollectionSummaryDoc = {
  eliteCount: number;
  scoreCount: number;
  sumScores: number;
  totalReviewCount: number;
  venueReviewCounts: Record<string, number>;
  yearCounts: Record<string, number>;
  updatedAt: Timestamp;
  version: 1;
};

function venueKey(venue: string | undefined): string | null {
  const trimmed = venue?.trim();
  return trimmed ? trimmed.toLowerCase() : null;
}

function reviewYear(burger: Burger): number | null {
  const seconds = (burger.timestamp as { seconds?: number } | undefined)
    ?.seconds;
  if (seconds == null) return null;
  const date = calculateTimestamp(seconds);
  return date ? date.getUTCFullYear() : null;
}

export function summaryDocToStats(
  summary: CollectionSummaryDoc
): BurgerCollectionStats {
  const currentYear = new Date().getUTCFullYear();
  const venueReviewCounts = summary.venueReviewCounts ?? {};
  const yearCounts = summary.yearCounts ?? {};

  let uniqueVenues = 0;
  for (const count of Object.values(venueReviewCounts)) {
    if (count > 0) uniqueVenues += 1;
  }

  const scoreCount = summary.scoreCount ?? 0;
  const averageScore =
    scoreCount > 0 ? (summary.sumScores ?? 0) / scoreCount : 0;

  let busiestYear: BurgerCollectionStats['busiestYear'] = null;
  for (const [yearKey, count] of Object.entries(yearCounts)) {
    const year = Number(yearKey);
    if (!busiestYear || count > busiestYear.count) {
      busiestYear = { year, count };
    }
  }

  return {
    uniqueVenues,
    averageScore,
    eliteCount: summary.eliteCount ?? 0,
    reviewsThisYear: yearCounts[String(currentYear)] ?? 0,
    busiestYear,
  };
}

function bumpVenue(
  counts: Record<string, number>,
  key: string | null,
  delta: number
) {
  if (!key) return;
  const next = (counts[key] ?? 0) + delta;
  if (next <= 0) {
    delete counts[key];
  } else {
    counts[key] = next;
  }
}

function bumpYear(
  counts: Record<string, number>,
  year: number | null,
  delta: number
) {
  if (year == null) return;
  const key = String(year);
  const next = (counts[key] ?? 0) + delta;
  if (next <= 0) {
    delete counts[key];
  } else {
    counts[key] = next;
  }
}

function applyScoreDelta(
  summary: CollectionSummaryDoc,
  score: number,
  delta: number
) {
  summary.sumScores += score * delta;
  summary.scoreCount += delta;
  if (score >= 90) {
    summary.eliteCount += delta;
  }
}

function applyBurgerCreate(summary: CollectionSummaryDoc, burger: Burger) {
  bumpVenue(summary.venueReviewCounts, venueKey(burger.venue), 1);
  bumpYear(summary.yearCounts, reviewYear(burger), 1);
  applyScoreDelta(summary, getDisplayScore(burger), 1);
  summary.totalReviewCount =
    (summary.totalReviewCount ?? summary.scoreCount) + 1;
}

function applyBurgerRemove(summary: CollectionSummaryDoc, burger: Burger) {
  bumpVenue(summary.venueReviewCounts, venueKey(burger.venue), -1);
  bumpYear(summary.yearCounts, reviewYear(burger), -1);
  applyScoreDelta(summary, getDisplayScore(burger), -1);
  summary.totalReviewCount = Math.max(
    0,
    (summary.totalReviewCount ?? summary.scoreCount) - 1
  );
}

export async function fetchCollectionSummaryDoc(): Promise<CollectionSummaryDoc | null> {
  const snap = await getDoc(doc(database, SUMMARY_DOC_PATH));
  if (!snap.exists()) return null;
  return snap.data() as CollectionSummaryDoc;
}

export function totalReviewCountFromSummary(
  summary: CollectionSummaryDoc
): number {
  return summary.totalReviewCount ?? summary.scoreCount ?? 0;
}

/** The stats after a review is added (`before` is null) or edited. */
export function collectionSummaryAfterSave(
  summary: CollectionSummaryDoc,
  before: Burger | null,
  after: Burger
): CollectionSummaryDoc {
  const next: CollectionSummaryDoc = {
    ...summary,
    venueReviewCounts: { ...summary.venueReviewCounts },
    yearCounts: { ...summary.yearCounts },
    updatedAt: Timestamp.now(),
  };
  if (before) applyBurgerRemove(next, before);
  applyBurgerCreate(next, after);
  return next;
}

/** Reads the stats now; the returned function writes them. */
export async function prepareCollectionSummarySave(
  transaction: Transaction,
  before: Burger | null,
  after: Burger
): Promise<() => void> {
  const ref = doc(database, SUMMARY_DOC_PATH);
  const snapshot = await transaction.get(ref);
  if (!snapshot.exists()) {
    console.warn(`${SUMMARY_DOC_PATH} is missing. Run \`yarn rebuild:meta\`.`);
    return () => undefined;
  }

  const next = collectionSummaryAfterSave(
    snapshot.data() as CollectionSummaryDoc,
    before,
    after
  );
  return () => {
    transaction.set(ref, next);
  };
}

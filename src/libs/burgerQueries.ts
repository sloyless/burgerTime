import {
  collection,
  documentId,
  type DocumentData,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  startAfter,
  Timestamp,
} from 'firebase/firestore';

import { database } from 'utils/firebase';
import type { Burger } from 'utils/types';

import {
  decodeReviewPageCursor,
  encodeReviewPageCursor,
  type ReviewPageCursor,
} from './reviewPageCursor';
import {
  fetchCollectionSummaryDoc,
  summaryDocToStats,
  totalReviewCountFromSummary,
} from './collectionSummary';
import {
  buildSearchIndexEntry,
  burgerSearchHaystack,
  fetchSearchIndexEntries,
  searchEntryToBurger,
} from './searchIndex';
import type { BurgerCollectionStats } from './burgerStats';

const BURGERS_COLLECTION = 'burgers';

function docToBurger(docSnap: QueryDocumentSnapshot<DocumentData>): Burger {
  const data = docSnap.data() as Burger;
  return {
    ...data,
    id: docSnap.id,
  };
}

function cursorFromSnapshot(
  docSnap: QueryDocumentSnapshot<DocumentData>
): ReviewPageCursor | null {
  const timestamp = docSnap.data().timestamp as
    { seconds?: number } | undefined;
  if (timestamp?.seconds == null) return null;

  return {
    timestampSeconds: timestamp.seconds,
    documentId: docSnap.id,
  };
}

export async function fetchBurgerReviewCount(): Promise<number> {
  const snapshot = await getCountFromServer(
    collection(database, BURGERS_COLLECTION)
  );
  return snapshot.data().count;
}

export type LatestReviewsPageResult = {
  items: Burger[];
  /** Cursor to pass when requesting the next page (after the last item on this page). */
  nextPageCursor: ReviewPageCursor | null;
};

/** One page of latest reviews (fixed read size = pageSize). */
export async function fetchLatestReviewsAfter(
  pageSize: number,
  after?: ReviewPageCursor
): Promise<LatestReviewsPageResult> {
  const col = collection(database, BURGERS_COLLECTION);

  const snapshot = await getDocs(
    after
      ? query(
          col,
          orderBy('timestamp', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(
            Timestamp.fromMillis(after.timestampSeconds * 1000),
            after.documentId
          ),
          limit(pageSize)
        )
      : query(
          col,
          orderBy('timestamp', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(pageSize)
        )
  );

  const items = snapshot.docs.map(docToBurger);
  const lastDoc = snapshot.docs[snapshot.docs.length - 1];

  return {
    items,
    nextPageCursor: lastDoc ? cursorFromSnapshot(lastDoc) : null,
  };
}

export type ResolvePageCursorResult = {
  /** Start cursors found along the way, keyed by page. */
  discoveredCursors: Map<number, string>;
  startCursor: ReviewPageCursor | undefined;
};

/**
 * Where a page starts: from the URL, from pages seen earlier, or, when jumping
 * ahead, by reading on from the nearest page already known.
 */
export async function resolveReviewPageStartCursor(
  page: number,
  pageSize: number,
  options?: {
    afterParam?: string;
    storedCursors?: Map<number, string>;
  }
): Promise<ResolvePageCursorResult> {
  const discoveredCursors = new Map<number, string>();
  const decode = (encoded: string | undefined) =>
    (encoded && decodeReviewPageCursor(encoded)) || undefined;

  const fromUrl = page > 1 ? decode(options?.afterParam) : undefined;
  if (fromUrl) return { startCursor: fromUrl, discoveredCursors };

  let knownPage = 1;
  let startCursor: ReviewPageCursor | undefined;
  for (const [storedPage, encoded] of options?.storedCursors ?? []) {
    if (storedPage <= knownPage || storedPage > page) continue;
    const cursor = decode(encoded);
    if (!cursor) continue;
    knownPage = storedPage;
    startCursor = cursor;
  }

  while (knownPage < page) {
    const { items, nextPageCursor } = await fetchLatestReviewsAfter(
      pageSize,
      startCursor
    );
    if (items.length < pageSize || !nextPageCursor) {
      // Past the last page.
      return { startCursor: undefined, discoveredCursors };
    }
    knownPage += 1;
    startCursor = nextPageCursor;
    discoveredCursors.set(knownPage, encodeReviewPageCursor(nextPageCursor));
  }

  return { startCursor, discoveredCursors };
}

export async function fetchLatestReviewsPage(
  page: number,
  pageSize: number,
  options?: {
    afterParam?: string;
    storedCursors?: Map<number, string>;
  }
): Promise<LatestReviewsPageResult & ResolvePageCursorResult> {
  const { startCursor, discoveredCursors } = await resolveReviewPageStartCursor(
    page,
    pageSize,
    options
  );
  if (page > 1 && !startCursor) {
    return { items: [], nextPageCursor: null, discoveredCursors, startCursor };
  }
  const pageResult = await fetchLatestReviewsAfter(pageSize, startCursor);
  return { ...pageResult, discoveredCursors, startCursor };
}

const ALL_BURGERS_PAGE_SIZE = 500;

/** Paginated full collection read (search, admin tools). */
export async function fetchAllBurgers(): Promise<Burger[]> {
  const col = collection(database, BURGERS_COLLECTION);
  const items: Burger[] = [];
  let lastDoc: QueryDocumentSnapshot<DocumentData> | undefined;

  while (true) {
    const snapshot = await getDocs(
      lastDoc
        ? query(
            col,
            orderBy(documentId()),
            startAfter(lastDoc),
            limit(ALL_BURGERS_PAGE_SIZE)
          )
        : query(col, orderBy(documentId()), limit(ALL_BURGERS_PAGE_SIZE))
    );

    if (snapshot.empty) break;

    items.push(...snapshot.docs.map(docToBurger));
    lastDoc = snapshot.docs[snapshot.docs.length - 1];

    if (snapshot.docs.length < ALL_BURGERS_PAGE_SIZE) break;
  }

  return items;
}

/** Case-insensitive search across venue, burger name, location, notes, and cook type. */
export async function searchBurgers(term: string): Promise<Burger[]> {
  const normalized = term.trim().toLowerCase();
  if (!normalized) return [];

  const tokens = normalized.split(/\s+/).filter(Boolean);
  let indexEntries = await fetchSearchIndexEntries();

  if (indexEntries.length === 0) {
    const all = await fetchAllBurgers();
    indexEntries = all.map((burger) => buildSearchIndexEntry(burger));
  }

  return indexEntries
    .filter((entry) => {
      const haystack = burgerSearchHaystack(entry);
      return tokens.every((token) => haystack.includes(token));
    })
    .sort((a, b) => b.timestampSeconds - a.timestampSeconds)
    .map(searchEntryToBurger);
}

/** Top burgers by stored `total` (kept in sync on save). */
export async function fetchTopTenBurgers(): Promise<Burger[]> {
  const snapshot = await getDocs(
    query(
      collection(database, BURGERS_COLLECTION),
      orderBy('total', 'desc'),
      limit(10)
    )
  );
  return snapshot.docs.map(docToBurger);
}

export type HomePageData = {
  count: number;
  discoveredCursors: Map<number, string>;
  nextPageCursor: ReviewPageCursor | null;
  nextPageCursorEncoded: string | null;
  pageItems: Burger[];
  stats: BurgerCollectionStats | null;
  topTen: Burger[];
  totalPages: number;
};

/** Parts of the home page that are the same on every page of the list. */
export type HomePageOverview = Pick<HomePageData, 'count' | 'stats' | 'topTen'>;

async function fetchHomePageOverview(): Promise<HomePageOverview> {
  const [summary, topTen] = await Promise.all([
    fetchCollectionSummaryDoc(),
    fetchTopTenBurgers(),
  ]);
  return {
    count: summary
      ? totalReviewCountFromSummary(summary)
      : await fetchBurgerReviewCount(),
    stats: summary ? summaryDocToStats(summary) : null,
    topTen,
  };
}

export async function fetchHomePageData(
  page: number,
  pageSize: number,
  options?: {
    afterParam?: string;
    /** Already loaded with the page; skips reading it again. */
    overview?: HomePageOverview;
    storedCursors?: Map<number, string>;
  }
): Promise<HomePageData> {
  const safePage = Math.max(1, page);

  const [{ count, stats, topTen }, pageResult] = await Promise.all([
    options?.overview ?? fetchHomePageOverview(),
    fetchLatestReviewsPage(safePage, pageSize, options),
  ]);

  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const nextPageCursor = pageResult.nextPageCursor;
  const nextPageCursorEncoded = nextPageCursor
    ? encodeReviewPageCursor(nextPageCursor)
    : null;

  const discoveredCursors = new Map(pageResult.discoveredCursors);
  if (nextPageCursorEncoded && safePage < totalPages) {
    discoveredCursors.set(safePage + 1, nextPageCursorEncoded);
  }

  return {
    count,
    discoveredCursors,
    topTen,
    pageItems: pageResult.items,
    stats,
    totalPages,
    nextPageCursor,
    nextPageCursorEncoded,
  };
}

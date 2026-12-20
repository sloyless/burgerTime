import { doc, getDoc, Timestamp, type Transaction } from 'firebase/firestore';

import { database } from 'utils/firebase';
import type { Burger } from 'utils/types';

const MANIFEST_PATH = 'meta/searchIndex';
const CHUNK_MAX_ENTRIES = 250;
const CACHE_STORAGE_KEY = 'burgertime-search-index-v2';

export type SearchIndexEntry = {
  id: string;
  slug?: string;
  venue?: string;
  burgerName?: string;
  address?: string;
  notes?: string;
  cookType?: string;
  timestampSeconds: number;
  image?: string;
  imageCard?: string;
  total?: number;
  appearance?: number;
  bun?: number;
  meat?: number;
  cheese?: number;
  veg?: number;
  sauce?: number;
  cheeseNA?: boolean;
  vegNA?: boolean;
  sauceNA?: boolean;
};

type SearchIndexManifest = {
  version: 1;
  chunkIds: string[];
  entryChunk: Record<string, string>;
  updatedAt: Timestamp;
};

type SearchIndexChunkDoc = {
  entries: Record<string, SearchIndexEntry>;
};

type CachedSearchIndex = {
  updatedAtMs: number;
  entries: SearchIndexEntry[];
};

export function burgerSearchHaystack(entry: SearchIndexEntry): string {
  return [
    entry.venue,
    entry.burgerName,
    entry.address,
    entry.notes,
    entry.cookType,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function searchEntryToBurger(entry: SearchIndexEntry): Burger {
  return {
    id: entry.id,
    slug: entry.slug,
    venue: entry.venue,
    burgerName: entry.burgerName,
    address: entry.address,
    image: entry.image,
    imageCard: entry.imageCard,
    total: entry.total,
    appearance: entry.appearance,
    bun: entry.bun,
    meat: entry.meat,
    cheese: entry.cheese,
    veg: entry.veg,
    sauce: entry.sauce,
    cheeseNA: entry.cheeseNA,
    vegNA: entry.vegNA,
    sauceNA: entry.sauceNA,
    timestamp: {
      seconds: entry.timestampSeconds,
    } as unknown as Burger['timestamp'],
  };
}

const TEXT_FIELDS = [
  'slug',
  'venue',
  'burgerName',
  'address',
  'notes',
  'cookType',
  'image',
  'imageCard',
] as const;
const RATING_FIELDS = [
  'total',
  'appearance',
  'bun',
  'meat',
  'cheese',
  'veg',
  'sauce',
] as const;
const NOT_APPLICABLE_FIELDS = ['cheeseNA', 'vegNA', 'sauceNA'] as const;

/** Firestore rejects `undefined` on optional fields — omit them entirely. */
export function buildSearchIndexEntry(burger: Burger): SearchIndexEntry {
  const seconds =
    (burger.timestamp as { seconds?: number } | undefined)?.seconds ?? 0;

  const entry: SearchIndexEntry = {
    id: burger.id ?? '',
    timestampSeconds: seconds,
  };

  for (const field of TEXT_FIELDS) {
    const value = burger[field];
    if (value && typeof value === 'string') entry[field] = value;
  }
  for (const field of RATING_FIELDS) {
    const value = burger[field];
    if (value != null) entry[field] = value;
  }
  for (const field of NOT_APPLICABLE_FIELDS) {
    if (burger[field]) entry[field] = true;
  }

  return entry;
}

function readSessionCache(): CachedSearchIndex | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedSearchIndex;
  } catch {
    return null;
  }
}

function writeSessionCache(entries: SearchIndexEntry[], updatedAtMs: number) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      CACHE_STORAGE_KEY,
      JSON.stringify({ updatedAtMs, entries })
    );
  } catch {
    // Quota or private mode — ignore.
  }
}

async function fetchManifest(): Promise<SearchIndexManifest | null> {
  const snap = await getDoc(doc(database, MANIFEST_PATH));
  if (!snap.exists()) return null;
  return snap.data() as SearchIndexManifest;
}

function chunkDocRef(chunkId: string) {
  return doc(database, 'meta', 'searchIndex', 'chunks', chunkId);
}

async function fetchEntriesFromChunks(
  manifest: SearchIndexManifest
): Promise<SearchIndexEntry[]> {
  const chunkSnaps = await Promise.all(
    manifest.chunkIds.map((chunkId) => getDoc(chunkDocRef(chunkId)))
  );
  return chunkSnaps.flatMap((chunkSnap) =>
    chunkSnap.exists()
      ? Object.values((chunkSnap.data() as SearchIndexChunkDoc).entries ?? {})
      : []
  );
}

/** Load compact search rows (cached per manifest `updatedAt`). */
export async function fetchSearchIndexEntries(): Promise<SearchIndexEntry[]> {
  const manifest = await fetchManifest();
  if (!manifest) return [];

  const updatedAtMs = manifest.updatedAt.toMillis();
  const cached = readSessionCache();
  if (cached?.updatedAtMs === updatedAtMs) {
    return cached.entries;
  }

  const entries = await fetchEntriesFromChunks(manifest);
  writeSessionCache(entries, updatedAtMs);
  return entries;
}

/** Reads the index now; the returned function writes the review's entry. */
export async function prepareSearchIndexSave(
  transaction: Transaction,
  burger: Burger
): Promise<() => void> {
  const burgerId = burger.id;
  if (!burgerId) throw new Error('A review needs an id to be searchable.');

  const manifestRef = doc(database, MANIFEST_PATH);
  const manifestSnap = await transaction.get(manifestRef);
  if (!manifestSnap.exists()) {
    console.warn(`${MANIFEST_PATH} is missing. Run \`yarn rebuild:meta\`.`);
    return () => undefined;
  }

  const manifest = manifestSnap.data() as SearchIndexManifest;
  const knownChunkId = manifest.entryChunk[burgerId];
  let chunkId = knownChunkId ?? manifest.chunkIds.at(-1) ?? String(0);

  const chunkSnap = await transaction.get(chunkDocRef(chunkId));
  let entries = chunkSnap.exists()
    ? ((chunkSnap.data() as SearchIndexChunkDoc).entries ?? {})
    : {};

  if (!knownChunkId && Object.keys(entries).length >= CHUNK_MAX_ENTRIES) {
    chunkId = String(manifest.chunkIds.length);
    entries = {};
  }

  return () => {
    transaction.set(chunkDocRef(chunkId), {
      entries: { ...entries, [burgerId]: buildSearchIndexEntry(burger) },
    });
    transaction.set(manifestRef, {
      ...manifest,
      chunkIds: manifest.chunkIds.includes(chunkId)
        ? manifest.chunkIds
        : [...manifest.chunkIds, chunkId],
      entryChunk: { ...manifest.entryChunk, [burgerId]: chunkId },
      updatedAt: Timestamp.now(),
    });
  };
}

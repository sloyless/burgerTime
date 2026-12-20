import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createBurger, updateBurger } from 'libs/saveBurger';
import type { Burger } from 'utils/types';

import { buildCollectionSummary } from '../../scripts/lib/rebuild-site-meta.mjs';
import { fake, Timestamp } from 'test-utils/fakeFirestore';

vi.mock('firebase/firestore', () => import('test-utils/fakeFirestore'));
vi.mock('utils/firebase', () => ({ database: {} }));

const SUMMARY = 'meta/collectionSummary';
const MANIFEST = 'meta/searchIndex';
const chunkPath = (id: string) => `meta/searchIndex/chunks/${id}`;

function review(overrides: Partial<Burger> = {}): Burger {
  return {
    venue: 'Corner Bistro',
    burgerName: 'Bistro Burger',
    appearance: 4,
    bun: 4,
    meat: 5,
    cheese: 4,
    veg: 3,
    sauce: 3,
    total: 75,
    slug: 'corner-bistro-bistro-burger-2026-01-02',
    timestamp: Timestamp.fromDate(new Date('2026-01-02T12:00:00Z')),
    ...overrides,
  } as Burger;
}

function storedReviews() {
  return [...fake.docs]
    .filter(([path]) => path.startsWith('burgers/'))
    .map(([path, data]) => ({ ...data, id: path.slice('burgers/'.length) }));
}

/** The saved stats must equal stats counted from scratch. */
function expectStatsToMatchReviews() {
  const saved = { ...fake.docs.get(SUMMARY) };
  const counted: Record<string, unknown> = {
    ...buildCollectionSummary(storedReviews()),
  };
  delete saved.updatedAt;
  delete counted.updatedAt;
  expect(saved).toEqual(counted);
}

function indexedEntry(id: string, chunk = '0') {
  const entries = fake.docs.get(chunkPath(chunk))?.entries as
    Record<string, Record<string, unknown>> | undefined;
  return entries?.[id];
}

beforeEach(() => {
  fake.reset();
  fake.docs.set(SUMMARY, { ...buildCollectionSummary([]), updatedAt: 0 });
  fake.docs.set(MANIFEST, {
    version: 1,
    chunkIds: ['0'],
    entryChunk: {},
    updatedAt: Timestamp.now(),
  });
  fake.docs.set(chunkPath('0'), { entries: {} });
});

describe('createBurger', () => {
  test('saves the review, stats and search entry together', async () => {
    const saved = await createBurger(review());

    expect(storedReviews()).toHaveLength(1);
    expect(fake.docs.get(`burgers/${saved.id}`)).not.toHaveProperty('id');
    expect(indexedEntry(saved.id!)).toMatchObject({ venue: 'Corner Bistro' });
    expectStatsToMatchReviews();
  });

  test('changes nothing when the save fails', async () => {
    const before = new Map(fake.docs);
    fake.failCommit = true;

    await expect(createBurger(review())).rejects.toThrow('Commit failed');
    expect(fake.docs).toEqual(before);
  });

  test('starts a new search chunk when the last one is full', async () => {
    const entries = Object.fromEntries(
      Array.from({ length: 250 }, (_, i) => [`old${i}`, { id: `old${i}` }])
    );
    fake.docs.set(chunkPath('0'), { entries });

    const saved = await createBurger(review());

    expect(indexedEntry(saved.id!, '1')).toBeDefined();
    expect(fake.docs.get(chunkPath('0'))).toEqual({ entries });
    expect(fake.docs.get(MANIFEST)).toMatchObject({ chunkIds: ['0', '1'] });
  });

  test('still saves the review when the stats and index are missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fake.docs.clear();

    await createBurger(review());
    expect([...fake.docs.keys()]).toHaveLength(1);
  });
});

describe('updateBurger', () => {
  test('moves the stats to the new venue, year and score', async () => {
    await createBurger(review({ venue: 'JG Melon' }));
    const { id } = await createBurger(review());

    await updateBurger(
      id!,
      review({
        venue: 'Minetta Tavern',
        meat: 1,
        timestamp: Timestamp.fromDate(
          new Date('2025-06-01T12:00:00Z')
        ) as unknown as Burger['timestamp'],
      })
    );

    expect(indexedEntry(id!)).toMatchObject({ venue: 'Minetta Tavern' });
    expectStatsToMatchReviews();
  });

  test('uses the stored review, not a stale copy, as the starting point', async () => {
    const { id } = await createBurger(review());
    await updateBurger(id!, review({ venue: 'First edit' }));
    await updateBurger(id!, review({ venue: 'Second edit' }));
    expectStatsToMatchReviews();
  });

  test('drops the medium photo only when the photo changes', async () => {
    const photos = {
      image: 'burgers/a.jpg',
      imageMedium: 'burgers/a_medium.webp',
    };
    const { id } = await createBurger(review(photos));
    const path = `burgers/${id}`;

    await updateBurger(id!, review({ image: photos.image }));
    expect(fake.docs.get(path)).toMatchObject(photos);

    await updateBurger(id!, review({ image: 'burgers/b.jpg' }));
    expect(fake.docs.get(path)).not.toHaveProperty('imageMedium');
  });

  test('rejects a review that was deleted', async () => {
    await expect(updateBurger('gone', review())).rejects.toThrow(
      'no longer exists'
    );
  });
});

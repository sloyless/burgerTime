/** `scripts/lib` repeats some app logic in plain JS. These keep the two equal. */
import { describe, expect, test, vi } from 'vitest';

import { calculateScore, getDisplayScore } from 'functions';
import { companionMediumStoragePath } from 'libs/burgerPhotoRefs';
import { buildSearchIndexEntry } from 'libs/searchIndex';
import type { Burger } from 'utils/types';

import { mediumObjectPath } from '../scripts/lib/burger-photos.mjs';
import { buildSearchIndexEntry as scriptSearchEntry } from '../scripts/lib/rebuild-site-meta.mjs';
import {
  calculateScore as scriptScore,
  getDisplayScore as scriptDisplayScore,
} from '../scripts/lib/scoring.mjs';

vi.mock('firebase/firestore', () => import('./support/fakeFirestore'));
vi.mock('utils/firebase', () => ({ database: {} }));

const perfect = { appearance: 5, bun: 5, meat: 5, cheese: 5, veg: 5, sauce: 5 };
const mixed = { appearance: 2, bun: 3, meat: 4, cheese: 1, veg: 5, sauce: 3 };

const cases: Array<[string, Partial<Burger>, number]> = [
  ['perfect', perfect, 100],
  [
    'all ones',
    { ...perfect, appearance: 1, bun: 1, meat: 1, cheese: 1, veg: 1, sauce: 1 },
    0,
  ],
  ['mixed', mixed, 51],
  ['no cheese', { ...mixed, cheeseNA: true }, 68],
  [
    'nothing optional',
    { ...mixed, cheeseNA: true, vegNA: true, sauceNA: true },
    63,
  ],
  ['no ratings', {}, 0],
];

describe('scores', () => {
  test.each(cases)('%s', (_name, ratings, expected) => {
    expect(calculateScore(ratings as Burger)).toBe(expected);
    expect(scriptScore(ratings)).toBe(expected);
  });

  test('fall back to the stored total when there are no ratings', () => {
    expect(getDisplayScore({ total: 82 } as Burger)).toBe(82);
    expect(scriptDisplayScore({ total: 82 })).toBe(82);
  });
});

test('search entries match', () => {
  const burger = {
    ...mixed,
    id: 'abc',
    slug: 'a-b-2026-01-02',
    venue: 'A',
    burgerName: 'B',
    address: 'NYC',
    notes: 'Good',
    cookType: 'Smash',
    image: 'burgers/a.jpg',
    imageCard: 'burgers/a_card.webp',
    total: 51,
    price: 12,
    vegNA: true,
    cheeseNA: false,
    timestamp: { seconds: 1767355200 },
  };
  expect(scriptSearchEntry(burger)).toEqual(
    buildSearchIndexEntry(burger as unknown as Burger)
  );
});

test('medium photo paths match', () => {
  for (const path of ['burgers/abc.jpeg', 'burgers/a.b.webp']) {
    expect(mediumObjectPath(path)).toBe(companionMediumStoragePath(path));
  }
});

/** The script repeats the search entries from the app in plain JS. This keeps the two equal. */
import { expect, test, vi } from 'vitest';

import { buildSearchIndexEntry } from 'libs/searchIndex';
import type { Burger } from 'utils/types';

import { buildSearchIndexEntry as scriptSearchEntry } from './rebuild-site-meta.mjs';

vi.mock('firebase/firestore', () => import('test-utils/fakeFirestore'));
vi.mock('utils/firebase', () => ({ database: {} }));

const mixed = { appearance: 2, bun: 3, meat: 4, cheese: 1, veg: 5, sauce: 3 };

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

import { expect, test, vi } from 'vitest';

import { buildSearchIndexEntry } from 'libs/searchIndex';
import { makeBurger } from 'test-utils/burger';
import type { Burger } from 'utils/types';

vi.mock('utils/firebase', () => ({ database: {} }));

test('copies what search needs and leaves out empty fields', () => {
  const burger = makeBurger({
    cheese: 0,
    cheeseNA: true,
    cookType: '',
    image: { not: 'text' } as unknown as string,
    imageMedium: 'not searched',
    notes: undefined,
    vegNA: false,
  });
  expect(buildSearchIndexEntry(burger)).toEqual({
    address: '331 W 4th St, New York, NY 10014',
    appearance: 4,
    bun: 4,
    burgerName: 'Bistro Burger',
    cheese: 0,
    cheeseNA: true,
    id: 'abcdefghij0123456789',
    imageCard: burger.imageCard,
    meat: 4,
    sauce: 4,
    slug: 'corner-bistro-bistro-burger-2026-01-02',
    timestampSeconds: 1767355200,
    total: 75,
    veg: 4,
    venue: 'Corner Bistro',
  });
});

test('a review with almost nothing still gets an entry', () => {
  expect(buildSearchIndexEntry({} as Burger)).toEqual({
    id: '',
    timestampSeconds: 0,
  });
});

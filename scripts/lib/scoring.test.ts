/** The script repeats the scoring from the app in plain JS. This keeps the two equal. */
import { describe, expect, test } from 'vitest';

import { calculateScore, getDisplayScore } from 'functions';
import type { Burger } from 'utils/types';

import {
  calculateScore as scriptScore,
  getDisplayScore as scriptDisplayScore,
} from './scoring.mjs';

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

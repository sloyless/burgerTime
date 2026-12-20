import { describe, expect, test } from 'vitest';

import {
  calculateScore,
  isBurgerScoreCategoryActive,
} from 'functions/burgerScore';
import type { Burger } from 'utils/types';

const all = (stars: number): Burger => ({
  appearance: stars,
  bun: stars,
  meat: stars,
  cheese: stars,
  veg: stars,
  sauce: stars,
});

describe('calculateScore', () => {
  test.each([
    [1, 0],
    [2, 25],
    [3, 50],
    [4, 75],
    [5, 100],
  ])('%s stars everywhere scores %s', (stars, expected) => {
    expect(calculateScore(all(stars))).toBe(expected);
  });

  test('meat counts six times as much as appearance', () => {
    expect(calculateScore({ ...all(1), meat: 5 })).toBe(30);
    expect(calculateScore({ ...all(1), appearance: 5 })).toBe(5);
  });

  test('a category marked N/A is left out, even if it has stars', () => {
    const burger = { ...all(5), cheese: 1 };
    expect(calculateScore(burger)).toBe(75);
    expect(calculateScore({ ...burger, cheeseNA: true })).toBe(100);
  });

  test.each([undefined, 0, 6, NaN])('ignores a rating of %s', (cheese) => {
    expect(calculateScore({ ...all(5), cheese })).toBe(100);
  });

  test('is 0 when nothing is rated', () => {
    expect(calculateScore({})).toBe(0);
    expect(calculateScore(undefined as unknown as Burger)).toBe(0);
  });
});

test('only cheese, vegetables and sauces can be N/A', () => {
  const burger = { cheeseNA: true, vegNA: true, sauceNA: true };
  const active = (
    ['appearance', 'bun', 'meat', 'cheese', 'veg', 'sauce'] as const
  ).filter((category) => isBurgerScoreCategoryActive(burger, category));
  expect(active).toEqual(['appearance', 'bun', 'meat']);
});

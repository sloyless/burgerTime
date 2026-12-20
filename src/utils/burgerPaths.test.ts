import { describe, expect, test } from 'vitest';

import { generateBurgerSlugBase, getBurgerPath } from 'utils/burgerPaths';
import { parseBurgerSlugParam } from 'utils/burgerUrlSegment';
import type { Burger } from 'utils/types';

describe('review links', () => {
  test.each([
    [
      'Café Luxembourg',
      'Crème & Brie',
      'cafe-luxembourg-creme-brie-2026-01-02',
    ],
    ["Joe's", undefined, 'joe-s-2026-01-02'],
    [undefined, undefined, 'burger-review-2026-01-02'],
  ])('slug for %s / %s', (venue, name, expected) => {
    const slug = generateBurgerSlugBase(venue, name, '2026-01-02');
    expect(slug).toBe(expected);
    expect(parseBurgerSlugParam(slug)).toBe(slug);
  });

  test('reviews without a slug or date link by id', () => {
    expect(getBurgerPath({ id: 'abc', venue: 'A' } as Burger)).toBe(
      '/burger/abc'
    );
  });
});

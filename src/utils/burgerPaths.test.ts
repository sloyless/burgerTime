import { describe, expect, test } from 'vitest';

import {
  generateBurgerSlugBase,
  getBurgerPath,
  getCanonicalBurgerSlug,
} from 'utils/burgerPaths';
import { parseBurgerSlugParam } from 'utils/burgerUrlSegment';
import type { Burger } from 'utils/types';

const DOCUMENT_ID = 'abcdefghij0123456789';
const timestamp = { seconds: 1767355200 } as unknown as Burger['timestamp'];

describe('review links', () => {
  test.each([
    [
      'Café Luxembourg',
      'Crème & Brie',
      'cafe-luxembourg-creme-brie-2026-01-02',
    ],
    ["Joe's", undefined, 'joe-s-2026-01-02'],
    [undefined, undefined, 'burger-review-2026-01-02'],
    ['  -- Shake Shack!! --', '...', 'shake-shack-2026-01-02'],
    ['---', '***', 'burger-review-2026-01-02'],
  ])('slug for %s / %s', (venue, name, expected) => {
    const slug = generateBurgerSlugBase(venue, name, '2026-01-02');
    expect(slug).toBe(expected);
    expect(parseBurgerSlugParam(slug)).toBe(slug);
  });

  test('use the saved slug', () => {
    const burger = { id: DOCUMENT_ID, slug: 'saved', venue: 'A', timestamp };
    expect(getBurgerPath(burger)).toBe('/burger/saved');
    expect(getCanonicalBurgerSlug(burger)).toBe('saved');
  });

  test('build a slug for older reviews without one', () => {
    const burger = { id: DOCUMENT_ID, venue: 'A', burgerName: 'B', timestamp };
    expect(getBurgerPath(burger)).toBe('/burger/a-b-2026-01-02');
    expect(getCanonicalBurgerSlug(burger)).toBe('a-b-2026-01-02');
  });

  test('use the id for reviews without a slug or date', () => {
    expect(getBurgerPath({ id: 'abc', venue: 'A' })).toBe('/burger/abc');
    expect(getCanonicalBurgerSlug({ id: DOCUMENT_ID, venue: 'A' })).toBe(
      DOCUMENT_ID
    );
    expect(getCanonicalBurgerSlug({ venue: 'A Place' })).toBe('a-place');
    expect(getCanonicalBurgerSlug({ venue: '!!!' })).toBe('burger-review');
  });

  test('go home when there is no review id', () => {
    expect(getBurgerPath({ venue: 'A', slug: 'a' })).toBe('/');
  });
});

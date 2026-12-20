import { describe, expect, test } from 'vitest';

import { buildBurgerPageMeta } from 'libs/burgerPageMeta';
import { restaurantPriceRangeFromLevel } from 'utils/burgerPriceRange';
import { postalAddressFromText } from 'utils/schemaPostalAddress';
import type { Burger } from 'utils/types';

const photo = (name: string) =>
  `https://firebasestorage.googleapis.com/v0/b/x/o/burgers%2F${name}?alt=media&token=t`;

const burger = {
  id: 'abc',
  slug: 'a-b-2026-01-02',
  venue: 'A',
  burgerName: 'B',
  address: '101 E 19th St, New York, NY 10003',
  price: 2,
  total: 80,
  image: photo('a.jpg'),
  imageMedium: photo('a_medium.webp'),
  timestamp: { seconds: 1767355200 },
} as unknown as Burger;

function reviewSchema(input: Burger) {
  const meta = buildBurgerPageMeta(input, input.slug!);
  const graph = meta.jsonLd?.['@graph'] as Array<Record<string, unknown>>;
  return { meta, review: graph.find((node) => node['@type'] === 'Review')! };
}

describe('review page metadata', () => {
  test('shares the medium photo and describes the restaurant', () => {
    const { meta, review } = reviewSchema(burger);
    expect(meta.image).toBe(burger.imageMedium);
    expect(review).toMatchObject({
      url: 'https://burgertime.app/burger/a-b-2026-01-02',
      itemReviewed: { name: 'A', priceRange: '$$', image: burger.imageMedium },
      reviewRating: { ratingValue: 80 },
    });
  });

  test('shares the original when the medium copy is of an older photo', () => {
    const { meta } = reviewSchema({ ...burger, image: photo('new.jpg') });
    expect(meta.image).toBe(photo('new.jpg'));
  });

  test('leaves the image out when there is no photo', () => {
    const { meta, review } = reviewSchema({
      ...burger,
      image: undefined,
      imageMedium: undefined,
    });
    expect(meta.image).toBeUndefined();
    expect(review.itemReviewed).not.toHaveProperty('image');
  });
});

test('addresses are split when they follow the usual format', () => {
  expect(postalAddressFromText('101 E 19th St, New York, ny 10003 ')).toEqual({
    '@type': 'PostalAddress',
    streetAddress: '101 E 19th St',
    addressLocality: 'New York',
    addressRegion: 'NY',
    postalCode: '10003',
    addressCountry: 'US',
  });
  expect(postalAddressFromText('Somewhere')).toMatchObject({
    streetAddress: 'Somewhere',
  });
});

test.each([
  [undefined, undefined],
  [0, undefined],
  [1, '$'],
  [5, '$$$$$'],
  [6, undefined],
])('price level %s is %s', (level, expected) => {
  expect(restaurantPriceRangeFromLevel(level)).toBe(expected);
});

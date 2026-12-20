import { describe, expect, test } from 'vitest';

import {
  companionMediumStoragePath,
  pickBurgerImageReference,
} from 'libs/burgerPhotoRefs';
import { buildSitemapXml } from 'libs/sitemapXml';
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

  test.each(['../admin', 'a b', '%E0%A4%A', '', undefined])(
    'rejects %s',
    (value) => {
      expect(parseBurgerSlugParam(value)).toBeNull();
    }
  );
});

test('the sitemap lists the fixed pages and every review', () => {
  const xml = buildSitemapXml([
    { id: '1', slug: 'b-2026-01-02', timestamp: { seconds: 1767355200 } },
    { id: '2', slug: 'a&b' },
  ]);
  const links = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(links).toEqual([
    'https://burgertime.app/',
    'https://burgertime.app/about',
    'https://burgertime.app/burger/a&amp;b',
    'https://burgertime.app/burger/b-2026-01-02',
  ]);
  expect(xml).toContain('<lastmod>2026-01-02</lastmod>');
});

describe('photos', () => {
  const image = 'burgers/a.jpg';

  test('review pages use the medium copy only for the current photo', () => {
    const medium = companionMediumStoragePath(image)!;
    expect(
      pickBurgerImageReference({ image, imageMedium: medium }, 'detail')
    ).toBe(medium);
    expect(
      pickBurgerImageReference(
        { image: 'burgers/new.jpg', imageMedium: medium },
        'detail'
      )
    ).toBe('burgers/new.jpg');
  });

  test('lists use the card', () => {
    const imageCard = 'burgers/a_card.webp';
    expect(pickBurgerImageReference({ image, imageCard }, 'cardFull')).toBe(
      imageCard
    );
  });
});

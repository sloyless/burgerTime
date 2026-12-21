import { expect, test } from 'vitest';

import { buildSitemapXml } from 'libs/sitemapXml';

test('the sitemap lists the fixed pages and every review', () => {
  const xml = buildSitemapXml([
    { id: '1', slug: 'b-2026-01-02', timestamp: { seconds: 1767355200 } },
    { id: '2', slug: 'a&b' },
  ]);
  const links = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(links).toEqual([
    'https://burgertime.app/',
    'https://burgertime.app/reviews',
    'https://burgertime.app/about',
    'https://burgertime.app/burger/a&amp;b',
    'https://burgertime.app/burger/b-2026-01-02',
  ]);
  expect(xml).toContain('<lastmod>2026-01-02</lastmod>');
});

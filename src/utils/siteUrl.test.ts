import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  buildAboutPageSchema,
  buildHomePageSchema,
  buildSiteAuthorSchema,
  getSiteAuthor,
  getSiteName,
  getSiteOrigin,
  toAbsoluteUrl,
} from 'utils/siteUrl';

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_SITE_URL', undefined));

describe('site address', () => {
  test('is the live site unless set', () => {
    expect(getSiteOrigin()).toBe('https://burgertime.app');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', ' https://test.example/ ');
    expect(getSiteOrigin()).toBe('https://test.example');
  });

  test.each([
    ['/about', 'https://burgertime.app/about'],
    ['about', 'https://burgertime.app/about'],
    ['https://other.example/a.jpg', 'https://other.example/a.jpg'],
  ])('%s becomes %s', (path, expected) => {
    expect(toAbsoluteUrl(path)).toBe(expected);
  });
});

test('the author links to the about page', () => {
  const author = getSiteAuthor();
  expect(author.url).toBe('https://burgertime.app/about');
  expect(buildSiteAuthorSchema()).toEqual({
    '@type': 'Person',
    name: author.name,
    sameAs: [...author.sameAs],
    url: author.url,
  });
  expect(getSiteName()).toBe('BurgerTime');
});

test('the home page names the site and its publisher', () => {
  const graph = buildHomePageSchema()['@graph'] as Record<string, unknown>[];
  expect(graph.map((node) => node['@type'])).toEqual([
    'WebSite',
    'Organization',
  ]);
  expect(graph[0]).toMatchObject({
    name: 'BurgerTime',
    url: 'https://burgertime.app/',
    publisher: { '@id': 'https://burgertime.app/#organization' },
  });
  expect(graph[1]['@id']).toBe('https://burgertime.app/#organization');
});

test('the about page is the author profile', () => {
  expect(buildAboutPageSchema()).toMatchObject({
    '@type': 'ProfilePage',
    url: 'https://burgertime.app/about',
    mainEntity: buildSiteAuthorSchema(),
  });
});

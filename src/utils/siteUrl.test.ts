import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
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

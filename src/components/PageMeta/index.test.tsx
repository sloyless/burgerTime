import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

import PageMeta from 'components/PageMeta';

const router = vi.hoisted(() => ({ asPath: '/' }));
vi.mock('next/router', () => ({ useRouter: () => router }));
// React puts these tags in the document's head by itself.
vi.mock('next/head', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

const contents = (name: string) =>
  [
    ...document.querySelectorAll(
      `meta[name="${name}"], meta[property="${name}"]`
    ),
  ].map((tag) => tag.getAttribute('content'));
const link = (rel: string) =>
  document.querySelector(`link[rel="${rel}"]`)?.getAttribute('href');

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', undefined);
  router.asPath = '/search?q=bun#top';
});

test('a plain page gets the site defaults', () => {
  render(<PageMeta title="Search" />);
  expect(document.title).toBe('Search :: BurgerTime');
  expect(contents('description')[0]).toContain('every cheeseburger');
  expect(link('canonical')).toBe('https://burgertime.app/search');
  expect(contents('og:url')).toEqual(['https://burgertime.app/search']);
  expect(contents('og:type')).toEqual(['website']);
  expect(contents('og:image')).toEqual(['https://burgertime.app/logo.png']);
  expect(contents('twitter:card')).toEqual(['summary']);
  expect(contents('robots')).toEqual([]);
  expect(link('prev')).toBeUndefined();
  expect(link('next')).toBeUndefined();
});

test('the site name is not repeated in the title', () => {
  render(<PageMeta title="About BurgerTime" />);
  expect(document.title).toBe('About BurgerTime');
});

test('a review page describes the article', () => {
  render(
    <PageMeta
      title="A"
      type="article"
      canonicalPath="/burger/a"
      image="https://x.example/a.jpg"
      publishedTime="2026-01-02T12:00:00.000Z"
      author={{
        name: 'Sam',
        sameAs: ['https://x.example/sam'],
        url: 'https://burgertime.app/about',
      }}
    />
  );
  expect(link('canonical')).toBe('https://burgertime.app/burger/a');
  expect(contents('author')).toEqual(['Sam']);
  expect(contents('article:published_time')).toEqual([
    '2026-01-02T12:00:00.000Z',
  ]);
  expect(contents('article:author')).toEqual([
    'https://burgertime.app/about',
    'https://x.example/sam',
  ]);
  expect(contents('twitter:card')).toEqual(['summary_large_image']);
  expect(contents('twitter:image')).toEqual(['https://x.example/a.jpg']);
  expect(contents('og:image:alt')).toEqual(['A :: BurgerTime']);
});

test('pages can be hidden from search engines and linked in order', () => {
  render(
    <PageMeta title="A" noIndex pagination={{ next: '/?p=3', prev: '/' }} />
  );
  expect(contents('robots')).toEqual(['noindex, nofollow']);
  expect(link('prev')).toBe('https://burgertime.app/');
  expect(link('next')).toBe('https://burgertime.app/?p=3');
});

test('review text cannot break out of the structured data', () => {
  const jsonLd = { reviewBody: '</script><script>alert(1)</script>' };
  render(<PageMeta title="A" jsonLd={jsonLd} />);
  const data = document.querySelector('script[type="application/ld+json"]');
  expect(data?.innerHTML).not.toContain('<');
  expect(JSON.parse(data?.innerHTML ?? '')).toEqual(jsonLd);
});

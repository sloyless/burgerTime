import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, test, vi } from 'vitest';

import BurgerPageMeta from 'components/BurgerPageMeta';
import { makeBurger } from 'test-utils/burger';

vi.mock('next/router', () => ({ useRouter: () => ({ asPath: '/' }) }));
vi.mock('next/head', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

const content = (selector: string) =>
  document.querySelector(selector)?.getAttribute('content');

test('describes the review', () => {
  render(<BurgerPageMeta burger={makeBurger()} urlSegment="x" />);
  expect(document.title).toBe('Corner Bistro — Bistro Burger :: BurgerTime');
  expect(content('meta[name="description"]')).toBe('Messy and great.');
  expect(content('meta[property="og:type"]')).toBe('article');
  expect(content('meta[property="og:url"]')).toMatch(
    /\/burger\/corner-bistro-bistro-burger-2026-01-02$/
  );
  expect(content('meta[name="robots"]')).toBeUndefined();
});

test('can be hidden from search engines', () => {
  render(<BurgerPageMeta burger={makeBurger()} urlSegment="x" noIndex />);
  expect(content('meta[name="robots"]')).toBe('noindex, nofollow');
});

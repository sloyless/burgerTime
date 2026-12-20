import { beforeEach, expect, test, vi } from 'vitest';

import { allocateBurgerSlug } from 'utils/burgerSlug';

type Filter = (slug: string) => boolean;

/** Review id → its slug. */
const reviews = vi.hoisted(() => new Map<string, string>());

vi.mock('utils/firebase', () => ({ database: {} }));
vi.mock('firebase/firestore', () => ({
  collection: () => ({}),
  getDocs: async (filters: Filter[]) => ({
    docs: [...reviews]
      .filter(([, slug]) => filters.every((filter) => filter(slug)))
      .map(([id, slug]) => ({ get: () => slug, id })),
  }),
  query: (_collection: unknown, ...filters: Filter[]) => filters,
  where:
    (_field: string, op: string, value: string): Filter =>
    (slug) =>
      op === '>=' ? slug >= value : slug < value,
}));

const allocate = (excludeId?: string) =>
  allocateBurgerSlug('A', 'B', '2026-01-02', excludeId);

beforeEach(() => reviews.clear());

test('uses the plain slug when it is free', async () => {
  reviews.set('other', 'a-b-2026-01-01').set('later', 'a-b-2026-01-03');
  expect(await allocate()).toBe('a-b-2026-01-02');
});

test('adds the next free number when it is taken', async () => {
  reviews.set('one', 'a-b-2026-01-02').set('two', 'a-b-2026-01-02-2');
  expect(await allocate()).toBe('a-b-2026-01-02-3');
});

test('fills the first gap in the numbers', async () => {
  reviews.set('one', 'a-b-2026-01-02').set('three', 'a-b-2026-01-02-3');
  expect(await allocate()).toBe('a-b-2026-01-02-2');
});

test('a review being edited keeps its own slug', async () => {
  reviews.set('one', 'a-b-2026-01-02');
  expect(await allocate('one')).toBe('a-b-2026-01-02');
  expect(await allocate('two')).toBe('a-b-2026-01-02-2');
});

import { beforeEach, expect, test, vi } from 'vitest';

import { allocateBurgerSlug } from 'utils/burgerSlug';

/** Slug → id of the review using it. */
const taken = vi.hoisted(() => new Map<string, string>());

vi.mock('utils/firebase', () => ({ database: {} }));
vi.mock('firebase/firestore', () => ({
  collection: () => ({}),
  getDocs: async (slug: string) => {
    const id = taken.get(slug);
    return { docs: id ? [{ id }] : [], empty: !id };
  },
  limit: () => undefined,
  query: (_collection: unknown, slug: string) => slug,
  where: (_field: string, _op: string, value: string) => value,
}));

const allocate = (excludeId?: string) =>
  allocateBurgerSlug('A', 'B', '2026-01-02', excludeId);

beforeEach(() => taken.clear());

test('uses the plain slug when it is free', async () => {
  expect(await allocate()).toBe('a-b-2026-01-02');
});

test('adds the next free number when it is taken', async () => {
  taken.set('a-b-2026-01-02', 'one').set('a-b-2026-01-02-2', 'two');
  expect(await allocate()).toBe('a-b-2026-01-02-3');
});

test('a review being edited keeps its own slug', async () => {
  taken.set('a-b-2026-01-02', 'one');
  expect(await allocate('one')).toBe('a-b-2026-01-02');
  expect(await allocate('two')).toBe('a-b-2026-01-02-2');
});

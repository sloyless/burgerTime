import { beforeEach, describe, expect, test, vi } from 'vitest';

import { fetchLatestReviewsPage } from 'libs/burgerQueries';
import {
  decodeReviewPageCursor,
  encodeReviewPageCursor,
} from 'libs/reviewPageCursor';

import { fake, Timestamp } from './support/fakeFirestore';

vi.mock('firebase/firestore', () => import('./support/fakeFirestore'));
vi.mock('utils/firebase', () => ({ database: {} }));

const PAGE_SIZE = 10;
const id = (n: number) => `r${String(n).padStart(2, '0')}`;
const page = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => id(first + i));

async function idsOnPage(
  n: number,
  options?: Parameters<typeof fetchLatestReviewsPage>[2]
) {
  const result = await fetchLatestReviewsPage(n, PAGE_SIZE, options);
  return { ...result, ids: result.items.map((item) => item.id) };
}

/** 34 reviews, r01 newest. r20 and r21 share a date across a page break. */
beforeEach(() => {
  fake.reset();
  for (let n = 1; n <= 34; n += 1) {
    const day = n === 20 ? 21 : n;
    const docId = n === 20 ? id(21) : n === 21 ? id(20) : id(n);
    fake.docs.set(`burgers/${docId}`, {
      timestamp: new Timestamp(1_000_000 - day * 1000),
    });
  }
});

describe('fetchLatestReviewsPage', () => {
  test('jumps straight to a page that was never visited', async () => {
    const { ids, discoveredCursors } = await idsOnPage(4);
    expect(ids).toEqual(page(31, 34));
    expect([...discoveredCursors.keys()]).toEqual([2, 3, 4]);
  });

  test('lists every review once across all pages', async () => {
    const all: Array<string | undefined> = [];
    for (let n = 1; n <= 4; n += 1) all.push(...(await idsOnPage(n)).ids);
    expect(all).toHaveLength(34);
    expect(new Set(all).size).toBe(34);
  });

  test('continues from the nearest known page', async () => {
    const { discoveredCursors } = await idsOnPage(3);
    fake.documentReads = 0;

    const { ids } = await idsOnPage(4, { storedCursors: discoveredCursors });
    expect(ids).toEqual(page(31, 34));
    expect(fake.documentReads).toBe(PAGE_SIZE + 4);
  });

  test('uses the cursor in the link without extra reads', async () => {
    const { discoveredCursors } = await idsOnPage(2);
    fake.documentReads = 0;

    const { ids } = await idsOnPage(2, {
      afterParam: discoveredCursors.get(2),
    });
    expect(ids).toEqual(page(11, 19).concat(id(21)));
    expect(fake.documentReads).toBe(PAGE_SIZE);
  });

  test('ignores a broken cursor in the link', async () => {
    expect((await idsOnPage(4, { afterParam: 'nonsense' })).ids).toEqual(
      page(31, 34)
    );
  });

  test.each([5, 1_000_000_000, Infinity])(
    'returns nothing past the end (page %s)',
    async (n) => {
      expect((await idsOnPage(n)).ids).toEqual([]);
    }
  );
});

test('page cursors survive encoding', () => {
  const cursor = { timestampSeconds: 1767355200, documentId: 'a:b' };
  expect(decodeReviewPageCursor(encodeReviewPageCursor(cursor))).toEqual(
    cursor
  );
  expect(decodeReviewPageCursor('x')).toBeNull();
  expect(decodeReviewPageCursor('12:')).toBeNull();
});

import { expect, test } from 'vitest';

import {
  decodeReviewPageCursor,
  encodeReviewPageCursor,
} from 'libs/reviewPageCursor';

test('page cursors survive encoding', () => {
  const cursor = { timestampSeconds: 1767355200, documentId: 'a:b' };
  expect(decodeReviewPageCursor(encodeReviewPageCursor(cursor))).toEqual(
    cursor
  );
  expect(decodeReviewPageCursor('x')).toBeNull();
  expect(decodeReviewPageCursor('12:')).toBeNull();
});

import { describe, expect, test } from 'vitest';

import {
  extractLegacyDocumentIdFromSlug,
  isValidBurgerUrlSegment,
  looksLikeFirestoreDocumentId,
  parseBurgerSlugParam,
} from 'utils/burgerUrlSegment';

const DOCUMENT_ID = 'abcdefGHIJ0123456789';

describe('parseBurgerSlugParam', () => {
  test.each([
    '../admin',
    'a b',
    '%E0%A4%A',
    'a--b',
    '-a',
    '',
    undefined,
    ['a', 'b'],
  ])('rejects %s', (value) => {
    expect(parseBurgerSlugParam(value)).toBeNull();
  });

  test.each(['a-b-2026-01-02', DOCUMENT_ID])('accepts %s', (value) => {
    expect(parseBurgerSlugParam(value)).toBe(value);
  });
});

test('segments are limited to 220 characters', () => {
  expect(isValidBurgerUrlSegment('a'.repeat(220))).toBe(true);
  expect(isValidBurgerUrlSegment('a'.repeat(221))).toBe(false);
});

test('document ids are exactly 20 letters and numbers', () => {
  expect(looksLikeFirestoreDocumentId(DOCUMENT_ID)).toBe(true);
  expect(looksLikeFirestoreDocumentId(`${DOCUMENT_ID}a`)).toBe(false);
  expect(looksLikeFirestoreDocumentId('abc-defghij012345678')).toBe(false);
});

test.each([
  [DOCUMENT_ID, DOCUMENT_ID],
  [`corner-bistro-${DOCUMENT_ID}`, DOCUMENT_ID],
  ['corner-bistro-2026-01-02', null],
  ['corner', null],
])('the old document id in %s is %s', (segment, expected) => {
  expect(extractLegacyDocumentIdFromSlug(segment)).toBe(expected);
});

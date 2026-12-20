import { expect, test } from 'vitest';

import { docToServerBurger, serverBurgerToBurger } from 'utils/serverBurger';

test('keeps only known, plain values that can be sent to the page', () => {
  const burger = docToServerBurger('abc', {
    cheeseNA: false,
    id: 'something else',
    image: { not: 'a string' },
    meat: 0,
    notes: null,
    secret: 'x',
    venue: 'A',
  });
  expect(JSON.parse(JSON.stringify(burger))).toEqual({
    cheeseNA: false,
    id: 'abc',
    meat: 0,
    venue: 'A',
  });
});

test.each([
  ['a Firestore timestamp', { seconds: 5, nanoseconds: 1 }, { seconds: 5 }],
  ['a serialized timestamp', { _seconds: 5 }, { seconds: 5 }],
  ['no date', undefined, undefined],
  ['something else', 'today', undefined],
])('reads the date from %s', (_name, timestamp, expected) => {
  expect(docToServerBurger('abc', { timestamp }).timestamp).toEqual(expected);
});

test('is used as a review as it is', () => {
  const burger = docToServerBurger('abc', { venue: 'A' });
  expect(serverBurgerToBurger(burger)).toBe(burger);
});

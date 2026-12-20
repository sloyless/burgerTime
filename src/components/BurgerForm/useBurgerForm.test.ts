import { afterEach, describe, expect, test, vi } from 'vitest';

import { calculateScore } from 'functions';
import { makeBurger } from 'test-utils/burger';

import {
  areBurgerFormValuesEqual,
  burgerDocumentToFormValues,
  burgerFormValuesToScoreInput,
  emptyBurgerFormValues,
} from './useBurgerForm';

afterEach(() => vi.useRealTimers());

test('a new review starts empty, with the current UTC date', () => {
  vi.useFakeTimers({ now: new Date('2026-03-08T23:30:00Z') });
  const values = emptyBurgerFormValues();
  expect(values.reviewDate).toBe('2026-03-08');
  expect(calculateScore(burgerFormValuesToScoreInput(values))).toBe(0);
});

describe('editing a saved review', () => {
  test('fills in the form', () => {
    expect(burgerDocumentToFormValues(makeBurger())).toMatchObject({
      cheese: 4,
      cheeseNA: false,
      reviewDate: '2026-01-02',
      venue: 'Corner Bistro',
    });
  });

  test('missing values become empty ones', () => {
    expect(burgerDocumentToFormValues({})).toEqual({
      ...emptyBurgerFormValues(),
      imageCard: undefined,
      reviewDate: '',
    });
  });

  test.each(['cheese', 'veg', 'sauce'] as const)(
    'keeps the same score when %s is N/A',
    (category) => {
      const burger = makeBurger({ [category]: 1, [`${category}NA`]: true });
      const input = burgerFormValuesToScoreInput(
        burgerDocumentToFormValues(burger)
      );
      expect(calculateScore(input)).toBe(75);
    }
  );
});

describe('areBurgerFormValuesEqual', () => {
  const values = burgerDocumentToFormValues(makeBurger());

  test('notices a change in any field', () => {
    for (const [key, value] of Object.entries(values)) {
      const changed =
        typeof value === 'boolean'
          ? !value
          : typeof value === 'number'
            ? value + 1
            : `${value}!`;
      expect(
        areBurgerFormValuesEqual(values, { ...values, [key]: changed }),
        key
      ).toBe(false);
    }
  });

  test('treats missing and empty values as the same', () => {
    const empty = emptyBurgerFormValues();
    expect(
      areBurgerFormValuesEqual(empty, {
        ...empty,
        cheeseNA: undefined as unknown as boolean,
        image: '',
        price: undefined as unknown as number,
      })
    ).toBe(true);
  });
});

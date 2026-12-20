import { describe, expect, test } from 'vitest';

import {
  calculateScoreColor,
  calculateTimestamp,
  dateInputValueToUtcDate,
  getDisplayScore,
  getFormattedDate,
  timestampToDateInputValue,
} from 'functions';
import type { Burger } from 'utils/types';

describe('getDisplayScore', () => {
  test('prefers the ratings over the stored total', () => {
    expect(getDisplayScore({ meat: 5, total: 10 })).toBe(100);
  });

  test('uses the stored total when there are no ratings', () => {
    expect(getDisplayScore({ total: 82 })).toBe(82);
  });

  test('is 0 without either', () => {
    expect(getDisplayScore({})).toBe(0);
    expect(getDisplayScore({ total: NaN })).toBe(0);
    expect(getDisplayScore(undefined as unknown as Burger)).toBe(0);
  });
});

test.each([
  [100, 'bg-green-900'],
  [95, 'bg-green-900'],
  [94, 'bg-green-600'],
  [80, 'bg-green-600'],
  [79, 'bg-yellow-500'],
  [50, 'bg-yellow-500'],
  [49, 'bg-orange-500'],
  [20, 'bg-orange-500'],
  [19, 'bg-red-900'],
  [0, 'bg-red-900'],
])('a score of %s is %s', (score, color) => {
  expect(calculateScoreColor(score)).toBe(color);
});

describe('dates', () => {
  test('are shown as month and year, or in full', () => {
    const date = new Date('2026-01-02T12:00:00Z');
    expect(getFormattedDate(date)).toBe('Jan 2026');
    expect(getFormattedDate(date, true)).toBe('January 2, 2026');
    expect(getFormattedDate(undefined as unknown as Date)).toBeUndefined();
  });

  test('use the UTC day, wherever the visitor is', () => {
    const lastMoment = new Date('2026-01-31T23:59:59Z');
    expect(getFormattedDate(lastMoment, true)).toBe('January 31, 2026');
    expect(
      timestampToDateInputValue({ seconds: lastMoment.getTime() / 1000 })
    ).toBe('2026-01-31');
  });

  test('survive a round trip through the date picker', () => {
    const date = dateInputValueToUtcDate('2026-03-08');
    expect(date.toISOString()).toBe('2026-03-08T12:00:00.000Z');
    expect(timestampToDateInputValue({ seconds: date.getTime() / 1000 })).toBe(
      '2026-03-08'
    );
  });

  test('are empty when missing', () => {
    expect(timestampToDateInputValue()).toBe('');
    expect(timestampToDateInputValue({})).toBe('');
    expect(calculateTimestamp(0)).toBeUndefined();
  });
});

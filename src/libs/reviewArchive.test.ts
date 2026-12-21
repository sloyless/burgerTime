import { expect, test } from 'vitest';

import { buildReviewArchive } from 'libs/reviewArchive';

const day = (iso: string) => ({
  seconds: Date.parse(`${iso}T12:00:00Z`) / 1000,
});

test('reviews are grouped by year, newest first', () => {
  const archive = buildReviewArchive([
    { id: '1', slug: 'a', venue: 'A', timestamp: day('2024-03-01'), total: 70 },
    { id: '2', slug: 'b', venue: ' B ', timestamp: day('2025-11-22') },
    { id: '3', slug: 'c', venue: 'C', timestamp: day('2025-01-05'), total: 90 },
    { id: '4', slug: 'd' },
  ]);

  expect(archive.map((group) => group.year)).toEqual([2025, 2024, null]);
  expect(archive[0].reviews.map((review) => review.path)).toEqual([
    '/burger/b',
    '/burger/c',
  ]);
  expect(archive[0].reviews[0]).toMatchObject({
    venue: 'B',
    dateLabel: 'Nov 22',
    burgerName: null,
  });
  expect(archive[0].reviews[1].score).toBe(90);
  expect(archive[2].reviews[0]).toMatchObject({
    venue: 'Unknown venue',
    dateLabel: null,
  });
});

import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import HomeBurgerStats from 'components/HomeBurgerStats';

const row = (label: string) => screen.getByText(label).parentElement;

test('shows the totals', () => {
  render(
    <HomeBurgerStats
      stats={{
        averageScore: 72.345,
        busiestYear: { count: 12, year: 2019 },
        eliteCount: 4,
        reviewsThisYear: 3,
        uniqueVenues: 50,
      }}
    />
  );
  expect(row('Average score')).toHaveTextContent(/72\.3$/);
  expect(row('Unique venues')).toHaveTextContent(/50$/);
  expect(row('90+ club')).toHaveTextContent(/4$/);
  expect(row(`Reviews in ${new Date().getUTCFullYear()}`)).toHaveTextContent(
    /3$/
  );
  expect(row('Busiest year')).toHaveTextContent('2019 (12 reviews)');
});

test('leaves out years without reviews', () => {
  render(
    <HomeBurgerStats
      stats={{
        averageScore: 0,
        busiestYear: null,
        eliteCount: 0,
        reviewsThisYear: 0,
        uniqueVenues: 0,
      }}
    />
  );
  expect(screen.queryByText(/Reviews in/)).not.toBeInTheDocument();
  expect(screen.queryByText('Busiest year')).not.toBeInTheDocument();
});

import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';

import HomeReviewList from 'components/HomeReviewList';
import { makeBurger } from 'test-utils/burger';

test('lists the reviews, with a star on the top ten', () => {
  render(
    <HomeReviewList
      listItems={[
        makeBurger({ id: 'a', slug: 'first', venue: 'First' }),
        makeBurger({ id: 'b', slug: 'second', venue: 'Second' }),
      ]}
      topTenPaths={new Set(['/burger/second'])}
    />
  );
  const [first, second] = screen.getAllByRole('article');
  expect(within(first).getByRole('link', { name: 'First' })).toHaveAttribute(
    'href',
    '/burger/first'
  );
  expect(within(first).queryByTitle('Top 10 all-time')).toBeNull();
  expect(within(second).getByText('Second')).toBeInTheDocument();
  expect(within(second).getByTitle('Top 10 all-time')).toBeInTheDocument();
});

test('shows nothing without reviews', () => {
  const { container } = render(
    <HomeReviewList listItems={[]} topTenPaths={new Set()} />
  );
  expect(container).toBeEmptyDOMElement();
});

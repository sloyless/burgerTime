import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import EmptyState from 'components/EmptyState';

test('has a default message', () => {
  render(<EmptyState />);
  expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
});

test('shows the title and message', () => {
  render(<EmptyState title="No matches" message="Try another search." />);
  expect(screen.getByText('No matches')).toBeInTheDocument();
  expect(screen.getByText('Try another search.')).toBeInTheDocument();
});

import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import ErrorBoundary from 'components/ErrorBoundary';

function Broken(): never {
  throw new Error('broken');
}

test('shows the page when nothing is wrong', () => {
  render(<ErrorBoundary>Reviews</ErrorBoundary>);
  expect(screen.getByText('Reviews')).toBeInTheDocument();
});

test('offers a refresh when part of the page crashes', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Refresh page' })
  ).toBeInTheDocument();
  expect(log).toHaveBeenCalledWith(
    'Unhandled UI error:',
    expect.objectContaining({ message: 'broken' }),
    expect.any(String)
  );
});

import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import Loader from 'components/Loader';

test('shows a message and can reserve space', () => {
  const { container, rerender } = render(<Loader />);
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  rerender(<Loader message="Searching…" minHeight="10vh" />);
  expect(screen.getByText('Searching…')).toBeInTheDocument();
  expect(container.firstChild).toHaveAttribute('style', 'min-height: 10vh;');
});

import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import PageLoading from 'components/PageLoading';

test('shows its tip in a tall area', () => {
  const { container } = render(<PageLoading tip="Loading review…" />);
  expect(screen.getByText('Loading review…')).toBeInTheDocument();
  expect(container.firstChild).toHaveAttribute('style', 'min-height: 30vh;');
});

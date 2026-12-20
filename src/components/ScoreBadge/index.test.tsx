import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import ScoreBadge from 'components/ScoreBadge';

test('shows the score in its color', () => {
  const { container } = render(<ScoreBadge score={96} />);
  expect(screen.getByText('96')).toBeInTheDocument();
  expect(screen.getByText('Score')).toBeInTheDocument();
  expect(container.querySelector('.bg-green-900')).not.toBeNull();
});

test('the compact badge is only the number', () => {
  const { container } = render(<ScoreBadge compact score={10} />);
  expect(container).toHaveTextContent(/^10$/);
  expect(container.firstChild).toHaveClass('bg-red-900');
});

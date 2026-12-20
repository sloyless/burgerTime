import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import HomePageSkeleton from 'components/HomePageSkeleton';

test('tells screen readers that reviews are loading', () => {
  const { container } = render(<HomePageSkeleton />);
  expect(screen.getByText('Loading reviews')).toBeInTheDocument();
  expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
});

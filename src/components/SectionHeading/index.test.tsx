import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import SectionHeading from 'components/SectionHeading';

test('is a heading with an optional subtitle', () => {
  const { container, rerender } = render(
    <SectionHeading>Latest</SectionHeading>
  );
  expect(
    screen.getByRole('heading', { level: 2, name: 'Latest' })
  ).toBeInTheDocument();
  expect(container.querySelector('p')).toBeNull();
  rerender(<SectionHeading subtitle="Newest first">Latest</SectionHeading>);
  expect(screen.getByText('Newest first')).toBeInTheDocument();
});

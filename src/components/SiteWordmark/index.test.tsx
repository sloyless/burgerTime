import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import SiteWordmark from 'components/SiteWordmark';

test('reads as the site name and can be the page heading', () => {
  const { container, rerender } = render(<SiteWordmark />);
  expect(container).toHaveTextContent('BurgerTime');
  expect(screen.queryByRole('heading')).toBeNull();
  rerender(<SiteWordmark as="h1" />);
  expect(
    screen.getByRole('heading', { level: 1, name: /Burger\s*Time/ })
  ).toBeInTheDocument();
});

import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import LocationLink from 'components/LocationLink';

test('opens the place in Google Maps in a new tab', () => {
  render(
    <LocationLink burger={{ address: '1 A St, NY', venue: 'Salt & Fat' }} />
  );
  const link = screen.getByRole('link', { name: '1 A St, NY' });
  const url = new URL(link.getAttribute('href') ?? '');
  expect(url.origin + url.pathname).toBe('https://www.google.com/maps/search/');
  expect(url.searchParams.get('query')).toBe('Salt & Fat, 1 A St, NY');
  expect(link).toHaveAttribute('target', '_blank');
});

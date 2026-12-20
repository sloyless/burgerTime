import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import Card from 'components/Card';
import { makeBurger } from 'test-utils/burger';

const URL = '/burger/corner-bistro-bistro-burger-2026-01-02';

const photoSrc = () =>
  decodeURIComponent(screen.getByRole('img').getAttribute('src') ?? '');

describe.each([
  ['full', {}],
  ['featured', { featured: true }],
  ['responsive', { responsive: true }],
])('%s card', (_name, props) => {
  test('shows the review and links to it', () => {
    const { container } = render(
      <Card burger={makeBurger()} url={URL} {...props} />
    );
    expect(screen.getByRole('link', { name: 'Corner Bistro' })).toHaveAttribute(
      'href',
      URL
    );
    expect(screen.getByTitle('Bistro Burger at Corner Bistro')).toHaveAttribute(
      'href',
      URL
    );
    expect(screen.getAllByText('75')[0]).toBeInTheDocument();
    expect(screen.getByText('Jan 2026')).toHaveAttribute(
      'datetime',
      '2026-01-02T12:00:00.000Z'
    );
    expect(container).toHaveTextContent('Bistro Burger: Messy and great.');
    expect(screen.getByText(/331 W 4th St/)).toBeInTheDocument();
  });

  test('uses the small photo', () => {
    render(<Card burger={makeBurger()} url={URL} {...props} />);
    expect(photoSrc()).toContain('a_card.webp');
  });

  test('marks only top ten reviews', () => {
    const { rerender } = render(
      <Card burger={makeBurger()} url={URL} {...props} />
    );
    expect(screen.queryByTitle('Top 10 all-time')).toBeNull();
    rerender(<Card burger={makeBurger()} url={URL} inTopTen {...props} />);
    expect(screen.getByTitle('Top 10 all-time')).toBeInTheDocument();
  });

  test('works without a photo, date or notes', () => {
    const burger = makeBurger({
      image: undefined,
      imageCard: undefined,
      notes: undefined,
      timestamp: undefined,
    });
    const { container } = render(<Card burger={burger} url={URL} {...props} />);
    const card = within(screen.getByRole('article'));
    expect(card.queryByRole('img')).toBeNull();
    expect(container.querySelector('time')).toBeNull();
    expect(card.getByText('Bistro Burger').parentElement).toHaveTextContent(
      /^Bistro Burger$/
    );
  });
});

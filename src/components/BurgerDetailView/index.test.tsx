import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import BurgerDetailView from 'components/BurgerDetailView';
import { makeBurger, photoUrl } from 'test-utils/burger';
import { starCount } from 'test-utils/ratings';

const section = (label: string) => {
  const parent = screen.getByText(label).closest<HTMLElement>('.ant-col');
  if (!parent) throw new Error(`No section for ${label}`);
  return parent;
};

test('shows the whole review', () => {
  render(<BurgerDetailView burger={makeBurger({ meat: 5 })} score={75} />);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Corner Bistro' })
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Bistro Burger' })
  ).toBeInTheDocument();
  expect(screen.getByText('Messy and great.')).toBeInTheDocument();
  expect(screen.getByText('Jan 2026')).toBeInTheDocument();
  expect(screen.getByText('Broiler')).toBeInTheDocument();
  expect(screen.getAllByText('75').length).toBeGreaterThan(0);
  expect(starCount(section('Meat'))).toBe(5);
  expect(starCount(section('Bun'))).toBe(4);
});

test('ratings that do not apply say N/A instead of no stars', () => {
  const burger = makeBurger({ cheese: 0, cheeseNA: true });
  render(<BurgerDetailView burger={burger} score={75} />);
  expect(section('Cheese')).toHaveTextContent('N/A');
  expect(section('Vegetables')).not.toHaveTextContent('N/A');
});

test('prefers the medium photo', () => {
  const burger = makeBurger({ imageMedium: photoUrl('a_medium.webp') });
  render(<BurgerDetailView burger={burger} score={75} />);
  const src = screen
    .getByRole('img', { name: 'Bistro Burger' })
    .getAttribute('src');
  expect(decodeURIComponent(src ?? '')).toContain('a_medium.webp');
});

test('works without a photo, date or cook type', () => {
  const burger = makeBurger({
    cookType: '',
    image: undefined,
    imageCard: undefined,
    timestamp: undefined,
  });
  const { container } = render(<BurgerDetailView burger={burger} score={75} />);
  expect(container.querySelector('img')).toBeNull();
  expect(container.querySelector('time')).toBeNull();
  expect(screen.getByText('Unknown')).toBeInTheDocument();
});

test('screen readers hear what each set of stars is for', () => {
  render(<BurgerDetailView burger={makeBurger()} score={75} />);
  const groups = screen.getAllByRole('radiogroup');
  const names = [
    'Appearance',
    'Bun',
    'Meat',
    'Cheese',
    'Vegetables',
    'Sauces',
    'Price level',
  ];
  expect(groups).toHaveLength(names.length);
  names.forEach((name, i) => expect(groups[i]).toHaveAccessibleName(name));
});

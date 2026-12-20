import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import BurgerPhoto from 'components/BurgerPhoto';
import { photoUrl } from 'test-utils/burger';

const getFile = vi.hoisted(() => vi.fn());
vi.mock('libs/storage', () => ({ getFile }));

const shownUrl = (image: HTMLElement) =>
  new URL(
    image.getAttribute('src') ?? '',
    'https://x.example'
  ).searchParams.get('url');

test('shows a photo from its address right away', () => {
  render(<BurgerPhoto src={photoUrl('a.jpg')} alt="Burger" layout="detail" />);
  const image = screen.getByRole('img', { name: 'Burger' });
  expect(shownUrl(image)).toBe(photoUrl('a.jpg'));
  expect(image).toHaveAttribute('loading', 'lazy');
  expect(getFile).not.toHaveBeenCalled();
});

test('the main photo is loaded first', () => {
  render(
    <BurgerPhoto
      src={photoUrl('a.jpg')}
      alt="Burger"
      layout="detail"
      priority
    />
  );
  const image = screen.getByRole('img');
  expect(image).toHaveAttribute('fetchpriority', 'high');
  expect(image).not.toHaveAttribute('loading', 'lazy');
});

test('looks up the address of a stored file', async () => {
  getFile.mockResolvedValue(photoUrl('old.jpg'));
  render(<BurgerPhoto src="burgers/old.jpg" alt="Burger" layout="cardFull" />);
  expect(screen.queryByRole('img')).toBeNull();
  expect(shownUrl(await screen.findByRole('img'))).toBe(photoUrl('old.jpg'));
  expect(getFile).toHaveBeenCalledWith('burgers/old.jpg');
});

test('switches when the review gets another photo', () => {
  const { rerender } = render(
    <BurgerPhoto src={photoUrl('a.jpg')} alt="Burger" layout="detail" />
  );
  rerender(
    <BurgerPhoto src={photoUrl('b.jpg')} alt="Burger" layout="detail" />
  );
  expect(shownUrl(screen.getByRole('img'))).toBe(photoUrl('b.jpg'));
});

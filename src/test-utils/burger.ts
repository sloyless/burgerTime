import type { Burger } from 'utils/types';

const PHOTO_BASE = 'https://firebasestorage.googleapis.com/v0/b/x/o/burgers%2F';

export const photoUrl = (name: string) =>
  `${PHOTO_BASE}${name}?alt=media&token=t`;

/** A complete review; its ratings score 75. */
export function makeBurger(overrides: Partial<Burger> = {}): Burger {
  return {
    id: 'abcdefghij0123456789',
    slug: 'corner-bistro-bistro-burger-2026-01-02',
    venue: 'Corner Bistro',
    burgerName: 'Bistro Burger',
    address: '331 W 4th St, New York, NY 10014',
    notes: 'Messy and great.',
    cookType: 'Broiler',
    appearance: 4,
    bun: 4,
    meat: 4,
    cheese: 4,
    veg: 4,
    sauce: 4,
    price: 2,
    total: 75,
    image: photoUrl('a.jpg'),
    imageCard: photoUrl('a_card.webp'),
    timestamp: { seconds: 1767355200 } as unknown as Burger['timestamp'],
    ...overrides,
  };
}

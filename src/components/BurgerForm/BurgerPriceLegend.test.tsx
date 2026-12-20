import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import BurgerPriceLegend from './BurgerPriceLegend';

test('explains all five price levels in order', () => {
  render(<BurgerPriceLegend />);
  const levels = screen
    .getAllByRole('listitem')
    .map((item) => item.textContent?.split(' - ')[0]);
  expect(levels).toEqual(['$', '$$', '$$$', '$$$$', '$$$$$']);
});

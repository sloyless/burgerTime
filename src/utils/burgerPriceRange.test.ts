import { expect, test } from 'vitest';

import { restaurantPriceRangeFromLevel } from 'utils/burgerPriceRange';

test.each([
  [undefined, undefined],
  [0, undefined],
  [1, '$'],
  [5, '$$$$$'],
  [6, undefined],
])('price level %s is %s', (level, expected) => {
  expect(restaurantPriceRangeFromLevel(level)).toBe(expected);
});

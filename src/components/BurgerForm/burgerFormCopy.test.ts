import { expect, test } from 'vitest';

import {
  BURGER_RATING_FIELDS,
  burgerOptionalRatingNaField,
  COOK_TYPE_OPTIONS,
  cookTypeSelectOptions,
} from './burgerFormCopy';

test('only cheese, vegetables and sauces can be marked N/A', () => {
  expect(
    BURGER_RATING_FIELDS.map(({ key }) => burgerOptionalRatingNaField(key))
  ).toEqual([undefined, undefined, undefined, 'cheeseNA', 'vegNA', 'sauceNA']);
});

test('a cook type from an older review stays selectable', () => {
  const values = (current?: string) =>
    cookTypeSelectOptions(current).map(({ value }) => value);
  expect(values()).toEqual([...COOK_TYPE_OPTIONS]);
  expect(values('Grill')).toEqual([...COOK_TYPE_OPTIONS]);
  expect(values('Campfire')).toEqual([...COOK_TYPE_OPTIONS, 'Campfire']);
});

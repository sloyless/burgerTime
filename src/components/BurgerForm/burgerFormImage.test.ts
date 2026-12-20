import type { FormInstance } from 'antd';
import { expect, test, vi } from 'vitest';

import {
  burgerFormImageFromValues,
  burgerFormImagesFromValues,
  setBurgerFormImageUrls,
} from './burgerFormImage';
import type { BurgerFormValues } from './types';
import { emptyBurgerFormValues } from './useBurgerForm';

test('only photos that are set are returned', () => {
  const values = { ...emptyBurgerFormValues(), image: ' a ', imageCard: ' ' };
  expect(burgerFormImagesFromValues(values)).toEqual({ image: 'a' });
  expect(burgerFormImageFromValues(values)).toBe('a');
  expect(burgerFormImagesFromValues(emptyBurgerFormValues())).toEqual({});
});

test('a new photo replaces the old small copy too', () => {
  const setFields = vi.fn();
  const form = { setFields } as unknown as FormInstance<BurgerFormValues>;
  setBurgerFormImageUrls(form, { image: 'new' });
  expect(setFields).toHaveBeenCalledWith([
    { name: 'image', touched: true, value: 'new' },
    { name: 'imageCard', touched: true, value: undefined },
  ]);
});

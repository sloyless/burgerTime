import { expect, test } from 'vitest';

import { formatMaxBurgerPhotoUploadSize } from 'utils/burgerPhotoUpload';

test('the upload limit is shown in MB', () => {
  expect(formatMaxBurgerPhotoUploadSize()).toBe('100 MB');
});

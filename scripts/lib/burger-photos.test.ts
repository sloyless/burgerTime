/** The script repeats the medium photo path from the app in plain JS. This keeps the two equal. */
import { expect, test } from 'vitest';

import { companionMediumStoragePath } from 'libs/burgerPhotoRefs';

import { mediumObjectPath } from './burger-photos.mjs';

test('medium photo paths match', () => {
  for (const path of ['burgers/abc.jpeg', 'burgers/a.b.webp']) {
    expect(mediumObjectPath(path)).toBe(companionMediumStoragePath(path));
  }
});

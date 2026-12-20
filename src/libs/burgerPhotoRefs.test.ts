import { describe, expect, test } from 'vitest';

import {
  companionMediumStoragePath,
  pickBurgerImageReference,
} from 'libs/burgerPhotoRefs';

describe('photos', () => {
  const image = 'burgers/a.jpg';

  test('review pages use the medium copy only for the current photo', () => {
    const medium = companionMediumStoragePath(image)!;
    expect(
      pickBurgerImageReference({ image, imageMedium: medium }, 'detail')
    ).toBe(medium);
    expect(
      pickBurgerImageReference(
        { image: 'burgers/new.jpg', imageMedium: medium },
        'detail'
      )
    ).toBe('burgers/new.jpg');
  });

  test('lists use the card', () => {
    const imageCard = 'burgers/a_card.webp';
    expect(pickBurgerImageReference({ image, imageCard }, 'cardFull')).toBe(
      imageCard
    );
  });
});

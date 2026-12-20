import { expect, test } from 'vitest';

import { parseBurgerSlugParam } from 'utils/burgerUrlSegment';

test.each(['../admin', 'a b', '%E0%A4%A', '', undefined])(
  'rejects %s',
  (value) => {
    expect(parseBurgerSlugParam(value)).toBeNull();
  }
);

import { expect, test } from 'vitest';

import { postalAddressFromText } from 'utils/schemaPostalAddress';

test('addresses are split when they follow the usual format', () => {
  expect(postalAddressFromText('101 E 19th St, New York, ny 10003 ')).toEqual({
    '@type': 'PostalAddress',
    streetAddress: '101 E 19th St',
    addressLocality: 'New York',
    addressRegion: 'NY',
    postalCode: '10003',
    addressCountry: 'US',
  });
  expect(postalAddressFromText('Somewhere')).toMatchObject({
    streetAddress: 'Somewhere',
  });
});

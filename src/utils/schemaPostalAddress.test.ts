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
  expect(postalAddressFromText('Somewhere')).toEqual({
    '@type': 'PostalAddress',
    streetAddress: 'Somewhere',
    addressCountry: 'US',
  });
});

test('the state and ZIP are found when the city is not set apart', () => {
  expect(postalAddressFromText('41 St Marks Pl New York, NY  10003')).toEqual({
    '@type': 'PostalAddress',
    streetAddress: '41 St Marks Pl New York',
    addressRegion: 'NY',
    postalCode: '10003',
    addressCountry: 'US',
  });
  expect(
    postalAddressFromText('9 Main St Brooklyn NY 11201-1234')
  ).toMatchObject({ addressRegion: 'NY', postalCode: '11201-1234' });
});

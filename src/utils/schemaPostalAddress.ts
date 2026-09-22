/**
 * Expected format: "101 E 19th St, New York, NY 10003"
 * (street, locality, region ZIP).
 */
const US_STREET_LOCALITY_REGION_ZIP =
  /^(.+?),\s*([^,]+?),\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)\s*$/;

export function postalAddressFromText(
  address: string
): Record<string, unknown> {
  const trimmed = address.trim();
  const match = US_STREET_LOCALITY_REGION_ZIP.exec(trimmed);

  if (!match) {
    return {
      '@type': 'PostalAddress',
      streetAddress: trimmed,
      addressCountry: 'US',
    };
  }

  const [, streetAddress, addressLocality, addressRegion, postalCode] = match;

  return {
    '@type': 'PostalAddress',
    streetAddress: streetAddress.trim(),
    addressLocality: addressLocality.trim(),
    addressRegion: addressRegion.trim().toUpperCase(),
    postalCode,
    addressCountry: 'US',
  };
}

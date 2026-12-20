const REGION_ZIP = /^([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/;

/**
 * Splits "101 E 19th St, New York, NY 10003" (street, locality, region ZIP)
 * at its last two commas; the street may contain more commas.
 */
function splitUsAddress(address: string) {
  const lastComma = address.lastIndexOf(',');
  const localityComma = address.lastIndexOf(',', lastComma - 1);
  if (localityComma < 0) return null;

  const streetAddress = address.slice(0, localityComma).trim();
  const addressLocality = address.slice(localityComma + 1, lastComma).trim();
  const regionZip = REGION_ZIP.exec(address.slice(lastComma + 1).trim());
  if (!streetAddress || !addressLocality || !regionZip) return null;

  return {
    streetAddress,
    addressLocality,
    addressRegion: regionZip[1].toUpperCase(),
    postalCode: regionZip[2],
  };
}

export function postalAddressFromText(
  address: string
): Record<string, unknown> {
  const trimmed = address.trim();
  const parts = splitUsAddress(trimmed);

  return {
    '@type': 'PostalAddress',
    ...(parts ?? { streetAddress: trimmed }),
    addressCountry: 'US',
  };
}

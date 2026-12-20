/** Price level 1–5 → schema.org Restaurant `priceRange` (e.g. "$$"). */
export function restaurantPriceRangeFromLevel(
  priceLevel?: number
): string | undefined {
  if (priceLevel == null || priceLevel < 1 || priceLevel > 5) {
    return undefined;
  }
  return '$'.repeat(priceLevel);
}

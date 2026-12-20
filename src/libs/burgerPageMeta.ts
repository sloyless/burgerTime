import { calculateTimestamp, getDisplayScore } from 'functions';
import { pickBurgerImageReference } from 'libs/burgerPhotoRefs';
import { getBurgerPath, getCanonicalBurgerSlug } from 'utils/burgerPaths';
import { restaurantPriceRangeFromLevel } from 'utils/burgerPriceRange';
import { postalAddressFromText } from 'utils/schemaPostalAddress';
import {
  buildSiteAuthorSchema,
  getSiteAuthor,
  getSiteName,
  getSiteOrigin,
  toAbsoluteUrl,
} from 'utils/siteUrl';
import type { Burger } from 'utils/types';

export type BurgerPageMetaFields = {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  type: 'article';
  publishedTime?: string;
  canonicalPath: string;
  author?: { name: string; url?: string; sameAs?: readonly string[] };
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
};

export function buildBurgerPageMeta(
  burger: Burger,
  urlSegment: string,
  options?: { noIndex?: boolean }
): BurgerPageMetaFields {
  const score = getDisplayScore(burger as Burger);
  const pageTitle = `${burger.venue ?? 'Review'} — ${burger.burgerName ?? 'Burger'}`;
  const metaDescription = burger.notes
    ? String(burger.notes).slice(0, 160)
    : `Burger review at ${burger.venue ?? 'unknown venue'}. Score: ${score}.`;
  const metaImage = pickBurgerImageReference(burger, 'detail');
  const schemaImage = metaImage ? toAbsoluteUrl(metaImage) : undefined;
  const author = getSiteAuthor();
  const reviewTimestamp = burger.timestamp
    ? calculateTimestamp(
        (burger.timestamp as { seconds?: number }).seconds ?? 0
      )
    : undefined;
  const publishedTime =
    reviewTimestamp && !Number.isNaN(reviewTimestamp.getTime())
      ? reviewTimestamp.toISOString()
      : undefined;
  const canonicalSlug = burger.slug ?? getCanonicalBurgerSlug(burger as Burger);
  const canonicalPath = getBurgerPath({
    ...(burger as Burger),
    slug: canonicalSlug,
    id: burger.id,
  });

  const resolvedCanonicalPath = canonicalPath || `/burger/${urlSegment}`;
  const reviewUrl = toAbsoluteUrl(resolvedCanonicalPath);

  const reviewBody = burger.notes
    ? String(burger.notes).slice(0, 5000)
    : metaDescription;
  const venueName = burger.venue ?? 'Restaurant';
  const addressText = burger.address?.trim();
  const authorSchema = buildSiteAuthorSchema();

  const priceRange = restaurantPriceRangeFromLevel(burger.price);

  const itemReviewed: Record<string, unknown> = {
    '@type': 'Restaurant',
    name: venueName,
    ...(schemaImage ? { image: schemaImage } : {}),
    ...(addressText ? { address: postalAddressFromText(addressText) } : {}),
    ...(priceRange ? { priceRange } : {}),
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${reviewUrl}#article`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': reviewUrl },
        headline: pageTitle,
        url: reviewUrl,
        ...(schemaImage ? { image: schemaImage } : {}),
        ...(publishedTime ? { datePublished: publishedTime } : {}),
        author: [authorSchema],
        publisher: {
          '@type': 'Organization',
          name: getSiteName(),
          url: getSiteOrigin(),
          logo: {
            '@type': 'ImageObject',
            url: toAbsoluteUrl('/logo.png'),
          },
        },
      },
      {
        '@type': 'Review',
        '@id': `${reviewUrl}#review`,
        url: reviewUrl,
        name: burger.burgerName ?? 'Burger review',
        reviewBody,
        ...(publishedTime ? { datePublished: publishedTime } : {}),
        author: [authorSchema],
        publisher: {
          '@type': 'Organization',
          name: getSiteName(),
          url: getSiteOrigin(),
          logo: {
            '@type': 'ImageObject',
            url: toAbsoluteUrl('/logo.png'),
          },
        },
        itemReviewed,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: score,
          bestRating: 100,
          worstRating: 0,
        },
      },
    ],
  };

  return {
    title: pageTitle,
    description: metaDescription,
    image: metaImage,
    imageAlt: `${burger.burgerName ?? 'Burger'} at ${burger.venue ?? 'venue'} — score ${score}`,
    type: 'article',
    publishedTime,
    canonicalPath: resolvedCanonicalPath,
    author,
    jsonLd,
    noIndex: options?.noIndex,
  };
}

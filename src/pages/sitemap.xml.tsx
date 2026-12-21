import type { GetServerSideProps } from 'next';

import { fetchAllReviewsAdmin } from 'libs/fetchAllReviewsAdmin';
import { buildSitemapXml } from 'libs/sitemapXml';

/** Built from the reviews themselves, so new ones appear without a deploy. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const burgers = await fetchAllReviewsAdmin([
    'burgerName',
    'slug',
    'timestamp',
    'venue',
  ]);
  const xml = buildSitemapXml(burgers);

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
  );
  res.end(xml);
  return { props: {} };
};

export default function Sitemap() {
  return null;
}

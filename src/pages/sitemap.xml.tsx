import type { GetServerSideProps } from 'next';

import { getAdminFirestore } from 'libs/firebaseAdmin';
import { buildSitemapXml } from 'libs/sitemapXml';
import { docToServerBurger } from 'utils/serverBurger';

/** Built from the reviews themselves, so new ones appear without a deploy. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const snapshot = await getAdminFirestore()
    .collection('burgers')
    .select('burgerName', 'slug', 'timestamp', 'venue')
    .get();
  const xml = buildSitemapXml(
    snapshot.docs.map((doc) => docToServerBurger(doc.id, doc.data()))
  );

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

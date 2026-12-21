import type { GetStaticProps, NextPage } from 'next';
import Link from 'next/link';

import EmptyState from 'components/EmptyState';
import PageMeta from 'components/PageMeta';
import ScoreBadge from 'components/ScoreBadge';
import SectionHeading from 'components/SectionHeading';
import { Layout } from 'layout';
import { fetchAllReviewsAdmin } from 'libs/fetchAllReviewsAdmin';
import { PAGE_REVALIDATE_SECONDS } from 'libs/pageCache';
import {
  buildReviewArchive,
  REVIEW_ARCHIVE_FIELDS,
  type ArchiveYear,
} from 'libs/reviewArchive';

type Props = {
  years: ArchiveYear[];
};

/**
 * Every review on one server-rendered page, so search engines can reach
 * reviews that have dropped off the home page.
 */
export const getStaticProps: GetStaticProps<Props> = async () => {
  try {
    const burgers = await fetchAllReviewsAdmin(REVIEW_ARCHIVE_FIELDS);
    return {
      props: { years: buildReviewArchive(burgers) },
      revalidate: PAGE_REVALIDATE_SECONDS,
    };
  } catch (error) {
    // While live, throwing makes Next keep serving the last good page.
    const isLiveServer =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PHASE !== 'phase-production-build';
    if (isLiveServer) {
      throw error;
    }
    console.error('Review archive static props failed:', error);
    return { props: { years: [] }, revalidate: 60 };
  }
};

const ReviewsPage: NextPage<Props> = ({ years }) => {
  const total = years.reduce((sum, group) => sum + group.reviews.length, 0);

  return (
    <Layout>
      <PageMeta
        title="All burger reviews"
        description={`Every cheeseburger reviewed on BurgerTime, newest first. ${total} burgers rated so far, mostly in NYC.`}
        canonicalPath="/reviews"
      />
      <main className="mx-auto max-w-3xl py-8 pb-12">
        <h1 className="mb-2 text-center font-serif text-3xl font-bold text-stone-900">
          All burger reviews
        </h1>
        <p className="mb-10 text-center text-stone-600">
          {total} burgers rated, newest first.
        </p>
        {years.length === 0 ? (
          <EmptyState message="Rate some burgers!" title="No burgers yet" />
        ) : (
          years.map((group) => (
            <section key={group.year ?? 'undated'} className="mb-10">
              <SectionHeading>{group.year ?? 'Undated'}</SectionHeading>
              <ul className="divide-y divide-stone-200 font-sans">
                {group.reviews.map((review) => (
                  <li key={review.path}>
                    <Link
                      href={review.path}
                      prefetch={false}
                      className="flex items-center gap-4 py-3 text-stone-800 hover:text-brand-700"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-venue text-lg">
                          {review.venue}
                        </span>
                        {review.burgerName ? (
                          <span className="text-stone-600">
                            {' '}
                            — {review.burgerName}
                          </span>
                        ) : null}
                        <span className="mt-0.5 block truncate text-sm text-stone-500">
                          {[review.dateLabel, review.address]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      <ScoreBadge compact score={review.score} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </Layout>
  );
};

export default ReviewsPage;

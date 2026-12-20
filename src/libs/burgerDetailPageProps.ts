import type { GetStaticPaths, GetStaticProps } from 'next';

import { PAGE_REVALIDATE_SECONDS } from 'libs/pageCache';
import { resolveBurgerByUrlSegment } from 'libs/resolveBurgerAdmin';
import { getBurgerPath } from 'utils/burgerPaths';
import { parseBurgerSlugParam } from 'utils/burgerUrlSegment';
import type { ServerBurger } from 'utils/serverBurger';
import { serverBurgerToBurger } from 'utils/serverBurger';

export type BurgerDetailPageProps = {
  slug: string;
  initialBurger: ServerBurger;
};

/** Pages are created on first visit, then cached. */
export const getBurgerDetailStaticPaths: GetStaticPaths = () => ({
  paths: [],
  fallback: 'blocking',
});

/** Firestore errors are left to throw, so Next keeps serving the last good page. */
export const getBurgerDetailStaticProps: GetStaticProps<
  BurgerDetailPageProps
> = async (context) => {
  const slug = parseBurgerSlugParam(context.params?.slug);
  if (!slug) {
    return { notFound: true };
  }

  const burger = await resolveBurgerByUrlSegment(slug);
  if (!burger) {
    return { notFound: true, revalidate: PAGE_REVALIDATE_SECONDS };
  }

  const canonicalPath = getBurgerPath(serverBurgerToBurger(burger));
  if (canonicalPath !== `/burger/${slug}`) {
    return {
      redirect: { destination: canonicalPath, permanent: true },
      revalidate: PAGE_REVALIDATE_SECONDS,
    };
  }

  return {
    props: { slug, initialBurger: burger },
    revalidate: PAGE_REVALIDATE_SECONDS,
  };
};

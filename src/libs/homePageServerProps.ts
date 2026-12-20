import type { GetStaticProps } from 'next';

import { fetchHomePageAdmin } from 'libs/fetchHomePageAdmin';
import {
  HOME_PAGE_SIZE,
  type HomePageInitialData,
  type HomePageProps,
} from 'libs/homePageTypes';
import { PAGE_REVALIDATE_SECONDS } from 'libs/pageCache';

function toInitialData(
  data: Awaited<ReturnType<typeof fetchHomePageAdmin>>,
  builtAt: number
): HomePageInitialData {
  const listPagination =
    data.totalPages > 1 && data.nextPageCursorEncoded
      ? {
          next: `/?page=2&after=${encodeURIComponent(data.nextPageCursorEncoded)}`,
        }
      : undefined;

  return {
    builtAt,
    count: data.count,
    totalPages: data.totalPages,
    nextPageCursorEncoded: data.nextPageCursorEncoded,
    pageItems: data.pageItems,
    topTen: data.topTen,
    stats: data.stats,
    listPagination,
  };
}

export const getHomeStaticProps: GetStaticProps<HomePageProps> = async () => {
  try {
    const builtAt = Date.now();
    const data = await fetchHomePageAdmin(HOME_PAGE_SIZE);
    return {
      props: { initialHome: toInitialData(data, builtAt) },
      revalidate: PAGE_REVALIDATE_SECONDS,
    };
  } catch (error) {
    console.error('Home page static props failed:', error);

    // While live, throwing makes Next keep serving the last good page.
    // Builds and local dev fall back to loading reviews in the browser.
    const isLiveServer =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PHASE !== 'phase-production-build';
    if (isLiveServer) {
      throw error;
    }

    return {
      props: { initialHome: null },
      revalidate: 60,
    };
  }
};

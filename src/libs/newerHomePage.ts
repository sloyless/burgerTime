import { HOME_PAGE_SIZE, type HomePageInitialData } from 'libs/homePageTypes';
import { CLOCK_MARGIN_MS, mayMissRecentSave } from 'libs/recentSave';
import type { ServerBurger } from 'utils/serverBurger';

/** Straight from Firestore, so it includes a review saved a moment ago. */
async function fetchLiveHome(): Promise<HomePageInitialData> {
  // Ranks above any server copy that could still be missing the save.
  const builtAt = Date.now() + CLOCK_MARGIN_MS;
  const { fetchHomePageData } = await import('libs/burgerQueries');
  const data = await fetchHomePageData(1, HOME_PAGE_SIZE);
  return {
    builtAt,
    count: data.count,
    totalPages: data.totalPages,
    nextPageCursorEncoded: data.nextPageCursorEncoded,
    pageItems: data.pageItems as ServerBurger[],
    topTen: data.topTen as ServerBurger[],
    stats: data.stats,
    listPagination:
      data.totalPages > 1 && data.nextPageCursorEncoded
        ? {
            next: `/?page=2&after=${encodeURIComponent(data.nextPageCursorEncoded)}`,
          }
        : undefined,
  };
}

/** The page's data from the CDN, skipping the browser's own copy. */
async function fetchCachedHome(
  buildId: string
): Promise<HomePageInitialData | null> {
  const response = await fetch(`/_next/data/${buildId}/index.json`, {
    cache: 'no-cache',
  });
  if (!response.ok) return null;
  const body = (await response.json()) as {
    pageProps?: { initialHome?: HomePageInitialData | null };
  };
  return body.pageProps?.initialHome ?? null;
}

/**
 * Browsers can keep showing an old copy of the home page. Returns a newer one
 * if there is one. Only someone who just saved a review reads Firestore.
 */
export async function fetchNewerHomePage(
  shownBuiltAt: number,
  buildId: string
): Promise<HomePageInitialData | null> {
  if (mayMissRecentSave(shownBuiltAt)) return fetchLiveHome();

  const home = await fetchCachedHome(buildId);
  return home && home.builtAt > shownBuiltAt ? home : null;
}

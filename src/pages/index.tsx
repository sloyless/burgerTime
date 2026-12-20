import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { NextPage } from 'next';
import { useRouter } from 'next/router';
import { Pagination, Result } from 'antd';
import { Layout } from 'layout';
import Divider from 'components/Divider';
import SectionHeading from 'components/SectionHeading';
import HomeReviewList from 'components/HomeReviewList';
import PageMeta from 'components/PageMeta';
import type { Burger } from 'utils/types';
import Card from 'components/Card';
import EmptyState from 'components/EmptyState';
import HomePageSkeleton from 'components/HomePageSkeleton';
import Button from 'components/Button';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar } from '@fortawesome/free-solid-svg-icons';
import HomeBurgerStats from 'components/HomeBurgerStats';
import SiteWordmark from 'components/SiteWordmark';
import {
  HOME_PAGE_SIZE,
  type HomePageInitialData,
  type HomePageProps,
} from 'libs/homePageTypes';
import type { BurgerCollectionStats } from 'libs/burgerStats';
import { fetchNewerHomePage } from 'libs/newerHomePage';
import {
  readStoredPageCursors,
  writeStoredPageCursors,
} from 'libs/reviewPageCursorStorage';
import { getBurgerPath } from 'utils/burgerPaths';
import {
  buildTopTenPathLookup,
  isBurgerInTopTenLookup,
} from 'libs/topTenMatch';
import { serverBurgerToBurger } from 'utils/serverBurger';

export { getHomeStaticProps as getStaticProps } from 'libs/homePageServerProps';

const PAGE_SIZE = HOME_PAGE_SIZE;

function homeReviewListPath(
  page: number,
  cursors: Map<number, string>
): string {
  if (page <= 1) return '/';
  const after = cursors.get(page);
  if (after) {
    return `/?page=${page}&after=${encodeURIComponent(after)}`;
  }
  return `/?page=${page}`;
}

function burgersFromInitial(initial: HomePageInitialData): {
  pageItems: Burger[];
  topTen: Burger[];
} {
  return {
    pageItems: initial.pageItems.map(serverBurgerToBurger),
    topTen: initial.topTen.map(serverBurgerToBurger),
  };
}

/** A newer copy fetched in the browser wins over the server's. */
function newestHome(
  serverHome: HomePageInitialData | null,
  newerHome: HomePageInitialData | null
): HomePageInitialData | null {
  if (!newerHome) return serverHome;
  if (!serverHome || newerHome.builtAt > serverHome.builtAt) return newerHome;
  return serverHome;
}

function listPaginationFor(
  page: number,
  totalPages: number,
  cursors: Map<number, string>
): HomePageInitialData['listPagination'] {
  if (totalPages <= 1) return undefined;
  return {
    prev: page > 1 ? homeReviewListPath(page - 1, cursors) : undefined,
    next: page < totalPages ? homeReviewListPath(page + 1, cursors) : undefined,
  };
}

/** Totals already on the page, so loading another page can skip them. */
function knownOverview(
  initialHome: HomePageInitialData | null,
  reloadToken: number
) {
  if (!initialHome || reloadToken !== 0) return undefined;
  return {
    count: initialHome.count,
    stats: initialHome.stats,
    topTen: burgersFromInitial(initialHome).topTen,
  };
}

function TopTenList({ burgers }: Readonly<{ burgers: Burger[] }>) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 flex items-center gap-2 font-serif text-xl font-bold text-stone-900">
        <FontAwesomeIcon
          icon={faStar}
          size="sm"
          className="size-3.5 text-amber-500"
        />
        Top 10 all-time
      </h3>
      <ol className="list-decimal space-y-3 ps-5 font-sans text-sm">
        {burgers.map((burger) => (
          <li key={burger.id} className="text-stone-800">
            <Link
              href={getBurgerPath(burger)}
              prefetch={false}
              className="block hover:text-brand-700"
            >
              <span className="font-venue">{burger.venue}</span>
              <span className="mt-0.5 line-clamp-1 block text-stone-500">
                {burger.address}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

type HomeReviewsProps = {
  collectionStats: BurgerCollectionStats | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  pageItems: Burger[];
  topTenBurgers: Burger[];
  topTenPaths: ReadonlySet<string>;
  totalReviews: number;
};

function HomeReviews({
  collectionStats,
  currentPage,
  onPageChange,
  pageItems,
  topTenBurgers,
  topTenPaths,
  totalReviews,
}: Readonly<HomeReviewsProps>) {
  const featuredItem = currentPage === 1 ? pageItems[0] : undefined;
  const listItems = currentPage === 1 ? pageItems.slice(1) : pageItems;

  return (
    <>
      <div className="min-w-0 flex-1 space-y-8 lg:pr-10">
        <SectionHeading>Latest reviews</SectionHeading>
        {featuredItem ? (
          <Card
            key={featuredItem.id}
            featured
            imagePriority
            burger={featuredItem}
            inTopTen={isBurgerInTopTenLookup(featuredItem, topTenPaths)}
            url={getBurgerPath(featuredItem)}
          />
        ) : null}
        <HomeReviewList listItems={listItems} topTenPaths={topTenPaths} />
        {totalReviews > PAGE_SIZE && (
          <div className="flex justify-center pt-4 font-sans">
            <Pagination
              current={currentPage}
              pageSize={PAGE_SIZE}
              total={totalReviews}
              onChange={onPageChange}
              showSizeChanger={false}
              showTotal={(total, range) =>
                `${range[0]}–${range[1]} of ${total} reviews`
              }
            />
          </div>
        )}
      </div>
      <aside className="mt-10 min-w-0 lg:mt-0 lg:w-80 lg:shrink-0">
        <div className="lg:hidden">
          <Divider />
        </div>
        <TopTenList burgers={topTenBurgers} />
        {collectionStats ? <HomeBurgerStats stats={collectionStats} /> : null}
      </aside>
    </>
  );
}

function useInitialHomePage(initialHome: HomePageInitialData | null) {
  const router = useRouter();
  const requestedPage = Math.floor(Number(router.query.page)) || 1;
  const afterParam =
    typeof router.query.after === 'string' ? router.query.after : undefined;
  const useServerPageOne =
    initialHome != null && requestedPage <= 1 && !afterParam;

  return { requestedPage, afterParam, useServerPageOne };
}

const Home: NextPage<HomePageProps> = ({ initialHome: serverHome }) => {
  const router = useRouter();
  const [newerHome, setNewerHome] = useState<HomePageInitialData | null>(null);
  const initialHome = newestHome(serverHome, newerHome);
  const { requestedPage, afterParam, useServerPageOne } =
    useInitialHomePage(initialHome);

  const seeded = useServerPageOne && initialHome ? initialHome : null;
  const seededBurgers = seeded ? burgersFromInitial(seeded) : null;

  const [loading, setLoading] = useState(!useServerPageOne);
  const [loadError, setLoadError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [pageItems, setPageItems] = useState<Burger[]>(
    () => seededBurgers?.pageItems ?? []
  );
  const [topTenBurgers, setTopTenBurgers] = useState<Burger[]>(
    () => seededBurgers?.topTen ?? []
  );
  const [collectionStats, setCollectionStats] =
    useState<BurgerCollectionStats | null>(() => seeded?.stats ?? null);
  const [totalReviews, setTotalReviews] = useState(() => seeded?.count ?? 0);
  const [listPagination, setListPagination] = useState<
    HomePageInitialData['listPagination']
  >(() => seeded?.listPagination);
  const pageCursorsRef = useRef<Map<number, string>>(new Map());
  const cursorsHydratedRef = useRef(false);
  /** Server-rendered page 1 currently on screen, if any. */
  const shownServerHomeRef = useRef(seeded);

  const totalPages = Math.max(1, Math.ceil(totalReviews / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);

  const topTenPaths = useMemo(
    () => buildTopTenPathLookup(topTenBurgers),
    [topTenBurgers]
  );

  const loadHome = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  /** New reviews shift every page, so cursors from an older list are dropped. */
  const startCursorsFrom = useCallback((secondPageCursor: string) => {
    if (pageCursorsRef.current.get(2) === secondPageCursor) return;
    pageCursorsRef.current = new Map([[2, secondPageCursor]]);
    writeStoredPageCursors(pageCursorsRef.current);
  }, []);

  useEffect(() => {
    if (cursorsHydratedRef.current) return;
    cursorsHydratedRef.current = true;
    for (const [page, cursor] of readStoredPageCursors()) {
      pageCursorsRef.current.set(page, cursor);
    }
    if (seeded?.nextPageCursorEncoded) {
      startCursorsFrom(seeded.nextPageCursorEncoded);
    }
  }, [seeded?.nextPageCursorEncoded, startCursorsFrom]);

  const shownBuiltAt = useServerPageOne ? initialHome?.builtAt : undefined;
  useEffect(() => {
    if (!router.isReady || shownBuiltAt == null) return;

    let cancelled = false;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      fetchNewerHomePage(shownBuiltAt, window.__NEXT_DATA__.buildId)
        .then((home) => {
          if (home && !cancelled) setNewerHome(home);
        })
        .catch((error) => {
          console.warn('Could not check for new reviews:', error);
        });
    };

    refresh();
    // Phones keep tabs open for days.
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router.isReady, shownBuiltAt]);

  useEffect(() => {
    if (!router.isReady) return;

    const page = Math.max(1, requestedPage);

    if (reloadToken === 0 && page <= 1 && !afterParam && initialHome) {
      if (shownServerHomeRef.current !== initialHome) {
        shownServerHomeRef.current = initialHome;
        const burgers = burgersFromInitial(initialHome);
        setPageItems(burgers.pageItems);
        setTopTenBurgers(burgers.topTen);
        setCollectionStats(initialHome.stats);
        setTotalReviews(initialHome.count);
        setListPagination(initialHome.listPagination);
        if (initialHome.nextPageCursorEncoded) {
          startCursorsFrom(initialHome.nextPageCursorEncoded);
        }
        setLoadError(false);
        setLoading(false);
      }
      return;
    }
    shownServerHomeRef.current = null;

    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the skeleton while a page loads
    setLoading(true);
    setLoadError(false);

    const timeoutId = window.setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
        setLoadError(true);
      }
    }, 10000);

    void (async () => {
      try {
        // Page 1 is server-rendered, so most visits never need Firestore.
        const { fetchHomePageData } = await import('libs/burgerQueries');
        const data = await fetchHomePageData(page, PAGE_SIZE, {
          afterParam,
          overview: knownOverview(initialHome, reloadToken),
          storedCursors: pageCursorsRef.current,
        });

        if (cancelled) return;

        for (const [cursorPage, cursor] of data.discoveredCursors) {
          pageCursorsRef.current.set(cursorPage, cursor);
        }
        writeStoredPageCursors(pageCursorsRef.current);

        if (data.count > 0 && page > data.totalPages) {
          void router.replace(
            data.totalPages === 1 ? '/' : `/?page=${data.totalPages}`,
            undefined,
            { shallow: true }
          );
          return;
        }

        if (data.nextPageCursorEncoded && page < data.totalPages) {
          pageCursorsRef.current.set(page + 1, data.nextPageCursorEncoded);
          writeStoredPageCursors(pageCursorsRef.current);
        }

        setTotalReviews(data.count);
        setTopTenBurgers(data.topTen);
        if (data.stats) {
          setCollectionStats(data.stats);
        }
        setPageItems(data.count > 0 ? data.pageItems : []);
        setListPagination(
          listPaginationFor(page, data.totalPages, pageCursorsRef.current)
        );
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load burgers:', error);
          setLoadError(true);
          setTotalReviews(0);
          setTopTenBurgers([]);
          setPageItems([]);
          setListPagination(undefined);
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [
    router.isReady,
    requestedPage,
    afterParam,
    reloadToken,
    router,
    initialHome,
    startCursorsFrom,
  ]);

  function goToPage(page: number) {
    if (page === 1) {
      void router.push('/', undefined, { shallow: true });
    } else {
      const after = pageCursorsRef.current.get(page);
      const query: { page: string; after?: string } = { page: String(page) };
      if (after) {
        query.after = after;
      }
      void router.push({ pathname: '/', query }, undefined, { shallow: true });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  let content;
  if (loading) {
    content = <HomePageSkeleton />;
  } else if (loadError) {
    content = (
      <div className="flex w-full flex-1 justify-center py-12 font-sans">
        <Result
          status="error"
          title="Couldn't load reviews"
          subTitle="Check your connection and try again."
          extra={
            <Button type="button" status="primary" onClick={loadHome}>
              Try again
            </Button>
          }
        />
      </div>
    );
  } else if (totalReviews > 0) {
    content = (
      <HomeReviews
        collectionStats={collectionStats}
        currentPage={currentPage}
        onPageChange={goToPage}
        pageItems={pageItems}
        topTenBurgers={topTenBurgers}
        topTenPaths={topTenPaths}
        totalReviews={totalReviews}
      />
    );
  } else {
    content = (
      <div className="mx-auto max-w-md text-center">
        <SiteWordmark className="mx-auto my-5 text-4xl text-stone-900" />
        <EmptyState message="Rate some burgers!" title="No burgers yet" />
      </div>
    );
  }

  return (
    <Layout>
      <PageMeta
        title={
          currentPage > 1 ? `BurgerTime — Page ${currentPage}` : 'BurgerTime'
        }
        canonicalPath="/"
        noIndex={currentPage > 1}
        pagination={!loading ? listPagination : undefined}
      />
      <div id="home-hero">
        <header className="pt-4 pb-2 text-center md:pt-6">
          <div className="mb-1 flex justify-center">
            <SiteWordmark
              as="h1"
              className="text-3xl text-stone-900 md:text-4xl"
              priority
            />
          </div>
          <p className="mx-auto mb-3 max-w-2xl text-sm text-stone-600 md:text-base">
            One man&apos;s journey to eat every cheeseburger in the world.{' '}
            <em className="text-stone-500">(Mostly NYC.)</em>
          </p>
        </header>
        <Divider compact />
      </div>
      <main className="min-w-0 pb-12 lg:flex lg:gap-8">{content}</main>
    </Layout>
  );
};

export default Home;

import { useEffect, useState } from 'react';
import type { NextPage } from 'next';
import { useRouter } from 'next/router';
import { Input, Result } from 'antd';

import Button from 'components/Button';
import Card from 'components/Card';
import PageMeta from 'components/PageMeta';
import SectionHeading from 'components/SectionHeading';
import Bone from 'components/Skeleton/Bone';
import { searchBurgers } from 'libs/burgerQueries';
import { Layout } from 'layout';
import type { Burger } from 'utils/types';
import { getBurgerPath } from 'utils/burgerPaths';

const { Search } = Input;

type SearchFetchState = {
  term: string;
  status: 'idle' | 'loading' | 'done' | 'error';
  results: Burger[];
};

const idleFetch: SearchFetchState = {
  term: '',
  status: 'idle',
  results: [],
};

/** The search to show for the address's `q`, or `null` to keep the current one. */
function nextFetchState(
  fetch: SearchFetchState,
  submittedQuery: string
): SearchFetchState | null {
  if (!submittedQuery) {
    return fetch.status !== 'idle' || fetch.term !== '' ? idleFetch : null;
  }
  if (submittedQuery !== fetch.term || fetch.status === 'idle') {
    return { term: submittedQuery, status: 'loading', results: [] };
  }
  return null;
}

function SearchSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
      <span className="sr-only">Searching reviews</span>
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
        >
          <Bone className="aspect-5/3 w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Bone className="h-5 w-2/3" />
            <Bone className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SearchResults({
  fetch,
  onRetry,
  submittedQuery,
}: Readonly<{
  fetch: SearchFetchState;
  onRetry: () => void;
  submittedQuery: string;
}>) {
  if (!submittedQuery) {
    return (
      <p className="text-center text-stone-600">
        Search by venue, burger name, neighborhood, notes, or cook type.
      </p>
    );
  }
  if (fetch.status === 'loading') return <SearchSkeleton />;
  if (fetch.status === 'error') {
    return (
      <div className="flex justify-center py-8">
        <Result
          status="error"
          title="Search failed"
          subTitle="Check your connection and try again."
          extra={
            <Button type="button" status="primary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  const results = fetch.status === 'done' ? fetch.results : [];
  if (results.length === 0) {
    return (
      <p className="text-center text-stone-600">
        No reviews match &ldquo;{submittedQuery}&rdquo;.
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-center font-sans text-sm text-stone-600">
        {results.length} review{results.length === 1 ? '' : 's'} found
      </p>
      <div className="flex flex-col gap-6">
        {results.map((burger) => (
          <Card key={burger.id} burger={burger} url={getBurgerPath(burger)} />
        ))}
      </div>
    </div>
  );
}

const SearchPage: NextPage = () => {
  const router = useRouter();
  const urlQ =
    router.isReady && typeof router.query.q === 'string' ? router.query.q : '';
  const submittedQuery = urlQ.trim();

  const [draftQuery, setDraftQuery] = useState('');
  const [lastSyncedUrlQ, setLastSyncedUrlQ] = useState<string | null>(null);
  if (router.isReady && lastSyncedUrlQ !== urlQ) {
    setLastSyncedUrlQ(urlQ);
    setDraftQuery(urlQ);
  }

  const [fetch, setFetch] = useState<SearchFetchState>(idleFetch);

  const nextFetch = router.isReady
    ? nextFetchState(fetch, submittedQuery)
    : null;
  if (nextFetch) {
    setFetch(nextFetch);
  }

  useEffect(() => {
    if (fetch.status !== 'loading') return;

    const term = fetch.term;
    let cancelled = false;

    void searchBurgers(term)
      .then((items) => {
        if (!cancelled) {
          setFetch({ term, status: 'done', results: items });
        }
      })
      .catch((error) => {
        console.error('Search failed:', error);
        if (!cancelled) {
          setFetch({ term, status: 'error', results: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetch.status, fetch.term]);

  const loading = fetch.status === 'loading';

  function retrySearch() {
    if (!submittedQuery) return;
    setFetch({ term: submittedQuery, status: 'loading', results: [] });
  }

  function runSearch(value: string) {
    const trimmed = value.trim();
    setDraftQuery(value);
    if (!trimmed) {
      void router.push('/search', undefined, { shallow: true });
      return;
    }
    void router.push(
      { pathname: '/search', query: { q: trimmed } },
      undefined,
      {
        shallow: true,
      }
    );
  }

  return (
    <Layout>
      <PageMeta
        title="Search reviews"
        description="Search BurgerTime reviews by venue, burger, location, and more."
        canonicalPath="/search"
        noIndex
      />
      <main className="py-8 pb-12">
        <SectionHeading subtitle="Find a review by venue, burger, or neighborhood.">
          Search
        </SectionHeading>
        <div className="mx-auto mb-10 max-w-xl">
          <Search
            size="large"
            placeholder="e.g. Shake Shack, double smash, Astor Place"
            value={draftQuery}
            onChange={(event) => setDraftQuery(event.target.value)}
            onSearch={runSearch}
            enterButton="Search"
            allowClear
            loading={loading && Boolean(submittedQuery)}
          />
        </div>
        <SearchResults
          fetch={fetch}
          onRetry={retrySearch}
          submittedQuery={submittedQuery}
        />
      </main>
    </Layout>
  );
};

export default SearchPage;

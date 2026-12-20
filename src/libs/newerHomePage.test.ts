import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { fetchHomePageData } from 'libs/burgerQueries';
import { fetchNewerHomePage } from 'libs/newerHomePage';
import { markReviewSaved } from 'libs/recentSave';

vi.mock('libs/burgerQueries', () => ({ fetchHomePageData: vi.fn() }));

const NOW = Date.parse('2026-12-20T12:00:00Z');
const MINUTE = 60_000;

function serverHas(builtAt: number, ok = true) {
  const fetchMock = vi.fn(async () => ({
    ok,
    json: async () => ({ pageProps: { initialHome: { builtAt } } }),
  }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
  vi.mocked(fetchHomePageData)
    .mockReset()
    .mockResolvedValue({
      count: 1,
      discoveredCursors: new Map(),
      nextPageCursor: null,
      nextPageCursorEncoded: null,
      pageItems: [{ id: 'new' }],
      stats: null,
      topTen: [],
      totalPages: 1,
    });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('visitors', () => {
  test('get a newer server copy without reading Firestore', async () => {
    const fetchMock = serverHas(NOW);
    expect(await fetchNewerHomePage(NOW - 1, 'b1')).toEqual({ builtAt: NOW });
    expect(fetchMock).toHaveBeenCalledWith('/_next/data/b1/index.json', {
      cache: 'no-cache',
    });
    expect(fetchHomePageData).not.toHaveBeenCalled();
  });

  test('keep what they have when the server copy is older or fails', async () => {
    serverHas(NOW - MINUTE);
    expect(await fetchNewerHomePage(NOW, 'b1')).toBeNull();
    serverHas(NOW + MINUTE, false);
    expect(await fetchNewerHomePage(NOW, 'b1')).toBeNull();
  });
});

describe('after saving a review', () => {
  test('an older page is replaced from Firestore, once', async () => {
    serverHas(NOW - MINUTE);
    markReviewSaved();

    const home = await fetchNewerHomePage(NOW - 5 * MINUTE, 'b1');
    expect(home?.pageItems).toEqual([{ id: 'new' }]);

    expect(await fetchNewerHomePage(home!.builtAt, 'b1')).toBeNull();
    expect(fetchHomePageData).toHaveBeenCalledTimes(1);
  });

  test('a second save is picked up too', async () => {
    serverHas(NOW - MINUTE);
    markReviewSaved();
    const home = await fetchNewerHomePage(NOW - MINUTE, 'b1');

    vi.advanceTimersByTime(5000);
    markReviewSaved();
    await fetchNewerHomePage(home!.builtAt, 'b1');
    expect(fetchHomePageData).toHaveBeenCalledTimes(2);
  });

  test('a page built well after the save needs no Firestore read', async () => {
    markReviewSaved();
    serverHas(NOW + 5 * MINUTE);
    expect(await fetchNewerHomePage(NOW + 5 * MINUTE, 'b1')).toBeNull();
    expect(fetchHomePageData).not.toHaveBeenCalled();
  });
});

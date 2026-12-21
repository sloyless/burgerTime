import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';

import { proxy } from 'proxy';

function request(path: string, headers: Record<string, string>) {
  return new NextRequest(`https://${headers.host}${path}`, { headers });
}

test('the App Hosting address redirects to the site', () => {
  const response = proxy(
    request('/about?x=1', {
      host: 'burgertime--burgertime-48011.us-central1.hosted.app',
    })
  );
  expect(response.status).toBe(301);
  expect(response.headers.get('location')).toBe(
    'https://burgertime.app/about?x=1'
  );
});

test('the site itself is never redirected', () => {
  const cases: Record<string, string>[] = [
    { host: 'burgertime.app' },
    { host: 'localhost:3000' },
    // A request for the site that reached the server under the default host.
    {
      host: 'burgertime--burgertime-48011.us-central1.hosted.app',
      'x-forwarded-host': 'burgertime.app',
    },
  ];
  for (const headers of cases) {
    const response = proxy(request('/about', headers));
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  }
});

test('probes for files the site has not got get an empty 404', () => {
  const response = proxy(request('/wp-login.php', { host: 'burgertime.app' }));
  expect(response.status).toBe(404);
});

test('the temporary host report lists the host headers', async () => {
  const response = proxy(
    request('/?debug-hosts=1', {
      host: 'a.hosted.app',
      'x-forwarded-host': 'burgertime.app',
    })
  );
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(await response.json()).toMatchObject({
    host: 'a.hosted.app',
    'x-forwarded-host': 'burgertime.app',
  });
});

import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';

import { proxy } from 'proxy';

function request(path: string, headers: Record<string, string>) {
  return new NextRequest(`https://${headers.host}${path}`, { headers });
}

// What App Hosting sends: `host` is always its internal Cloud Run address.
const CLOUD_RUN_HOST = 'burgertime-1019423437222.us-central1.run.app';
const DEFAULT_HOST = 'burgertime--burgertime-48011.us-central1.hosted.app';

test('the App Hosting address redirects to the site', () => {
  const cases: Record<string, string>[] = [
    { host: CLOUD_RUN_HOST, 'x-forwarded-host': DEFAULT_HOST },
    { host: DEFAULT_HOST },
  ];
  for (const headers of cases) {
    const response = proxy(request('/about?x=1', headers));
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(
      'https://burgertime.app/about?x=1'
    );
  }
});

test('the site itself is never redirected', () => {
  const cases: Record<string, string>[] = [
    { host: CLOUD_RUN_HOST, 'x-forwarded-host': 'burgertime.app' },
    { host: 'burgertime.app' },
    { host: 'localhost:3000' },
    // x-forwarded-host decides, whatever `host` says.
    { host: DEFAULT_HOST, 'x-forwarded-host': 'burgertime.app' },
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

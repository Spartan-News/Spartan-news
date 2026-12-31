import assert from 'node:assert/strict';
import test from 'node:test';
import { homeFeedUrl, takeHomeFeedResponse } from './feedPrefetch.js';

test('home feed URL asks the worker for the daily news handle', () => {
  assert.equal(
    homeFeedUrl('https://noti.router.app.shsnews.live'),
    'https://noti.router.app.shsnews.live/youtube-feed?handle=spartannewsdaily8847',
  );
});

test('the first home feed read reuses the request started in the HTML shell', async () => {
  const pending = Promise.resolve({ ok: true, source: 'prefetch' });
  globalThis.window = { __spartanHomeFeed: pending };
  const first = takeHomeFeedResponse('https://example.test');
  assert.equal(first, pending);
  assert.equal(window.__spartanHomeFeed, null);
  delete globalThis.window;
});

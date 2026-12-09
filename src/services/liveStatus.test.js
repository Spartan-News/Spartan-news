import assert from 'node:assert/strict';
import test from 'node:test';
import { checkLiveStatus } from './youtube.js';
import {
  interpretLiveStatusResponse,
  normalizeLiveStatus,
  unknownLiveStatus,
} from './liveStatus.js';

const LIVE_ID = 'dQw4w9WgXcQ';
const LAST_ID = 'abcdefghijk';
const QUOTA_ERROR = "Quota exceeded for quota metric 'Search Queries' and limit 'Search Queries per day' of service 'youtube.googleapis.com'.";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('new live payload is playable', () => {
  const result = normalizeLiveStatus({
    isLive: true,
    status: 'live',
    videoId: LIVE_ID,
    title: 'Spartan News Live',
  });
  assert.deepEqual(result, {
    isLive: true,
    status: 'live',
    videoId: LIVE_ID,
    title: 'Spartan News Live',
    stale: false,
  });
});

test('new offline payload clears the video', () => {
  const result = normalizeLiveStatus({
    isLive: false,
    status: 'offline',
    videoId: null,
    title: '',
  });
  assert.deepEqual(result, {
    isLive: false,
    status: 'offline',
    videoId: null,
    title: '',
    stale: false,
  });
});

test('unknown payload keeps the last known video and never claims offline', () => {
  const result = normalizeLiveStatus({
    isLive: null,
    status: 'unknown',
    stale: true,
    videoId: LAST_ID,
    title: 'Last known broadcast',
  });
  assert.equal(result.status, 'unknown');
  assert.equal(result.isLive, null);
  assert.equal(result.videoId, LAST_ID);
  assert.equal(result.title, 'Last known broadcast');
  assert.equal(result.stale, true);
});

test('legacy boolean payloads still map to live and offline', () => {
  assert.equal(normalizeLiveStatus({ isLive: true, videoId: LIVE_ID, title: 'Tonight' }).status, 'live');
  assert.equal(normalizeLiveStatus({ isLive: false, videoId: null, title: '' }).status, 'offline');
});

test('a live flag without a video id is unknown, not offline', () => {
  const result = normalizeLiveStatus({ isLive: true, videoId: null, title: 'Missing id' });
  assert.equal(result.status, 'unknown');
  assert.equal(result.isLive, null);
  assert.equal(result.videoId, null);
});

test('null isLive without a status is unknown', () => {
  const result = normalizeLiveStatus({ isLive: null, videoId: LAST_ID, title: 'Held' });
  assert.equal(result.status, 'unknown');
  assert.equal(result.videoId, LAST_ID);
});

test('contradictory or unexpected bodies are unknown', () => {
  assert.equal(normalizeLiveStatus({ isLive: false, status: 'live', videoId: LIVE_ID, title: 'Nope' }).status, 'unknown');
  assert.equal(normalizeLiveStatus({ isLive: true, status: 'offline', videoId: LIVE_ID, title: 'Nope' }).status, 'unknown');
  assert.equal(normalizeLiveStatus({ status: 'error', isLive: false }).status, 'unknown');
  assert.equal(normalizeLiveStatus(null).status, 'unknown');
  assert.equal(normalizeLiveStatus(['live']).status, 'unknown');
  assert.equal(normalizeLiveStatus({ error: QUOTA_ERROR }).status, 'unknown');
});

test('titles that are raw API errors are not returned for display', () => {
  const result = normalizeLiveStatus({
    isLive: null,
    status: 'unknown',
    videoId: LAST_ID,
    title: QUOTA_ERROR,
  });
  assert.equal(result.title, '');
  assert.equal(JSON.stringify(result).includes('Quota'), false);
});

test('HTTP failures stay unknown and can still carry the last known video', async () => {
  const logs = [];
  const result = await interpretLiveStatusResponse(
    jsonResponse({ error: QUOTA_ERROR, isLive: false, videoId: LAST_ID, title: 'Last known broadcast' }, 502),
    (...args) => logs.push(args.join(' '))
  );
  assert.equal(result.status, 'unknown');
  assert.equal(result.isLive, null);
  assert.equal(result.videoId, LAST_ID);
  assert.equal(result.title, 'Last known broadcast');
  assert.equal(JSON.stringify(result).includes('Quota'), false);
  assert.match(logs.join('\n'), /Quota exceeded/);
});

test('invalid JSON is unknown', async () => {
  const result = await interpretLiveStatusResponse(new Response('<html>nope</html>', { status: 200 }));
  assert.deepEqual(result, unknownLiveStatus());
});

test('checkLiveStatus reports unknown on network failure and does not call YouTube', async () => {
  const original = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    throw new TypeError('Failed to fetch');
  };

  try {
    const result = await checkLiveStatus('SpartanNewsLive');
    assert.equal(result.status, 'unknown');
    assert.equal(result.isLive, null);
    assert.equal(result.videoId, null);
    assert.equal(urls.length, 1);
    assert.match(urls[0], /\/check-live\?handle=SpartanNewsLive$/);
    assert.equal(urls.some((url) => url.includes('googleapis.com')), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('checkLiveStatus accepts the legacy worker body', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => jsonResponse({ isLive: false, videoId: null, title: '' });
  try {
    const result = await checkLiveStatus();
    assert.equal(result.status, 'offline');
    assert.equal(result.isLive, false);
  } finally {
    globalThis.fetch = original;
  }
});

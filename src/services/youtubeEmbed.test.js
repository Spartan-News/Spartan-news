import assert from 'node:assert/strict';
import test from 'node:test';
import { nextYouTubePosterSrc, youtubeEmbedUrl, youtubeHqPosterUrl, youtubePosterUrl, youtubeWatchUrl } from './youtubeEmbed.js';

const VIDEO_ID = 'abcdefghijk';

test('embed url uses the privacy-enhanced host and playback params', () => {
  const url = new URL(youtubeEmbedUrl(VIDEO_ID));
  assert.equal(url.origin, 'https://www.youtube-nocookie.com');
  assert.equal(url.pathname, `/embed/${VIDEO_ID}`);
  assert.equal(url.searchParams.get('rel'), '0');
  assert.equal(url.searchParams.get('playsinline'), '1');
  assert.equal(url.searchParams.get('cc_load_policy'), '1');
  assert.equal(url.searchParams.get('iv_load_policy'), '3');
  assert.equal(url.searchParams.get('modestbranding'), '1');
  assert.equal(url.searchParams.get('autoplay'), null);
  assert.equal(url.searchParams.get('key'), null);
  assert.equal([...url.searchParams.keys()].some((key) => /api|secret|token/i.test(key)), false);
});

test('autoplay is added only when playback was requested', () => {
  const url = new URL(youtubeEmbedUrl(`  ${VIDEO_ID}  `, { autoplay: true }));
  assert.equal(url.searchParams.get('autoplay'), '1');
  assert.equal(url.pathname, `/embed/${VIDEO_ID}`);
});

test('invalid video ids do not produce an embed or watch url', () => {
  for (const value of ['', 'short', 'has space!!', 'abcdefghij!', null, 12]) {
    assert.equal(youtubeEmbedUrl(value, { autoplay: true }), '');
    assert.equal(youtubeWatchUrl(value), '');
    assert.equal(youtubePosterUrl(value), '');
  }
});

test('poster prefers an https thumbnail and otherwise uses the public hq image', () => {
  assert.equal(
    youtubePosterUrl(VIDEO_ID, 'https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg'),
    'https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg',
  );
  assert.equal(youtubePosterUrl(VIDEO_ID, 'http://example.com/thumb.jpg'), `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`);
  assert.equal(youtubePosterUrl(VIDEO_ID, 'data:image/svg+xml,%3Csvg%3E'), 'data:image/svg+xml,%3Csvg%3E');
  assert.equal(youtubePosterUrl(VIDEO_ID), `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`);
});

test('watch url is the public YouTube watch page', () => {
  assert.equal(youtubeWatchUrl(VIDEO_ID), `https://www.youtube.com/watch?v=${VIDEO_ID}`);
});

test('poster fallback uses hqdefault once, then hides a second failure', () => {
  const hq = `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`;
  assert.equal(youtubeHqPosterUrl(VIDEO_ID), hq);
  assert.equal(youtubeHqPosterUrl('bad'), '');
  assert.equal(
    nextYouTubePosterSrc('https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg', VIDEO_ID),
    hq,
  );
  assert.equal(nextYouTubePosterSrc(hq, VIDEO_ID), '');
  assert.equal(nextYouTubePosterSrc('', VIDEO_ID), '');
  assert.equal(nextYouTubePosterSrc('https://example.com/custom.jpg', 'nope'), '');
});

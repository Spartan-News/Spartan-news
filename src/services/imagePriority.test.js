import assert from 'node:assert/strict';
import test from 'node:test';
import { cardImageAttrs, hudlCardImageAttrs, nextCardThumbnailSrc, youtubeCardImageAttrs } from './imagePriority.js';

test('the first card image loads immediately and ahead of the others', () => {
  const attrs = cardImageAttrs(0);
  assert.equal(attrs.fetchpriority, 'high');
  assert.equal(attrs.decoding, 'sync');
  assert.equal(attrs.loading, undefined);
  assert.equal(attrs.width, 640);
  assert.equal(attrs.height, 360);
});

test('later card images wait until they are near the screen', () => {
  for (const index of [1, 2, 5]) {
    const attrs = cardImageAttrs(index);
    assert.equal(attrs.loading, 'lazy');
    assert.equal(attrs.decoding, 'async');
    assert.equal(attrs.fetchpriority, undefined);
    assert.equal(attrs.width, 640);
    assert.equal(attrs.height, 360);
  }
});

test('YouTube cards offer a 16:9 thumbnail and keep the 4:3 fallback', () => {
  const attrs = youtubeCardImageAttrs(0, 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg', 'abcdefghijk');
  assert.equal(attrs.src, 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg');
  assert.match(attrs.srcset, /mqdefault\.jpg 320w/);
  assert.match(attrs.srcset, /hqdefault\.jpg 480w/);
  assert.doesNotMatch(attrs.srcset, /maxresdefault/);
  assert.match(attrs.sizes, /33vw/);
  assert.equal(attrs.fetchpriority, 'high');
});

test('a failed YouTube card image falls back once to hqdefault', () => {
  assert.equal(
    nextCardThumbnailSrc('https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg', 'abcdefghijk'),
    'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
  );
  assert.equal(nextCardThumbnailSrc('https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg', 'abcdefghijk'), '');
});

test('Hudl cards prefer the 480px thumbnail and keep a srcset', () => {
  const original = 'https://vj.hudl.com/p-highlights/Team/1/abc/thumb_720.jpg?v=1';
  const attrs = hudlCardImageAttrs(0, original);
  assert.equal(attrs.src, original);
  assert.match(attrs.srcset, /thumb_360\.jpg\?v=1 360w/);
  assert.match(attrs.srcset, /thumb_480\.jpg\?v=1 480w/);
  assert.match(attrs.srcset, /thumb_720\.jpg\?v=1 720w/);
  assert.equal(attrs.fetchpriority, 'high');
  assert.equal(attrs.loading, undefined);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { cardImageAttrs, hudlCardImageAttrs } from './imagePriority.js';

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

import assert from 'node:assert/strict';
import test from 'node:test';
import { cardImageAttrs } from './imagePriority.js';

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

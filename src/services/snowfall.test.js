import assert from 'node:assert/strict';
import test from 'node:test';
import { readSnowPaused, snowButtonLabel, writeSnowPaused } from './snowfall.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
  };
}

test('snowfall plays until someone pauses it', () => {
  const storage = memoryStorage();
  assert.equal(readSnowPaused(storage), false);
  assert.equal(snowButtonLabel(false), 'Pause snowfall');
});

test('a paused choice is remembered and the button offers to show it again', () => {
  const storage = memoryStorage();
  writeSnowPaused(true, storage);
  assert.equal(readSnowPaused(storage), true);
  assert.equal(snowButtonLabel(true), 'Show snowfall');
  writeSnowPaused(false, storage);
  assert.equal(readSnowPaused(storage), false);
});

test('storage failures leave snowfall playing', () => {
  const storage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  assert.equal(readSnowPaused(storage), false);
  assert.equal(writeSnowPaused(true, storage), true);
});

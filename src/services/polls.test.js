import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatVoteCount,
  incrementPollOption,
  pollPercentage,
  readVotedPolls,
  writeVotedPolls,
} from './polls.js';

test('vote counts use singular and plural labels', () => {
  assert.equal(formatVoteCount(1), '1 vote');
  assert.equal(formatVoteCount(0), '0 votes');
  assert.equal(formatVoteCount(2), '2 votes');
  assert.equal(formatVoteCount(undefined), '0 votes');
});

test('poll percentages round against the total and stay at zero without votes', () => {
  assert.equal(pollPercentage(0, 0), 0);
  assert.equal(pollPercentage(3, 1), 33);
  assert.equal(pollPercentage(3, 2), 67);
  assert.equal(pollPercentage(4, 1), 25);
  assert.equal(pollPercentage(undefined, 5), 0);
});

test('incrementing a poll option copies the list and only updates the chosen row', () => {
  const original = [
    { text: 'Pizza', votes: 1 },
    { text: 'Tacos', votes: 4 },
  ];
  const updated = incrementPollOption(original, 0);

  assert.deepEqual(updated, [
    { text: 'Pizza', votes: 2 },
    { text: 'Tacos', votes: 4 },
  ]);
  assert.equal(original[0].votes, 1);
  assert.notEqual(updated, original);
  assert.deepEqual(incrementPollOption(null, 0), []);
});

test('voted poll storage survives missing, invalid, or blocked localStorage', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, value),
  };

  assert.deepEqual(readVotedPolls(storage), {});
  assert.equal(writeVotedPolls({ 12: true }, storage), true);
  assert.deepEqual(readVotedPolls(storage), { 12: true });

  memory.set('shs_voted_polls', '{not json');
  assert.deepEqual(readVotedPolls(storage), {});

  const blocked = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  assert.deepEqual(readVotedPolls(blocked), {});
  assert.equal(writeVotedPolls({ 1: true }, blocked), false);
});

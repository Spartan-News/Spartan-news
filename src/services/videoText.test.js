import assert from 'node:assert/strict';
import test from 'node:test';
import { meaningfulDescription } from './videoText.js';

const TITLE = 'Sparta High School Spartan News 12-15-26';

test('a description that only repeats the title is hidden', () => {
  assert.equal(meaningfulDescription(TITLE, TITLE), '');
  assert.equal(meaningfulDescription(TITLE, `  ${TITLE.toUpperCase()}  `), '');
  assert.equal(meaningfulDescription(TITLE, `${TITLE}.`), '');
  assert.equal(meaningfulDescription('  Daily News  ', 'Daily   News'), '');
});

test('a real description is kept, including one that mentions the title', () => {
  const credit = 'Carol Of The Bells by Audionautix is licensed under a Creative Commons Attribution 4.0 license.';
  assert.equal(meaningfulDescription('Sparta High School Spartan News Daily', credit), credit);
  assert.equal(
    meaningfulDescription(TITLE, `${TITLE}. Recorded in the Sparta auditorium.`),
    `${TITLE}. Recorded in the Sparta auditorium.`,
  );
});

test('a repeated VS typo is cleaned up and then treated as a title repeat', () => {
  const title = 'Boys Basketball  Sparta VS Kent City 12-15-2026 7:00 PM';
  assert.equal(
    meaningfulDescription(title, 'Boys Basketball  Sparta VS VS Kent City 12-15-2026 7:00 PM'),
    '',
  );
});

test('empty descriptions stay empty', () => {
  assert.equal(meaningfulDescription(TITLE, ''), '');
  assert.equal(meaningfulDescription(TITLE, '   '), '');
  assert.equal(meaningfulDescription(TITLE, null), '');
  assert.equal(meaningfulDescription('', 'A real note.'), 'A real note.');
});

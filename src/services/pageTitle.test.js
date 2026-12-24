import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPageTitle, pageTitle } from './pageTitle.js';

const expected = {
  Home: 'Daily News | Spartan News',
  ActiveLive: 'Active Stream | Spartan News',
  PastLives: 'Past Live Streams | Spartan News',
  Highlights: 'Hudl Highlights | Spartan News',
  Scoreboard: 'Live Scoreboard | Spartan News',
  Subscribe: 'Subscribe | Spartan News',
  Terms: 'Terms of Service | Spartan News',
  CookiePolicy: 'Cookie Policy | Spartan News',
  Polls: 'Student Polls | Spartan News',
  NotFound: 'Page Not Found | Spartan News',
  ShortUrl: 'Short URL | Spartan News',
  AdminUsers: 'Admin Access | Spartan News',
  AdminSchedule: 'Admin Schedule | Spartan News',
};

test('each named route gets a concise document title', () => {
  for (const [name, title] of Object.entries(expected)) {
    assert.equal(pageTitle(name), title);
  }
});

test('unknown routes keep the site name without a blank section', () => {
  for (const name of [undefined, null, '', 'Missing']) {
    assert.equal(pageTitle(name), 'Spartan News');
  }
});

test('applyPageTitle writes the title onto the provided document', () => {
  const doc = { title: 'Spartan News' };
  const title = applyPageTitle('Highlights', doc);
  assert.equal(title, 'Hudl Highlights | Spartan News');
  assert.equal(doc.title, 'Hudl Highlights | Spartan News');
});

test('applyPageTitle skips writing when no document is available', () => {
  assert.equal(applyPageTitle('Home', null), 'Daily News | Spartan News');
  assert.equal(applyPageTitle('Terms'), 'Terms of Service | Spartan News');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPageMeta,
  applyPageTitle,
  canonicalUrl,
  pageDescription,
  pageTitle,
} from './pageTitle.js';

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

function fakeDocument() {
  const nodes = [];
  const head = {
    appendChild(node) {
      nodes.push(node);
      return node;
    },
  };
  return {
    title: 'Spartan News',
    head,
    querySelector(selector) {
      return nodes.find((node) => {
        if (selector === 'link[rel="canonical"]') {
          return node.tagName === 'LINK' && node.getAttribute('rel') === 'canonical';
        }
        const meta = selector.match(/^meta\[(name|property)="([^"]+)"\]$/);
        if (!meta) return false;
        return node.tagName === 'META' && node.getAttribute(meta[1]) === meta[2];
      }) || null;
    },
    createElement(tagName) {
      const attrs = {};
      return {
        tagName: String(tagName).toUpperCase(),
        setAttribute(name, value) { attrs[name] = String(value); },
        getAttribute(name) { return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null; },
      };
    },
  };
}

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

test('each public route has its own description and canonical URL', () => {
  assert.match(pageDescription('Scoreboard'), /athletics scores/i);
  assert.match(pageDescription('Polls'), /student polls/i);
  assert.equal(canonicalUrl('Home'), 'https://shsnews.live/');
  assert.equal(canonicalUrl('ActiveLive'), 'https://shsnews.live/live');
  assert.equal(canonicalUrl('CookiePolicy', '/cookies'), 'https://shsnews.live/cookies');
  assert.equal(canonicalUrl('NotFound', '/missing-page'), 'https://shsnews.live/missing-page');
});

test('applyPageMeta updates title, description, canonical, and share tags', () => {
  const doc = fakeDocument();
  applyPageMeta({ name: 'Scoreboard', path: '/scoreboard' }, doc);
  assert.equal(doc.title, 'Live Scoreboard | Spartan News');
  assert.equal(doc.querySelector('meta[name="description"]').getAttribute('content'), pageDescription('Scoreboard'));
  assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute('href'), 'https://shsnews.live/scoreboard');
  assert.equal(doc.querySelector('meta[property="og:title"]').getAttribute('content'), 'Live Scoreboard | Spartan News');
  assert.equal(doc.querySelector('meta[property="og:url"]').getAttribute('content'), 'https://shsnews.live/scoreboard');
  assert.equal(doc.querySelector('meta[name="twitter:title"]').getAttribute('content'), 'Live Scoreboard | Spartan News');
});

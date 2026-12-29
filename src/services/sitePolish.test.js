import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const style = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const notFound = readFileSync(new URL('../views/NotFoundView.vue', import.meta.url), 'utf8');
const filters = readFileSync(new URL('../components/MediaSearchFilters.vue', import.meta.url), 'utf8');
const wrangler = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('snowfall animates only when motion is welcome, and can be paused', () => {
  assert.match(style, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*\.snowflake[\s\S]*animation: snow-fall/);
  assert.doesNotMatch(style, /animation-duration:\s*0\.01ms/);
  assert.match(style, /html\.snow-paused \.holiday-snow/);
  assert.match(app, /Pause snowfall|snowButtonLabel/);
  assert.match(app, /aria-label="snowLabel"|:aria-label="snowLabel"/);
  assert.match(indexHtml, /spartan-news:snowfall/);
  assert.match(style, /Happy Holidays|holiday-note/);
});

test('skip link is first and the footer links are their own landmark', () => {
  const skipAt = app.indexOf('class="skip-to-content"');
  const headerAt = app.indexOf('<header');
  assert.ok(skipAt > -1 && skipAt < headerAt);
  assert.match(app, /<nav aria-label="Site information"/);
  assert.match(style, /\.skip-to-content:focus/);
});

test('missing pages point at daily news, the live stream, scores, and past streams', () => {
  assert.match(notFound, /to="\/"/);
  assert.match(notFound, /to="\/live"/);
  assert.match(notFound, /to="\/scoreboard"/);
  assert.match(notFound, /to="\/pastlives"/);
  assert.match(notFound, /id="not-found-title" tabindex="-1"/);
  assert.match(notFound, /heading\.value\?\.focus\(\)/);
  assert.match(notFound, /aria-label="Suggested pages"/);
});

test('replay search is available before the date disclosure', () => {
  const searchAt = filters.indexOf('type="search"');
  const detailsAt = filters.indexOf('<details');
  assert.ok(searchAt > -1 && detailsAt > searchAt);
  assert.match(filters, /enterkeyhint="search"/);
  assert.match(filters, />Search</);
});

test('preview and production keep SPA fallback for direct routes', () => {
  assert.match(wrangler, /"not_found_handling": "single-page-application"/);
});

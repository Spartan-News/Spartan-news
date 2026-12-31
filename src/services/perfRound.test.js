import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const fontsCss = readFileSync(new URL('../fonts.css', import.meta.url), 'utf8');
const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const homeSource = readFileSync(new URL('../views/HomeNewsView.vue', import.meta.url), 'utf8');
const mainSource = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('the HTML shell no longer waits on Google Fonts CSS', () => {
  assert.doesNotMatch(indexHtml, /fonts\.googleapis\.com/);
  assert.doesNotMatch(indexHtml, /fonts\.gstatic\.com/);
  assert.match(indexHtml, /rel="preload" href="\/fonts\/manrope-latin\.woff2" as="font" type="font\/woff2" crossorigin/);
  assert.doesNotMatch(indexHtml, /rel="preload" href="\/fonts\/newsreader-latin\.woff2"/);
});

test('self-hosted fonts keep metric-matched fallbacks', () => {
  assert.match(fontsCss, /font-display: swap/);
  assert.doesNotMatch(fontsCss, /U\+0000/);
  assert.match(fontsCss, /Manrope Fallback/);
  assert.match(fontsCss, /Newsreader Fallback/);
  assert.match(fontsCss, /size-adjust:/);
  assert.match(mainSource, /import '\.\/fonts\.css'/);
});

test('the header logo and favicon use the small local mark', () => {
  assert.match(indexHtml, /href="\/favicon-48\.png"/);
  assert.doesNotMatch(indexHtml, /unavatar\.io/);
  assert.match(appSource, /headerLogoSrc = ref\('\/logo-96\.webp'\)/);
  assert.doesNotMatch(appSource, /unavatar\.io/);
});

test('hashed assets and fonts can be cached for a long time', () => {
  assert.match(headers, /\/assets\/\*/);
  assert.match(headers, /\/fonts\/\*/);
  assert.match(headers, /max-age=31536000, immutable/);
});

test('the home feed request starts in the HTML shell', () => {
  assert.match(indexHtml, /__spartanHomeFeed/);
  assert.match(indexHtml, /youtube-feed\?handle=spartannewsdaily8847/);
  assert.match(homeSource, /takeHomeFeedResponse/);
});

test('the saved theme is applied before first paint', () => {
  assert.match(indexHtml, /sparta_theme/);
  assert.match(indexHtml, /classList\.add\('dark'\)/);
});

test('lazy routes keep a reserved main height so the footer does not jump', () => {
  assert.match(styleSource, /#route-content \{[\s\S]*min-height: calc\(100svh - 11rem\)/);
});

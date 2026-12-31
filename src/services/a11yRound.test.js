import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const cookieSource = readFileSync(new URL('../components/CookieConsent.vue', import.meta.url), 'utf8');
const embedSource = readFileSync(new URL('../components/YouTubeEmbed.vue', import.meta.url), 'utf8');
const liveSource = readFileSync(new URL('../views/ActiveLiveView.vue', import.meta.url), 'utf8');
const scoreboardSource = readFileSync(new URL('../components/LiveScoreBoard.vue', import.meta.url), 'utf8');
const homeSource = readFileSync(new URL('../views/HomeNewsView.vue', import.meta.url), 'utf8');
const pastSource = readFileSync(new URL('../views/PastLivesView.vue', import.meta.url), 'utf8');
const highlightsSource = readFileSync(new URL('../views/HudlHighlightsView.vue', import.meta.url), 'utf8');
const termsSource = readFileSync(new URL('../views/TermsView.vue', import.meta.url), 'utf8');

test('keyboard focus rings use Sparta Blue on light pages and steel blue on dark pages', () => {
  assert.match(styleSource, /outline: 3px solid #003366/);
  assert.match(styleSource, /\.dark :where\(a, button, input, select, textarea, iframe, summary\):focus-visible/);
  assert.match(styleSource, /outline-color: #7eb6d9/);
  assert.match(styleSource, /\.site-header :where\(a, button/);
  assert.doesNotMatch(styleSource, /outline: 3px solid #7eb6d9;\n  outline-offset: 3px;\n  box-shadow: 0 0 0 2px #001e62;/);
});

test('public pages no longer use low-contrast sky-300 focus outlines', () => {
  for (const source of [homeSource, pastSource, highlightsSource, liveSource, scoreboardSource, appSource]) {
    assert.doesNotMatch(source, /outline-sky-300/);
  }
});

test('the skip link stays available and the cookie banner does not steal first focus', () => {
  assert.match(appSource, /Skip to main content/);
  assert.match(appSource, /href="#route-content"/);
  assert.match(cookieSource, /function openSettings\(\)/);
  assert.match(cookieSource, /focusBanner\(\)/);
  assert.doesNotMatch(cookieSource, /if \(isVisible\.value\) focusBanner\(\)/);
  assert.doesNotMatch(cookieSource, /watch\(isVisible/);
});

test('the video poster keeps a visible inset focus ring', () => {
  assert.match(embedSource, /\.yt-poster:focus-visible::after/);
  assert.match(embedSource, /border: 3px solid #7eb6d9/);
  assert.match(embedSource, /Play video:/);
  assert.match(embedSource, /:title="label"/);
});

test('footer copy, live helper text, and scoreboard helper text keep readable contrast', () => {
  assert.match(appSource, /text-slate-600 dark:text-slate-400/);
  assert.match(appSource, /aria-label="Site information"/);
  assert.match(liveSource, /text-sm text-slate-300 max-w-md mt-1/);
  assert.match(scoreboardSource, /text-\[11px\] text-center text-slate-400/);
  assert.match(termsSource, /min-h-11 items-center font-bold text-blue-700/);
});

test('decorative header icons stay hidden from assistive tech', () => {
  assert.match(appSource, /aria-label="Spartan News home"/);
  assert.match(appSource, /<Tv class="w-3.5 h-3.5" aria-hidden="true" \/> Daily News/);
  assert.match(appSource, /aria-hidden="true" \/> Highlights/);
  assert.match(styleSource, /prefers-reduced-motion: reduce/);
});

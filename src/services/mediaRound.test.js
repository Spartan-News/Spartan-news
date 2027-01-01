import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const dialogSource = readFileSync(new URL('../components/VideoPlayerDialog.vue', import.meta.url), 'utf8');
const embedSource = readFileSync(new URL('../components/YouTubeEmbed.vue', import.meta.url), 'utf8');
const homeSource = readFileSync(new URL('../views/HomeNewsView.vue', import.meta.url), 'utf8');
const pastSource = readFileSync(new URL('../views/PastLivesView.vue', import.meta.url), 'utf8');
const scoreboardSource = readFileSync(new URL('../components/LiveScoreBoard.vue', import.meta.url), 'utf8');
const liveSource = readFileSync(new URL('../views/ActiveLiveView.vue', import.meta.url), 'utf8');

test('the OneSignal prompt sits below the sticky header and does not block nav clicks', () => {
  assert.match(appSource, /--site-header-height/);
  assert.match(appSource, /syncHeaderOffset/);
  assert.match(styleSource, /#onesignal-slidedown-container\.onesignal-slidedown-container/);
  assert.match(styleSource, /top: calc\(var\(--site-header-height, 5\.5rem\) \+ 0\.5rem\) !important/);
  assert.match(styleSource, /pointer-events: none !important/);
  assert.match(styleSource, /#onesignal-slidedown-dialog/);
  assert.match(styleSource, /#onesignal-slidedown-allow-button\.slidedown-button/);
  assert.match(styleSource, /background: #003366 !important/);
  assert.match(appSource, /OneSignalSDK\.page\.js/);
});

test('Watch video starts the player instead of asking for a second click', () => {
  assert.match(dialogSource, /autoplay/);
  assert.doesNotMatch(dialogSource, /\n\s+poster\n/);
  assert.match(dialogSource, /show-external-link/);
  assert.match(styleSource, /calc\(\(100dvh - 9rem\) \* 16 \/ 9\)/);
  assert.match(embedSource, /aspect-ratio: 16 \/ 9/);
  assert.match(liveSource, /poster/);
  assert.match(liveSource, /LIVE/);
  assert.match(liveSource, /OFFLINE/);
  assert.match(liveSource, /STATUS UNKNOWN/);
});

test('news and replay cards use sized YouTube thumbnails with a fallback', () => {
  for (const source of [homeSource, pastSource]) {
    assert.match(source, /youtubeCardImageAttrs/);
    assert.match(source, /nextCardThumbnailSrc/);
    assert.match(source, /@error="onCardImageError/);
  }
});

test('a failed scoreboard load offers Try again and does not look like an empty schedule', () => {
  assert.match(scoreboardSource, /Try again/);
  assert.match(scoreboardSource, /Scores unavailable/);
  assert.match(scoreboardSource, /Could not load the scoreboard/);
  assert.match(scoreboardSource, /prefers-reduced-motion: reduce/);
  assert.match(scoreboardSource, /md:max-w-2xl/);
});

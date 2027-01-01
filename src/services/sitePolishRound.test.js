import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const scoreboard = readFileSync(new URL('../components/LiveScoreBoard.vue', import.meta.url), 'utf8');
const scoreboardView = readFileSync(new URL('../views/ScoreboardView.vue', import.meta.url), 'utf8');
const live = readFileSync(new URL('../views/ActiveLiveView.vue', import.meta.url), 'utf8');
const polls = readFileSync(new URL('../views/PollsView.vue', import.meta.url), 'utf8');
const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8');
const embed = readFileSync(new URL('../components/YouTubeEmbed.vue', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('scoreboard game tabs stay inside the page instead of stretching it sideways', () => {
  assert.match(scoreboardView, /min-w-0/);
  assert.match(scoreboard, /w-full min-w-0 max-w-xl/);
  assert.match(scoreboard, /md:max-w-2xl/);
  assert.match(scoreboard, /relative flex min-w-0 w-full items-center/);
  assert.match(scoreboard, /relative flex min-w-0 w-full gap-2 overflow-x-auto/);
  assert.match(scoreboard, /class="relative min-h-11 px-3.5 py-2/);
  assert.match(scoreboard, /width="40"/);
  assert.match(scoreboard, /height="40"/);
});

test('the offline live panel can grow on a phone so the replay button stays visible', () => {
  assert.match(live, /min-h-\[18rem\]/);
  assert.match(live, /sm:aspect-video/);
  assert.match(live, /No Stream Active Right Now/);
  assert.match(live, /STATUS UNKNOWN|Broadcast Status Unknown/);
  assert.match(live, /OFFLINE/);
});

test('student polls keep a reserved height and the shared page heading style', () => {
  assert.match(polls, /min-h-\[22rem\]/);
  assert.match(polls, /font-display/);
  assert.match(polls, /Student Polls/);
});

test('the public sitemap lists student polls', () => {
  assert.match(sitemap, /https:\/\/shsnews\.live\/polls/);
});

test('YouTube players keep a reserved 16:9 frame', () => {
  assert.match(embed, /width="640"/);
  assert.match(embed, /height="360"/);
  assert.match(embed, /aspect-ratio: 16 \/ 9/);
});

test('the site header and footer stay free of holiday decorations', () => {
  assert.match(appSource, /Sparta Senior High School/);
  assert.match(appSource, /Sparta Senior High School · Live Streaming & Broadcast Club/);
  assert.doesNotMatch(appSource, /Happy Holidays|holiday-snow|holiday-frost|holiday-note|snowflake/);
  assert.doesNotMatch(styleSource, /holiday-|snowflake|snow-fall/);
});

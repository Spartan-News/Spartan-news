import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ROUTE_PAGE_TITLES, pageTitle } from './pageTitle.js';

const routerSource = readFileSync(new URL('../router/index.js', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const notificationsSource = readFileSync(new URL('./notifications.js', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8');
const mainSource = readFileSync(new URL('../main.js', import.meta.url), 'utf8');

const lazyViews = [
  'ActiveLiveView',
  'PastLivesView',
  'ScoreboardView',
  'SubscribeView',
  'AdminUsersView',
  'AdminScheduleView',
  'NotFoundView',
  'ShortUrlView',
  'HudlHighlightsView',
  'TermsView',
  'CookiePolicyView',
  'PollsView',
];

const expectedRoutes = [
  { path: '/', name: 'Home' },
  { path: '/live', name: 'ActiveLive' },
  { path: '/shorturl', name: 'ShortUrl' },
  { path: '/pastlives', name: 'PastLives' },
  { path: '/scoreboard', name: 'Scoreboard' },
  { path: '/highlights', name: 'Highlights' },
  { path: '/terms', name: 'Terms' },
  { path: '/cookie-policy', name: 'CookiePolicy' },
  { path: '/polls', name: 'Polls' },
  { path: '/subscribe', name: 'Subscribe' },
  { path: '/admin/users', name: 'AdminUsers' },
  { path: '/admin/schedule', name: 'AdminSchedule' },
  { path: '/:pathMatch(.*)*', name: 'NotFound' },
];

test('home view stays eager so / can paint without a second chunk', () => {
  assert.match(routerSource, /import HomeNewsView from ['"]\.\.\/views\/HomeNewsView\.vue['"]/);
  assert.doesNotMatch(routerSource, /\(\) => import\(['"]\.\.\/views\/HomeNewsView\.vue['"]\)/);
  assert.match(routerSource, /path: '\/', name: 'Home', component: HomeNewsView/);
});

test('secondary route views load through dynamic imports', () => {
  for (const view of lazyViews) {
    assert.match(
      routerSource,
      new RegExp(`const ${view} = \\(\\) => import\\(['"]\\.\\.\\/views\\/${view}\\.vue['"]\\)`),
    );
    assert.doesNotMatch(routerSource, new RegExp(`import ${view} from`));
  }
});

test('named routes still map to the existing page titles', () => {
  for (const route of expectedRoutes) {
    assert.match(routerSource, new RegExp(`path: '${route.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`));
    assert.match(routerSource, new RegExp(`name: '${route.name}'`));
    assert.equal(typeof ROUTE_PAGE_TITLES[route.name], 'string');
    assert.equal(pageTitle(route.name), `${ROUTE_PAGE_TITLES[route.name]} | Spartan News`);
  }
  assert.match(routerSource, /alias: '\/cookies'/);
  assert.match(routerSource, /applyPageMeta\(to\)/);
});

test('initial HTML warms YouTube thumbnails and the feed worker', () => {
  assert.match(indexHtml, /<link rel="preconnect" href="https:\/\/i\.ytimg\.com" \/>/);
  assert.match(indexHtml, /<link rel="dns-prefetch" href="https:\/\/i\.ytimg\.com" \/>/);
  assert.match(indexHtml, /<link rel="preconnect" href="https:\/\/noti\.router\.app\.shsnews\.live" crossorigin \/>/);
  assert.match(indexHtml, /<link rel="dns-prefetch" href="https:\/\/noti\.router\.app\.shsnews\.live" \/>/);
});

test('browser entry files do not statically import Firebase, Supabase, or native OneSignal', () => {
  for (const source of [routerSource, appSource, mainSource, notificationsSource]) {
    assert.doesNotMatch(source, /from ['"]firebase/);
    assert.doesNotMatch(source, /from ['"]@supabase\/supabase-js['"]/);
    assert.doesNotMatch(source, /from ['"]@onesignal\/capacitor-plugin['"]/);
  }
  assert.match(notificationsSource, /import\(['"]@onesignal\/capacitor-plugin['"]\)/);
  assert.match(appSource, /initNotifications\(\)/);
  assert.match(appSource, /https:\/\/cdn\.onesignal\.com\/sdks\/web\/v16\/OneSignalSDK\.page\.js/);
});

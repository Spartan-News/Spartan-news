export const SITE_NAME = 'Spartan News';
export const SITE_ORIGIN = 'https://shsnews.live';
export const DEFAULT_DESCRIPTION = 'Spartan News from Sparta Senior High School in Sparta, Michigan. Daily broadcasts, live streams, past games, Hudl highlights, and scores.';

/** Section label for each named route. The document title is `${label} | ${SITE_NAME}`. */
export const ROUTE_PAGE_TITLES = {
  Home: 'Daily News',
  ActiveLive: 'Active Stream',
  ShortUrl: 'Short URL',
  PastLives: 'Past Live Streams',
  Scoreboard: 'Live Scoreboard',
  Highlights: 'Hudl Highlights',
  Terms: 'Terms of Service',
  CookiePolicy: 'Cookie Policy',
  Polls: 'Student Polls',
  Subscribe: 'Subscribe',
  AdminUsers: 'Admin Access',
  AdminSchedule: 'Admin Schedule',
  NotFound: 'Page Not Found',
};

export const ROUTE_DESCRIPTIONS = {
  Home: DEFAULT_DESCRIPTION,
  ActiveLive: 'Watch the current Spartan News live broadcast from Sparta Senior High School, including upcoming events on the school calendar.',
  ShortUrl: 'This Spartan News short link is not available. Return to the Daily News home page.',
  PastLives: 'Watch archived Spartan News live broadcasts, sports events, and stream replays from Sparta Senior High School.',
  Scoreboard: 'Follow Sparta Senior High School athletics scores, upcoming games, and live Hudl updates.',
  Highlights: 'Watch recent Hudl highlights from Sparta Senior High School teams.',
  Terms: 'Terms of Service for the Spartan News website.',
  CookiePolicy: 'How Spartan News uses cookies, local storage, and optional analytics.',
  Polls: 'Vote in student polls about Spartan events, themes, and school activities.',
  Subscribe: 'Subscribe to Spartan News alerts and the daily email from Sparta Senior High School.',
  AdminUsers: 'Admin access for Spartan News.',
  AdminSchedule: 'Admin schedule tools for Spartan News.',
  NotFound: 'This Spartan News page is not on the broadcast. Daily news, the live stream, and scores are still available.',
};

export const ROUTE_PATHS = {
  Home: '/',
  ActiveLive: '/live',
  ShortUrl: '/shorturl',
  PastLives: '/pastlives',
  Scoreboard: '/scoreboard',
  Highlights: '/highlights',
  Terms: '/terms',
  CookiePolicy: '/cookie-policy',
  Polls: '/polls',
  Subscribe: '/subscribe',
  AdminUsers: '/admin/users',
  AdminSchedule: '/admin/schedule',
};

export function pageTitle(routeName) {
  const section = ROUTE_PAGE_TITLES[routeName];
  if (typeof section !== 'string' || section.length === 0) return SITE_NAME;
  return `${section} | ${SITE_NAME}`;
}

export function pageDescription(routeName) {
  const description = ROUTE_DESCRIPTIONS[routeName];
  return typeof description === 'string' && description.length > 0 ? description : DEFAULT_DESCRIPTION;
}

export function canonicalPath(routeName, path = '') {
  if (routeName === 'CookiePolicy' && (path === '/cookies' || path === '/cookie-policy')) return path;
  if (typeof ROUTE_PATHS[routeName] === 'string') return ROUTE_PATHS[routeName];
  if (typeof path === 'string' && path.startsWith('/')) return path.split('?')[0] || '/';
  return '/';
}

export function canonicalUrl(routeName, path = '') {
  const canonical = canonicalPath(routeName, path);
  return canonical === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${canonical}`;
}

function upsertMeta(doc, selector, attributes) {
  if (!doc?.head || typeof doc.querySelector !== 'function') return;
  let element = doc.querySelector(selector);
  if (!element) {
    element = doc.createElement('meta');
    doc.head.appendChild(element);
  }
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
}

function upsertCanonical(doc, href) {
  if (!doc?.head || typeof doc.querySelector !== 'function') return;
  let link = doc.querySelector('link[rel="canonical"]');
  if (!link) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'canonical');
    doc.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyPageTitle(routeName, doc = globalThis.document) {
  const title = pageTitle(routeName);
  if (doc != null) doc.title = title;
  return title;
}

export function applyPageMeta(route, doc = globalThis.document) {
  const routeName = typeof route === 'string' ? route : route?.name;
  const path = typeof route === 'string' ? '' : (route?.path || '');
  const title = applyPageTitle(routeName, doc);
  if (doc == null) return title;

  const description = pageDescription(routeName);
  const url = canonicalUrl(routeName, path);

  upsertMeta(doc, 'meta[name="description"]', { name: 'description', content: description });
  upsertCanonical(doc, url);
  upsertMeta(doc, 'meta[property="og:title"]', { property: 'og:title', content: title });
  upsertMeta(doc, 'meta[property="og:description"]', { property: 'og:description', content: description });
  upsertMeta(doc, 'meta[property="og:url"]', { property: 'og:url', content: url });
  upsertMeta(doc, 'meta[name="twitter:title"]', { name: 'twitter:title', content: title });
  upsertMeta(doc, 'meta[name="twitter:description"]', { name: 'twitter:description', content: description });
  return title;
}

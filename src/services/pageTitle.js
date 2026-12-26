export const SITE_NAME = 'Spartan News';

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

export function pageTitle(routeName) {
  const section = ROUTE_PAGE_TITLES[routeName];
  if (typeof section !== 'string' || section.length === 0) return SITE_NAME;
  return `${section} | ${SITE_NAME}`;
}

export function applyPageTitle(routeName, doc = globalThis.document) {
  const title = pageTitle(routeName);
  if (doc != null) doc.title = title;
  return title;
}

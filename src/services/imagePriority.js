/**
 * Loading hints for a grid of card images.
 * The first image is the one people see immediately, so it must not wait
 * for lazy-loading and it is the only image asked to load first.
 * The rest wait until they are near the screen, then load at normal priority.
 */
export function cardImageAttrs(index) {
  const shared = { width: 640, height: 360 };
  if (index === 0) {
    return { ...shared, fetchpriority: 'high', decoding: 'sync' };
  }
  return { ...shared, loading: 'lazy', decoding: 'async' };
}

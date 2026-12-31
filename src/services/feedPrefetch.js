const HOME_FEED_HANDLE = 'spartannewsdaily8847';

export function homeFeedUrl(baseUrl) {
  return `${baseUrl}/youtube-feed?handle=${HOME_FEED_HANDLE}`;
}

/**
 * Reuse the feed request started in index.html when it is still pending.
 * A retry or a later visit falls back to a normal fetch.
 */
export function takeHomeFeedResponse(baseUrl) {
  const pending = typeof window !== 'undefined' ? window.__spartanHomeFeed : null;
  if (pending && typeof pending.then === 'function') {
    window.__spartanHomeFeed = null;
    return pending;
  }
  return fetch(homeFeedUrl(baseUrl));
}

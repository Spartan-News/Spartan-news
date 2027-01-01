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

export function cardImageSizes() {
  return '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw';
}

const YOUTUBE_THUMB = /^https:\/\/i\.ytimg\.com\/vi\/([^/]+)\/(mqdefault|hqdefault|sddefault|maxresdefault)\.jpg(?:\?.*)?$/i;

/**
 * Daily News and Past Streams cards sit in a 16:9 frame. YouTube's default
 * hqdefault file is 4:3 with letterbox bars, so offer the 16:9 mqdefault
 * file for smaller cards and keep hqdefault as the fallback src.
 */
export function youtubeCardImageAttrs(index, thumbnail, videoId = '') {
  const attrs = cardImageAttrs(index);
  const original = typeof thumbnail === 'string' ? thumbnail.trim() : '';
  const idFromUrl = original.match(YOUTUBE_THUMB)?.[1] || '';
  const id = (typeof videoId === 'string' && videoId.trim()) || idFromUrl;
  if (!id) {
    return { ...attrs, src: original };
  }

  const mq = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  const hq = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return {
    ...attrs,
    src: original || hq,
    srcset: `${mq} 320w, ${hq} 480w`,
    sizes: cardImageSizes(),
  };
}

/**
 * After a card thumbnail fails:
 * - fall back once to hqdefault when a sharper or 16:9 file was requested
 * - return '' when hqdefault also failed, so the broken image can be hidden
 */
export function nextCardThumbnailSrc(failedSrc, videoId = '') {
  const original = typeof failedSrc === 'string' ? failedSrc.trim() : '';
  const idFromUrl = original.match(YOUTUBE_THUMB)?.[1] || '';
  const id = (typeof videoId === 'string' && videoId.trim()) || idFromUrl;
  if (!id) return '';
  const hq = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  if (!original || original === hq || original.startsWith(`${hq}?`)) return '';
  return hq;
}

/**
 * Hudl highlight cards are shown around 360-480 CSS pixels wide, but the feed
 * hands out 720px JPEGs. Prefer the 480px file and offer 360/720 in srcset.
 */
export function hudlCardImageAttrs(index, thumbnail) {
  const attrs = cardImageAttrs(index);
  const original = typeof thumbnail === 'string' ? thumbnail.trim() : '';
  if (!/_720\.jpg/i.test(original)) {
    return { ...attrs, src: original };
  }
  const mid = original.replace(/_720\.jpg/i, '_480.jpg');
  const small = original.replace(/_720\.jpg/i, '_360.jpg');
  return {
    ...attrs,
    src: original,
    srcset: `${small} 360w, ${mid} 480w, ${original} 720w`,
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  };
}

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

/**
 * Card and player copy. A YouTube description that only restates the title
 * is noise, so callers should hide it and keep any real summary.
 */
export function meaningfulDescription(title, description) {
  const body = String(description ?? '').trim();
  if (!body) return '';
  if (normalize(body) === normalize(title)) return '';
  return body;
}

function normalize(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/u, '')
    .toLocaleLowerCase();
}

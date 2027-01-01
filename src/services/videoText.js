/**
 * Card and player copy. A YouTube description that only restates the title
 * is noise, so callers should hide it and keep any real summary.
 */
export function meaningfulDescription(title, description) {
  const body = tidyVideoText(description);
  if (!body) return '';
  if (normalize(body) === normalize(title)) return '';
  return body;
}

export function tidyVideoText(value) {
  return String(value ?? '')
    .replace(/\bVS(?:\s+VS)+\b/gi, 'VS')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalize(value) {
  return tidyVideoText(value)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/u, '')
    .toLocaleLowerCase();
}

const SNOWFALL_KEY = 'spartan-news:snowfall';

export function readSnowPaused(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(SNOWFALL_KEY) === 'paused';
  } catch {
    return false;
  }
}

export function writeSnowPaused(paused, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SNOWFALL_KEY, paused ? 'paused' : 'playing');
  } catch {
    // Private browsing can reject storage; the button still updates the page.
  }
  return Boolean(paused);
}

export function snowButtonLabel(paused) {
  return paused ? 'Show snowfall' : 'Pause snowfall';
}

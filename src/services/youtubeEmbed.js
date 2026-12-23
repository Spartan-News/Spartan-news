import { isYouTubeVideoId } from './liveStatus.js';

const EMBED_HOST = 'https://www.youtube-nocookie.com/embed/';

/**
 * Privacy-enhanced embed URL. No API key is ever added.
 * autoplay is set only when the caller has already chosen to play.
 */
export function youtubeEmbedUrl(videoId, { autoplay = false } = {}) {
  const id = typeof videoId === 'string' ? videoId.trim() : '';
  if (!isYouTubeVideoId(id)) return '';

  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    cc_load_policy: '1',
    iv_load_policy: '3',
  });
  if (autoplay) params.set('autoplay', '1');

  return `${EMBED_HOST}${id}?${params.toString()}`;
}

export function youtubeHqPosterUrl(videoId) {
  const id = typeof videoId === 'string' ? videoId.trim() : '';
  if (!isYouTubeVideoId(id)) return '';
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubePosterUrl(videoId, thumbnail = '') {
  if (typeof thumbnail === 'string' && /^(https:\/\/|data:image\/)/.test(thumbnail.trim())) {
    return thumbnail.trim();
  }
  return youtubeHqPosterUrl(videoId);
}

/**
 * After a poster image fails to load:
 * - fall back once to the public hqdefault image when the failed URL is different
 * - return '' when the hqdefault image also failed, so the broken <img> can be hidden
 */
export function nextYouTubePosterSrc(failedSrc, videoId) {
  const fallback = youtubeHqPosterUrl(videoId);
  if (!fallback) return '';
  const current = typeof failedSrc === 'string' ? failedSrc.trim() : '';
  if (!current || current === fallback) return '';
  return fallback;
}

export function youtubeWatchUrl(videoId) {
  const id = typeof videoId === 'string' ? videoId.trim() : '';
  if (!isYouTubeVideoId(id)) return '';
  return `https://www.youtube.com/watch?v=${id}`;
}

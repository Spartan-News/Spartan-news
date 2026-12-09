const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const API_ERROR_TEXT = /quota exceeded|youtube\.googleapis|googleapis\.com|search queries|youtube data api|api key/i;

export function isYouTubeVideoId(value) {
  return typeof value === 'string' && YOUTUBE_VIDEO_ID.test(value.trim());
}

export function publicBroadcastTitle(value) {
  if (typeof value !== 'string') return '';
  const title = value.trim();
  if (!title || API_ERROR_TEXT.test(title)) return '';
  return title;
}

export function unknownLiveStatus(source = {}) {
  const record = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  return {
    isLive: null,
    status: 'unknown',
    videoId: isYouTubeVideoId(record.videoId) ? record.videoId.trim() : null,
    title: publicBroadcastTitle(record.title),
    stale: true,
  };
}

/**
 * Normalize a /check-live body into live, offline, or unknown.
 * HTTP failures and unexpected payloads are unknown, never offline.
 * A boolean isLive without status is the pre-status worker response.
 */
export function normalizeLiveStatus(data, { httpOk = true } = {}) {
  if (!httpOk || !data || typeof data !== 'object' || Array.isArray(data)) {
    return unknownLiveStatus(data);
  }

  const status = typeof data.status === 'string' ? data.status.trim().toLowerCase() : '';
  const videoId = isYouTubeVideoId(data.videoId) ? data.videoId.trim() : null;
  const title = publicBroadcastTitle(data.title);

  if (status === 'live') {
    if (data.isLive === false || !videoId) return unknownLiveStatus({ videoId, title });
    return { isLive: true, status: 'live', videoId, title, stale: false };
  }

  if (status === 'offline') {
    if (data.isLive === true) return unknownLiveStatus({ videoId, title });
    return { isLive: false, status: 'offline', videoId: null, title: '', stale: false };
  }

  if (status === 'unknown') {
    return { isLive: null, status: 'unknown', videoId, title, stale: true };
  }

  if (!status && typeof data.isLive === 'boolean') {
    if (data.isLive) {
      if (!videoId) return unknownLiveStatus({ title });
      return { isLive: true, status: 'live', videoId, title, stale: false };
    }
    return { isLive: false, status: 'offline', videoId: null, title: '', stale: false };
  }

  return unknownLiveStatus(data);
}

export async function interpretLiveStatusResponse(response, log = console.error) {
  let data = null;
  let invalidJson = false;

  try {
    data = await response.json();
  } catch {
    invalidJson = true;
  }

  const payload = data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  if (!response.ok || invalidJson || !payload) {
    log(
      'Live status check failed:',
      response.status,
      payload?.error || (invalidJson ? 'invalid JSON' : 'unexpected response')
    );
    return unknownLiveStatus(payload || {});
  }

  const normalized = normalizeLiveStatus(payload, { httpOk: true });
  if (normalized.status === 'unknown' && payload.error) {
    log('Live status check returned an unexpected payload:', payload.error);
  }
  return normalized;
}

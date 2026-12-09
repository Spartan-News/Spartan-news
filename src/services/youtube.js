import { WORKER_URL } from './config.js';
import { interpretLiveStatusResponse, unknownLiveStatus } from './liveStatus.js';

async function fetchWorkerJson(path, action) {
  const response = await fetch(`${WORKER_URL}${path}`);
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(`The worker returned an invalid response while trying to ${action}.`);
  }

  if (!data || typeof data !== 'object') {
    throw new Error(`The worker returned an invalid response while trying to ${action}.`);
  }

  if (!response.ok) {
    console.error(`Worker request failed while trying to ${action}:`, response.status, data.error || data);
    throw new Error(`Unable to ${action}.`);
  }

  return data;
}

export async function fetchLatestVideos(handle = 'spartannewsdaily8847') {
  try {
    const res = await fetch(`${WORKER_URL}/youtube-feed?handle=${encodeURIComponent(handle)}`);
    if (!res.ok) return [];
    
    const data = await res.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching YouTube feed from worker:', error);
    return [];
  }
}

export async function checkLiveStatus(handle = 'SpartanNewsLive') {
  try {
    const response = await fetch(
      `${WORKER_URL}/check-live?handle=${encodeURIComponent(handle)}`,
      { cache: 'no-store' }
    );
    return await interpretLiveStatusResponse(response);
  } catch (error) {
    console.error('Live status check failed:', error);
    return unknownLiveStatus();
  }
}

export async function fetchUpcomingStreams() {
  const data = await fetchWorkerJson('/upcoming-streams', 'fetch the Spartan News calendar');

  if (!Array.isArray(data.items)) {
    console.error('Calendar worker returned an unexpected schedule payload:', data.error || data);
    throw new Error('Unable to fetch the Spartan News calendar.');
  }

  return data.items.map(stream => {
    if (
      !stream ||
      typeof stream.id !== 'string' ||
      typeof stream.title !== 'string' ||
      typeof stream.scheduledTime !== 'string'
    ) {
      throw new Error('The calendar worker returned an invalid upcoming event.');
    }

    return stream;
  });
}

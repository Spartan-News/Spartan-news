<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Tv, Radio, Calendar, RefreshCw, Trophy, Activity } from 'lucide-vue-next';
import YouTubeEmbed from '../components/YouTubeEmbed.vue';
import { checkLiveStatus, fetchUpcomingStreams } from '../services/youtube.js';
import { isYouTubeVideoId, publicBroadcastTitle, unknownLiveStatus } from '../services/liveStatus.js';
import { startGameLiveActivity } from '../services/notifications.js';
import { WORKER_URL } from '../services/config.js';

// Official channel ID for @SpartanNewsLive
const SPARTAN_CHANNEL_HANDLE = 'SpartanNewsLive';
const LAST_KNOWN_KEY = 'spartan-news:last-known-broadcast';
const MANUAL_REFRESH_COOLDOWN_MS = 10000;

const broadcastStatus = ref('pending');
const currentLiveVideoId = ref('');
const liveStreamTitle = ref('');
const upcomingStreams = ref([]);
const showAllUpcoming = ref(false);
const visibleUpcomingStreams = computed(() =>
  showAllUpcoming.value ? upcomingStreams.value : upcomingStreams.value.slice(0, 4)
);
const liveLoading = ref(true);
const scheduleReady = ref(false);
const scheduleFailed = ref(false);
const scheduleLoading = ref(false);
const showEmbed = computed(() =>
  (broadcastStatus.value === 'live' || broadcastStatus.value === 'unknown') &&
  isYouTubeVideoId(currentLiveVideoId.value)
);
const statusLabel = computed(() => {
  if (broadcastStatus.value === 'live') return 'LIVE';
  if (broadcastStatus.value === 'offline') return 'OFFLINE';
  if (broadcastStatus.value === 'unknown') return 'STATUS UNKNOWN';
  return 'CHECKING';
});
const statusTone = computed(() => {
  if (broadcastStatus.value === 'live') return 'text-red-400';
  if (broadcastStatus.value === 'unknown') return 'text-amber-300';
  return 'text-slate-400';
});

// Hudl Live Score State
const hudlScore = ref({
  isLive: false,
  sport: 'Spartan Athletics',
  homeTeam: 'Spartans',
  awayTeam: 'Opponent',
  homeScore: 0,
  awayScore: 0,
  gameClock: 'SCHEDULED'
});

const isSubscribedToLiveActivity = ref(false);
const isNativeApp = Boolean(window?.Capacitor?.isNativePlatform?.());
let hudlTimer = null;
let youtubeTimer = null;
let liveCheck = null;
let lastManualRefreshAt = 0;

// Fetch Live Scores from Cloudflare Worker Hudl Endpoint
const fetchHudlScore = async () => {
  try {
    const res = await fetch(`${WORKER_URL}/check-scores`);
    if (res.ok) {
      const data = await res.json();
      const liveGame = data?.games?.find(game => game.isLive || ['LIVE', 'IN_PROGRESS', 'IN PROGRESS'].includes(String(game.status || '').toUpperCase()));
      if (liveGame) {
        hudlScore.value = {
          ...hudlScore.value,
          ...liveGame,
          id: liveGame.id || liveGame.scheduleEntryId || liveGame.gameId,
          isLive: true,
          homeTeam: liveGame.homeTeam?.name || liveGame.homeTeam || 'Spartans',
          awayTeam: liveGame.awayTeam?.name || liveGame.awayTeam || 'Opponent',
          homeScore: liveGame.homeTeam?.score ?? liveGame.homeScore ?? 0,
          awayScore: liveGame.awayTeam?.score ?? liveGame.awayScore ?? 0,
        };
      } else if (data?.isLive) {
        hudlScore.value = { ...hudlScore.value, ...data };
      } else {
        hudlScore.value.isLive = false;
      }
    }
  } catch (err) {
    console.error("Hudl score fetch failed:", err);
  }
};

const pinScoreToLockScreen = async () => {
  if (!hudlScore.value.id) return;
  try {
    await startGameLiveActivity(
      hudlScore.value.id,
      hudlScore.value.homeScore,
      hudlScore.value.awayScore,
      hudlScore.value.gameClock,
      { sport: hudlScore.value.sport, opponent: hudlScore.value.awayTeam }
    );
    isSubscribedToLiveActivity.value = true;
  } catch (err) {
    console.error('Could not start score Live Activity:', err);
  }
};

function readLastKnown() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(LAST_KNOWN_KEY) || 'null');
    const videoId = isYouTubeVideoId(parsed?.videoId) ? parsed.videoId : '';
    if (!videoId) return null;
    return { videoId, title: publicBroadcastTitle(parsed?.title) };
  } catch {
    return null;
  }
}

function writeLastKnown(videoId, title) {
  try {
    sessionStorage.setItem(LAST_KNOWN_KEY, JSON.stringify({
      videoId,
      title: publicBroadcastTitle(title),
    }));
  } catch {
    // Private browsing can reject storage; the in-memory video still stays up.
  }
}

function clearLastKnown() {
  try {
    sessionStorage.removeItem(LAST_KNOWN_KEY);
  } catch {
    // Ignore storage failures and still clear the on-screen player.
  }
}

function applyLiveInfo(info) {
  const status = info?.status === 'live' || info?.status === 'offline' || info?.status === 'unknown'
    ? info
    : unknownLiveStatus(info);

  if (status.status === 'live' && isYouTubeVideoId(status.videoId)) {
    broadcastStatus.value = 'live';
    currentLiveVideoId.value = status.videoId;
    liveStreamTitle.value = status.title || 'Spartan News Network - Live Stream';
    writeLastKnown(status.videoId, liveStreamTitle.value);
    return;
  }

  if (status.status === 'offline') {
    broadcastStatus.value = 'offline';
    currentLiveVideoId.value = '';
    liveStreamTitle.value = '';
    clearLastKnown();
    return;
  }

  broadcastStatus.value = 'unknown';
  const stored = readLastKnown();
  const videoId = (isYouTubeVideoId(status.videoId) && status.videoId)
    || currentLiveVideoId.value
    || stored?.videoId
    || '';
  if (!isYouTubeVideoId(videoId)) return;

  const title = status.title
    || (videoId === currentLiveVideoId.value ? liveStreamTitle.value : '')
    || stored?.title
    || 'Last known broadcast';
  currentLiveVideoId.value = videoId;
  liveStreamTitle.value = title;
  writeLastKnown(videoId, title);
}

function refreshLiveStatus({ manual = false } = {}) {
  if (manual && Date.now() - lastManualRefreshAt < MANUAL_REFRESH_COOLDOWN_MS) {
    return Promise.resolve();
  }
  if (liveCheck) {
    if (manual) lastManualRefreshAt = Date.now();
    return liveCheck;
  }
  if (manual) lastManualRefreshAt = Date.now();

  liveLoading.value = true;
  liveCheck = checkLiveStatus(SPARTAN_CHANNEL_HANDLE)
    .then((info) => {
      applyLiveInfo(info);
    })
    .catch((error) => {
      console.error('YouTube live status check failed:', error);
      applyLiveInfo(unknownLiveStatus());
    })
    .finally(() => {
      liveCheck = null;
      liveLoading.value = false;
    });
  return liveCheck;
}

async function refreshSchedule() {
  if (scheduleLoading.value) return;
  scheduleLoading.value = true;
  try {
    upcomingStreams.value = await fetchUpcomingStreams();
    scheduleFailed.value = false;
  } catch (error) {
    console.error('Google Calendar schedule fetch failed:', error);
    scheduleFailed.value = upcomingStreams.value.length === 0;
  } finally {
    scheduleReady.value = true;
    scheduleLoading.value = false;
  }
}

onMounted(() => {
  refreshLiveStatus();
  refreshSchedule();
  fetchHudlScore();
  youtubeTimer = setInterval(() => {
    refreshLiveStatus();
    refreshSchedule();
  }, 60000);
  // Poll for Hudl live game score updates every 30 seconds
  hudlTimer = setInterval(fetchHudlScore, 30000);
});

onUnmounted(() => {
  if (hudlTimer) clearInterval(hudlTimer);
  if (youtubeTimer) clearInterval(youtubeTimer);
});
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-sky">Spartan News Network</p>
        <h1 class="mt-1 text-3xl font-display font-semibold text-white tracking-tight flex items-center gap-2">
          <Radio class="w-6 h-6 shrink-0 text-red-500" :class="{ 'animate-pulse': broadcastStatus === 'live' }" /> Current Live Broadcast
        </h1>
        <p class="text-sm text-slate-400 mt-1">Official live streaming feed from Sparta Senior High School</p>
      </div>
      <button
        type="button"
        @click="refreshLiveStatus({ manual: true })"
        class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        title="Refresh Live Data"
        aria-label="Refresh live broadcast status"
        :disabled="liveLoading"
        :aria-busy="liveLoading ? 'true' : 'false'"
      >
        <RefreshCw class="w-4 h-4 text-slate-700 dark:text-slate-300" :class="{ 'animate-spin': liveLoading }" />
      </button>
    </div>

    <!-- Real-time Hudl Live Score Banner -->
    <section v-if="hudlScore.isLive" class="bg-slate-900 border border-blue-600/40 rounded-2xl p-5 text-white shadow-2xl max-w-2xl mx-auto">
      <div class="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
        <div class="flex items-center gap-2">
          <Trophy class="w-5 h-5 text-amber-400" />
          <span class="font-black text-xs uppercase tracking-wider text-blue-400">{{ hudlScore.sport }}</span>
        </div>
        <span class="bg-red-600/20 text-red-400 text-xs font-black px-2.5 py-1 rounded-full animate-pulse flex items-center gap-1">
          <Activity class="w-3.5 h-3.5" /> LIVE HUDL SCORE
        </span>
      </div>

      <div class="grid grid-cols-3 items-center text-center my-4">
        <div>
          <p class="text-xs text-slate-400 font-bold uppercase">{{ hudlScore.homeTeam }}</p>
          <p class="text-4xl font-extrabold text-blue-400 mt-1">{{ hudlScore.homeScore }}</p>
        </div>
        <div>
          <p class="text-xs font-mono bg-slate-800 py-1 px-2.5 rounded text-slate-300 inline-block border border-slate-700">
            {{ hudlScore.gameClock }}
          </p>
        </div>
        <div>
          <p class="text-xs text-slate-400 font-bold uppercase">{{ hudlScore.awayTeam }}</p>
          <p class="text-4xl font-extrabold text-slate-200 mt-1">{{ hudlScore.awayScore }}</p>
        </div>
      </div>

      <button v-if="isNativeApp && hudlScore.id"
        @click="pinScoreToLockScreen"
        class="w-full py-2.5 px-4 rounded-xl font-bold text-xs tracking-wider uppercase transition flex justify-center items-center gap-2"
        :class="isSubscribedToLiveActivity ? 'bg-emerald-600 text-white' : 'bg-sparta-blue hover:bg-blue-700 text-white'"
      >
        {{ isSubscribedToLiveActivity ? '✓ Score Updates Pinned to Lock Screen' : 'Pin Live Score to Lock Screen' }}
      </button>
    </section>

    <!-- Active Broadcast Player -->
    <section class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl" :data-broadcast-status="broadcastStatus">
      <div class="bg-slate-800/80 px-6 py-3 border-b border-slate-800 flex flex-wrap justify-between items-center gap-2">
        <div class="flex items-center gap-2">
          <span v-if="broadcastStatus === 'live'" class="flex h-3 w-3 relative">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <span v-else class="h-3 w-3 rounded-full" :class="broadcastStatus === 'unknown' ? 'bg-amber-400' : 'bg-slate-500'"></span>
          <span class="text-xs font-bold uppercase tracking-wider" :class="statusTone" aria-live="polite">
            {{ statusLabel }}
          </span>
        </div>
        <span class="text-xs text-slate-400">Spartan News Network</span>
      </div>

      <div class="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2">
          <YouTubeEmbed
            v-if="showEmbed"
            :key="`${broadcastStatus}-${currentLiveVideoId}`"
            :video-id="currentLiveVideoId"
            :title="liveStreamTitle || 'Spartan News live broadcast'"
            poster
            high-priority
            show-external-link
          />

          <div v-else class="player-frame flex min-h-[18rem] w-full flex-col items-center justify-center p-6 text-center sm:aspect-video sm:min-h-0">
            <Tv class="mb-3 h-12 w-12 text-slate-700 sm:h-16 sm:w-16" />
            <template v-if="broadcastStatus === 'offline'">
              <h2 class="text-lg font-bold text-slate-300">No Stream Active Right Now</h2>
              <p class="text-sm text-slate-500 max-w-md mt-1">
                There are no live broadcasts running at this moment. Check out past broadcasts on the Past Live Streams page.
              </p>
            </template>
            <template v-else-if="broadcastStatus === 'unknown'">
              <h2 class="text-lg font-bold text-slate-300">Broadcast Status Unknown</h2>
              <p class="text-sm text-slate-500 max-w-md mt-1">
                The live status could not be confirmed. This does not mean the channel is offline.
              </p>
            </template>
            <template v-else>
              <h2 class="text-lg font-bold text-slate-300">Checking Broadcast Status</h2>
              <p class="text-sm text-slate-500 max-w-md mt-1">
                Looking up the current Spartan News stream.
              </p>
            </template>
            <router-link to="/pastlives" class="btn text-on-brand mt-4 inline-flex min-h-11 items-center rounded-full bg-sparta-blue px-4 py-2 text-xs font-bold hover:bg-[#00264d]">
              View Stream Replays
            </router-link>
          </div>
        </div>

        <div class="flex flex-col justify-between space-y-4">
          <div>
            <span class="text-xs font-bold text-sparta-sky uppercase tracking-wider">Broadcast Status</span>
            <h2 class="text-xl font-extrabold text-white mt-1 leading-snug">
              {{ broadcastStatus === 'offline' || !liveStreamTitle ? 'Sparta High School Live Stream' : liveStreamTitle }}
            </h2>
            <p class="text-sm text-slate-400 mt-2">
              Broadcasted live from Sparta Senior High School by the student streaming crew.
            </p>
            <p v-if="broadcastStatus === 'unknown' && showEmbed" class="text-sm text-amber-300 mt-2">
              Status could not be confirmed. The last known broadcast is still available to play.
            </p>
          </div>

          <!-- Dynamic Upcoming Broadcast Schedule -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-3">
            <h3 class="text-xs font-bold text-slate-300 uppercase flex items-center gap-1.5">
              <Calendar class="w-4 h-4 text-sparta-sky" /> Upcoming Spartan News Events
            </h3>

            <a href="https://calendar.google.com/calendar/u/0?cid=ZmNlMDNmMmFmNThlNmQzMDNiNjEwZGEzZGY2ZTM5MjQ1ZDBlN2U4YTRiYmJlMGNlNTY1NWQ0OGNmZDgwNzU4NEBncm91cC5jYWxlbmRhci5nb29nbGUuY29t" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">Open full Google Calendar</a>

            <ul
              v-if="upcomingStreams.length > 0"
              class="space-y-2 text-sm text-slate-400"
              :class="showAllUpcoming ? 'max-h-56 overflow-y-auto pr-1' : ''"
            >
              <li 
                v-for="stream in visibleUpcomingStreams"
                :key="stream.id"
                class="flex flex-col border-b border-slate-800/60 pb-1.5 gap-0.5"
              >
                <span class="text-slate-200 font-semibold line-clamp-1">{{ stream.title }}</span>
                <span class="font-mono text-xs text-sparta-sky">{{ stream.scheduledTime }}</span>
              </li>
            </ul>

            <button
              v-if="upcomingStreams.length > 4"
              type="button"
              class="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
              @click="showAllUpcoming = !showAllUpcoming"
            >
              {{ showAllUpcoming ? 'Show fewer events' : `Show all ${upcomingStreams.length} events` }}
            </button>

            <div v-if="upcomingStreams.length === 0 && scheduleFailed" class="space-y-2 py-1">
              <p class="text-sm text-slate-600 dark:text-slate-400 font-medium">
                Upcoming events are temporarily unavailable.
              </p>
              <button
                type="button"
                class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                :disabled="scheduleLoading"
                :aria-busy="scheduleLoading ? 'true' : 'false'"
                @click="refreshSchedule"
              >
                Try again
              </button>
            </div>
            <div v-else-if="upcomingStreams.length === 0 && scheduleReady" class="py-1 text-sm font-medium text-slate-500">
              No upcoming events are scheduled on the Google Calendar.
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

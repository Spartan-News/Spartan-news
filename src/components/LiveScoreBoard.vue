<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue';
import { Trophy, Activity, MapPin, User, Calendar, Clock, ChevronLeft, ChevronRight, Bell } from 'lucide-vue-next';
import {
  canPinToLockScreen,
  getPinnedIds,
  forgetPin,
  pinGameToLockScreen,
  unpinGame,
  getScoreAlertsEnabled,
  setScoreAlerts,
} from '../services/notifications.js';
import { WORKER_URL } from '../services/config.js';
import MediaSearchFilters from './MediaSearchFilters.vue';

const games = ref([]);
const scoreSource = ref('');
const scoreWarning = ref('');
const scoreError = ref('');
const scoreUpdatedAt = ref(null);
const activeGameIndex = ref(0);
const filterCategory = ref('all');
const sports = computed(() => [...new Set(games.value.map(game => game.sport).filter(Boolean))].sort());
const draftFilters = ref({ query: '', sport: 'all', fromDate: '', toDate: '' });
const appliedFilters = ref({ ...draftFilters.value });
const pinnedIds = ref(getPinnedIds());
const pinBusy = ref(false);
const pinError = ref('');
const alertsOn = ref(getScoreAlertsEnabled());
const alertsBusy = ref(false);
const alertsMsg = ref('');

// Scroll indicator states & refs
const tabsContainer = ref(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

let pollInterval = null;

const scoreLoading = ref(false);

const fetchHudlScores = async () => {
  scoreLoading.value = true;
  try {
    const res = await fetch(`${WORKER_URL}/check-scores`);
    if (!res.ok) throw new Error(`Scoreboard request failed (${res.status}).`);

    const data = await res.json();
    if (!data || !Array.isArray(data.games)) throw new Error('The scoreboard returned an invalid response.');

    games.value = data.games.map(game => {
      const status = String(game.status || '').toUpperCase();
      const homeTeam = typeof game.homeTeam === 'object' && game.homeTeam
        ? game.homeTeam
        : { name: game.homeTeam || game.homeTeamName || 'Spartans', score: game.homeScore ?? 0, logo: game.homeLogo || '' };
      const awayTeam = typeof game.awayTeam === 'object' && game.awayTeam
        ? game.awayTeam
        : { name: game.awayTeam || game.awayTeamName || 'Opponent', score: game.awayScore ?? 0, logo: game.awayLogo || '' };
      return {
        ...game,
        homeTeam,
        awayTeam,
        gameClock: game.gameClock || game.clock || game.scheduledTime || '',
        isLive: Boolean(game.isLive) || ['LIVE', 'IN_PROGRESS', 'IN PROGRESS'].includes(status),
        isFuture: Boolean(game.isFuture) || ['SCHEDULED', 'UPCOMING'].includes(status),
      };
    });
    scoreSource.value = data.source || 'unknown';
    scoreWarning.value = data.warning || '';
    scoreError.value = '';
    scoreUpdatedAt.value = new Date();
    prunePins();
    await nextTick();
    checkScrollOverflow();
  } catch (err) {
    console.error('Failed to fetch Hudl scores:', err);
    scoreError.value = games.value.length
      ? 'Could not refresh the scoreboard. Displayed scores may be from the previous update.'
      : 'Could not load the scoreboard. Please try again.';
  } finally {
    scoreLoading.value = false;
  }
};

const retryScores = () => {
  if (scoreLoading.value) return;
  fetchHudlScores();
};

const scoreUpdatedLabel = computed(() => {
  if (!scoreUpdatedAt.value) return '';
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Detroit',
  }).format(scoreUpdatedAt.value);
});

const scoreSourceLabel = computed(() => {
  if (scoreError.value) {
    return scoreUpdatedLabel.value ? `Last successful update: ${scoreUpdatedLabel.value}.` : 'Waiting for the first successful scoreboard update.';
  }
  if (scoreSource.value === 'manual') {
    return `${scoreWarning.value || 'Hudl is temporarily unavailable.'} Showing the manual backup schedule${scoreUpdatedLabel.value ? `, refreshed at ${scoreUpdatedLabel.value}` : ''}.`;
  }
  if (scoreSource.value === 'hudl') return `Live schedule from Hudl · Updated at ${scoreUpdatedLabel.value}.`;
  return 'Loading the latest schedule…';
});

const scoreSourceClass = computed(() => scoreError.value || scoreSource.value === 'manual'
  ? 'text-amber-300'
  : 'text-slate-400');

const checkScrollOverflow = () => {
  if (!tabsContainer.value) return;
  const { scrollLeft, scrollWidth, clientWidth } = tabsContainer.value;
  canScrollLeft.value = scrollLeft > 5;
  canScrollRight.value = scrollLeft < scrollWidth - clientWidth - 5;
};

const scrollTabs = (direction) => {
  if (!tabsContainer.value) return;
  const scrollAmount = direction === 'left' ? -150 : 150;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  tabsContainer.value.scrollBy({ left: scrollAmount, behavior: reduceMotion ? 'auto' : 'smooth' });
};

const filteredGames = computed(() => {
  let list = games.value;
  if (filterCategory.value === 'live') list = list.filter(g => g.isLive);
  else if (filterCategory.value === 'upcoming') list = list.filter(g => g.isFuture);
  else if (filterCategory.value === 'final') list = list.filter(g => g.status === 'FINAL');
  const query = appliedFilters.value.query.trim().toLocaleLowerCase();
  if (appliedFilters.value.sport !== 'all') list = list.filter(g => g.sport === appliedFilters.value.sport);
  if (query) {
    list = list.filter(g => [g.sport, g.level, g.gender, g.opponent, g.homeTeam?.name, g.awayTeam?.name]
      .filter(Boolean).join(' ').toLocaleLowerCase().includes(query));
  }
  if (appliedFilters.value.fromDate || appliedFilters.value.toDate) {
    list = list.filter(g => {
      const date = gameDateKey(g.date || g.startTimeMs);
      return date && (!appliedFilters.value.fromDate || date >= appliedFilters.value.fromDate) &&
        (!appliedFilters.value.toDate || date <= appliedFilters.value.toDate);
    });
  }
  // Pinned games float to the top (sort is stable, so the rest keep their order).
  return [...list].sort((a, b) => Number(pinnedIds.value.includes(b.id)) - Number(pinnedIds.value.includes(a.id)));
});

const currentGame = computed(() => {
  return filteredGames.value[activeGameIndex.value] || null;
});

function gameDateKey(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Detroit', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function applyFilters() {
  appliedFilters.value = { ...draftFilters.value };
  activeGameIndex.value = 0;
  nextTick(checkScrollOverflow);
}

function clearFilters() {
  draftFilters.value = { query: '', sport: 'all', fromDate: '', toDate: '' };
  applyFilters();
}

const isPinned = computed(() => !!currentGame.value && pinnedIds.value.includes(currentGame.value.id));

const pinLabel = computed(() => {
  const g = currentGame.value;
  if (!g) return '';
  if (pinBusy.value) return 'Working...';
  if (isPinned.value) return '✓ Pinned to Lock Screen (tap to stop)';
  if (g.isLive) return 'Pin Live Score to Lock Screen';
  return g.isFuture ? 'Live Pin Available at Gametime' : 'Game Completed';
});

// A pinned game that has finished (or been removed) is over on the lock screen too.
const prunePins = () => {
  for (const id of getPinnedIds()) {
    const g = games.value.find(x => x.id === id);
    if (!g || g.status === 'FINAL') forgetPin(id);
  }
  pinnedIds.value = getPinnedIds();
};

const togglePin = async () => {
  const game = currentGame.value;
  if (!game || pinBusy.value) return;
  pinBusy.value = true;
  pinError.value = '';
  try {
    if (isPinned.value) await unpinGame(game);
    else await pinGameToLockScreen(game);
    pinnedIds.value = getPinnedIds();
    // Pinned games move to the top, so keep the same game on screen.
    const idx = filteredGames.value.findIndex(g => g.id === game.id);
    if (idx >= 0) activeGameIndex.value = idx;
  } catch (err) {
    pinError.value = err.message || 'Could not update the pin. Please try again.';
  } finally {
    pinBusy.value = false;
  }
};

const toggleAlerts = async () => {
  if (alertsBusy.value) return;
  alertsBusy.value = true;
  alertsMsg.value = '';
  const want = !alertsOn.value;
  try {
    const changed = await setScoreAlerts(want);
    if (changed) alertsOn.value = want;
    else alertsMsg.value = 'Allow notifications to turn on score alerts.';
  } catch (err) {
    alertsMsg.value = 'Could not update score alerts. Please try again.';
  } finally {
    alertsBusy.value = false;
  }
};

onMounted(() => {
  fetchHudlScores();
  pollInterval = setInterval(fetchHudlScores, 30000);
  window.addEventListener('resize', checkScrollOverflow);
});

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval);
  window.removeEventListener('resize', checkScrollOverflow);
});
</script>

<template>
  <div class="mx-auto my-6 w-full min-w-0 max-w-xl space-y-4 md:max-w-2xl">
    <MediaSearchFilters
      id-prefix="scoreboard"
      search-label="Search teams and games"
      search-hint="Search team names, opponents, sport, or level. Dates use Sparta local time."
      :sports="sports"
      v-model:query="draftFilters.query"
      v-model:sport="draftFilters.sport"
      v-model:from-date="draftFilters.fromDate"
      v-model:to-date="draftFilters.toDate"
      @apply="applyFilters"
      @clear="clearFilters"
    />
    <p role="status" aria-live="polite" class="text-center text-sm text-slate-300">Showing {{ filteredGames.length }} of {{ games.length }} games.</p>
    <p role="status" aria-live="polite" class="text-center text-xs" :class="scoreSourceClass">{{ scoreSourceLabel }}</p>
    <div v-if="scoreError" role="alert" class="rounded-xl border border-red-700 bg-red-900/40 p-4 text-red-200">
      <p class="font-medium">{{ scoreError }}</p>
      <button
        type="button"
        class="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="scoreLoading"
        @click="retryScores"
      >
        Try again
      </button>
    </div>

    <!-- Category Filter Tabs -->
    <div role="group" aria-label="Filter games by status" class="flex flex-wrap justify-center gap-1.5 bg-slate-900 border border-slate-800 p-1.5 rounded-xl text-xs font-bold">
      <button 
        type="button"
        @click="filterCategory = 'all'; activeGameIndex = 0; nextTick(checkScrollOverflow)" 
        class="min-h-11 px-3 py-1.5 rounded-lg transition"
        :aria-pressed="filterCategory === 'all'"
        :class="filterCategory === 'all' ? 'bg-sparta-blue text-white shadow' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'"
      >
        All Games
      </button>
      <button 
        type="button"
        @click="filterCategory = 'live'; activeGameIndex = 0; nextTick(checkScrollOverflow)" 
        class="min-h-11 px-3 py-1.5 rounded-lg transition flex items-center gap-1"
        :aria-pressed="filterCategory === 'live'"
        :class="filterCategory === 'live' ? 'bg-red-600 text-white shadow' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'"
      >
        <span aria-hidden="true" class="w-2 h-2 rounded-full bg-red-400 animate-pulse"></span> Live
      </button>
      <button 
        type="button"
        @click="filterCategory = 'upcoming'; activeGameIndex = 0; nextTick(checkScrollOverflow)" 
        class="min-h-11 px-3 py-1.5 rounded-lg transition"
        :aria-pressed="filterCategory === 'upcoming'"
        :class="filterCategory === 'upcoming' ? 'bg-sparta-blue text-white shadow' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'"
      >
        Upcoming
      </button>
      <button 
        type="button"
        @click="filterCategory = 'final'; activeGameIndex = 0; nextTick(checkScrollOverflow)" 
        class="min-h-11 px-3 py-1.5 rounded-lg transition"
        :aria-pressed="filterCategory === 'final'"
        :class="filterCategory === 'final' ? 'bg-sparta-blue text-white shadow' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'"
      >
        Final
      </button>
    </div>

    <!-- Optional Score Alerts -->
    <div class="flex items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white">
      <div class="flex items-center gap-3 min-w-0">
        <Bell class="w-4 h-4 text-amber-400 flex-shrink-0" />
        <div class="min-w-0">
          <p id="score-alerts-label" class="text-xs font-bold">Score alerts</p>
          <p id="score-alerts-description" class="text-[11px] text-slate-400">Get a notification when a game starts, the score changes, and when it ends.</p>
        </div>
      </div>
      <button
        @click="toggleAlerts"
        :disabled="alertsBusy"
        role="switch"
        aria-labelledby="score-alerts-label"
        aria-describedby="score-alerts-description"
        :aria-checked="alertsOn"
        class="inline-flex min-h-11 min-w-11 flex-shrink-0 items-center justify-center rounded-full disabled:opacity-60"
      >
        <span
          class="relative block h-6 w-11 rounded-full transition"
          :class="alertsOn ? 'bg-emerald-600' : 'bg-slate-700'"
        >
          <span class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform" :class="alertsOn ? 'translate-x-5' : ''"></span>
        </span>
      </button>
    </div>
    <p v-if="alertsMsg" class="text-xs text-amber-400 font-semibold text-center">{{ alertsMsg }}</p>

    <!-- Multi-Game Tab Selector with Arrow Indicators -->
    <div v-if="filteredGames.length > 1" class="relative flex min-w-0 w-full items-center group">
      <!-- Left Arrow Button -->
      <button 
        type="button"
        v-if="canScrollLeft"
        @click="scrollTabs('left')"
        aria-label="Scroll game list left"
        class="absolute left-0 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-900 shadow-lg hover:bg-sparta-blue hover:text-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-sparta-blue transition -ml-2"
        title="Scroll Left"
      >
        <ChevronLeft class="w-4 h-4" />
      </button>

      <!-- Scrollable Tab Container -->
      <div 
        ref="tabsContainer"
        @scroll="checkScrollOverflow"
        class="relative flex min-w-0 w-full gap-2 overflow-x-auto py-1 scrollbar-none"
        :class="canScrollLeft || canScrollRight ? 'px-12' : 'px-1'"
      >
        <button
          type="button"
          v-for="(game, idx) in filteredGames"
          :key="game.id"
          @click="activeGameIndex = idx"
          class="relative min-h-11 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-2 border flex-shrink-0"
          :aria-pressed="activeGameIndex === idx"
          :class="activeGameIndex === idx 
            ? 'bg-sparta-blue border-blue-500 text-white shadow-lg' 
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-200 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'"
        >
          <span aria-hidden="true" class="w-2 h-2 rounded-full" :class="game.isLive ? 'bg-red-500 animate-pulse' : (game.isFuture ? 'bg-blue-400' : 'bg-slate-600')"></span>
          {{ game.sport }} vs {{ game.opponent }} ({{ game.level }})
          <span class="sr-only">{{ game.isLive ? 'Live' : (game.isFuture ? 'Upcoming' : 'Final') }}</span>
        </button>
      </div>

      <!-- Right Arrow Button -->
      <button 
        type="button"
        v-if="canScrollRight"
        @click="scrollTabs('right')"
        aria-label="Scroll game list right"
        class="absolute right-0 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-900 shadow-lg hover:bg-sparta-blue hover:text-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-sparta-blue transition -mr-2"
        title="Scroll Right"
      >
        <ChevronRight class="w-4 h-4" />
      </button>
    </div>

    <!-- Active Game Card -->
    <div v-if="currentGame" class="min-w-0 overflow-hidden rounded-xl border border-blue-600/30 bg-slate-900 p-5 text-white shadow-xl">
      <!-- Game Header -->
      <div class="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
        <div class="flex items-center gap-2">
          <Trophy class="w-5 h-5 text-amber-400" />
          <div>
            <span class="font-bold text-sm tracking-wide uppercase block leading-tight">
              {{ currentGame.sport }}
            </span>
            <span class="text-[10px] text-slate-400 uppercase tracking-wider">
              Sparta {{ currentGame.level }} {{ currentGame.gender }}
            </span>
          </div>
        </div>
        
        <!-- Status Badge -->
        <span 
          class="text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1"
          :class="currentGame.isLive ? 'bg-red-600/20 text-red-400 animate-pulse' : (currentGame.isFuture ? 'bg-blue-600/20 text-blue-400' : 'bg-slate-800 text-slate-400')"
        >
          <Activity v-if="currentGame.isLive" class="w-3 h-3" />
          <Calendar v-else-if="currentGame.isFuture" class="w-3 h-3" />
          {{ currentGame.isLive ? 'LIVE' : (currentGame.isFuture ? 'UPCOMING' : 'FINAL') }}
        </span>
      </div>

      <!-- Teams & Scoreboard Grid -->
      <div class="my-6 grid grid-cols-2 items-center gap-3 text-center sm:grid-cols-3 sm:gap-2">
        <!-- Home Team -->
        <div class="flex h-full flex-col items-center space-y-1">
          <div class="w-12 h-12 mx-auto rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden">
            <img v-if="currentGame.homeTeam.logo" :src="currentGame.homeTeam.logo" :alt="currentGame.homeTeam.name" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 object-contain" />
            <span v-else class="font-black text-blue-400 text-lg">S</span>
          </div>
          <p class="break-words text-xs text-slate-300 font-bold uppercase">{{ currentGame.homeTeam.name }}</p>
          <p class="mt-auto text-4xl font-extrabold text-blue-400">{{ currentGame.isFuture ? '-' : currentGame.homeTeam.score }}</p>
        </div>

        <!-- Clock / Start Time -->
        <div class="order-last col-span-2 space-y-2 sm:order-none sm:col-span-1">
          <span class="inline-flex max-w-full items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-center text-xs font-mono text-slate-200 shadow-inner">
            <Clock v-if="currentGame.isFuture" class="h-3 w-3 shrink-0 text-blue-400" />
            <span>{{ currentGame.gameClock }}</span>
          </span>
          <p v-if="currentGame.period" class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            {{ currentGame.period }}
          </p>
        </div>

        <!-- Away Team -->
        <div class="flex h-full flex-col items-center space-y-1">
          <div class="w-12 h-12 mx-auto rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden">
            <img v-if="currentGame.awayTeam.logo" :src="currentGame.awayTeam.logo" :alt="currentGame.awayTeam.name" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 object-contain" />
            <span v-else class="font-black text-slate-400 text-lg">V</span>
          </div>
          <p class="break-words text-xs text-slate-300 font-bold uppercase">{{ currentGame.awayTeam.name }}</p>
          <p class="mt-auto text-4xl font-extrabold text-slate-200">{{ currentGame.isFuture ? '-' : currentGame.awayTeam.score }}</p>
        </div>
      </div>

      <!-- Venue / Location Info -->
      <div v-if="currentGame.venue" class="flex items-center gap-1.5 text-xs text-slate-400 border-t border-slate-800 pt-3 mb-4">
        <MapPin class="w-3.5 h-3.5 text-slate-500" />
        <span>{{ currentGame.venue }}</span>
      </div>

      <!-- Key Player Highlights (If available) -->
      <div v-if="currentGame.topPlayers && currentGame.topPlayers.length" class="bg-slate-950/60 rounded-lg p-3 border border-slate-800 mb-4 space-y-2">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
          <User class="w-3 h-3 text-amber-400" /> Key Performers
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div v-for="player in currentGame.topPlayers" :key="player.name" class="text-xs flex justify-between bg-slate-900 p-2 rounded border border-slate-800/80">
            <span class="font-semibold text-slate-200">#{{ player.number }} {{ player.name }}</span>
            <span class="text-blue-400 font-mono font-bold">{{ player.stat }}</span>
          </div>
        </div>
      </div>

      <!-- Lock Screen Pin Action (available in the Spartan News app) -->
      <template v-if="canPinToLockScreen()">
        <button
          @click="togglePin"
          :disabled="pinBusy || (!isPinned && !currentGame.isLive)"
          class="w-full py-2.5 px-4 rounded-lg font-bold text-xs tracking-wider uppercase transition flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          :class="isPinned ? 'bg-emerald-600 text-white' : 'bg-sparta-blue hover:bg-blue-700 text-white'"
        >
          {{ pinLabel }}
        </button>
        <p v-if="pinError" class="text-xs text-red-400 font-semibold text-center mt-2">{{ pinError }}</p>
      </template>
      <p v-else class="text-[11px] text-center text-slate-400">
        Get live scores on your lock screen in the Spartan News app.
      </p>
    </div>

    <!-- Empty State -->
    <div v-else-if="scoreError && !games.length" class="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
      <Trophy class="w-8 h-8 text-slate-600 mx-auto mb-2" />
      <p class="text-sm font-bold">Scores unavailable</p>
      <p class="text-xs text-slate-400 mt-1">The latest games could not be loaded. Use Try again to check once more.</p>
    </div>
    <div v-else class="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
      <Trophy class="w-8 h-8 text-slate-600 mx-auto mb-2" />
      <p class="text-sm font-bold">No Games Found</p>
      <p class="text-xs text-slate-400 mt-1">There are no high school games matching the selected filter right now.</p>
    </div>
  </div>
</template>

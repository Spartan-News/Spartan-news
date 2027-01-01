<template>
  <div class="past-lives-container">
    <header class="mb-8">
      <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-sky">Spartan News Network</p>
      <h1 class="font-display mt-1 text-4xl font-semibold tracking-tight text-white">Past Live Streams</h1>
      <p class="text-slate-400 mt-2">Watch archived live broadcasts, sports events, and stream replays.</p>
    </header>

    <div v-if="errorMessage" role="alert" class="mb-6 rounded-xl border border-red-700 bg-red-900/40 p-4 text-red-200">
      <p class="font-medium">{{ errorMessage }}</p>
      <button
        type="button"
        class="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="isLoading"
        @click="retryPastStreams"
      >
        Try again
      </button>
    </div>
    <div v-if="isLoading" role="status" class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <p class="sr-only">Loading past streams...</p>
      <div v-for="n in 6" :key="n" class="h-72 animate-pulse rounded-2xl border border-slate-700/60 bg-slate-800/70"></div>
    </div>

    <template v-else-if="videos.length">
      <MediaSearchFilters
        id-prefix="replays"
        search-label="Search replays"
        search-hint="Search video titles and descriptions for teams, sports, or event names."
        v-model:query="draftFilters.query"
        v-model:from-date="draftFilters.fromDate"
        v-model:to-date="draftFilters.toDate"
        @apply="applyFilters"
        @clear="clearFilters"
      />
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" class="text-sm text-slate-300">Showing {{ rangeStart }}-{{ rangeEnd }} of {{ filteredVideos.length }} replays (latest feed).</p>
        <label for="replay-page-size" class="flex items-center gap-2 text-sm font-semibold text-slate-200">
          Videos per page
          <select id="replay-page-size" v-model.number="pageSize" @change="currentPage = 1" class="min-h-11 rounded-lg border border-slate-600 bg-slate-900 px-3 text-sm text-white">
            <option :value="6">6</option><option :value="12">12</option><option :value="20">20</option>
          </select>
        </label>
      </div>
      <div v-if="filteredVideos.length" class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article v-for="(video, index) in pageVideos" :key="video.id" class="media-card group overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/80 shadow-lg">
          <div class="relative aspect-video overflow-hidden bg-slate-900">
            <button type="button" tabindex="-1" aria-hidden="true" class="block h-full w-full" @click="playVideo(video)">
              <img v-if="showCardImage(video)" alt="" v-bind="youtubeCardImageAttrs(index, video.thumbnail, video.id)" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" @error="onCardImageError($event, video)" />
              <span class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"></span>
              <span class="pointer-events-none absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#003366] shadow-lg">
                <Play class="h-5 w-5 fill-current" aria-hidden="true" />
              </span>
            </button>
            <time v-if="video.publishedAtRaw" :datetime="video.publishedAtRaw" class="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs text-on-brand">{{ video.publishedAt }}</time>
          </div>
          <div class="p-5">
            <h2 class="line-clamp-2 text-base font-semibold text-white">{{ video.title }}</h2>
            <p v-if="blurb(video)" class="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">{{ blurb(video) }}</p>
            <button type="button" @click="playVideo(video)" :aria-label="`Watch replay: ${video.title}`" class="mt-4 min-h-11 rounded-full bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d]">Watch replay</button>
          </div>
        </article>
      </div>
      <div v-else class="rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-300">
        <p>No replays match those filters.</p>
        <button type="button" @click="clearFilters" class="mt-3 min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 hover:bg-slate-800 dark:text-white">Clear filters</button>
      </div>
      <nav v-if="pageCount > 1" aria-label="Replay pages" class="mt-6 flex items-center justify-center gap-4">
        <button type="button" :disabled="currentPage === 1" @click="currentPage--" class="min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white">Previous</button>
        <span aria-live="polite" class="text-sm text-slate-300">Page {{ currentPage }} of {{ pageCount }}</span>
        <button type="button" :disabled="currentPage >= pageCount" @click="currentPage++" class="min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white">Next</button>
      </nav>
    </template>
    <div v-else-if="!errorMessage" class="rounded-2xl border border-slate-800 bg-slate-900/50 py-12 text-center text-slate-300"><p>No past live streams found.</p></div>

    <VideoPlayerDialog v-if="activeVideo" :video="activeVideo" title-id="replay-dialog-title" @close="activeVideo = null" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Play } from 'lucide-vue-next'
import MediaSearchFilters from '../components/MediaSearchFilters.vue'
import VideoPlayerDialog from '../components/VideoPlayerDialog.vue'
import { nextCardThumbnailSrc, youtubeCardImageAttrs } from '../services/imagePriority.js'
import { filterMediaItems } from '../services/mediaFilters.js'
import { meaningfulDescription } from '../services/videoText.js'

const router = useRouter()
const videos = ref([])
const isLoading = ref(true)
const errorMessage = ref('')
const activeVideo = ref(null)
const draftFilters = ref({ query: '', fromDate: '', toDate: '' })
const appliedFilters = ref({ ...draftFilters.value })
const filteredVideos = computed(() => filterMediaItems(videos.value, appliedFilters.value))
const pageSize = ref(6)
const currentPage = ref(1)
const pageCount = computed(() => Math.max(1, Math.ceil(filteredVideos.value.length / pageSize.value)))
const pageVideos = computed(() => filteredVideos.value.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value))
const rangeStart = computed(() => filteredVideos.value.length ? (currentPage.value - 1) * pageSize.value + 1 : 0)
const rangeEnd = computed(() => Math.min(currentPage.value * pageSize.value, filteredVideos.value.length))
const API_BASE_URL = import.meta.env.VITE_WORKER_URL || 'https://noti.router.app.shsnews.live'
const failedThumbnails = ref(new Set())

onMounted(fetchPastStreams)

function blurb(video) { return meaningfulDescription(video?.title, video?.description) }
function showCardImage(video) { return Boolean(video?.thumbnail || video?.id) && !failedThumbnails.value.has(video.id) }
function onCardImageError(event, video) {
  const img = event?.target
  const next = nextCardThumbnailSrc(img?.currentSrc || img?.src, video?.id)
  if (next && img) {
    img.removeAttribute('srcset')
    img.src = next
    return
  }
  if (!video?.id) return
  const failed = new Set(failedThumbnails.value)
  failed.add(video.id)
  failedThumbnails.value = failed
}
function applyFilters() { appliedFilters.value = { ...draftFilters.value }; currentPage.value = 1 }
function clearFilters() { draftFilters.value = { query: '', fromDate: '', toDate: '' }; applyFilters() }

async function fetchPastStreams() {
  isLoading.value = true
  failedThumbnails.value = new Set()
  try {
    const response = await fetch(`${API_BASE_URL}/youtube-feed?handle=SpartanNewsLive`)
    if (!response.ok) throw new Error(`Failed to fetch live streams (Status ${response.status})`)
    const data = await response.json()
    if (data.error) {
      console.error('YouTube feed error:', data.error)
      errorMessage.value = 'Unable to load past live streams.'
    } else {
      errorMessage.value = ''
    }
    const rawItems = Array.isArray(data.items) ? data.items : []
    const replays = rawItems.filter((item) => {
      const title = (item.title || '').toLowerCase()
      return !title.includes('spartan news 10-') && !title.includes('spartan news 9-')
    })
    videos.value = replays.length || !rawItems.length ? replays : rawItems
  } catch (err) {
    console.error('Error loading past streams:', err)
    errorMessage.value = 'Unable to load past live streams.'
  } finally { isLoading.value = false }
}

function retryPastStreams() {
  if (isLoading.value) return
  fetchPastStreams()
}

function playVideo(video) {
  if (video.isLive) {
    router.push({ name: 'ActiveLive', query: { v: video.id } })
    return
  }
  activeVideo.value = video
}
</script>


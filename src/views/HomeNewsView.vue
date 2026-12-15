<template>
  <div class="home-news-container">
    <header class="mb-8 flex flex-wrap justify-between items-end gap-4">
      <div>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-gold">Sparta Senior High School</p>
        <h1 class="font-display mt-1 text-4xl font-semibold tracking-tight text-white">Spartan News Daily</h1>
        <p class="text-slate-400 mt-2">Latest daily announcements and school broadcasts.</p>
      </div>
      <router-link v-if="isLiveNow" to="/live" class="btn flex items-center space-x-2 bg-red-600/20 border border-red-500 text-red-400 px-3 py-2 rounded-full" aria-label="Spartan News Live is on air. Watch now.">
        <span aria-hidden="true" class="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></span>
        <span class="text-sm font-semibold uppercase tracking-wider">Live Now</span>
      </router-link>
    </header>

    <div v-if="errorMessage" role="alert" class="bg-red-900/40 border border-red-700 text-red-200 p-4 rounded-xl mb-6">
      <p class="font-medium">{{ errorMessage }}</p>
    </div>

    <div v-if="isLoading" role="status" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <p class="sr-only">Loading news videos...</p>
      <div v-for="n in 6" :key="n" class="h-72 animate-pulse rounded-2xl border border-slate-700/60 bg-slate-800/70"></div>
    </div>

    <template v-else-if="videos.length">
      <MediaSearchFilters
        id-prefix="news"
        search-label="Search news"
        v-model:query="draftFilters.query"
        v-model:from-date="draftFilters.fromDate"
        v-model:to-date="draftFilters.toDate"
        @apply="applyFilters"
        @clear="clearFilters"
      />
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" class="text-sm text-slate-300">Showing {{ rangeStart }}-{{ rangeEnd }} of {{ filteredVideos.length }} news videos (latest feed).</p>
        <label for="news-page-size" class="flex items-center gap-2 text-sm font-semibold text-slate-200">
          Videos per page
          <select id="news-page-size" v-model.number="pageSize" @change="currentPage = 1" class="min-h-11 rounded-lg border border-slate-600 bg-slate-900 px-3 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">
            <option :value="6">6</option><option :value="12">12</option><option :value="20">20</option>
          </select>
        </label>
      </div>
      <div v-if="filteredVideos.length" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article v-for="video in pageVideos" :key="video.id" class="media-card group overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/80 shadow-lg">
          <div class="relative aspect-video overflow-hidden bg-slate-900">
            <button type="button" tabindex="-1" aria-hidden="true" class="block h-full w-full" @click="playVideo(video)">
              <img :src="video.thumbnail" alt="" width="640" height="360" loading="lazy" decoding="async" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              <span class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"></span>
              <span class="pointer-events-none absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#003366] shadow-lg">
                <Play class="h-5 w-5 fill-current" />
              </span>
            </button>
            <time v-if="video.publishedAtRaw" :datetime="video.publishedAtRaw" class="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs text-on-brand">{{ video.publishedAt }}</time>
          </div>
          <div class="p-5">
            <h2 class="line-clamp-2 text-base font-semibold text-white">{{ video.title }}</h2>
            <p class="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">{{ video.description || 'No description available.' }}</p>
            <button type="button" @click="playVideo(video)" :aria-label="`Watch video: ${video.title}`" class="mt-4 min-h-11 rounded-full bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">Watch video</button>
          </div>
        </article>
      </div>
      <div v-else class="rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-300">
        <p>No news videos match those filters.</p>
        <button type="button" @click="clearFilters" class="mt-3 min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 hover:bg-slate-800 dark:text-white">Clear filters</button>
      </div>
      <nav v-if="pageCount > 1" aria-label="News video pages" class="mt-6 flex items-center justify-center gap-4">
        <button type="button" :disabled="currentPage === 1" @click="currentPage--" class="min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white">Previous</button>
        <span aria-live="polite" class="text-sm text-slate-300">Page {{ currentPage }} of {{ pageCount }}</span>
        <button type="button" :disabled="currentPage >= pageCount" @click="currentPage++" class="min-h-11 rounded-lg border border-slate-600 px-4 py-2 font-bold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white">Next</button>
      </nav>
    </template>

    <div v-else class="rounded-2xl border border-slate-800 bg-slate-800/30 py-12 text-center text-slate-300"><p>No news videos found at this time.</p></div>

    <dialog v-if="activeVideo" ref="videoDialog" aria-labelledby="video-dialog-title" @close="activeVideo = null" class="video-dialog w-[min(92vw,900px)] max-w-none max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-0 text-white shadow-2xl">
      <div class="flex items-center justify-between gap-4 border-b border-slate-700 p-4">
        <h2 id="video-dialog-title" class="truncate text-lg font-bold">{{ activeVideo.title }}</h2>
        <button type="button" autofocus @click="closeVideo" class="min-h-11 shrink-0 rounded-lg bg-slate-700 px-4 py-2 text-sm font-bold text-white hover:bg-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">Close player</button>
      </div>
      <div class="p-3 sm:p-4">
        <YouTubeEmbed :video-id="activeVideo.id" :title="activeVideo.title" :thumbnail="activeVideo.thumbnail" autoplay show-external-link />
      </div>
      <div class="max-h-40 overflow-y-auto p-4 text-sm text-slate-300">
        <p class="whitespace-pre-line">{{ activeVideo.description || 'No description provided.' }}</p>
      </div>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Play } from 'lucide-vue-next'
import MediaSearchFilters from '../components/MediaSearchFilters.vue'
import YouTubeEmbed from '../components/YouTubeEmbed.vue'
import { filterMediaItems } from '../services/mediaFilters.js'
import { checkLiveStatus } from '../services/youtube.js'

const router = useRouter()
const route = useRoute()
const videos = ref([])
const isLoading = ref(true)
const errorMessage = ref('')
const isLiveNow = ref(false)
const activeVideo = ref(null)
const videoDialog = ref(null)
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
let livePoll = null

onMounted(async () => {
  await Promise.allSettled([fetchVideos(), refreshLiveStatus()])
  const notificationVideoId = String(route.query.v || '')
  if (notificationVideoId) {
    const video = videos.value.find((item) => item.id === notificationVideoId)
    if (video) playVideo(video)
  }
  livePoll = setInterval(refreshLiveStatus, 60000)
})

onUnmounted(() => { if (livePoll) clearInterval(livePoll) })

function applyFilters() { appliedFilters.value = { ...draftFilters.value }; currentPage.value = 1 }
function clearFilters() { draftFilters.value = { query: '', fromDate: '', toDate: '' }; applyFilters() }

async function refreshLiveStatus() {
  try {
    const status = await checkLiveStatus('SpartanNewsLive')
    if (status.status === 'live') isLiveNow.value = true
    else if (status.status === 'offline') isLiveNow.value = false
  } catch (err) {
    console.error('Unable to check Spartan News Live status:', err)
  }
}

async function fetchVideos() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const response = await fetch(`${API_BASE_URL}/youtube-feed?handle=spartannewsdaily8847`)
    if (!response.ok) throw new Error(`Failed to fetch videos (Status ${response.status})`)
    const data = await response.json()
    if (data.error) {
      console.error('YouTube feed error:', data.error)
      errorMessage.value = 'Unable to load YouTube videos. Please try again later.'
    }
    videos.value = Array.isArray(data.items) ? data.items : []
  } catch (err) {
    console.error('Error loading YouTube feed:', err)
    errorMessage.value = 'Unable to load YouTube videos. Please try again later.'
  } finally { isLoading.value = false }
}

async function playVideo(video) {
  if (video.isLive) {
    router.push({ name: 'ActiveLive', query: { v: video.id } })
    return
  }
  activeVideo.value = video
  await nextTick()
  if (videoDialog.value && !videoDialog.value.open) videoDialog.value.showModal()
}

function closeVideo() {
  if (videoDialog.value?.open) videoDialog.value.close()
  else activeVideo.value = null
}
</script>


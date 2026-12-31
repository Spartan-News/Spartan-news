<template>
  <section class="max-w-7xl mx-auto" aria-labelledby="hudl-highlights-heading">
    <header class="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-sky">Sparta Athletics</p>
        <h1 id="hudl-highlights-heading" class="font-display mt-1 text-4xl font-semibold text-white">Hudl Highlights</h1>
        <p class="mt-2 text-slate-400">Recent highlights from Sparta teams.</p>
      </div>
      <a href="https://fan.hudl.com/usa/mi/sparta/organization/6979/sparta-high-school" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center text-sm font-semibold text-sky-400 hover:text-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">View Sparta on Hudl</a>
    </header>

    <div v-if="loading" role="status" aria-busy="true" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <p class="sr-only">Loading Hudl highlights...</p>
      <div v-for="n in 6" :key="n" class="h-52 rounded-xl bg-slate-800/60 animate-pulse border border-slate-700/50"></div>
    </div>
    <div v-else-if="highlights.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <a v-for="(highlight, index) in highlights" :key="highlight.id" :href="highlight.url" target="_blank" rel="noopener noreferrer" class="media-card group overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/80">
        <div class="aspect-video bg-slate-950 overflow-hidden">
          <img v-if="showThumbnail(highlight)" alt="" v-bind="hudlCardImageAttrs(index, highlight.thumbnail)" class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" @error="markThumbnailFailed(highlight)" />
          <div v-else class="h-full flex items-center justify-center text-slate-600 text-sm font-bold">SPARTA HIGHLIGHT</div>
        </div>
        <div class="p-4">
          <h2 class="font-bold text-white line-clamp-2 group-hover:text-sky-400 transition-colors">{{ highlight.title }}</h2>
          <p class="mt-2 text-xs text-slate-400">{{ highlight.team }}<span v-if="highlight.createdAt"> · {{ formatDate(highlight.createdAt) }}</span></p>
        </div>
      </a>
    </div>
    <div v-else-if="error" role="status" class="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-sm text-slate-400">
      <p>Hudl highlights are temporarily unavailable. Visit Sparta on Hudl to see the latest videos.</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <a href="https://fan.hudl.com/usa/mi/sparta/organization/6979/sparta-high-school" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center text-sm font-semibold text-sky-400 hover:text-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">Sparta on Hudl</a>
        <button
          type="button"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          :disabled="loading"
          @click="retryHighlights"
        >
          Try again
        </button>
      </div>
    </div>
    <p v-else class="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-sm text-slate-400">No Hudl highlights have been published yet. Check back for new plays.</p>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { WORKER_URL } from '../services/config.js'
import { hudlCardImageAttrs } from '../services/imagePriority.js'

const highlights = ref([])
const loading = ref(true)
const error = ref(false)
const failedThumbnails = ref(new Set())

onMounted(loadHighlights)

function highlightKey(highlight) {
  return highlight?.id ?? highlight?.url ?? highlight?.thumbnail
}

function showThumbnail(highlight) {
  return Boolean(highlight.thumbnail) && !failedThumbnails.value.has(highlightKey(highlight))
}

function markThumbnailFailed(highlight) {
  const key = highlightKey(highlight)
  if (key == null) return
  const next = new Set(failedThumbnails.value)
  next.add(key)
  failedThumbnails.value = next
}

async function loadHighlights() {
  try {
    const response = await fetch(`${WORKER_URL}/hudl-highlights?limit=12`)
    if (!response.ok) throw new Error(`Hudl highlights request failed (status ${response.status}).`)
    const data = await response.json()
    if (!Array.isArray(data.items)) throw new Error('Hudl returned an invalid highlights response.')
    highlights.value = data.items
  } catch (err) {
    console.error('Error loading Hudl highlights:', err)
    error.value = true
  } finally {
    loading.value = false
  }
}

function retryHighlights() {
  if (loading.value) return
  error.value = false
  loading.value = true
  failedThumbnails.value = new Set()
  loadHighlights()
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
</script>

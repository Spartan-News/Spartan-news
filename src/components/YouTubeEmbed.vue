<script setup>
import { computed, ref, watch } from 'vue';
import { isYouTubeVideoId } from '../services/liveStatus.js';
import { nextYouTubePosterSrc, youtubeEmbedUrl, youtubePosterUrl, youtubeWatchUrl } from '../services/youtubeEmbed.js';

const props = defineProps({
  videoId: { type: String, required: true },
  title: { type: String, default: 'Spartan News video' },
  autoplay: { type: Boolean, default: false },
  poster: { type: Boolean, default: false },
  thumbnail: { type: String, default: '' },
  showExternalLink: { type: Boolean, default: false },
  hidePosterTitle: { type: Boolean, default: false },
  flush: { type: Boolean, default: false },
  highPriority: { type: Boolean, default: false },
});

const started = ref(false);
const frameReady = ref(false);
const posterSrc = ref('');
const posterHidden = ref(false);

const safeId = computed(() => (isYouTubeVideoId(props.videoId) ? props.videoId.trim() : ''));
const showPlayer = computed(() => Boolean(safeId.value) && (props.autoplay || !props.poster || started.value));
const embedSrc = computed(() => (
  showPlayer.value
    ? youtubeEmbedUrl(safeId.value, { autoplay: props.autoplay || started.value })
    : ''
));
const posterUrl = computed(() => youtubePosterUrl(safeId.value, props.thumbnail));
const watchUrl = computed(() => youtubeWatchUrl(safeId.value));
const label = computed(() => props.title?.trim() || 'Spartan News video');

watch(() => [props.videoId, props.autoplay, props.poster], () => {
  started.value = false;
  frameReady.value = false;
});

watch(posterUrl, (url) => {
  posterSrc.value = url;
  posterHidden.value = false;
}, { immediate: true });

function startPlayback() {
  started.value = true;
}

function onFrameLoad() {
  frameReady.value = true;
}

function onPosterError() {
  const next = nextYouTubePosterSrc(posterSrc.value, safeId.value);
  if (next) {
    posterSrc.value = next;
    return;
  }
  posterHidden.value = true;
}
</script>

<template>
  <div class="yt-embed" :class="{ 'is-flush': flush }">
    <div
      class="player-stage"
      :class="{ 'is-flush': flush }"
      :aria-busy="showPlayer && !frameReady ? 'true' : 'false'"
    >
      <p v-if="!safeId" class="yt-fallback">This video can’t be played here.</p>

      <button
        v-else-if="!showPlayer"
        type="button"
        class="yt-poster"
        :aria-label="`Play video: ${label}`"
        @click="startPlayback"
      >
        <img
          v-if="posterSrc && !posterHidden"
          :src="posterSrc"
          alt=""
          width="640"
          height="360"
          :decoding="highPriority ? 'sync' : 'async'"
          :fetchpriority="highPriority ? 'high' : undefined"
          class="yt-poster__image"
          @error="onPosterError"
        />
        <span class="yt-poster__shade" aria-hidden="true"></span>
        <span class="yt-play" aria-hidden="true">
          <span class="yt-play__triangle"></span>
        </span>
        <span v-if="!hidePosterTitle" class="yt-poster__title">{{ label }}</span>
      </button>

      <template v-else>
        <div v-if="!frameReady" class="yt-loading" role="status">
          <span class="yt-spinner" aria-hidden="true"></span>
          <span>Loading video</span>
        </div>
        <iframe
          :key="embedSrc"
          :src="embedSrc"
          :title="label"
          class="yt-frame"
          width="640"
          height="360"
          loading="eager"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
          @load="onFrameLoad"
        ></iframe>
      </template>
    </div>

    <p v-if="showExternalLink && watchUrl" class="yt-external">
      <a :href="watchUrl" target="_blank" rel="noopener noreferrer">Open on YouTube for available captions</a>
    </p>
  </div>
</template>

<style scoped>
.yt-embed {
  width: 100%;
}

.player-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 1rem;
  background: #041525;
  border: 1px solid rgb(126 182 217 / 40%);
  box-shadow: 0 22px 50px -32px rgb(0 20 40 / 85%);
}

.player-stage.is-flush {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.yt-frame,
.yt-poster,
.yt-loading,
.yt-fallback {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.yt-frame {
  background: #000;
}

.yt-poster {
  display: block;
  padding: 0;
  cursor: pointer;
  color: #f8fafc;
  background: #041525;
}

.yt-poster__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.01);
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

.yt-poster:focus-visible {
  outline: none;
  box-shadow: none;
}

.yt-poster:focus-visible::after {
  content: "";
  position: absolute;
  inset: 6px;
  z-index: 3;
  border: 3px solid #7eb6d9;
  border-radius: 0.65rem;
  box-shadow: 0 0 0 3px #001e62;
  pointer-events: none;
}

.yt-poster:hover .yt-poster__image,
.yt-poster:focus-visible .yt-poster__image {
  transform: scale(1.05);
}

.yt-poster__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgb(0 20 40 / 8%) 30%, rgb(0 20 40 / 72%) 100%);
}

.yt-play {
  position: absolute;
  left: 50%;
  top: 46%;
  display: grid;
  place-items: center;
  width: 4.25rem;
  height: 4.25rem;
  border-radius: 999px;
  background: #fff;
  color: #003366;
  box-shadow: 0 12px 30px rgb(0 0 0 / 28%);
  transform: translate(-50%, -50%);
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.yt-poster:hover .yt-play,
.yt-poster:focus-visible .yt-play {
  transform: translate(-50%, -50%) scale(1.06);
}

.yt-play__triangle {
  width: 0;
  height: 0;
  margin-left: 4px;
  border-top: 9px solid transparent;
  border-bottom: 9px solid transparent;
  border-left: 15px solid #003366;
}

.yt-poster__title {
  position: absolute;
  left: 1rem;
  right: 1rem;
  bottom: 0.9rem;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.35;
  text-align: left;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.yt-loading,
.yt-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  color: #e2e8f0;
  background:
    radial-gradient(420px 180px at 50% 40%, rgb(0 51 102 / 55%), transparent 70%),
    #041525;
  font-size: 0.9rem;
  font-weight: 700;
}

.yt-spinner {
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  border: 3px solid rgb(255 255 255 / 25%);
  border-top-color: #7eb6d9;
  animation: yt-spin 0.8s linear infinite;
}

.yt-external {
  margin-top: 0.85rem;
  font-size: 0.875rem;
  font-weight: 700;
}

.yt-embed.is-flush .yt-external {
  margin-top: 0;
  padding: 0.85rem 1rem 0.15rem;
}

.yt-external a {
  color: #1d4ed8;
  text-decoration: underline;
  text-underline-offset: 3px;
}

:global(.dark .yt-external a) {
  color: #93c5fd;
}

:global(dialog.video-dialog .yt-external a) {
  color: #93c5fd;
}

@keyframes yt-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .yt-poster__image,
  .yt-play,
  .yt-spinner {
    transition: none;
    animation: none;
  }
}
</style>

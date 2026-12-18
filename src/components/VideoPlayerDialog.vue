<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import YouTubeEmbed from './YouTubeEmbed.vue';
import { meaningfulDescription } from '../services/videoText.js';

const props = defineProps({
  video: { type: Object, required: true },
  titleId: { type: String, default: 'video-dialog-title' },
});

const emit = defineEmits(['close']);
const dialog = ref(null);
let triggerElement = null;
let closeFinished = false;

const title = computed(() => props.video?.title?.trim() || 'Spartan News video');
const description = computed(() => props.video?.description?.trim() || '');
const blurb = computed(() => meaningfulDescription(title.value, description.value));

onMounted(() => {
  const active = document.activeElement;
  triggerElement = active instanceof HTMLElement ? active : null;
  dialog.value?.showModal();
});

function finishClose() {
  if (closeFinished) return;
  closeFinished = true;
  const trigger = triggerElement;
  triggerElement = null;
  emit('close');
  nextTick(() => {
    if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
  });
}

function close() {
  if (dialog.value?.open) dialog.value.close();
  else finishClose();
}

function onDialogClick(event) {
  if (event.target === dialog.value) dialog.value.close();
}
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="video-dialog"
      :aria-labelledby="titleId"
      @close="finishClose"
      @click="onDialogClick"
    >
      <div class="video-dialog__bar">
        <h2 :id="titleId" class="video-dialog__title">{{ title }}</h2>
        <button type="button" class="video-dialog__close" @click="close">Close player</button>
      </div>
      <YouTubeEmbed
        :video-id="video.id"
        :title="title"
        :thumbnail="video.thumbnail || ''"
        poster
        hide-poster-title
        flush
        show-external-link
      />
      <p v-if="blurb" class="video-dialog__description">{{ blurb }}</p>
    </dialog>
  </Teleport>
</template>

<style scoped>
.video-dialog__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 1rem;
}

.video-dialog__title {
  margin: 0;
  min-width: 0;
  color: #fff;
  text-wrap: balance;
  font-size: 1.05rem;
  font-weight: 750;
}

.video-dialog__close {
  flex: none;
  min-height: 2.75rem;
  border: 0;
  border-radius: 999px;
  background: #1e293b;
  color: #fff;
  padding: 0.4rem 0.95rem;
  font-size: 0.875rem;
  font-weight: 750;
  cursor: pointer;
}

.video-dialog__close:hover {
  background: #334155;
}

.video-dialog__description {
  margin: 0;
  max-height: 8rem;
  overflow: auto;
  padding: 0.9rem 1rem 1.1rem;
  color: #cbd5e1;
  font-size: 0.92rem;
  line-height: 1.5;
  white-space: pre-line;
}
</style>

<script setup>
import { computed } from 'vue';
import { useTheme } from '../services/theme.js';

const { isDark } = useTheme();
const badgeSrc = computed(() => (
  `https://status.shsnews.live/badge?theme=${isDark.value ? 'dark' : 'light'}`
));
</script>

<template>
  <div class="status-badge">
    <iframe
      :src="badgeSrc"
      title="Spartan News System Status"
      width="250"
      height="30"
      frameborder="0"
      scrolling="no"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
      :style="{ colorScheme: 'normal' }"
    ></iframe>
    <noscript>
      <a href="https://status.shsnews.live" target="_blank" rel="noopener noreferrer">
        Spartan News System Status
      </a>
    </noscript>
  </div>
</template>

<style scoped>
.status-badge {
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding-top: 0.35rem;
}

.status-badge iframe {
  display: block;
  width: 250px;
  max-width: 100%;
  height: 30px;
  border: 0;
  background: transparent;
  overflow: hidden;
}

.status-badge a {
  color: #1e6394;
  font-size: 0.8125rem;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

:global(.dark) .status-badge a {
  color: #7eb6d9;
}
</style>

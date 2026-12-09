<script setup>
import { computed } from 'vue';

const twitchEmbedUrl = computed(() => {
  const parent = window.location.hostname || 'localhost';
  const params = new URLSearchParams({
    channel: 'spartannewslive',
    parent,
    muted: 'true',
  });

  return `https://player.twitch.tv/?${params.toString()}`;
});
</script>

<template>
  <section class="mx-auto max-w-5xl">
    <header class="mb-6 text-center">
      <p class="text-sm font-bold uppercase tracking-[0.2em] text-violet-400">Live on Twitch</p>
      <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Spartan News Live</h1>
      <p class="mt-3 text-slate-300">Watch Spartan News broadcasts on Twitch.</p>
    </header>

    <div class="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
      <div class="relative w-full pt-[56.25%]">
        <iframe
          :src="twitchEmbedUrl"
          title="Spartan News Live Twitch stream"
          class="absolute left-0 top-0 h-full w-full border-0"
          allow="autoplay; fullscreen"
          allowfullscreen
        ></iframe>
      </div>
    </div>

    <p class="mt-4 text-center text-sm text-slate-400">
      If the player doesn't load,
      <a
        href="https://www.twitch.tv/spartannewslive"
        target="_blank"
        rel="noopener noreferrer"
        class="font-semibold text-violet-300 underline underline-offset-2"
      >open the stream on Twitch</a>.
    </p>
  </section>
</template>

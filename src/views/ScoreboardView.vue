<script setup>
import LiveScoreboard from '../components/LiveScoreBoard.vue';
</script>

<template>
  <div class="mx-auto min-w-0 max-w-3xl space-y-6 md:max-w-4xl">
    <div class="text-center space-y-2">
      <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-sky">Sparta Athletics</p>
      <h1 class="font-display text-4xl font-semibold text-white tracking-tight">
        Spartan Athletics Live Scoreboard
      </h1>
      <p class="text-sm text-slate-400">
        Real-time game tracking powered by Hudl Fan & Sparta High School
      </p>
    </div>

    <!-- Standalone Scoreboard Widget -->
    <LiveScoreboard />
  </div>
</template>

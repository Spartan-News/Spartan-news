<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { readCookieConsent, saveCookieConsent } from '../services/cookieConsent.js';

const isVisible = ref(false);
const banner = ref(null);
let previouslyFocused = null;

function openSettings() {
  previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  isVisible.value = true;
}

async function focusBanner() {
  await nextTick();
  banner.value?.focus({ preventScroll: true });
}

async function restoreFocus(fromKeyboard = false) {
  const target = previouslyFocused;
  previouslyFocused = null;
  await nextTick();
  if (target instanceof HTMLElement && target.isConnected) {
    target.focus({ preventScroll: true });
    return;
  }
  if (fromKeyboard) {
    document.querySelector('.skip-to-content')?.focus({ preventScroll: true });
  }
}

function choose(analytics, event) {
  saveCookieConsent(analytics);
  isVisible.value = false;
  restoreFocus(event?.detail === 0);
}

watch(isVisible, (visible) => {
  if (visible) focusBanner();
});

onMounted(() => {
  isVisible.value = !readCookieConsent();
  if (isVisible.value) focusBanner();
  window.addEventListener('spartan-cookie-settings', openSettings);
});

onUnmounted(() => window.removeEventListener('spartan-cookie-settings', openSettings));
</script>

<template>
  <section
    v-if="isVisible"
    ref="banner"
    class="cookie-banner fixed z-[100] mx-auto max-w-3xl rounded-2xl border border-blue-300/40 bg-white p-3 text-slate-900 shadow-2xl focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-sky dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:p-5"
    role="dialog"
    aria-modal="false"
    aria-labelledby="cookie-title"
    aria-describedby="cookie-description"
    tabindex="-1"
  >
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div class="max-w-xl">
        <p class="mb-1 hidden text-xs font-black uppercase tracking-[0.18em] text-sparta-blue dark:text-sparta-sky sm:block">A tiny site note</p>
        <h2 id="cookie-title" class="text-base font-black leading-snug sm:text-lg">Do you accept our yummy cookies?</h2>
        <p id="cookie-description" class="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Analytics is optional and lasts 180 days.
          <router-link to="/cookies" class="inline-flex min-h-8 items-center whitespace-nowrap font-bold text-sparta-blue underline dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky">Cookie details</router-link>
        </p>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
        <button type="button" @click="choose(false, $event)" class="min-h-11 rounded-lg border border-slate-300 px-2 py-2 text-sm font-bold leading-tight hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800">
          No thanks, plain biscuit
        </button>
        <button type="button" @click="choose(true, $event)" class="min-h-11 rounded-lg bg-sparta-blue px-2 py-2 text-sm font-bold leading-tight text-white hover:bg-blue-800">
          Yes, yummy cookies!
        </button>
      </div>
    </div>
  </section>
</template>

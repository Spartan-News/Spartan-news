<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Radio, Tv, History, Sun, Moon, Trophy, Mail, Play } from 'lucide-vue-next';
import { useTheme } from './services/theme.js';
import { initNotifications } from './services/notifications.js';
import { pageTitle } from './services/pageTitle.js';
import { readSnowPaused, snowButtonLabel, writeSnowPaused } from './services/snowfall.js';
import CookieConsent from './components/CookieConsent.vue';
import StatusBadge from './components/StatusBadge.vue';

const { isDark, initTheme, toggleTheme } = useTheme();
const isBrowser = ref(true);
const route = useRoute();
const router = useRouter();
const navElement = ref(null);
const navCluster = ref(null);
const menuElement = ref(null);
const desktopTheme = ref(null);
const navWide = ref(typeof window !== 'undefined' && window.matchMedia('(min-width: 1100px)').matches);
const menuOpen = ref(false);
const routeAnnouncement = ref('');
let announceRouteChanges = false;
const indicatorReady = ref(false);
const navIndicator = ref({ left: 0, width: 0, visible: false });
const headerLogoSrc = ref('https://unavatar.io/youtube/spartannewsdaily8847');
const headerLogoFallbackUsed = ref(false);
const snowPaused = ref(false);
const snowLabel = computed(() => snowButtonLabel(snowPaused.value));
const sectionNames = {
  Home: 'Daily News',
  Highlights: 'Highlights',
  Scoreboard: 'Scores',
  ActiveLive: 'Active Stream',
  PastLives: 'Past Streams',
  Subscribe: 'Subscribe',
};
const currentSection = computed(() => sectionNames[route.name] || '');
let navResizeObserver;
let observedClusterWidth = 0;
let measureLock = false;
let measureAgain = false;
let lastMeasureKey = '';
let neededRowWidth = 0;

async function updateNavIndicator() {
  await nextTick();
  const menu = menuElement.value;
  const activeLink = menu?.querySelector('.nav-item.is-active');
  if (!navWide.value || !menu || !activeLink) {
    navIndicator.value = { ...navIndicator.value, visible: false };
    return;
  }

  const menuRect = menu.getBoundingClientRect();
  const activeRect = activeLink.getBoundingClientRect();
  navIndicator.value = {
    left: activeRect.left - menuRect.left - menu.clientLeft + menu.scrollLeft,
    width: activeLink.offsetWidth,
    visible: true,
  };
  if (!indicatorReady.value) requestAnimationFrame(() => { indicatorReady.value = true; });
}

function linkRowWidth(menu) {
  const items = [...menu.querySelectorAll('.nav-item')];
  const previousItems = items.map((item) => item.style.width);
  const previous = {
    popover: menu.getAttribute('popover'),
    position: menu.style.position,
    visibility: menu.style.visibility,
    width: menu.style.width,
    display: menu.style.display,
    flexWrap: menu.style.flexWrap,
  };
  menu.removeAttribute('popover');
  menu.style.position = 'absolute';
  menu.style.visibility = 'hidden';
  menu.style.width = 'max-content';
  menu.style.display = 'flex';
  menu.style.flexWrap = 'nowrap';
  for (const item of items) item.style.width = 'max-content';
  const needed = menu.scrollWidth;
  items.forEach((item, index) => {
    item.style.width = previousItems[index];
  });
  menu.style.position = previous.position;
  menu.style.visibility = previous.visibility;
  menu.style.width = previous.width;
  menu.style.display = previous.display;
  menu.style.flexWrap = previous.flexWrap;
  if (previous.popover == null) menu.removeAttribute('popover');
  else menu.setAttribute('popover', previous.popover);
  return needed;
}

function measureNav() {
  if (measureLock) {
    measureAgain = true;
    return;
  }
  const cluster = navCluster.value;
  const menu = menuElement.value;
  if (!cluster || !menu) return;

  const themeWidth = desktopTheme.value?.offsetParent ? desktopTheme.value.offsetWidth + 12 : 0;
  const available = cluster.clientWidth - themeWidth;
  if (available <= 0) return;

  if (menu.matches?.(':popover-open')) {
    if (neededRowWidth > 0 && neededRowWidth <= available + 1) {
      menu.hidePopover();
      if (!navWide.value) navWide.value = true;
      updateNavIndicator();
    }
    return;
  }

  const key = `${Math.round(available)}:${Math.round(themeWidth)}`;
  if (key === lastMeasureKey) return;

  measureLock = true;
  const needed = linkRowWidth(menu);
  neededRowWidth = needed;
  const wide = needed > 0 && needed <= available + 1;
  if (wide !== navWide.value) navWide.value = wide;
  lastMeasureKey = key;
  measureLock = false;
  updateNavIndicator();
  if (measureAgain) {
    measureAgain = false;
    lastMeasureKey = '';
    measureNav();
  }
}

function closeNavMenu() {
  const menu = menuElement.value;
  if (menu?.matches?.(':popover-open')) menu.hidePopover();
}

function onMenuToggle(event) {
  if (navWide.value) {
    menuOpen.value = false;
    return;
  }
  const state = event?.newState;
  if (state === 'open' || state === 'closed') {
    menuOpen.value = state === 'open';
    return;
  }
  menuOpen.value = Boolean(menuElement.value?.matches?.(':popover-open'));
}

watch(navWide, (wide) => {
  if (wide) menuOpen.value = false;
});

router.isReady().then(() => {
  announceRouteChanges = true;
});

router.afterEach((to) => {
  if (!announceRouteChanges) return;
  routeAnnouncement.value = pageTitle(to.name);
});

function onMenuClick(event) {
  if (event.target instanceof Element && event.target.closest('a')) closeNavMenu();
}

watch(() => route.path, () => {
  closeNavMenu();
  updateNavIndicator();
}, { flush: 'post' });

function openCookieSettings() {
  window.dispatchEvent(new Event('spartan-cookie-settings'));
}

function onHeaderLogoError() {
  if (headerLogoFallbackUsed.value) return;
  headerLogoFallbackUsed.value = true;
  headerLogoSrc.value = '/spartannews.jpg';
}

function applySnowPaused(paused) {
  snowPaused.value = paused;
  document.documentElement.classList.toggle('snow-paused', paused);
}

function toggleSnow() {
  applySnowPaused(writeSnowPaused(!snowPaused.value));
}

onMounted(() => {
  initTheme();
  applySnowPaused(readSnowPaused());
  initNotifications();
  measureNav();
  document.fonts?.ready?.then(() => {
    lastMeasureKey = '';
    measureNav();
  });
  if (navCluster.value && typeof ResizeObserver !== 'undefined') {
    navResizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width || 0;
      if (Math.abs(width - observedClusterWidth) < 1) return;
      observedClusterWidth = width;
      lastMeasureKey = '';
      measureNav();
    });
    navResizeObserver.observe(navCluster.value);
  }

  // Platform check to hide browser-only routes (Subscribe) in mobile apps
  const isCapacitor = Boolean(window?.Capacitor?.isNativePlatform?.());
  const isCordova = Boolean(window?.cordova);
  const isMobileAppUserAgent = /wv|Android.*Version\/[0-9]\.[0-9]/i.test(navigator.userAgent);

  if (isCapacitor || isCordova || isMobileAppUserAgent) {
    isBrowser.value = false;
  }

  // Native installs use the Capacitor SDK; load the web SDK only in browsers.
  const webPushAppId = import.meta.env.VITE_ONESIGNAL_APP_ID;
  if (isBrowser.value && webPushAppId && !document.getElementById('onesignal-sdk')) {
    const script = document.createElement('script');
    script.id = 'onesignal-sdk';
    script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    script.defer = true;
    document.head.appendChild(script);

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      await OneSignal.init({
        appId: webPushAppId,
      });
    });
  }
});

onBeforeUnmount(() => {
  navResizeObserver?.disconnect();
});
</script>

<template>
  <div class="site-shell text-slate-900 dark:text-slate-100">
    <div class="holiday-snow" aria-hidden="true">
      <span v-for="flake in 16" :key="flake" class="snowflake" :style="{ '--i': flake }"></span>
    </div>
    <a href="#route-content" class="skip-to-content">Skip to main content</a>
    <p class="sr-only" aria-live="polite" aria-atomic="true">{{ routeAnnouncement }}</p>
    <header class="site-header sticky top-0 z-50 text-white">
      <div class="holiday-frost" aria-hidden="true">
        <span v-for="dot in 12" :key="dot"></span>
      </div>
      <div class="max-w-7xl mx-auto px-4 py-3.5 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div class="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-start">
          <router-link to="/" class="flex items-center gap-3 rounded-xl">
            <img
              :src="headerLogoSrc"
              alt=""
              width="44"
              height="44"
              decoding="async"
              class="w-11 h-11 rounded-full border-2 border-sparta-sky object-cover shadow-md"
              @error="onHeaderLogoError"
            />
            <div>
              <p class="font-display text-[1.35rem] leading-none font-semibold tracking-tight text-white">Spartan News</p>
              <p class="mt-1 text-[11px] text-blue-100/85 font-semibold tracking-[0.16em] uppercase">
                Sparta Senior High School
                <span class="text-sparta-sky"> · Happy Holidays</span>
              </p>
            </div>
          </router-link>

          <!-- Light / Dark Mode Toggle Button (Mobile) -->
          <button
            @click="toggleTheme" 
            :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
            class="sm:hidden inline-flex min-h-11 min-w-11 items-center justify-center p-2.5 bg-white/10 border border-white/20 text-blue-100 hover:bg-white/15 hover:text-white rounded-full transition"
            :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          >
            <Sun v-if="isDark" class="w-4 h-4 text-amber-300" />
            <Moon v-else class="w-4 h-4 text-white" />
          </button>
        </div>

        <div ref="navCluster" class="flex w-full min-w-0 items-center justify-end gap-3 sm:flex-1">
          <nav
            ref="navElement"
            aria-label="Primary navigation"
            class="primary-nav"
            :class="{ 'is-wide': navWide }"
          >
            <button
              type="button"
              class="nav-menu-button"
              popovertarget="site-menu"
              aria-controls="site-menu"
              :aria-expanded="menuOpen"
            >
              <span>Menu</span>
              <span v-if="currentSection" class="nav-menu-current">{{ currentSection }}</span>
            </button>
            <div
              id="site-menu"
              ref="menuElement"
              class="nav-menu"
              :popover="navWide ? undefined : 'auto'"
              @click="onMenuClick"
              @toggle="onMenuToggle"
            >
            <span
              class="nav-active-indicator"
              :class="{ 'is-visible': navIndicator.visible, 'is-ready': indicatorReady }"
              :style="{ left: `${navIndicator.left}px`, width: `${navIndicator.width}px` }"
              aria-hidden="true"
            ></span>
            <router-link 
              to="/" 
              class="nav-item"
              active-class="is-active"
              exact-active-class="is-active"
            >
              <Tv class="w-3.5 h-3.5" /> Daily News
            </router-link>

            <router-link
              to="/highlights"
              class="nav-item"
              active-class="is-active"
            >
              <Play class="w-3.5 h-3.5 text-sparta-sky" /> Highlights
            </router-link>

            <router-link
              to="/scoreboard" 
              class="nav-item"
              active-class="is-active"
            >
              <Trophy class="w-3.5 h-3.5 text-sparta-sky" /> Scores
            </router-link>

            <router-link 
              to="/live" 
              class="nav-item"
              active-class="is-active"
            >
              <Radio class="w-3.5 h-3.5 text-red-600" /> Active Stream
            </router-link>

            <router-link 
              to="/pastlives" 
              class="nav-item"
              active-class="is-active"
            >
              <History class="w-3.5 h-3.5" /> Past Streams
            </router-link>

            <!-- Subscribe Link: Rendered ONLY in web browser builds -->
            <router-link 
              v-if="isBrowser"
              to="/subscribe" 
              class="nav-item"
              active-class="is-active"
            >
              <Mail class="w-3.5 h-3.5 text-emerald-400" /> Subscribe
            </router-link>

            </div>
          </nav>

          <!-- Light / Dark Mode Toggle Button (Desktop) -->
          <button
            ref="desktopTheme"
            @click="toggleTheme" 
            :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
            class="hidden sm:block p-2.5 bg-white/10 border border-white/20 text-blue-100 hover:bg-white/15 hover:text-white rounded-full transition shrink-0"
            :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          >
            <Sun v-if="isDark" class="w-4 h-4 text-amber-300" />
            <Moon v-else class="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </header>

    <main id="route-content" tabindex="-1" class="max-w-7xl mx-auto px-4 py-8 sm:px-6 sm:py-11">
      <router-view v-slot="{ Component, route: viewRoute }">
        <transition name="page" appear>
          <component :is="Component" :key="viewRoute.path" />
        </transition>
      </router-view>
    </main>

    <footer class="site-footer mt-16 py-10 text-slate-600 dark:text-slate-400">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 text-center space-y-2">
        <p class="font-display text-2xl text-sparta-blue dark:text-white">Spartan News</p>
        <p class="holiday-note">Happy Holidays from Spartan News</p>
        <p>
          <button
            type="button"
            class="snow-toggle inline-flex min-h-11 items-center px-3 text-sm font-bold text-sparta-blue hover:underline dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky"
            :aria-label="snowLabel"
            @click="toggleSnow"
          >
            {{ snowLabel }}
          </button>
        </p>
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">Sparta Senior High School · Live Streaming & Broadcast Club</p>
        <StatusBadge />
        <nav aria-label="Site information" class="flex flex-wrap justify-center items-center gap-x-2 gap-y-1 sm:gap-x-4 text-[11px] text-slate-500">
          <span>Built for Spartan News Network • Sparta, Michigan</span>
          <span aria-hidden="true">•</span>
          <span>Designed & Coded by Peyton Gordon</span>
          <span aria-hidden="true">•</span>
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center px-1.5 text-xs hover:underline text-sparta-blue dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky">Sitemap</a>
          <span aria-hidden="true">•</span>
          <router-link to="/terms" class="inline-flex min-h-11 items-center px-1.5 text-xs hover:underline text-sparta-blue dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky">Terms</router-link>
          <span aria-hidden="true">•</span>
          <router-link to="/cookies" class="inline-flex min-h-11 items-center px-1.5 text-xs hover:underline text-sparta-blue dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky">Cookie Policy</router-link>
          <span aria-hidden="true">•</span>
          <button type="button" @click="openCookieSettings" class="inline-flex min-h-11 items-center px-1.5 text-xs hover:underline text-sparta-blue dark:text-sparta-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:focus-visible:outline-sparta-sky">Cookie settings</button>
        </nav>
      </div>
    </footer>
    <CookieConsent v-if="isBrowser" />
  </div>
</template>

<style scoped>
.primary-nav {
  position: relative;
  width: 100%;
  min-width: 0;
}

.primary-nav.is-wide {
  width: auto;
}

.nav-menu-button {
  anchor-name: --site-menu-button;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border: 1px solid rgb(255 255 255 / 0.15);
  border-radius: 1rem;
  background: rgb(0 0 0 / 0.25);
  color: white;
  font-size: 0.875rem;
  font-weight: 800;
  box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.2);
}

.nav-menu-current {
  color: #7eb6d9;
  font-weight: 700;
}

.nav-menu-current::before {
  content: "·";
  margin-right: 0.5rem;
  color: rgb(255 255 255 / 0.55);
}

.primary-nav.is-wide .nav-menu-button {
  display: none;
}

.nav-item {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.375rem;
  border-radius: 0.75rem;
  padding: 0.5rem 0.875rem;
  color: #dbeafe;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}

.nav-item:hover {
  color: white;
}

.nav-item.is-active {
  color: #003366;
  font-weight: 800;
}

.nav-item.is-active :is(svg) {
  color: #003366;
}

.primary-nav.is-wide .nav-menu {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem;
  border: 1px solid rgb(255 255 255 / 0.15);
  border-radius: 1rem;
  background: rgb(0 0 0 / 0.25);
  box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.25);
}

.primary-nav:not(.is-wide) .nav-menu:popover-open {
  position: fixed;
  inset: unset;
  inset-block-start: 4.75rem;
  inset-block-start: anchor(--site-menu-button bottom);
  inset-inline: max(1rem, env(safe-area-inset-left, 0px)) max(1rem, env(safe-area-inset-right, 0px));
  width: min(22rem, calc(100dvw - 2rem));
  max-height: min(24rem, calc(100dvh - 6rem));
  margin: 0.5rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  overflow: auto;
  padding: 0.5rem;
  border: 1px solid rgb(255 255 255 / 0.18);
  border-radius: 1rem;
  background: #003366;
  box-shadow: 0 18px 40px rgb(0 20 40 / 0.35);
}

:global(.dark) .primary-nav:not(.is-wide) .nav-menu:popover-open {
  background: #001f3f;
}

.primary-nav:not(.is-wide) .nav-item {
  width: 100%;
}

.primary-nav:not(.is-wide) .nav-item.is-active {
  background: white;
}

.primary-nav:not(.is-wide) .nav-active-indicator {
  display: none;
}

.nav-active-indicator {
  position: absolute;
  z-index: 0;
  pointer-events: none;
  top: 6px;
  bottom: 6px;
  left: 0;
  border-radius: 0.75rem;
  background: white;
  opacity: 0;
  box-shadow: 0 8px 18px rgb(0 20 40 / 18%);
}

@media (prefers-reduced-motion: no-preference) {
  .nav-active-indicator.is-ready {
    transition: left 320ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms ease;
  }
}

.nav-active-indicator.is-visible {
  opacity: 1;
}

@media (pointer: coarse) {
  .nav-item,
  .nav-menu-button {
    min-height: 2.75rem;
  }
}
</style>

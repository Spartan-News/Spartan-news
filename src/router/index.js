import { createRouter, createWebHistory } from 'vue-router'
import HomeNewsView from '../views/HomeNewsView.vue'
import { applyPageTitle } from '../services/pageTitle.js'

const ActiveLiveView = () => import('../views/ActiveLiveView.vue')
const PastLivesView = () => import('../views/PastLivesView.vue')
const ScoreboardView = () => import('../views/ScoreboardView.vue')
const SubscribeView = () => import('../views/SubscribeView.vue')
const AdminUsersView = () => import('../views/AdminUsersView.vue')
const AdminScheduleView = () => import('../views/AdminScheduleView.vue')
const NotFoundView = () => import('../views/NotFoundView.vue')
const ShortUrlView = () => import('../views/ShortUrlView.vue')
const HudlHighlightsView = () => import('../views/HudlHighlightsView.vue')
const TermsView = () => import('../views/TermsView.vue')
const CookiePolicyView = () => import('../views/CookiePolicyView.vue')
const PollsView = () => import('../views/PollsView.vue')

const routes = [
  { path: '/', name: 'Home', component: HomeNewsView },
  { path: '/live', name: 'ActiveLive', component: ActiveLiveView },
  { path: '/shorturl', name: 'ShortUrl', component: ShortUrlView },
  { path: '/pastlives', name: 'PastLives', component: PastLivesView },
  { path: '/scoreboard', name: 'Scoreboard', component: ScoreboardView },
  { path: '/highlights', name: 'Highlights', component: HudlHighlightsView },
  { path: '/terms', name: 'Terms', component: TermsView },
  { path: '/cookie-policy', alias: '/cookies', name: 'CookiePolicy', component: CookiePolicyView },
  { path: '/polls', name: 'Polls', component: PollsView },
  { 
    path: '/subscribe', 
    name: 'Subscribe', 
    component: SubscribeView,
    beforeEnter: (to, from, next) => {
      // Check for native mobile app platform flags
      const isNativeApp = Boolean(
        window?.Capacitor?.isNativePlatform?.() || 
        window?.cordova || 
        /wv|Android.*Version\/[0-9]\.[0-9]/i.test(navigator.userAgent)
      )

      if (isNativeApp) {
        // Redirect mobile app users back to home
        next({ name: 'Home' })
      } else {
        next()
      }
    }
  },
  { path: '/admin/users', name: 'AdminUsers', component: AdminUsersView },
  { path: '/admin/schedule', name: 'AdminSchedule', component: AdminScheduleView },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundView },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: motion() }
    if (to.path === from.path) return false
    return { top: 0, behavior: motion() }
  },
})

function motion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

router.afterEach((to) => {
  applyPageTitle(to.name)
})

export default router

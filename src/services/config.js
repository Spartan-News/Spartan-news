const viteEnv = import.meta.env;
export const WORKER_URL = (viteEnv && viteEnv.VITE_WORKER_URL) || 'https://noti.router.app.shsnews.live';
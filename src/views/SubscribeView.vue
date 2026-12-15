<template>
  <div class="mx-auto flex w-full max-w-2xl items-center justify-center py-4">
    <div class="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
      <div class="bg-sparta-blue text-on-brand p-8 text-center">
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-gold">Sparta Senior High School</p>
        <h1 class="font-display mt-2 text-3xl font-semibold">Spartan News Alerts</h1>
        <p class="mt-2 text-sm text-blue-100">Stay updated with SHSNEWS.live</p>
      </div>

      <div class="p-4 sm:p-8">
        <iframe 
          src="https://a0106a30.sibforms.com/serve/MUIFAKfA1E9tfVF4U6uJYzMYel0bD-xOc62rRqfx7T8M50KNj_kevL1vz3P7-JO-ppcECUafCXIGyFwLJ8rQvbuYcmmDJUATn3lMFOwFa5dNneNEHzGk85CS9TlFG3-NSAG6JMeoWGPptZ0uLfbAWGBh1k2MqzuD3wYNZJdJ5FJpy7DfQVwQI1WHSvW-0EQT4jNfS5-ppZ0F4WTYmQ=="
          class="w-full h-[550px] border-0 rounded-2xl bg-white"
          title="Spartan News Daily Email Subscription Form"
          loading="lazy"
        ></iframe>

        <div class="text-xs text-slate-500 dark:text-slate-400 text-center space-y-2 pt-4 border-t border-slate-200 dark:border-slate-700 mt-4">
          <p>Powered by Brevo And LSG</p>
          <router-link to="/" class="text-sparta-blue dark:text-blue-400 hover:underline inline-block font-semibold">
            &larr; Back to Home News
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

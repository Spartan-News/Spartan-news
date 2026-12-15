<template>
  <section class="mx-auto max-w-2xl py-8 sm:py-14" aria-labelledby="short-url-title">
    <div class="overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900 px-6 py-10 text-center shadow-2xl sm:px-12 sm:py-14">
      <p class="text-sm font-bold uppercase tracking-[0.2em] text-sparta-gold">Spartan News · Short URL</p>
      <h1 id="short-url-title" class="font-display mt-4 text-4xl font-semibold tracking-tight text-white">You landed on a Spartan News short link.</h1>
      <p class="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-300">This short URL probably isn’t working. Check the link or return to the Spartan News home page.</p>
      <router-link to="/" class="btn text-on-brand mt-8 inline-flex min-h-11 items-center rounded-full bg-sparta-blue px-5 py-2.5 text-sm font-bold shadow-lg hover:bg-[#00264d]">Visit Spartan News</router-link>
    </div>
  </section>
</template>

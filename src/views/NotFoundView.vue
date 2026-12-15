<template>
  <section class="mx-auto max-w-3xl py-6 sm:py-12" aria-labelledby="not-found-title">
    <div class="not-found-card overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900 shadow-2xl">
      <div class="not-found-band" aria-hidden="true"></div>
      <div class="not-found-ornaments" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="px-6 py-10 text-center sm:px-12 sm:py-14">
        <p class="text-sm font-bold uppercase tracking-[0.22em] text-sparta-sky">404 · Merry Christmas</p>
        <p class="not-found-code" aria-hidden="true">404</p>
        <h1 id="not-found-title" class="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          This page isn’t on the broadcast.
        </h1>
        <p class="mx-auto mt-4 max-w-lg text-base leading-relaxed text-slate-300">
          The address may be mistyped, or the page has moved. Daily news, the live stream, and the scoreboard are still on the air.
        </p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <router-link to="/" class="btn text-on-brand inline-flex min-h-11 items-center rounded-full bg-sparta-blue px-5 py-2.5 text-sm font-bold shadow-lg hover:bg-[#00264d]">
            Back to Daily News
          </router-link>
          <router-link to="/live" class="btn inline-flex min-h-11 items-center rounded-full border border-slate-500 px-5 py-2.5 text-sm font-bold text-white hover:border-sparta-sky">
            Live stream
          </router-link>
          <router-link to="/pastlives" class="btn inline-flex min-h-11 items-center rounded-full border border-slate-500 px-5 py-2.5 text-sm font-bold text-white hover:border-sparta-sky">
            Past streams
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found-card {
  position: relative;
}

.not-found-band {
  height: 14px;
  background:
    radial-gradient(circle at 12px 8px, #d64550 4px, transparent 5px) 0 0 / 28px 14px repeat-x,
    radial-gradient(circle at 24px 8px, #7eb6d9 3px, transparent 4px) 0 0 / 28px 14px repeat-x,
    linear-gradient(#1f7a4d, #1f7a4d);
}

.not-found-ornaments {
  display: flex;
  justify-content: center;
  gap: 2.5rem;
  padding-top: 0.35rem;
}

.not-found-ornaments span {
  width: 18px;
  height: 22px;
  border-radius: 50%;
  background: #d64550;
  box-shadow: 0 -10px 0 -6px #1f7a4d;
}

.not-found-ornaments span:nth-child(2) { background: #7eb6d9; }
.not-found-ornaments span:nth-child(3) { background: #fff; }

.not-found-code {
  margin-top: 0.35rem;
  font-family: "Newsreader", Georgia, serif;
  font-size: clamp(5.5rem, 18vw, 8.75rem);
  font-weight: 650;
  line-height: 0.82;
  letter-spacing: -0.045em;
  background: linear-gradient(185deg, #003366 8%, #7eb6d9 130%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

:global(.dark) .not-found-code {
  background: linear-gradient(185deg, #ffffff 8%, #7eb6d9 125%);
  -webkit-background-clip: text;
  background-clip: text;
}
</style>

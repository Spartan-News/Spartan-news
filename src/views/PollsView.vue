<template>
  <div class="polls-container mx-auto min-h-[22rem] max-w-4xl">
    <header class="mb-8">
      <p class="text-xs font-bold uppercase tracking-[0.18em] text-sparta-sky">Sparta Senior High School</p>
      <h1 class="font-display mt-1 text-4xl font-semibold tracking-tight text-white">
        Student Polls
      </h1>
      <p class="mt-2 text-slate-400">
        Voice your opinion on upcoming Spartan events, themes, and school activities.
      </p>
    </header>

    <div
      v-if="errorMessage"
      role="alert"
      class="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-sm"
    >
      <p class="font-medium">{{ errorMessage }}</p>
      <button
        type="button"
        class="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-sparta-blue px-4 py-2 text-sm font-bold text-white hover:bg-[#00264d] disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="isLoading"
        @click="retryPolls"
      >
        Try again
      </button>
    </div>

    <div
      v-if="isLoading"
      role="status"
      aria-busy="true"
      class="space-y-6"
    >
      <p class="sr-only">Loading active polls…</p>
      <div v-for="n in 2" :key="n" class="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 animate-pulse space-y-4">
        <div class="h-6 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
        <div class="space-y-2">
          <div class="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          <div class="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
        </div>
      </div>
    </div>

    <div v-else-if="polls.length > 0" class="space-y-6">
      <article
        v-for="poll in polls"
        :key="poll.id"
        class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-all"
      >
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-4">
          {{ poll.title }}
        </h2>

        <div
          v-if="voteErrors[poll.id]"
          role="alert"
          class="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400"
        >
          <p>{{ voteErrors[poll.id] }}</p>
          <button
            type="button"
            class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-3 text-sm font-bold text-red-700 hover:bg-red-500/10 dark:text-red-300"
            :aria-label="`Dismiss vote error for ${poll.title}`"
            @click="dismissVoteError(poll.id)"
          >
            Dismiss
          </button>
        </div>

        <div class="space-y-3">
          <template v-if="!hasVoted(poll.id)">
            <button
              v-for="(option, index) in poll.options"
              :key="index"
              type="button"
              class="relative flex min-h-11 w-full items-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition-all hover:border-sparta-blue hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sparta-blue dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-sparta-sky dark:hover:bg-slate-800 dark:focus-visible:outline-sparta-sky"
              :disabled="submittingPollId === poll.id"
              :aria-label="option.text"
              @click="castVote(poll, index)"
            >
              {{ option.text }}
            </button>
            <p
              v-if="submittingPollId === poll.id"
              class="text-xs font-semibold text-sparta-blue dark:text-sparta-sky"
            >
              Recording vote…
            </p>
          </template>

          <div
            v-for="(option, index) in hasVoted(poll.id) ? poll.options : []"
            :key="`result-${index}`"
            class="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40"
            role="progressbar"
            :aria-valuenow="getPercentage(poll, option.votes)"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-label="`${option.text}: ${getPercentage(poll, option.votes)} percent, ${formatVoteCount(option.votes)}`"
          >
            <div
              class="absolute inset-y-0 left-0 bg-blue-500/20 dark:bg-blue-600/30 transition-all duration-500"
              :style="{ width: getPercentage(poll, option.votes) + '%' }"
            ></div>

            <div class="relative z-10 flex min-h-11 items-center justify-between p-4 text-sm font-semibold">
              <span class="text-slate-800 dark:text-slate-200">{{ option.text }}</span>
              <div class="flex items-center gap-2">
                <span class="text-xs text-slate-500 dark:text-slate-400">
                  ({{ formatVoteCount(option.votes) }})
                </span>
                <span class="font-bold text-sparta-blue dark:text-blue-400">
                  {{ getPercentage(poll, option.votes) }}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
          <span>Total Votes: {{ poll.total_votes || 0 }}</span>
          <span v-if="hasVoted(poll.id)" class="text-emerald-600 dark:text-emerald-400 font-semibold">
            ✓ Vote Recorded
          </span>
        </div>
      </article>
    </div>

    <div
      v-else-if="!errorMessage"
      class="rounded-2xl border border-slate-200 bg-white py-12 text-center dark:border-slate-800 dark:bg-slate-900/50"
    >
      <p class="text-slate-500 dark:text-slate-400">No active student polls at this time.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../services/supabase'
import {
  formatVoteCount,
  incrementPollOption,
  pollPercentage,
  readVotedPolls,
  writeVotedPolls,
} from '../services/polls.js'

const polls = ref([])
const isLoading = ref(true)
const errorMessage = ref('')
const votedPolls = ref({})
const submittingPollId = ref(null)
const voteErrors = ref({})

onMounted(async () => {
  votedPolls.value = readVotedPolls()
  await fetchPolls()
})

function hasVoted(pollId) {
  return Boolean(votedPolls.value[pollId])
}

function getPercentage(poll, votes) {
  return pollPercentage(poll.total_votes, votes)
}

function dismissVoteError(pollId) {
  const next = { ...voteErrors.value }
  delete next[pollId]
  voteErrors.value = next
}

async function fetchPolls() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data, error } = await supabase
      .from('polls')
      .select('*')
      .eq('active', true)

    if (error) throw error

    polls.value = data || []
  } catch (err) {
    console.error('Supabase Fetch Error:', err)
    errorMessage.value = 'Unable to load active polls. Please check connection.'
  } finally {
    isLoading.value = false
  }
}

function retryPolls() {
  if (isLoading.value) return
  fetchPolls()
}

async function castVote(poll, optionIndex) {
  if (hasVoted(poll.id) || submittingPollId.value === poll.id) return

  submittingPollId.value = poll.id
  dismissVoteError(poll.id)

  try {
    const updatedOptions = incrementPollOption(poll.options, optionIndex)
    const newTotal = (poll.total_votes || 0) + 1

    const { error } = await supabase
      .from('polls')
      .update({
        options: updatedOptions,
        total_votes: newTotal
      })
      .eq('id', poll.id)

    if (error) throw error

    poll.options = updatedOptions
    poll.total_votes = newTotal

    votedPolls.value = { ...votedPolls.value, [poll.id]: true }
    writeVotedPolls(votedPolls.value)
  } catch (err) {
    console.error('Supabase Write Error:', err)
    voteErrors.value = {
      ...voteErrors.value,
      [poll.id]: 'Failed to record vote. Please try again.',
    }
  } finally {
    if (submittingPollId.value === poll.id) submittingPollId.value = null
  }
}
</script>

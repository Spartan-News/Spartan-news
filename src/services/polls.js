const VOTED_POLLS_KEY = 'shs_voted_polls';

export function formatVoteCount(votes) {
  const count = Number(votes) || 0;
  return count === 1 ? '1 vote' : `${count} votes`;
}

export function pollPercentage(totalVotes, votes) {
  const total = Number(totalVotes) || 0;
  if (total <= 0) return 0;
  return Math.round(((Number(votes) || 0) / total) * 100);
}

export function incrementPollOption(options, optionIndex) {
  if (!Array.isArray(options)) return [];
  return options.map((option, index) => {
    if (index !== optionIndex) return option;
    return { ...option, votes: (Number(option?.votes) || 0) + 1 };
  });
}

export function readVotedPolls(storage = globalThis.localStorage) {
  try {
    const saved = storage?.getItem?.(VOTED_POLLS_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function writeVotedPolls(votedPolls, storage = globalThis.localStorage) {
  try {
    storage?.setItem?.(VOTED_POLLS_KEY, JSON.stringify(votedPolls ?? {}));
    return true;
  } catch {
    return false;
  }
}

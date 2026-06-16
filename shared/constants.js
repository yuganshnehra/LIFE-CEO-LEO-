// Shared constants used across main and renderer processes

export const CEO_TONES = {
  GENTLE: 'gentle',
  BALANCED: 'balanced',
  BRUTAL: 'brutal',
};

export const CEO_TONE_LABELS = {
  [CEO_TONES.GENTLE]: { emoji: '🤝', name: 'Mentor', description: 'Supportive but direct. Won\'t let you quit.' },
  [CEO_TONES.BALANCED]: { emoji: '⚖️', name: 'Balanced', description: 'Warm when you win. Cold when you fail.' },
  [CEO_TONES.BRUTAL]: { emoji: '🔥', name: 'Brutal', description: 'No excuses. No comfort. Results only.' },
};

export const TASK_STATUS = {
  PENDING: 0,
  DONE: 1,
  SKIPPED: 2,
};

export const MEMORY_TYPES = {
  FAILURE: 'failure',
  WIN: 'win',
  PATTERN: 'pattern',
  EXCUSE: 'excuse',
};

export const MOOD_EMOJIS = {
  1: '😞',
  2: '😐',
  3: '🙂',
  4: '😊',
  5: '🔥',
};

// Fallback CEO messages when API is unavailable
export const FALLBACK_MESSAGES = {
  gentle: [
    "I can't reach my analysis systems right now, but I can see you showed up. That matters. Don't let this silence be an excuse to slack.",
    "Connection issues on my end. But your goals don't pause for technical difficulties. Neither should you.",
    "I'm temporarily offline, but your accountability isn't. You know what you need to do today.",
  ],
  balanced: [
    "Systems are down, but expectations aren't. You know your tasks. Handle them.",
    "I can't analyze your data right now. But we both know whether you did the work or not.",
    "Technical issues don't erase your commitments. Get it done. I'll review when I'm back.",
  ],
  brutal: [
    "I'm offline. Your excuses aren't. Get to work.",
    "Can't reach my servers. Can you reach your potential? Doubtful, based on your track record.",
    "Systems down. Your goals don't care. Move.",
  ],
};

export const DEFAULT_SCHEDULE = {
  wakeTime: '07:00',
  checkInTime: '21:00',
  middayNudge: '12:00',
  autoCheckIn: '23:00',
  weeklyReview: 'sunday-20:00',
};

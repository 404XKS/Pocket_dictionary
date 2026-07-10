// ─── Achievement Definitions ──────────────────────────────────────────────────
// Each achievement has: id, name, description, icon, xp, condition()

import { wordStore, searchStore, streakStore, activityStore, xpStore } from './store.js';

export const ACHIEVEMENT_DEFS = [
  {
    id: 'first_save',
    name: 'First Word Saved',
    description: 'Save your very first word to your vocabulary list.',
    icon: '📖',
    xp: 20,
    condition: () => wordStore.count() >= 1,
  },
  {
    id: 'words_10',
    name: 'Vocabulary Builder',
    description: 'Save 10 words to your vocabulary list.',
    icon: '📚',
    xp: 30,
    condition: () => wordStore.count() >= 10,
  },
  {
    id: 'words_50',
    name: 'Word Enthusiast',
    description: 'Save 50 words to your vocabulary list.',
    icon: '🏆',
    xp: 75,
    condition: () => wordStore.count() >= 50,
  },
  {
    id: 'words_100',
    name: 'Century Scholar',
    description: 'Save 100 words to your vocabulary list.',
    icon: '💯',
    xp: 150,
    condition: () => wordStore.count() >= 100,
  },
  {
    id: 'searches_10',
    name: 'Curious Mind',
    description: 'Perform 10 word searches.',
    icon: '🔍',
    xp: 15,
    condition: () => searchStore.get().length >= 10,
  },
  {
    id: 'searches_100',
    name: 'Word Hunter',
    description: 'Perform 100 word searches.',
    icon: '🕵️',
    xp: 50,
    condition: () => activityStore.totalSearches() >= 100,
  },
  {
    id: 'searches_500',
    name: 'Lexicon Explorer',
    description: 'Perform 500 word searches.',
    icon: '🌍',
    xp: 200,
    condition: () => activityStore.totalSearches() >= 500,
  },
  {
    id: 'streak_3',
    name: 'Getting Started',
    description: 'Maintain a 3-day learning streak.',
    icon: '🔥',
    xp: 25,
    condition: () => streakStore.get().longest >= 3,
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Maintain a 7-day learning streak.',
    icon: '⚡',
    xp: 60,
    condition: () => streakStore.get().longest >= 7,
  },
  {
    id: 'streak_30',
    name: 'Monthly Master',
    description: 'Maintain a 30-day learning streak.',
    icon: '🌟',
    xp: 300,
    condition: () => streakStore.get().longest >= 30,
  },
  {
    id: 'mastered_5',
    name: 'Quick Learner',
    description: 'Mark 5 words as mastered.',
    icon: '✅',
    xp: 40,
    condition: () => wordStore.masteredCount() >= 5,
  },
  {
    id: 'mastered_25',
    name: 'Quiz Master',
    description: 'Mark 25 words as mastered.',
    icon: '🎓',
    xp: 100,
    condition: () => wordStore.masteredCount() >= 25,
  },
  {
    id: 'active_7',
    name: 'Explorer',
    description: 'Be active on 7 different days.',
    icon: '🧭',
    xp: 50,
    condition: () => activityStore.totalActiveDays() >= 7,
  },
  {
    id: 'level_5',
    name: 'Rising Scholar',
    description: 'Reach Level 5.',
    icon: '⭐',
    xp: 0,
    condition: () => xpStore.level() >= 5,
  },
  {
    id: 'level_10',
    name: 'Vocabulary Collector',
    description: 'Reach Level 10.',
    icon: '💎',
    xp: 0,
    condition: () => xpStore.level() >= 10,
  },
];

export function getProgress(def) {
  // Returns 0–1 progress toward unlocking (best-effort)
  const w = wordStore.count();
  const s = activityStore.totalSearches();
  const streak = streakStore.get().longest;
  const m = wordStore.masteredCount();
  const days = activityStore.totalActiveDays();
  const level = xpStore.level();

  switch (def.id) {
    case 'first_save':   return Math.min(1, w / 1);
    case 'words_10':     return Math.min(1, w / 10);
    case 'words_50':     return Math.min(1, w / 50);
    case 'words_100':    return Math.min(1, w / 100);
    case 'searches_10':  return Math.min(1, s / 10);
    case 'searches_100': return Math.min(1, s / 100);
    case 'searches_500': return Math.min(1, s / 500);
    case 'streak_3':     return Math.min(1, streak / 3);
    case 'streak_7':     return Math.min(1, streak / 7);
    case 'streak_30':    return Math.min(1, streak / 30);
    case 'mastered_5':   return Math.min(1, m / 5);
    case 'mastered_25':  return Math.min(1, m / 25);
    case 'active_7':     return Math.min(1, days / 7);
    case 'level_5':      return Math.min(1, level / 5);
    case 'level_10':     return Math.min(1, level / 10);
    default:             return 0;
  }
}

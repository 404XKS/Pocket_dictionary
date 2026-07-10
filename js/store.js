// ─── Pocket Dictionary – Data Store ───────────────────────────────────────────
// All persistence is handled via localStorage.

const K = {
  words:         'pd_words',
  activity:      'pd_activity',
  streak:        'pd_streak',
  xp:            'pd_xp',
  achievements:  'pd_achievements',
  wotdHistory:   'pd_wotd_history',
  recentRandom:  'pd_recent_random',
  searchHistory: 'pd_search_history',
  settings:      'pd_settings',
  notes:         'pd_notes',
  apiCache:      'pd_api_cache',
};

function read(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
}

// ─── Today helpers ────────────────────────────────────────────────────────────
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ─── Saved Words ──────────────────────────────────────────────────────────────
export const wordStore = {
  getAll() { return read(K.words, []); },

  save(entry) {
    const words = this.getAll();
    if (words.find(w => w.word.toLowerCase() === entry.word.toLowerCase())) return false;
    words.unshift({
      word:       entry.word,
      phonetic:   entry.phonetic || '',
      meanings:   entry.meanings || [],
      difficulty: entry.difficulty || 'intermediate',
      tags:       entry.tags || [],
      mastered:   false,
      bookmarked: false,
      savedAt:    Date.now(),
    });
    write(K.words, words);
    activityStore.record('save');
    xpStore.add(10);
    return true;
  },

  /** Restore a word with all fields preserved (used by import). Does not award XP/activity. */
  restore(entry) {
    const words = this.getAll();
    if (words.find(w => w.word.toLowerCase() === entry.word.toLowerCase())) return false;
    words.unshift({
      word:       entry.word,
      phonetic:   entry.phonetic || '',
      meanings:   entry.meanings || [],
      difficulty: entry.difficulty || 'intermediate',
      tags:       Array.isArray(entry.tags) ? entry.tags : [],
      mastered:   !!entry.mastered,
      bookmarked: !!entry.bookmarked,
      savedAt:    entry.savedAt ? Number(entry.savedAt) : Date.now(),
    });
    write(K.words, words);
    return true;
  },

  remove(word) {
    const words = this.getAll().filter(w => w.word.toLowerCase() !== word.toLowerCase());
    write(K.words, words);
  },

  has(word) {
    return this.getAll().some(w => w.word.toLowerCase() === word.toLowerCase());
  },

  update(word, patch) {
    const words = this.getAll().map(w =>
      w.word.toLowerCase() === word.toLowerCase() ? { ...w, ...patch } : w
    );
    write(K.words, words);
  },

  toggleMastered(word) {
    const words = this.getAll();
    const found = words.find(w => w.word.toLowerCase() === word.toLowerCase());
    if (found) { found.mastered = !found.mastered; write(K.words, words); }
    return found?.mastered ?? false;
  },

  toggleBookmark(word) {
    const words = this.getAll();
    const found = words.find(w => w.word.toLowerCase() === word.toLowerCase());
    if (found) { found.bookmarked = !found.bookmarked; write(K.words, words); }
    return found?.bookmarked ?? false;
  },

  count() { return this.getAll().length; },
  masteredCount() { return this.getAll().filter(w => w.mastered).length; },
};

// ─── Notes ────────────────────────────────────────────────────────────────────
export const noteStore = {
  get(word) {
    const notes = read(K.notes, {});
    return notes[word.toLowerCase()] || { content: '', updatedAt: null };
  },
  save(word, content) {
    const notes = read(K.notes, {});
    notes[word.toLowerCase()] = { content, updatedAt: Date.now() };
    write(K.notes, notes);
  },
};

// ─── Activity / Heatmap ───────────────────────────────────────────────────────
export const activityStore = {
  record(type = 'search') {
    const activity = read(K.activity, {});
    const day = todayStr();
    if (!activity[day]) activity[day] = { searches: 0, saves: 0, quizzes: 0, total: 0 };
    if (type === 'search') activity[day].searches++;
    if (type === 'save')   activity[day].saves++;
    if (type === 'quiz')   activity[day].quizzes++;
    activity[day].total++;
    write(K.activity, activity);
    streakStore.touch();
  },

  getAll() { return read(K.activity, {}); },

  getDay(dateStr) {
    return read(K.activity, {})[dateStr] || { searches: 0, saves: 0, quizzes: 0, total: 0 };
  },

  totalSearches() {
    return Object.values(this.getAll()).reduce((s, d) => s + (d.searches || 0), 0);
  },

  totalActiveDays() {
    return Object.values(this.getAll()).filter(d => d.total > 0).length;
  },
};

// ─── Streak ───────────────────────────────────────────────────────────────────
export const streakStore = {
  touch() {
    const streak = read(K.streak, { current: 0, longest: 0, lastDay: null });
    const today  = todayStr();
    if (streak.lastDay === today) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;

    if (streak.lastDay === yStr) {
      streak.current++;
    } else if (streak.lastDay !== today) {
      streak.current = 1;
    }
    streak.longest  = Math.max(streak.longest, streak.current);
    streak.lastDay  = today;
    write(K.streak, streak);
  },

  get() { return read(K.streak, { current: 0, longest: 0, lastDay: null }); },
};

// ─── XP & Level ───────────────────────────────────────────────────────────────
const XP_PER_LEVEL = 100;
export const xpStore = {
  add(amount) {
    const data = read(K.xp, { total: 0 });
    data.total = (data.total || 0) + amount;
    write(K.xp, data);
    achievementStore.check();
  },
  get() { return read(K.xp, { total: 0 }).total; },
  level() { return Math.floor(this.get() / XP_PER_LEVEL) + 1; },
  progress() { return this.get() % XP_PER_LEVEL; },
};

// ─── Achievements ─────────────────────────────────────────────────────────────
import { ACHIEVEMENT_DEFS } from './achievements-config.js';

export const achievementStore = {
  getUnlocked() { return read(K.achievements, []); },

  isUnlocked(id) { return this.getUnlocked().includes(id); },

  unlock(id) {
    const unlocked = this.getUnlocked();
    if (unlocked.includes(id)) return false;
    unlocked.push(id);
    write(K.achievements, unlocked);
    const def = ACHIEVEMENT_DEFS.find(a => a.id === id);
    if (def) xpStore.add(def.xp);
    return true;
  },

  check() {
    const newly = [];
    for (const def of ACHIEVEMENT_DEFS) {
      if (!this.isUnlocked(def.id) && def.condition()) {
        if (this.unlock(def.id)) newly.push(def);
      }
    }
    return newly;
  },
};

// ─── Word of the Day ──────────────────────────────────────────────────────────
export const wotdStore = {
  getHistory() { return read(K.wotdHistory, []); },

  recordShown(word) {
    const history = this.getHistory();
    const today   = todayStr();
    if (!history.find(h => h.date === today)) {
      history.unshift({ word, date: today });
      write(K.wotdHistory, history.slice(0, 90)); // keep ~3 months
      // Only award XP and activity once per day
      activityStore.record('search');
      xpStore.add(15);
    }
  },

  getTodayWord() {
    const history = this.getHistory();
    const today   = todayStr();
    const found   = history.find(h => h.date === today);
    return found?.word || null;
  },

  isBookmarked(word) {
    return wordStore.has(word);
  },
};

// ─── Search History ───────────────────────────────────────────────────────────
export const searchStore = {
  add(word) {
    const history = read(K.searchHistory, []);
    const filtered = history.filter(w => w !== word);
    filtered.unshift(word);
    write(K.searchHistory, filtered.slice(0, 50));
    activityStore.record('search');
    xpStore.add(5);
    achievementStore.check();
  },
  get() { return read(K.searchHistory, []); },
};

// ─── Recent Random Words ──────────────────────────────────────────────────────
export const recentRandomStore = {
  add(word) {
    const list = read(K.recentRandom, []);
    const filtered = list.filter(w => w !== word);
    filtered.unshift(word);
    write(K.recentRandom, filtered.slice(0, 30));
  },
  get() { return read(K.recentRandom, []); },
  has(word) { return this.get().includes(word); },
};

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settingsStore = {
  get()        { return read(K.settings, { theme: 'light', lastFilters: {} }); },
  set(patch)   { write(K.settings, { ...this.get(), ...patch }); },
  getTheme()   { return this.get().theme; },
  setTheme(t)  { this.set({ theme: t }); },
  getFilters() { return this.get().lastFilters || {}; },
  setFilters(f){ this.set({ lastFilters: f }); },
};

// ─── API Cache ────────────────────────────────────────────────────────────────
export const cacheStore = {
  get(word) {
    const cache = read(K.apiCache, {});
    const entry = cache[word.toLowerCase()];
    if (!entry) return null;
    if (Date.now() - entry.ts > 7 * 24 * 60 * 60 * 1000) return null; // 7 day TTL
    return entry.data;
  },
  set(word, data) {
    const cache = read(K.apiCache, {});
    cache[word.toLowerCase()] = { data, ts: Date.now() };
    // Trim to 200 entries
    const keys = Object.keys(cache);
    if (keys.length > 200) { delete cache[keys[0]]; }
    write(K.apiCache, cache);
  },
};

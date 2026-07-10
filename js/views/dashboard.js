// ─── Dashboard View ────────────────────────────────────────────────────────────
import { wordStore, xpStore, streakStore, activityStore, achievementStore } from '../store.js';
import { ACHIEVEMENT_DEFS } from '../achievements-config.js';
import { navigate } from '../router.js';
import { esc } from '../ui.js';

const XP_PER_LEVEL = 100;

export function initDashboard() {}

export function activateDashboard() {
  const el = document.getElementById('view-dashboard');
  const streak   = streakStore.get();
  const level    = xpStore.level();
  const xp       = xpStore.get();
  const progress = xpStore.progress();
  const saved    = wordStore.count();
  const mastered = wordStore.masteredCount();
  const searches = activityStore.totalSearches();
  const activeDays = activityStore.totalActiveDays();
  const unlocked = achievementStore.getUnlocked().length;
  const total    = ACHIEVEMENT_DEFS.length;

  // Recent activity (last 5 days)
  const activity = activityStore.getAll();
  const recentDays = getLast5Days().map(d => ({ date: d, ...activity[d] || { searches: 0, saves: 0, total: 0 } }));

  // Recent saved words (last 4)
  const recentWords = wordStore.getAll().slice(0, 4);

  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Dashboard</h1>
      <p class="view-sub">Your learning overview at a glance.</p>
    </div>

    <div class="dashboard-grid">

      <!-- XP / Level card -->
      <div class="dash-card dash-card-accent">
        <div class="dash-card-icon">⭐</div>
        <div class="dash-card-body">
          <div class="dash-label">Level ${level}</div>
          <div class="dash-value">${xp} XP</div>
          <div class="xp-bar-wrap">
            <div class="xp-bar" style="width:${(progress / XP_PER_LEVEL) * 100}%"></div>
          </div>
          <div class="dash-sub">${progress} / ${XP_PER_LEVEL} XP to next level</div>
        </div>
      </div>

      <!-- Streak card -->
      <div class="dash-card">
        <div class="dash-card-icon">🔥</div>
        <div class="dash-card-body">
          <div class="dash-label">Current Streak</div>
          <div class="dash-value">${streak.current} day${streak.current !== 1 ? 's' : ''}</div>
          <div class="dash-sub">Longest: ${streak.longest} days</div>
        </div>
      </div>

      <!-- Words card -->
      <div class="dash-card">
        <div class="dash-card-icon">📚</div>
        <div class="dash-card-body">
          <div class="dash-label">Saved Words</div>
          <div class="dash-value">${saved}</div>
          <div class="dash-sub">${mastered} mastered</div>
        </div>
      </div>

      <!-- Searches card -->
      <div class="dash-card">
        <div class="dash-card-icon">🔍</div>
        <div class="dash-card-body">
          <div class="dash-label">Total Searches</div>
          <div class="dash-value">${searches}</div>
          <div class="dash-sub">${activeDays} active days</div>
        </div>
      </div>

      <!-- Achievements card -->
      <div class="dash-card dash-card-clickable" data-nav="achievements">
        <div class="dash-card-icon">🏅</div>
        <div class="dash-card-body">
          <div class="dash-label">Achievements</div>
          <div class="dash-value">${unlocked} / ${total}</div>
          <div class="progress-bar-wrap">
            <div class="progress-bar" style="width:${Math.round((unlocked/total)*100)}%"></div>
          </div>
          <div class="dash-sub">View all →</div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="dash-card dash-quick-actions">
        <div class="dash-label">Quick Actions</div>
        <div class="quick-action-btns">
          <button class="btn btn-primary" data-nav="wotd">📅 Word of the Day</button>
          <button class="btn btn-secondary" data-nav="random">🎲 Random Word</button>
          <button class="btn btn-secondary" data-nav="reading">📖 Reading Mode</button>
          <button class="btn btn-secondary" data-nav="heatmap">📈 Activity Heatmap</button>
        </div>
      </div>

      <!-- Recent activity -->
      <div class="dash-card dash-activity">
        <div class="dash-label">Recent Activity</div>
        <div class="activity-list">
          ${recentDays.map(d => `
            <div class="activity-row">
              <span class="activity-date">${formatDate(d.date)}</span>
              <span class="activity-dot ${d.total > 0 ? 'active' : ''}"></span>
              <span class="activity-count">${d.total > 0 ? `${d.searches} searches, ${d.saves} saves` : 'No activity'}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Recent words -->
      ${recentWords.length ? `
      <div class="dash-card dash-recent-words">
        <div class="dash-label">Recently Saved</div>
        <div class="recent-words-list">
          ${recentWords.map(w => `
            <div class="recent-word-row">
              <span class="recent-word-text">${esc(w.word)}</span>
              <span class="recent-word-pos">${esc(w.meanings?.[0]?.partOfSpeech || '')}</span>
              ${w.mastered ? '<span class="mastered-badge">✓</span>' : ''}
            </div>
          `).join('')}
        </div>
        <button class="btn btn-link" data-nav="vocabulary">View all vocabulary →</button>
      </div>` : ''}

    </div>
  `;

  // Nav buttons
  el.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });
}

function getLast5Days() {
  const days = [];
  for (let i = 4; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  }
  return days;
}

function formatDate(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

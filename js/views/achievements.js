// ─── Achievements View ─────────────────────────────────────────────────────────
import { achievementStore, xpStore } from '../store.js';
import { ACHIEVEMENT_DEFS, getProgress } from '../achievements-config.js';
import { esc } from '../ui.js';

export function initAchievements() {
  const el = document.getElementById('view-achievements');
  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Achievements</h1>
      <p class="view-sub">Earn badges and XP as you build your vocabulary.</p>
    </div>
    <div id="achievements-summary" class="achievements-summary"></div>
    <div id="achievements-grid" class="achievements-grid"></div>
  `;
}

export function activateAchievements() {
  // Check for new unlocks first
  achievementStore.check();

  const unlocked = achievementStore.getUnlocked();
  const total    = ACHIEVEMENT_DEFS.length;
  const level    = xpStore.level();
  const xp       = xpStore.get();

  // Summary
  const summaryEl = document.getElementById('achievements-summary');
  summaryEl.innerHTML = `
    <div class="ach-summary-card">
      <div class="ach-summary-item">
        <span class="ach-summary-val">${unlocked.length}</span>
        <span class="ach-summary-lbl">Unlocked</span>
      </div>
      <div class="ach-summary-item">
        <span class="ach-summary-val">${total - unlocked.length}</span>
        <span class="ach-summary-lbl">Remaining</span>
      </div>
      <div class="ach-summary-item">
        <span class="ach-summary-val">${xp}</span>
        <span class="ach-summary-lbl">Total XP</span>
      </div>
      <div class="ach-summary-item">
        <span class="ach-summary-val">Lvl ${level}</span>
        <span class="ach-summary-lbl">Your Level</span>
      </div>
    </div>
  `;

  // Grid
  const gridEl = document.getElementById('achievements-grid');

  // Sort: unlocked first
  const sorted = [...ACHIEVEMENT_DEFS].sort((a, b) => {
    const au = unlocked.includes(a.id) ? 0 : 1;
    const bu = unlocked.includes(b.id) ? 0 : 1;
    return au - bu;
  });

  gridEl.innerHTML = sorted.map(def => {
    const isUnlocked = unlocked.includes(def.id);
    const progress   = getProgress(def);
    const pct        = Math.round(progress * 100);

    return `
      <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
        <div class="ach-icon">${esc(def.icon)}</div>
        <div class="ach-body">
          <div class="ach-name">${esc(def.name)}</div>
          <div class="ach-desc">${esc(def.description)}</div>
          ${isUnlocked
            ? `<div class="ach-unlocked-badge">✓ Unlocked · +${Number(def.xp)} XP</div>`
            : `<div class="ach-progress-wrap">
                <div class="ach-progress-bar" style="width:${pct}%"></div>
               </div>
               <div class="ach-progress-label">${pct}% · +${Number(def.xp)} XP</div>`
          }
        </div>
      </div>
    `;
  }).join('');
}

// ─── Pocket Dictionary – Main Entry Point ─────────────────────────────────────
import { registerView, initRouter } from './router.js';
import { settingsStore, achievementStore } from './store.js';
import { showAchievementPopup } from './ui.js';

import { initDashboard,    activateDashboard    } from './views/dashboard.js';
import { initDictionary,   activateDictionary   } from './views/dictionary.js';
import { initWotd,         activateWotd         } from './views/wotd.js';
import { initRandom,       activateRandom       } from './views/random.js';
import { initVocabulary,   activateVocabulary   } from './views/vocabulary.js';
import { initHeatmap,      activateHeatmap      } from './views/heatmap.js';
import { initAchievements, activateAchievements } from './views/achievements.js';
import { initReading,      activateReading      } from './views/reading.js';

// ── Theme ─────────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
  const current = settingsStore.getTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  settingsStore.setTheme(next);
  applyTheme(next);
}

// ── Mobile nav ─────────────────────────────────────────────────────────────────
function initMobileNav() {
  const toggle = document.getElementById('nav-mobile-toggle');
  const sidebar = document.getElementById('sidebar');
  toggle?.addEventListener('click', () => {
    sidebar.classList.toggle('sidebar-open');
  });
  // Close sidebar on nav item click (mobile)
  sidebar?.querySelectorAll('[data-view]').forEach(item => {
    item.addEventListener('click', () => sidebar.classList.remove('sidebar-open'));
  });
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme
  applyTheme(settingsStore.getTheme());

  // Theme toggles (sidebar + mobile header)
  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-mobile')?.addEventListener('click', toggleTheme);

  // Mobile nav
  initMobileNav();

  // Register all views
  registerView('dashboard',    { init: initDashboard,    activate: activateDashboard    });
  registerView('dictionary',   { init: initDictionary,   activate: () => activateDictionary()  });
  registerView('wotd',         { init: initWotd,         activate: activateWotd         });
  registerView('random',       { init: initRandom,       activate: activateRandom       });
  registerView('vocabulary',   { init: initVocabulary,   activate: activateVocabulary   });
  registerView('heatmap',      { init: initHeatmap,      activate: activateHeatmap      });
  registerView('achievements', { init: initAchievements, activate: activateAchievements });
  registerView('reading',      { init: initReading,      activate: activateReading      });

  // Start router (navigates to initial view)
  initRouter();

  // Check achievements on load and surface any pending unlocks
  const newlyUnlocked = achievementStore.check();
  if (newlyUnlocked.length) showAchievementPopup(newlyUnlocked);
});

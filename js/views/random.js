// ─── Random Word Generator View ───────────────────────────────────────────────
import { lookupWord } from '../api.js';
import { recentRandomStore, wordStore, achievementStore } from '../store.js';
import { renderWordCard, toast, skeletonCard, showAchievementPopup, difficultyBadge, esc } from '../ui.js';
import { WORD_LIST } from '../wordlist.js';

let currentFilters = { difficulty: '', pos: '', topic: '' };
let isAnimating = false;

export function initRandom() {
  const el = document.getElementById('view-random');

  const difficulties = ['', 'beginner', 'intermediate', 'advanced'];
  const poses       = ['', 'noun', 'verb', 'adjective', 'adverb'];
  const topics      = ['', ...new Set(WORD_LIST.map(w => w.topic))].sort();

  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Random Word</h1>
      <p class="view-sub">Discover words you've never encountered before.</p>
    </div>

    <div class="random-filters card">
      <div class="filter-row">
        <label>Difficulty
          <select id="rand-difficulty">
            ${difficulties.map(d => `<option value="${d}">${d || 'Any'}</option>`).join('')}
          </select>
        </label>
        <label>Part of Speech
          <select id="rand-pos">
            ${poses.map(p => `<option value="${p}">${p || 'Any'}</option>`).join('')}
          </select>
        </label>
        <label>Topic
          <select id="rand-topic">
            ${topics.map(t => `<option value="${t}">${t || 'Any'}</option>`).join('')}
          </select>
        </label>
      </div>
      <button class="btn btn-primary btn-large" id="rand-btn">🎲 Generate Random Word</button>
    </div>

    <div id="rand-result" class="random-result-area"></div>
  `;

  el.querySelector('#rand-difficulty').addEventListener('change', e => { currentFilters.difficulty = e.target.value; });
  el.querySelector('#rand-pos').addEventListener('change', e => { currentFilters.pos = e.target.value; });
  el.querySelector('#rand-topic').addEventListener('change', e => { currentFilters.topic = e.target.value; });

  el.querySelector('#rand-btn').addEventListener('click', generateRandom);
}

export function activateRandom() {}

async function generateRandom() {
  if (isAnimating) return;
  const result = document.getElementById('rand-result');

  // Filter the word list
  let pool = WORD_LIST.filter(w => {
    if (currentFilters.difficulty && w.difficulty !== currentFilters.difficulty) return false;
    if (currentFilters.pos && w.pos !== currentFilters.pos) return false;
    if (currentFilters.topic && w.topic !== currentFilters.topic) return false;
    return true;
  });

  // Avoid recently shown words (up to half the pool)
  const recent = recentRandomStore.get();
  const fresh = pool.filter(w => !recent.includes(w.word));
  if (fresh.length > 0) pool = fresh;

  if (!pool.length) {
    toast('No words match the selected filters.', 'error');
    return;
  }

  const meta = pool[Math.floor(Math.random() * pool.length)];

  // Animate out
  isAnimating = true;
  result.classList.add('result-slide-out');
  await delay(200);

  result.innerHTML = skeletonCard();
  result.classList.remove('result-slide-out');
  result.classList.add('result-slide-in');

  try {
    const entry = await lookupWord(meta.word);
    recentRandomStore.add(meta.word);

    result.innerHTML = '';
    const card = renderWordCard(entry, {
      onSearch: w => {
        import('./dictionary.js').then(({ searchDictionary }) => {
          import('../router.js').then(({ navigate }) => {
            navigate('dictionary');
            setTimeout(() => searchDictionary(w, document.getElementById('dict-result'), document.getElementById('dict-input')), 100);
          });
        });
      },
      onSave: () => {
        const unlocked = achievementStore.check();
        if (unlocked.length) showAchievementPopup(unlocked);
      },
    });

    // Prepend meta badges
    const metaRow = document.createElement('div');
    metaRow.className = 'random-meta-row';
    metaRow.innerHTML = `${difficultyBadge(meta.difficulty)} <span class="topic-badge">${esc(meta.topic)}</span>`;
    card.prepend(metaRow);

    result.append(card);

    result.classList.remove('result-slide-in');
    await delay(50);
    result.classList.add('result-visible');

  } catch {
    result.innerHTML = `<div class="word-card error-card"><p>Could not load word. Try again.</p></div>`;
  }

  isAnimating = false;
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

// ─── Dictionary Search View ────────────────────────────────────────────────────
import { lookupWord } from '../api.js';
import { searchStore, achievementStore } from '../store.js';
import { renderWordCard, toast, skeletonCard, emptyState, showAchievementPopup } from '../ui.js';

const QUICK_WORDS = ['luminous', 'mellifluous', 'sonder', 'ephemeral', 'serendipity'];

export function initDictionary() {
  const el = document.getElementById('view-dictionary');
  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Dictionary</h1>
      <p class="view-sub">Search for any English word.</p>
    </div>
    <div class="search-bar-wrap">
      <form id="dict-form" class="search-form-row">
        <input id="dict-input" type="search" placeholder="Search a word…" autocomplete="off" spellcheck="false" />
        <button class="btn btn-primary" type="submit">Search</button>
      </form>
      <div class="quick-chips">
        ${QUICK_WORDS.map(w => `<button class="chip" data-word="${w}">${w}</button>`).join('')}
      </div>
    </div>
    <div id="dict-result"></div>
  `;

  const form   = el.querySelector('#dict-form');
  const input  = el.querySelector('#dict-input');
  const result = el.querySelector('#dict-result');

  form.addEventListener('submit', e => {
    e.preventDefault();
    searchDictionary(input.value, result, input);
  });

  el.querySelector('.quick-chips').addEventListener('click', e => {
    const chip = e.target.closest('[data-word]');
    if (chip) searchDictionary(chip.dataset.word, result, input);
  });
}

export function activateDictionary(word) {
  if (word) {
    const input  = document.querySelector('#dict-input');
    const result = document.querySelector('#dict-result');
    if (input) input.value = word;
    if (result) searchDictionary(word, result, input);
  }
}

async function searchDictionary(rawWord, result, input) {
  const word = rawWord.trim().toLowerCase();
  if (!word) return;

  if (input) input.value = word;
  result.innerHTML = skeletonCard();

  try {
    const entry = await lookupWord(word);
    searchStore.add(word);
    result.innerHTML = '';
    result.append(renderWordCard(entry, {
      onSearch: w => searchDictionary(w, result, input),
      onSave: () => {
        const unlocked = achievementStore.check();
        if (unlocked.length) showAchievementPopup(unlocked);
      },
    }));
  } catch {
    const card = document.createElement('div');
    card.className = 'word-card error-card';
    const title = document.createElement('p');
    title.className = 'error-title';
    title.textContent = `No results for "${word}"`;
    const hint = document.createElement('p');
    hint.className = 'muted-note';
    hint.textContent = 'Try checking the spelling or searching a simpler root word.';
    card.append(title, hint);
    result.innerHTML = '';
    result.append(card);
  }
}

// Export for external calls (e.g. clicking a synonym in another view)
export { searchDictionary };

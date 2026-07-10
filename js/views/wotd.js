// ─── Word of the Day View ──────────────────────────────────────────────────────
import { lookupWord, collectSynonyms, firstExample } from '../api.js';
import { wotdStore, wordStore, achievementStore } from '../store.js';
import { toast, difficultyBadge, skeletonCard, showAchievementPopup, esc } from '../ui.js';
import { getTodayWOTDWord, getWordMeta } from '../wordlist.js';

export function initWotd() {
  const el = document.getElementById('view-wotd');
  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Word of the Day</h1>
      <p class="view-sub">A new word every 24 hours. Expand your vocabulary one day at a time.</p>
    </div>
    <div id="wotd-card-wrap">${skeletonCard()}</div>
    <div class="wotd-history-section">
      <h2 class="section-heading">History</h2>
      <div id="wotd-history"></div>
    </div>
  `;
}

export async function activateWotd() {
  const cardWrap = document.getElementById('wotd-card-wrap');
  const historyEl = document.getElementById('wotd-history');

  const todayWord = getTodayWOTDWord();
  const meta = getWordMeta(todayWord);

  cardWrap.innerHTML = skeletonCard();

  try {
    const entry = await lookupWord(todayWord);
    wotdStore.recordShown(todayWord);

    const synonyms = collectSynonyms(entry);
    const example  = firstExample(entry);
    const saved    = wordStore.has(todayWord);

    cardWrap.innerHTML = `
      <div class="wotd-card">
        <div class="wotd-badge">📅 Word of the Day</div>
        <div class="wotd-date">${formatDate(new Date())}</div>

        <div class="wotd-word-row">
          <div>
            <h2 class="wotd-word">${esc(entry.word)}</h2>
            ${entry.phonetic ? `<div class="phonetic">${esc(entry.phonetic)}</div>` : ''}
          </div>
          <div class="wotd-actions">
            ${entry.audio ? `<button class="btn btn-icon" id="wotd-audio" title="Play audio">♪</button>` : ''}
            <button class="btn btn-icon ${saved ? 'saved' : ''}" id="wotd-save" title="${saved ? 'Bookmarked' : 'Bookmark'}">
              ${saved ? '★' : '☆'}
            </button>
          </div>
        </div>

        ${meta ? `<div class="wotd-meta">${difficultyBadge(meta.difficulty)} <span class="topic-badge">${esc(meta.topic)}</span></div>` : ''}

        ${example ? `<blockquote class="wotd-example">"${esc(example)}"</blockquote>` : ''}

        <div class="wotd-meanings">
          ${(entry.meanings || []).slice(0, 3).map(m => `
            <div class="meaning-block">
              <div class="pos-tag">${esc(m.partOfSpeech)}</div>
              <ul class="def-list">
                ${(m.definitions || []).slice(0, 2).map(d => `<li>${esc(d.definition)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>

        ${synonyms.length ? `
        <div class="wotd-synonyms">
          <div class="section-label">Synonyms</div>
          <div class="chips">${synonyms.slice(0, 10).map(s => `<span class="chip chip-static">${esc(s)}</span>`).join('')}</div>
        </div>` : ''}
      </div>
    `;

    // Audio
    cardWrap.querySelector('#wotd-audio')?.addEventListener('click', () => {
      new Audio(entry.audio).play().catch(() => {});
    });

    // Save / bookmark
    cardWrap.querySelector('#wotd-save')?.addEventListener('click', e => {
      const btn = e.currentTarget;
      if (wordStore.has(entry.word)) {
        wordStore.remove(entry.word);
        btn.textContent = '☆';
        btn.classList.remove('saved');
        toast(`"${entry.word}" removed from vocabulary`, 'info');
      } else {
        wordStore.save(entry);
        btn.textContent = '★';
        btn.classList.add('saved');
        toast(`"${entry.word}" bookmarked!`, 'success');
        const unlocked = achievementStore.check();
        if (unlocked.length) showAchievementPopup(unlocked);
      }
    });

  } catch {
    cardWrap.innerHTML = `<div class="word-card error-card"><p>Could not load today's word. Check your connection.</p></div>`;
  }

  // History
  const history = wotdStore.getHistory().slice(1, 10); // skip today
  if (history.length) {
    historyEl.innerHTML = `<div class="wotd-history-grid">
      ${history.map(h => `
        <div class="wotd-history-item">
          <span class="wotd-history-word">${esc(h.word)}</span>
          <span class="wotd-history-date">${esc(h.date)}</span>
        </div>
      `).join('')}
    </div>`;
  } else {
    historyEl.innerHTML = `<p class="muted-note">No previous words yet — check back tomorrow!</p>`;
  }
}

function formatDate(d) {
  return d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

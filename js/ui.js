// ─── Shared UI Utilities ───────────────────────────────────────────────────────

/** HTML-escape a value for safe insertion into innerHTML. */
export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Toast ─────────────────────────────────────────────────────────────────────
export function toast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const span = document.createElement('span');
  span.textContent = message;
  el.append(span);
  container.append(el);

  requestAnimationFrame(() => el.classList.add('toast-visible'));
  setTimeout(() => {
    el.classList.remove('toast-visible');
    el.addEventListener('transitionend', () => el.remove(), { once: true });
  }, duration);
}

// ── Achievement Popup ─────────────────────────────────────────────────────────
export function showAchievementPopup(defs) {
  if (!defs.length) return;
  const popup = document.getElementById('achievement-popup');
  if (!popup) return;

  let idx = 0;

  function show(def) {
    popup.innerHTML = `
      <div class="achievement-popup-inner">
        <div class="achievement-popup-icon">${esc(def.icon)}</div>
        <div class="achievement-popup-label">Achievement Unlocked!</div>
        <div class="achievement-popup-name">${esc(def.name)}</div>
        <div class="achievement-popup-desc">${esc(def.description)}</div>
        <div class="achievement-popup-xp">+${esc(String(def.xp))} XP</div>
      </div>`;
    popup.classList.remove('hidden');
    popup.classList.add('visible');

    setTimeout(() => {
      popup.classList.remove('visible');
      popup.addEventListener('transitionend', () => {
        idx++;
        if (idx < defs.length) { setTimeout(() => show(defs[idx]), 400); }
        else popup.classList.add('hidden');
      }, { once: true });
    }, 2800);
  }

  show(defs[0]);
}

// ── Skeleton Loaders ──────────────────────────────────────────────────────────
export function skeletonCard() {
  return `
    <div class="skeleton-card">
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-line"></div>
      <div class="skeleton skeleton-line short"></div>
      <div class="skeleton skeleton-line"></div>
      <div class="skeleton skeleton-line short"></div>
    </div>`;
}

// ── Render Word Card ──────────────────────────────────────────────────────────
import { wordStore, achievementStore } from './store.js';
import { collectSynonyms, firstExample } from './api.js';

export function renderWordCard(entry, { onSave, onSearch, showSaveBtn = true } = {}) {
  const saved = wordStore.has(entry.word);
  const synonyms = collectSynonyms(entry);
  const example  = firstExample(entry);

  const synonymsHtml = synonyms.length
    ? synonyms.map(s => `<button class="chip synonym-chip" data-word="${esc(s)}">${esc(s)}</button>`).join('')
    : '<span class="muted-note">No synonyms found.</span>';

  const meaningsHtml = (entry.meanings || []).slice(0, 4).map(m => `
    <div class="meaning-block">
      <div class="pos-tag">${esc(m.partOfSpeech)}</div>
      <ul class="def-list">
        ${(m.definitions || []).slice(0, 3).map(d => `
          <li>${esc(d.definition)}${d.example ? `<div class="example">"${esc(d.example)}"</div>` : ''}</li>
        `).join('')}
      </ul>
    </div>`).join('');

  const saveBtn = showSaveBtn ? `
    <button class="btn btn-icon save-word-btn ${saved ? 'saved' : ''}" data-word="${esc(entry.word)}" title="${saved ? 'Saved' : 'Save word'}">
      ${saved ? '★' : '☆'}
    </button>` : '';

  const audioBtn = entry.audio
    ? `<button class="btn btn-icon audio-btn" data-audio="${esc(entry.audio)}" title="Play pronunciation">♪</button>`
    : '';

  const card = document.createElement('article');
  card.className = 'word-card';
  card.innerHTML = `
    <div class="word-header">
      <div class="word-main">
        <h2 class="word-title">${esc(entry.word)}</h2>
        ${entry.phonetic ? `<div class="phonetic">${esc(entry.phonetic)}</div>` : ''}
      </div>
      <div class="word-actions">${audioBtn}${saveBtn}</div>
    </div>
    ${example ? `<div class="example-highlight">"${esc(example)}"</div>` : ''}
    <div class="meanings-section">${meaningsHtml || '<p class="muted-note">No definitions available.</p>'}</div>
    ${synonyms.length ? `<div class="synonyms-section"><div class="section-label">Synonyms</div><div class="chips">${synonymsHtml}</div></div>` : ''}
  `;

  // Audio
  card.querySelector('.audio-btn')?.addEventListener('click', () => {
    new Audio(entry.audio).play().catch(() => {});
  });

  // Save
  card.querySelector('.save-word-btn')?.addEventListener('click', e => {
    const btn = e.currentTarget;
    const alreadySaved = wordStore.has(entry.word);
    if (alreadySaved) {
      wordStore.remove(entry.word);
      btn.textContent = '☆';
      btn.classList.remove('saved');
      toast(`"${entry.word}" removed from vocabulary`, 'info');
    } else {
      wordStore.save(entry);
      btn.textContent = '★';
      btn.classList.add('saved');
      toast(`"${entry.word}" saved!`, 'success');
      const unlocked = achievementStore.check();
      if (unlocked.length) {
        import('./ui.js').then(({ showAchievementPopup }) => showAchievementPopup(unlocked));
      }
    }
    onSave?.();
  });

  // Synonym chips
  card.querySelectorAll('.synonym-chip').forEach(chip => {
    chip.addEventListener('click', () => onSearch?.(chip.dataset.word));
  });

  return card;
}

// ── Difficulty badge ──────────────────────────────────────────────────────────
export function difficultyBadge(level) {
  const labels = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
  return `<span class="difficulty-badge difficulty-${level}">${labels[level] || level}</span>`;
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function emptyState(icon, title, message) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><h3>${title}</h3><p>${message}</p></div>`;
}

// ─── Reading Mode View ─────────────────────────────────────────────────────────
import { wordStore, noteStore } from '../store.js';
import { lookupWord } from '../api.js';
import { esc } from '../ui.js';

export function initReading() {
  const el = document.getElementById('view-reading');
  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Reading Mode</h1>
      <p class="view-sub">Paste any text and see your saved words highlighted.</p>
    </div>

    <div class="reading-layout">
      <div class="reading-main">
        <!-- Input area -->
        <div id="reading-input-wrap" class="reading-input-wrap card">
          <textarea id="reading-textarea" placeholder="Paste an article or any text here…" rows="8"></textarea>
          <div class="reading-input-actions">
            <button class="btn btn-primary" id="reading-analyse-btn">Analyse Text</button>
            <button class="btn btn-ghost" id="reading-clear-btn">Clear</button>
          </div>
        </div>

        <!-- Stats bar -->
        <div id="reading-stats" class="reading-stats hidden"></div>

        <!-- Rendered text -->
        <div id="reading-output" class="reading-output card hidden"></div>
      </div>

      <!-- Side panel -->
      <div id="reading-side" class="reading-side hidden">
        <div class="side-panel-header">
          <span id="side-panel-word" class="side-word"></span>
          <button class="btn btn-ghost" id="side-panel-close">✕</button>
        </div>
        <div id="side-panel-body" class="side-panel-body"></div>
      </div>
    </div>
  `;

  document.getElementById('reading-analyse-btn').addEventListener('click', analyseText);
  document.getElementById('reading-clear-btn').addEventListener('click', clearReading);
  document.getElementById('side-panel-close').addEventListener('click', () => {
    document.getElementById('reading-side').classList.add('hidden');
  });

  // Delegated listener bound once — not re-bound per analysis run
  const output = document.getElementById('reading-output');
  output.addEventListener('click', e => {
    const mark = e.target.closest('.hl-word');
    if (mark) openSidePanel(mark.dataset.word);
  });
  output.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const mark = e.target.closest('.hl-word');
      if (mark) { e.preventDefault(); openSidePanel(mark.dataset.word); }
    }
  });
}

export function activateReading() {}

function analyseText() {
  const textarea = document.getElementById('reading-textarea');
  const text     = textarea.value.trim();
  if (!text) return;

  const savedWords = wordStore.getAll();
  const savedSet   = new Map(savedWords.map(w => [w.word.toLowerCase(), w]));

  // Tokenise preserving whitespace & punctuation
  const tokens = text.match(/([a-zA-Z'-]+|[^a-zA-Z'-]+)/g) || [];

  let highlightedCount = 0;
  const totalWords = tokens.filter(t => /^[a-zA-Z]/.test(t)).length;

  const html = tokens.map(token => {
    const clean = token.replace(/[^a-zA-Z]/g, '').toLowerCase();
    if (savedSet.has(clean)) {
      highlightedCount++;
      return `<mark class="hl-word" data-word="${clean}" tabindex="0">${token}</mark>`;
    }
    return escapeHtml(token);
  }).join('');

  // Stats
  const readingTime = Math.max(1, Math.round(totalWords / 200)); // avg 200 wpm
  const statsEl = document.getElementById('reading-stats');
  statsEl.innerHTML = `
    <span>📝 ${totalWords} words</span>
    <span>✨ ${highlightedCount} highlighted</span>
    <span>⏱ ~${readingTime} min read</span>
    <span class="reading-legend"><mark class="hl-word">highlighted</mark> = in your vocabulary</span>
  `;
  statsEl.classList.remove('hidden');

  // Output
  const output = document.getElementById('reading-output');
  output.innerHTML = html;
  output.classList.remove('hidden');

}

async function openSidePanel(word) {
  const side = document.getElementById('reading-side');
  const body = document.getElementById('side-panel-body');
  const wordEl = document.getElementById('side-panel-word');

  wordEl.textContent = word;
  body.innerHTML = `<div class="spinner"></div>`;
  side.classList.remove('hidden');

  const savedEntry = wordStore.getAll().find(w => w.word.toLowerCase() === word.toLowerCase());
  const note       = noteStore.get(word);

  try {
    const entry = await lookupWord(word);
    const def   = entry.meanings?.[0]?.definitions?.[0]?.definition || 'No definition available.';
    const pos   = entry.meanings?.[0]?.partOfSpeech || '';

    body.innerHTML = `
      ${entry.phonetic ? `<div class="phonetic side-phonetic">${esc(entry.phonetic)}</div>` : ''}
      ${pos ? `<div class="pos-tag">${esc(pos)}</div>` : ''}
      ${entry.audio ? `<button class="btn btn-icon" id="side-audio">♪</button>` : ''}
      <p class="side-def">${esc(def)}</p>
      ${note.content ? `
        <div class="side-note-section">
          <div class="section-label">Your Note</div>
          <div class="side-note">${esc(stripHtml(note.content))}</div>
        </div>` : ''}
      ${savedEntry?.mastered ? '<div class="mastered-badge">✓ Mastered</div>' : ''}
    `;

    body.querySelector('#side-audio')?.addEventListener('click', () => {
      new Audio(entry.audio).play().catch(() => {});
    });
  } catch {
    body.innerHTML = `<p class="muted-note">Could not load definition.</p>`;
  }
}

function clearReading() {
  document.getElementById('reading-textarea').value = '';
  document.getElementById('reading-output').classList.add('hidden');
  document.getElementById('reading-output').innerHTML = '';
  document.getElementById('reading-stats').classList.add('hidden');
  document.getElementById('reading-side').classList.add('hidden');
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function stripHtml(html) {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d.textContent || '';
}

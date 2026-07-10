// ─── Vocabulary View (Saved Words, Filters, Notes, Export/Import) ──────────────
import { wordStore, noteStore, achievementStore } from '../store.js';
import { toast, emptyState, showAchievementPopup, esc } from '../ui.js';

let activeFilters = { pos: '', difficulty: '', mastered: '', bookmarked: '', search: '' };
let editingNoteWord = null;

export function initVocabulary() {
  const el = document.getElementById('view-vocabulary');
  el.innerHTML = /* html */`
    <div class="view-header">
      <h1 class="view-title">My Vocabulary</h1>
      <p class="view-sub">Manage, filter, and export your saved words.</p>
    </div>

    <div class="vocab-toolbar card">
      <div class="vocab-search-row">
        <input id="vocab-search" type="search" placeholder="Search words or notes…" />
        <button class="btn btn-ghost" id="vocab-clear-filters">Clear Filters</button>
      </div>
      <div class="vocab-filter-row">
        <select id="vf-pos">
          <option value="">All Parts of Speech</option>
          <option value="noun">Noun</option>
          <option value="verb">Verb</option>
          <option value="adjective">Adjective</option>
          <option value="adverb">Adverb</option>
        </select>
        <select id="vf-difficulty">
          <option value="">Any Difficulty</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <select id="vf-mastered">
          <option value="">All</option>
          <option value="yes">Mastered</option>
          <option value="no">Not Mastered</option>
        </select>
        <select id="vf-bookmarked">
          <option value="">All</option>
          <option value="yes">Bookmarked</option>
        </select>
        <select id="vf-sort">
          <option value="date_desc">Recently Added</option>
          <option value="date_asc">Oldest First</option>
          <option value="alpha_asc">A → Z</option>
          <option value="alpha_desc">Z → A</option>
        </select>
      </div>
    </div>

    <div class="vocab-io-row">
      <button class="btn btn-secondary" id="vocab-export-csv">↓ CSV</button>
      <button class="btn btn-secondary" id="vocab-export-json">↓ JSON</button>
      <label class="btn btn-secondary" for="vocab-import-file">↑ Import</label>
      <input id="vocab-import-file" type="file" accept=".csv,.json" class="sr-only" />
    </div>

    <div id="vocab-count" class="vocab-count"></div>
    <div id="vocab-list" class="vocab-list"></div>

    <!-- Note editor panel -->
    <div id="note-panel" class="note-panel hidden">
      <div class="note-panel-header">
        <span id="note-panel-title">Notes</span>
        <button class="btn btn-ghost" id="note-panel-close">✕</button>
      </div>
      <div class="note-toolbar">
        <button class="btn btn-ghost btn-sm" data-fmt="bold"><b>B</b></button>
        <button class="btn btn-ghost btn-sm" data-fmt="italic"><i>I</i></button>
        <button class="btn btn-ghost btn-sm" data-fmt="ul">• List</button>
      </div>
      <div id="note-editor" contenteditable="true" class="note-editor" spellcheck="true"></div>
      <div class="note-footer">
        <span id="note-char-count" class="muted-note">0 characters</span>
        <span id="note-saved-at" class="muted-note"></span>
        <button class="btn btn-primary btn-sm" id="note-save-btn">Save Note</button>
      </div>
    </div>

    <!-- Import result modal -->
    <div id="import-modal" class="modal hidden">
      <div class="modal-box">
        <h3>Import Summary</h3>
        <div id="import-summary"></div>
        <button class="btn btn-primary" id="import-modal-close">Done</button>
      </div>
    </div>
  `;

  bindFilters();
  bindIO();
  bindNotePanel();

  // Bind list delegation once (not inside renderList to avoid accumulation)
  document.getElementById('vocab-list').addEventListener('click', handleCardAction);
}

export function activateVocabulary() {
  renderList();
}

// ── Filters ───────────────────────────────────────────────────────────────────
function bindFilters() {
  const el = document.getElementById('view-vocabulary');

  el.querySelector('#vocab-search').addEventListener('input', e => {
    activeFilters.search = e.target.value.toLowerCase();
    renderList();
  });
  el.querySelector('#vf-pos').addEventListener('change', e => { activeFilters.pos = e.target.value; renderList(); });
  el.querySelector('#vf-difficulty').addEventListener('change', e => { activeFilters.difficulty = e.target.value; renderList(); });
  el.querySelector('#vf-mastered').addEventListener('change', e => { activeFilters.mastered = e.target.value; renderList(); });
  el.querySelector('#vf-bookmarked').addEventListener('change', e => { activeFilters.bookmarked = e.target.value; renderList(); });
  el.querySelector('#vf-sort').addEventListener('change', renderList);
  el.querySelector('#vocab-clear-filters').addEventListener('click', () => {
    activeFilters = { pos: '', difficulty: '', mastered: '', bookmarked: '', search: '' };
    el.querySelector('#vocab-search').value = '';
    ['#vf-pos','#vf-difficulty','#vf-mastered','#vf-bookmarked','#vf-sort'].forEach(s => { el.querySelector(s).value = ''; });
    el.querySelector('#vf-sort').value = 'date_desc';
    renderList();
  });
}

function applyFilters(words) {
  const sortEl = document.querySelector('#vf-sort');
  const sort = sortEl?.value || 'date_desc';

  let result = words.filter(w => {
    if (activeFilters.pos && w.meanings?.[0]?.partOfSpeech !== activeFilters.pos) return false;
    if (activeFilters.difficulty && w.difficulty !== activeFilters.difficulty) return false;
    if (activeFilters.mastered === 'yes' && !w.mastered) return false;
    if (activeFilters.mastered === 'no'  && w.mastered)  return false;
    if (activeFilters.bookmarked === 'yes' && !w.bookmarked) return false;
    if (activeFilters.search) {
      const note = noteStore.get(w.word).content.toLowerCase();
      if (!w.word.toLowerCase().includes(activeFilters.search) && !note.includes(activeFilters.search)) return false;
    }
    return true;
  });

  result.sort((a, b) => {
    if (sort === 'date_desc') return b.savedAt - a.savedAt;
    if (sort === 'date_asc')  return a.savedAt - b.savedAt;
    if (sort === 'alpha_asc') return a.word.localeCompare(b.word);
    if (sort === 'alpha_desc')return b.word.localeCompare(a.word);
    return 0;
  });
  return result;
}

function renderList() {
  const listEl  = document.getElementById('vocab-list');
  const countEl = document.getElementById('vocab-count');
  if (!listEl) return;

  const all      = wordStore.getAll();
  const filtered = applyFilters(all);

  countEl.textContent = `${filtered.length} word${filtered.length !== 1 ? 's' : ''} ${all.length !== filtered.length ? `(of ${all.length})` : ''}`;

  if (!filtered.length) {
    listEl.innerHTML = emptyState('📭', all.length ? 'No matches' : 'No saved words yet', all.length ? 'Try adjusting your filters.' : 'Search for a word and click ☆ to save it.');
    return;
  }

  listEl.innerHTML = '';
  filtered.forEach(w => {
    const note   = noteStore.get(w.word);
    const pos    = w.meanings?.[0]?.partOfSpeech || '';
    const def    = w.meanings?.[0]?.definitions?.[0]?.definition || '';
    const preview = stripHtml(note.content || '').slice(0, 80);

    const card = document.createElement('div');
    card.className = `vocab-card${w.mastered ? ' mastered' : ''}${w.bookmarked ? ' bookmarked' : ''}`;
    card.innerHTML = `
      <div class="vocab-card-main">
        <div class="vocab-word-row">
          <span class="vocab-word">${esc(w.word)}</span>
          ${pos ? `<span class="pos-tag">${esc(pos)}</span>` : ''}
          ${w.bookmarked ? '<span class="bookmark-icon">★</span>' : ''}
          ${w.mastered   ? '<span class="mastered-badge">✓ Mastered</span>' : ''}
        </div>
        ${def ? `<div class="vocab-def">${esc(def)}</div>` : ''}
        ${preview ? `<div class="vocab-note-preview">${esc(preview)}${note.content.length > 80 ? '…' : ''}</div>` : ''}
      </div>
      <div class="vocab-card-actions">
        <button class="btn btn-ghost btn-sm" data-action="note"     data-word="${esc(w.word)}">📝 Notes</button>
        <button class="btn btn-ghost btn-sm" data-action="master"   data-word="${esc(w.word)}">${w.mastered ? 'Unmaster' : 'Master'}</button>
        <button class="btn btn-ghost btn-sm" data-action="bookmark" data-word="${esc(w.word)}">${w.bookmarked ? '★' : '☆'}</button>
        <button class="btn btn-ghost btn-sm btn-danger" data-action="delete" data-word="${esc(w.word)}">✕</button>
      </div>
    `;
    listEl.append(card);
  });
}

function handleCardAction(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, word } = btn.dataset;

  if (action === 'delete') {
    wordStore.remove(word);
    toast(`"${word}" removed`, 'info');
    renderList();
  }
  if (action === 'master') {
    const now = wordStore.toggleMastered(word);
    toast(now ? `"${word}" marked as mastered` : `"${word}" unmarked`, 'success');
    const unlocked = achievementStore.check();
    if (unlocked.length) showAchievementPopup(unlocked);
    renderList();
  }
  if (action === 'bookmark') {
    wordStore.toggleBookmark(word);
    renderList();
  }
  if (action === 'note') {
    openNotePanel(word);
  }
}

// ── Note Panel ─────────────────────────────────────────────────────────────────
let autosaveTimer = null;

function bindNotePanel() {
  const editor = document.getElementById('note-editor');
  const charEl = document.getElementById('note-char-count');
  const savedAtEl = document.getElementById('note-saved-at');

  document.getElementById('note-panel-close').addEventListener('click', closeNotePanel);
  document.getElementById('note-save-btn').addEventListener('click', () => {
    saveNote();
    toast('Note saved', 'success');
  });

  editor.addEventListener('input', () => {
    charEl.textContent = `${editor.innerText.length} characters`;
    // Debounced autosave — 1.5 s after last keystroke
    clearTimeout(autosaveTimer);
    savedAtEl.textContent = 'Saving…';
    autosaveTimer = setTimeout(() => {
      saveNote(/* silent */ true);
      savedAtEl.textContent = `Autosaved ${new Date().toLocaleTimeString()}`;
    }, 1500);
  });

  document.querySelector('.note-toolbar').addEventListener('click', e => {
    const btn = e.target.closest('[data-fmt]');
    if (!btn) return;
    const fmt = btn.dataset.fmt;
    if (fmt === 'bold')   document.execCommand('bold');
    if (fmt === 'italic') document.execCommand('italic');
    if (fmt === 'ul')     document.execCommand('insertUnorderedList');
    editor.focus();
  });
}

function openNotePanel(word) {
  editingNoteWord = word;
  const note = noteStore.get(word);
  document.getElementById('note-panel-title').textContent = `Notes — ${word}`;
  document.getElementById('note-editor').innerHTML = note.content || '';
  document.getElementById('note-char-count').textContent = `${(note.content || '').length} characters`;
  document.getElementById('note-saved-at').textContent = note.updatedAt
    ? `Saved ${new Date(note.updatedAt).toLocaleString()}`
    : '';
  document.getElementById('note-panel').classList.remove('hidden');
}

function closeNotePanel() {
  document.getElementById('note-panel').classList.add('hidden');
  editingNoteWord = null;
}

function saveNote(silent = false) {
  if (!editingNoteWord) return;
  const content = document.getElementById('note-editor').innerHTML;
  noteStore.save(editingNoteWord, content);
  if (!silent) {
    document.getElementById('note-saved-at').textContent = `Saved ${new Date().toLocaleString()}`;
    renderList();
  }
}

// ── Export / Import ────────────────────────────────────────────────────────────
function bindIO() {
  document.getElementById('vocab-export-csv').addEventListener('click', exportCSV);
  document.getElementById('vocab-export-json').addEventListener('click', exportJSON);
  document.getElementById('vocab-import-file').addEventListener('change', handleImport);
  document.getElementById('import-modal-close').addEventListener('click', () => {
    document.getElementById('import-modal').classList.add('hidden');
  });
}

function exportCSV() {
  const words = wordStore.getAll();
  if (!words.length) { toast('No words to export', 'error'); return; }
  const headers = ['word','phonetic','meaning','notes','tags','date_saved','mastered','difficulty'];
  const rows = words.map(w => {
    const note = noteStore.get(w.word);
    const meaning = w.meanings?.[0]?.definitions?.[0]?.definition || '';
    return [
      w.word, w.phonetic, meaning,
      stripHtml(note.content), (w.tags || []).join('|'),
      new Date(w.savedAt).toISOString(), w.mastered, w.difficulty,
    ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
  });
  download([headers.join(','), ...rows].join('\n'), 'vocabulary.csv', 'text/csv');
  toast('CSV downloaded', 'success');
}

function exportJSON() {
  const words = wordStore.getAll().map(w => ({
    ...w,
    notes: noteStore.get(w.word).content,
    dateSaved: new Date(w.savedAt).toISOString(),
  }));
  if (!words.length) { toast('No words to export', 'error'); return; }
  download(JSON.stringify(words, null, 2), 'vocabulary.json', 'application/json');
  toast('JSON downloaded', 'success');
}

function handleImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      if (file.name.endsWith('.json')) importJSON(ev.target.result);
      else importCSV(ev.target.result);
    } catch (err) {
      toast('Import failed: ' + err.message, 'error');
    }
    e.target.value = '';
  };
  reader.readAsText(file);
}

function importJSON(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error('Expected an array');
  processImport(data.map(d => ({ word: d.word, phonetic: d.phonetic, meanings: d.meanings, difficulty: d.difficulty, tags: d.tags, mastered: d.mastered })), data);
}

function parseCSVLine(line) {
  const cols = [];
  let cur = '', inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
      else { inQuote = !inQuote; }
    } else if (ch === ',' && !inQuote) {
      cols.push(cur); cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

function importCSV(text) {
  const lines = text.trim().split('\n').slice(1); // skip header
  const entries = lines.map(line => {
    const cols = parseCSVLine(line);
    return { word: cols[0], phonetic: cols[1], meanings: [{ partOfSpeech: '', definitions: [{ definition: cols[2] || '' }] }], difficulty: cols[7] || 'intermediate', mastered: cols[6] === 'true' };
  });
  processImport(entries, []);
}

function processImport(entries, rawData) {
  let imported = 0, skipped = 0, duplicates = 0, errors = 0;
  entries.forEach((entry, i) => {
    if (!entry.word) { errors++; return; }
    if (wordStore.has(entry.word)) { duplicates++; return; }
    const ok = wordStore.save(entry);
    if (ok) {
      imported++;
      const note = rawData[i]?.notes;
      if (note) noteStore.save(entry.word, note);
    } else { skipped++; }
  });
  const summary = document.getElementById('import-summary');
  summary.innerHTML = `
    <div class="import-row success">✓ Imported: <strong>${imported}</strong></div>
    <div class="import-row warn">⤼ Duplicates: <strong>${duplicates}</strong></div>
    <div class="import-row warn">⊘ Skipped: <strong>${skipped}</strong></div>
    <div class="import-row ${errors ? 'error' : ''}">✕ Errors: <strong>${errors}</strong></div>
  `;
  document.getElementById('import-modal').classList.remove('hidden');
  renderList();
  const unlocked = achievementStore.check();
  if (unlocked.length) showAchievementPopup(unlocked);
}

function download(content, filename, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
}

function stripHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || '';
}

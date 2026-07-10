// ─── Dictionary API wrapper ────────────────────────────────────────────────────
import { cacheStore } from './store.js';

const API_ROOT = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

export async function lookupWord(word) {
  const key = word.trim().toLowerCase();
  if (!key) throw new Error('Empty word');

  const cached = cacheStore.get(key);
  if (cached) return cached;

  const res = await fetch(`${API_ROOT}${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error('Word not found');

  const entries = await res.json();
  const entry = normalise(entries[0]);
  cacheStore.set(key, entry);
  return entry;
}

function normalise(raw) {
  return {
    word:      raw.word,
    phonetic:  raw.phonetic || raw.phonetics?.find(p => p.text)?.text || '',
    audio:     raw.phonetics?.find(p => p.audio)?.audio || '',
    meanings:  (raw.meanings || []).map(m => ({
      partOfSpeech: m.partOfSpeech,
      definitions:  (m.definitions || []).slice(0, 5).map(d => ({
        definition: d.definition,
        example:    d.example || '',
        synonyms:   d.synonyms || [],
      })),
      synonyms:     m.synonyms || [],
    })),
    sourceUrls: raw.sourceUrls || [],
  };
}

export function collectSynonyms(entry) {
  const set = new Set();
  for (const m of entry.meanings || []) {
    for (const s of m.synonyms || []) set.add(s);
    for (const d of m.definitions || []) {
      for (const s of d.synonyms || []) set.add(s);
    }
  }
  return [...set].slice(0, 18);
}

export function firstExample(entry) {
  for (const m of entry.meanings || []) {
    for (const d of m.definitions || []) {
      if (d.example) return d.example;
    }
  }
  return '';
}

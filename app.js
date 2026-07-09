const API_ROOT = "https://api.dictionaryapi.dev/api/v2/entries/en/";

const fallbackEntry = {
  word: "serene",
  phonetic: "/səˈriːn/",
  phonetics: [{ text: "/səˈriːn/", audio: "" }],
  meanings: [
    {
      partOfSpeech: "adjective",
      definitions: [
        {
          definition: "Calm, peaceful, and untroubled.",
          synonyms: ["peaceful", "tranquil", "placid", "composed"],
        },
        {
          definition: "Clear and free of storms or disturbance.",
          synonyms: ["clear", "still", "cloudless"],
        },
      ],
    },
  ],
};

const form = document.querySelector("#searchForm");
const input = document.querySelector("#wordInput");
const statusEl = document.querySelector("#status");
const sourceLabel = document.querySelector("#sourceLabel");
const wordTitle = document.querySelector("#wordTitle");
const phoneticsEl = document.querySelector("#phonetics");
const meaningsEl = document.querySelector("#meanings");
const synonymsEl = document.querySelector("#synonyms");
const audioButton = document.querySelector("#audioButton");
const quickWords = document.querySelector(".quick-words");

let currentAudioUrl = "";

function setStatus(message) {
  statusEl.textContent = message;
}

function firstAudio(phonetics = []) {
  return phonetics.find((item) => item.audio)?.audio || "";
}

function firstPhonetic(entry) {
  return entry.phonetic || entry.phonetics?.find((item) => item.text)?.text || "Phonetic spelling unavailable";
}

function collectSynonyms(entry) {
  const synonyms = new Set();

  for (const meaning of entry.meanings || []) {
    for (const synonym of meaning.synonyms || []) {
      synonyms.add(synonym);
    }

    for (const definition of meaning.definitions || []) {
      for (const synonym of definition.synonyms || []) {
        synonyms.add(synonym);
      }
    }
  }

  return [...synonyms].slice(0, 18);
}

function renderEntry(entry, label = "Dictionary entry") {
  const synonyms = collectSynonyms(entry);
  currentAudioUrl = firstAudio(entry.phonetics);

  sourceLabel.textContent = label;
  wordTitle.textContent = entry.word;
  phoneticsEl.textContent = firstPhonetic(entry);
  audioButton.disabled = !currentAudioUrl;

  meaningsEl.innerHTML = "";
  synonymsEl.innerHTML = "";

  for (const meaning of (entry.meanings || []).slice(0, 4)) {
    const block = document.createElement("div");
    block.className = "meaning";

    const part = document.createElement("div");
    part.className = "part";
    part.textContent = meaning.partOfSpeech || "meaning";

    const list = document.createElement("ul");
    list.className = "definition-list";

    for (const item of (meaning.definitions || []).slice(0, 3)) {
      const definition = document.createElement("li");
      definition.textContent = item.definition;
      list.append(definition);
    }

    block.append(part, list);
    meaningsEl.append(block);
  }

  if (!meaningsEl.children.length) {
    meaningsEl.innerHTML = '<p class="empty-note">No definitions found for this entry.</p>';
  }

  if (synonyms.length) {
    for (const synonym of synonyms) {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.textContent = synonym;
      chip.addEventListener("click", () => searchWord(synonym));
      synonymsEl.append(chip);
    }
  } else {
    synonymsEl.innerHTML = '<p class="empty-note">No synonyms surfaced for this word yet.</p>';
  }
}

async function searchWord(rawWord) {
  const word = rawWord.trim().toLowerCase();
  if (!word) return;

  input.value = word;
  setStatus(`Looking up "${word}"...`);

  try {
    const response = await fetch(`${API_ROOT}${encodeURIComponent(word)}`);
    if (!response.ok) {
      throw new Error("Word not found");
    }

    const entries = await response.json();
    renderEntry(entries[0]);
    setStatus("Found a fresh entry.");
  } catch (error) {
    if (word === fallbackEntry.word) {
      renderEntry(fallbackEntry, "Sample entry");
      setStatus("Showing the built-in sample entry.");
      return;
    }

    sourceLabel.textContent = "No entry found";
    wordTitle.textContent = word;
    phoneticsEl.textContent = "Try another spelling or a simpler root word.";
    currentAudioUrl = "";
    audioButton.disabled = true;
    meaningsEl.innerHTML = '<p class="empty-note">The dictionary service did not return a definition for this search.</p>';
    synonymsEl.innerHTML = '<p class="empty-note">Synonyms will appear here when a matching entry includes them.</p>';
    setStatus("No match found.");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchWord(input.value);
});

quickWords.addEventListener("click", (event) => {
  const button = event.target.closest("[data-word]");
  if (button) searchWord(button.dataset.word);
});

audioButton.addEventListener("click", () => {
  if (!currentAudioUrl) return;
  new Audio(currentAudioUrl).play();
});

renderEntry(fallbackEntry, "Sample entry");

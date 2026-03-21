'use strict';

// ─────────────────────────────────────────
// STATE
// ─────────────────────────────────────────
let currentWords  = [];   // Array of {surface, base, type, article, prompt}
let currentTab    = 'text';
let selectedFile  = null;
let isProcessing  = false;
const imageCache      = {};   // key: word.base → value: array of 6 generated URLs (session only)
const wordPreloadUrls = {};   // key: word.base → value: preloaded slot-0 URL built at tile-render time

// ─────────────────────────────────────────
// THEME TOGGLE (dark ↔ light)
// ─────────────────────────────────────────
(function () {
  var saved = localStorage.getItem('vf-theme');
  if (saved === 'dark') applyTheme('dark');
})();

function applyTheme(mode) {
  if (mode === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.getElementById('theme-icon').textContent  = '☀️';
    document.getElementById('theme-label').textContent = 'Mode clair';
  } else {
    document.documentElement.removeAttribute('data-theme');
    document.getElementById('theme-icon').textContent  = '🌙';
    document.getElementById('theme-label').textContent = 'Mode sombre';
  }
}

function toggleTheme() {
  var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  var next = isDark ? 'light' : 'dark';
  localStorage.setItem('vf-theme', next);
  applyTheme(next);
}

// ─────────────────────────────────────────
// VOICE — Web Speech API (fr-FR, picks best available French voice)
// Priority: Google français (Chrome neural) > fr-FR exact match > any fr-* voice
// ─────────────────────────────────────────
let _frVoice = null;

function loadBestFrenchVoice() {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;
  _frVoice =
    voices.find(function (v) { return /google/i.test(v.name) && v.lang.startsWith('fr'); }) ||
    voices.find(function (v) { return v.lang === 'fr-FR'; }) ||
    voices.find(function (v) { return v.lang.startsWith('fr'); }) ||
    null;
}

if ('speechSynthesis' in window) {
  speechSynthesis.addEventListener('voiceschanged', loadBestFrenchVoice);
  loadBestFrenchVoice();
}

function speakFrench(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  u.rate = 0.85;
  if (_frVoice) u.voice = _frVoice;
  window.speechSynthesis.speak(u);
}

function wordSpeakText(word) {
  if (word.type === 'noun')
    return (word.article ? word.article + ' ' + word.base : word.base);
  if (word.type === 'verb')
    return word.surface + (word.base && word.base !== word.surface ? '\u2026 ' + word.base : '');
  return word.base;
}

// ─────────────────────────────────────────
// CLAUDE API — SYSTEM PROMPT
// Returns {surface, base, type, article} per word.
// ─────────────────────────────────────────
const SYSTEM_PROMPT =
`You are a French vocabulary extractor. Your entire response must be a single JSON array and nothing else — no prose, no markdown, no code fences, no comments before or after. The first character of your response must be '[' and the last must be ']'.

Each item must have exactly these five fields:
- "surface": the word exactly as it appears in the source text
- "base": the canonical form (infinitive for verbs; masculine singular for adjectives; singular for nouns)
- "type": exactly one of "noun", "verb", or "adjective"
- "article": for nouns only — the singular definite article: "le", "la", or "l'". Never "les" — the base is always singular. Empty string for verbs and adjectives.
- "prompt": one image generation prompt in English describing a clear, classroom-safe visual scene for this word. Rules:
  * Always end with: "photorealistic, no text, no watermark"
  * Safe for school — no violence, no adult content, no disturbing imagery
  * Be specific and visual — describe a concrete scene, not an abstract concept
  * Verbs: show a person actively doing the action (e.g. "manger" → "person happily eating a meal at a french dining table, warm lighting, photorealistic, no text, no watermark")
  * Occupation nouns: person at work in their setting (e.g. "boulanger" → "french baker pulling fresh baguettes from stone oven, warm bakery, photorealistic, no text, no watermark")
  * Abstract/time nouns: use a scene (e.g. "matin" → "sunrise over a quiet french village, golden morning light, photorealistic, no text, no watermark")
  * Concrete nouns: show the object clearly (e.g. "chien" → "friendly golden retriever sitting in sunny park, photorealistic, no text, no watermark")
  * People nouns: neutral, classroom-appropriate context (e.g. "fille" → "young girl reading a book at a school desk, bright classroom, photorealistic, no text, no watermark")

Rules:
- Skip all function words: articles, pronouns, prepositions, conjunctions, numbers.
- Skip auxiliary verbs and ALL their conjugated forms: être (est, sont, était, été, sera…), avoir (a, ont, avait, eu, aura…), aller (va, vont, allait, allé…), faire (fait, font, faisait, fait…).
- Skip modal and support verbs and ALL their conjugated forms: pouvoir, vouloir, devoir, savoir, mettre, prendre.
- Skip subject pronouns: je, tu, il, elle, on, nous, vous, ils, elles.
- Skip proper nouns (names of people, cities, months, days of the week).
- Deduplicate: if the same base form appears multiple times, include it once using the surface form from its first occurrence.
- Maximum 40 words total. Pick the most interesting and varied content words.
- For verbs: surface = conjugated form as written in the text; base = infinitive.
- For nouns: surface = form as written; base = singular; include the correct definite article.
- For adjectives: surface = form as written; base = masculine singular.`;

// ─────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────
function switchTab(tab) {
  currentTab = tab;
  document.getElementById('panel-text').classList.toggle('hidden', tab !== 'text');
  document.getElementById('panel-file').classList.toggle('hidden', tab !== 'file');
  document.getElementById('tab-btn-text').classList.toggle('active', tab === 'text');
  document.getElementById('tab-btn-file').classList.toggle('active', tab === 'file');
  clearError();
}

// ─────────────────────────────────────────
// FILE SELECTION (input + drag-and-drop)
// ─────────────────────────────────────────
document.getElementById('file-input').addEventListener('change', function () {
  if (this.files.length > 0) {
    selectedFile = this.files[0];
    document.getElementById('file-selected').textContent = '\u{1F4CE} ' + selectedFile.name;
  }
});

(function initDragDrop() {
  const zone = document.getElementById('drop-zone');
  zone.addEventListener('dragover', function (e) {
    e.preventDefault();
    zone.classList.add('drag-over');
  });
  zone.addEventListener('dragleave', function () {
    zone.classList.remove('drag-over');
  });
  zone.addEventListener('drop', function (e) {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      selectedFile = e.dataTransfer.files[0];
      document.getElementById('file-selected').textContent =
        '\u{1F4CE} ' + selectedFile.name;
    }
  });
})();

// ─────────────────────────────────────────
// PROGRESS & STATUS
// ─────────────────────────────────────────
function showProgress(msg, pct) {
  document.getElementById('progress-wrap').classList.add('visible');
  document.getElementById('progress-status').textContent = msg;
  if (pct !== undefined) {
    document.getElementById('progress-fill').style.width = pct + '%';
  }
}

function updateOcrProgress(pct) {
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-status').textContent =
    'OCR en cours\u2026 ' + pct + '%';
}

function hideProgress() {
  document.getElementById('progress-wrap').classList.remove('visible');
  document.getElementById('progress-fill').style.width = '0%';
  document.getElementById('progress-status').textContent = '';
}

// ─────────────────────────────────────────
// ERROR DISPLAY
// ─────────────────────────────────────────
function showError(msg) {
  const el = document.getElementById('error-msg');
  el.textContent = msg;
  el.classList.add('visible');
}

function clearError() {
  const el = document.getElementById('error-msg');
  el.textContent = '';
  el.classList.remove('visible');
}

// ─────────────────────────────────────────
// FILE READERS (promise wrappers)
// ─────────────────────────────────────────
function readAsDataURL(file) {
  return new Promise(function (resolve, reject) {
    const r = new FileReader();
    r.onload  = function (e) { resolve(e.target.result); };
    r.onerror = function ()  { reject(new Error('Impossible de lire le fichier.')); };
    r.readAsDataURL(file);
  });
}

function readAsArrayBuffer(file) {
  return new Promise(function (resolve, reject) {
    const r = new FileReader();
    r.onload  = function (e) { resolve(e.target.result); };
    r.onerror = function ()  { reject(new Error('Impossible de lire le fichier.')); };
    r.readAsArrayBuffer(file);
  });
}

function readAsText(file) {
  return new Promise(function (resolve, reject) {
    const r = new FileReader();
    r.onload  = function (e) { resolve(e.target.result); };
    r.onerror = function ()  { reject(new Error('Impossible de lire le fichier.')); };
    r.readAsText(file, 'UTF-8');
  });
}

// ─────────────────────────────────────────
// OCR — Tesseract.js  (language MUST be 'fra')
// ─────────────────────────────────────────
async function runOCR(file) {
  showProgress('Chargement du module OCR français\u2026', 0);
  const dataUrl = await readAsDataURL(file);

  const result = await Tesseract.recognize(dataUrl, 'fra', {
    logger: function (m) {
      if (m.status === 'recognizing text') {
        updateOcrProgress(Math.round(m.progress * 100));
      } else if (
        m.status === 'loading tesseract core' ||
        m.status === 'initializing tesseract' ||
        m.status === 'loading language traineddata' ||
        m.status === 'initializing api'
      ) {
        showProgress('Chargement du module OCR français\u2026', 0);
      }
    }
  });

  const text = result.data.text.replace(/\0/g, '').trim();
  if (!text) throw new Error('NO_TEXT_DETECTED');
  return text;
}

// ─────────────────────────────────────────
// PDF — PDF.js
// ─────────────────────────────────────────
async function parsePDF(file) {
  showProgress('Lecture du PDF\u2026', 40);
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const ab  = await readAsArrayBuffer(file);
  const pdf = await pdfjsLib.getDocument({ data: ab }).promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map(function (it) { return it.str; }).join(' '));
    showProgress('Lecture du PDF\u2026', Math.round((i / pdf.numPages) * 80));
  }

  const text = pages.join('\n').replace(/\0/g, '').replace(/ {2,}/g, ' ').trim();
  if (!text) throw new Error('NO_TEXT_DETECTED');
  return text;
}

// ─────────────────────────────────────────
// DOCX — mammoth.js
// ─────────────────────────────────────────
async function parseDocx(file) {
  showProgress('Lecture du document Word\u2026', 40);
  const ab     = await readAsArrayBuffer(file);
  const result = await mammoth.extractRawText({ arrayBuffer: ab });
  const text   = result.value.replace(/\0/g, '').replace(/ {2,}/g, ' ').trim();
  if (!text) throw new Error('NO_TEXT_DETECTED');
  return text;
}

// ─────────────────────────────────────────
// FILE ROUTER
// ─────────────────────────────────────────
async function parseFile(file) {
  const name = file.name.toLowerCase();
  const mime = file.type;

  const isImage = mime.startsWith('image/') ||
    name.endsWith('.jpg') || name.endsWith('.jpeg') ||
    name.endsWith('.png') || name.endsWith('.webp');

  const isPDF  = mime === 'application/pdf' || name.endsWith('.pdf');

  const isDocx = mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    name.endsWith('.docx');

  const isTxt  = mime === 'text/plain' || name.endsWith('.txt');

  if (isImage) return await runOCR(file);
  if (isPDF)   return await parsePDF(file);
  if (isDocx)  return await parseDocx(file);
  if (isTxt)   return await readAsText(file);

  throw new Error('UNSUPPORTED_FILE_TYPE');
}

// ─────────────────────────────────────────
// JSON EXTRACTION HELPER
// Walks the string bracket-by-bracket to find the first complete [...] array.
// Safer than a greedy regex when Claude adds explanation text around the JSON.
// ─────────────────────────────────────────
function extractFirstJsonArray(text) {
  const start = text.indexOf('[');
  if (start === -1) return null;
  let depth    = 0;
  let inString = false;
  let escape   = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (escape)              { escape = false; continue; }
    if (c === '\\' && inString) { escape = true;  continue; }
    if (c === '"')           { inString = !inString; continue; }
    if (!inString) {
      if      (c === '[') depth++;
      else if (c === ']') { depth--; if (depth === 0) return text.slice(start, i + 1); }
    }
  }
  return null; // unmatched bracket — malformed response
}

// ─────────────────────────────────────────
// CLAUDE API — WORD EXTRACTION
// ─────────────────────────────────────────
async function extractFrenchWords(text, apiKey) {
  if (!apiKey || !apiKey.trim()) throw new Error('API_KEY_MISSING');

  const truncated = text.substring(0, 3000);
  const userMsg   = 'Extract French vocabulary from this text:\n\n' + truncated;

  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: {
      'Content-Type':      'application/json',
      'x-api-key':         apiKey.trim(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model:      'claude-haiku-4-5-20251001',  // Haiku: ~3x faster for mechanical extraction
      max_tokens: 3500,
      system:     SYSTEM_PROMPT,
      messages:   [
        { role: 'user',      content: userMsg },
        { role: 'assistant', content: '['     }  // prefill forces JSON array start
      ]
    })
  });

  if (!response.ok) {
    let errData = {};
    try { errData = await response.json(); } catch (_) { /* ignore */ }
    if (response.status === 401) throw new Error('API_KEY_INVALID');
    throw new Error(errData.error && errData.error.message
      ? errData.error.message : 'API_CALL_FAILED');
  }

  const data = await response.json();

  // Guard: if Claude hit the token limit the JSON will be truncated — fail fast.
  if (data.stop_reason === 'max_tokens') throw new Error('RESPONSE_TRUNCATED');

  // The API returns only the COMPLETION after our '[' prefill.
  // Reconstruct the full array by prepending '['.
  const completion = data.content[0].text.trim();
  const raw        = completion.startsWith('[') ? completion : '[' + completion;

  // Strip any stray markdown fences (defensive)
  const clean = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(clean);
  } catch (_) {
    // Fallback: bracket-depth extraction of the first complete JSON array.
    // This handles cases where Claude prefixes/suffixes explanation text.
    const extracted = extractFirstJsonArray(clean);
    if (extracted !== null) {
      try { parsed = JSON.parse(extracted); }
      catch (_) { throw new Error('PARSE_FAILED'); }
    } else {
      throw new Error('PARSE_FAILED');
    }
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('NO_WORDS_FOUND');
  }
  return parsed;
}

// ─────────────────────────────────────────
// TILE FACTORY  (createElement only — never innerHTML with user data)
// ─────────────────────────────────────────
function createWordTile(word) {
  const btn = document.createElement('button');
  btn.className    = 'word-tile ' + word.type;
  btn.dataset.type = word.type;
  btn.dataset.word = word.base;

  // Main display text
  const main = document.createElement('span');
  main.className = 'tile-main';
  if (word.type === 'noun') {
    main.textContent = (word.article ? word.article + '\u00A0' : '') + word.base;
  } else if (word.type === 'verb') {
    main.textContent = word.surface;
  } else {
    // adjective
    main.textContent = word.base;
  }
  btn.appendChild(main);

  // Verb subtitle: show infinitive only when different from surface
  if (word.type === 'verb' && word.base && word.base !== word.surface) {
    const sub = document.createElement('span');
    sub.className   = 'tile-sub';
    sub.textContent = '\u2192 ' + word.base;
    btn.appendChild(sub);
  }

  // Type label
  const lbl = document.createElement('span');
  lbl.className   = 'tile-label';
  lbl.textContent = word.type === 'noun' ? 'nom'
                  : word.type === 'verb' ? 'verbe'
                  : 'adjectif';
  btn.appendChild(lbl);

  // Speaker button (visible on hover)
  const speakBtn = document.createElement('button');
  speakBtn.className = 'tile-speak';
  speakBtn.textContent = '\uD83D\uDD0A';
  speakBtn.setAttribute('aria-label', 'Prononcer');
  speakBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    speakFrench(wordSpeakText(word));
  });
  btn.appendChild(speakBtn);

  btn.addEventListener('click', function () { openImageModal(word); });
  return btn;
}

// ─────────────────────────────────────────
// RENDER TILE GRID
// ─────────────────────────────────────────
function renderTiles(words) {
  const grid = document.getElementById('tile-grid');
  // Clear safely
  while (grid.firstChild) grid.removeChild(grid.firstChild);

  words.forEach(function (w) { grid.appendChild(createWordTile(w)); });

  document.getElementById('filter-bar').classList.add('visible');
  document.getElementById('storyboard-toggle-row').classList.add('visible');
  applyFilter('tous');

  // Silently preload slot 0 for every word so the modal opens instantly on first click.
  words.forEach(function (w) {
    if (imageCache[w.base]) return;
    const url = buildImageUrls([w.prompt || w.base])[0];
    wordPreloadUrls[w.base] = url;
    (new Image()).src = url;
  });
}

// ─────────────────────────────────────────
// FILTER BAR
// ─────────────────────────────────────────
function applyFilter(type) {
  const tiles = document.querySelectorAll('.word-tile');
  tiles.forEach(function (tile) {
    const show = (type === 'tous') || (tile.dataset.type === type);
    tile.classList.toggle('hidden', !show);
  });

  // Update active states
  document.getElementById('filter-tous').className =
    'filter-btn' + (type === 'tous'      ? ' f-active-tous'      : '');
  document.getElementById('filter-noms').className =
    'filter-btn' + (type === 'noun'      ? ' f-active-noun'      : '');
  document.getElementById('filter-verbes').className =
    'filter-btn' + (type === 'verb'      ? ' f-active-verb'      : '');
  document.getElementById('filter-adjectifs').className =
    'filter-btn' + (type === 'adjective' ? ' f-active-adjective' : '');

  // Empty state
  const visible = Array.from(tiles).filter(function (t) {
    return !t.classList.contains('hidden');
  });
  document.getElementById('empty-state').classList.toggle(
    'visible', visible.length === 0 && tiles.length > 0
  );
}

// ─────────────────────────────────────────
// STORYBOARD MODE
// ─────────────────────────────────────────
function toggleStoryboard() {
  const on      = document.getElementById('storyboard-toggle').checked;
  const section = document.getElementById('storyboard-section');
  if (on) {
    section.classList.add('visible');
    renderStoryboard(currentWords);
  } else {
    section.classList.remove('visible');
  }
}

function renderStoryboard(words) {
  const grid  = document.getElementById('storyboard-grid');
  while (grid.firstChild) grid.removeChild(grid.firstChild);

  const nouns = words.filter(function (w) { return w.type === 'noun'; });

  nouns.forEach(function (noun) {
    const card  = document.createElement('div');
    card.className = 'storyboard-card';

    const img = document.createElement('img');
    const enc = encodeURIComponent(noun.base);
    const phCard = 'https://placehold.co/400x300/EDE8DF/999?text=' + enc;
    img.src     = phCard;  // placeholder until async load below
    img.alt     = noun.base;
    img.loading = 'lazy';
    img.onerror = function () { img.src = phCard; };
    // Use cached URLs if the modal was already opened for this word; otherwise
    // generate from the single extracted prompt. Cache is populated on modal open.
    const cachedUrls = imageCache[noun.base];
    img.src = cachedUrls
      ? cachedUrls[0]
      : buildImageUrls([noun.prompt || noun.base])[0];

    const lbl = document.createElement('div');
    lbl.className   = 'storyboard-card-label';
    lbl.textContent = (noun.article ? noun.article + '\u00A0' : '') + noun.base;

    card.appendChild(img);
    card.appendChild(lbl);
    card.addEventListener('click', function () { openImageModal(noun); });
    grid.appendChild(card);
  });
}

// ─────────────────────────────────────────
// IMAGE GENERATION — Pollinations.ai
// Free, no API key needed for basic use.
// Endpoint: gen.pollinations.ai/image/{prompt}
// safe=true — throws an error on unsafe content (confirmed in API docs).
// model=flux — required for quality generation.
// Each prompt is a distinct scene from Claude; each URL also gets a unique
// random seed so re-running the same prompt still yields some variation.
// ─────────────────────────────────────────
function buildImageUrls(prompts) {
  const key = (typeof CONFIG !== 'undefined' && CONFIG.POLLINATIONS_KEY) ? CONFIG.POLLINATIONS_KEY : '';
  return prompts.map(function (prompt) {
    const enc  = encodeURIComponent(prompt);
    const seed = Math.floor(Math.random() * 1000000);
    return 'https://gen.pollinations.ai/image/' + enc +
           '?width=300&height=300&model=flux&safe=true' +
           (key ? '&key=' + key : '') +
           '&seed=' + seed;
  });
}

// ─────────────────────────────────────────
// VARIANT PROMPT FETCH — Phase 2 of two-phase image loading.
// Called after the modal opens. Fetches 5 additional prompts for a single
// word so each modal slot shows a genuinely different scene.
// Returns an array of 5 prompt strings, or null on failure (fallback to seeds).
// ─────────────────────────────────────────
const VARIANT_SYSTEM =
`You generate diverse image prompts for a single vocabulary word to help language learners visualise its meaning through varied real-world contexts.

Return a JSON array of exactly 5 image generation prompts in English. Nothing else — no prose, no markdown, no code fences. First character must be '[', last must be ']'.

Rules:
- Imagine the 5 images were taken by photographers in 5 different countries on 5 different occasions. Each must feel like a completely independent photo from a different part of the world.
- FORBIDDEN: repeating the same setting or environment type across prompts. If one prompt shows a forest, NO other prompt can show a forest. Vary geography, lighting, and context.
- Required variation: mix indoor and outdoor, mix close-up and wide shot, mix person present and object alone, and use at least 3 different countries or cultures across the 5.
- The goal is always to convey the word's meaning — but through a radically different situation each time.
- Every prompt must end with: "photorealistic, no text, no watermark"
- Safe for school — no violence, no adult content, no disturbing imagery.`;

async function fetchVariantPrompts(word, apiKey) {
  if (!apiKey || !apiKey.trim()) return null;

  const userMsg = 'French vocabulary word: "' + word.base + '" (' + word.type + '). ' +
    'Generate 5 image prompts showing this concept in 5 completely different real-world ' +
    'settings across different countries and cultures.';

  let response;
  try {
    response = await fetch('/api/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         apiKey.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001',
        max_tokens: 600,
        system:     VARIANT_SYSTEM,
        messages:   [
          { role: 'user', content: userMsg }
        ]
      })
    });
  } catch (_) { return null; }

  if (!response.ok) return null;

  const data = await response.json();
  if (data.stop_reason === 'max_tokens') return null;

  const completion = data.content[0].text.trim();
  // Strip any markdown fences Claude might add
  const clean = completion.replace(/```json\s*/gi, '').replace(/```/g, '').trim();

  let parsed;
  try { parsed = JSON.parse(clean); } catch (_) { return null; }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  // Pad to 5 with the base prompt if Claude returned fewer; trim if more.
  while (parsed.length < 5) parsed.push(word.prompt || word.base);
  return parsed.slice(0, 5);
}

// ─────────────────────────────────────────
// IMAGE MODAL
// Two-phase loading:
//   Phase 1 — slot 0 loads immediately from word.prompt (fast, no extra API call).
//   Phase 2 — fetchVariantPrompts() runs concurrently; slots 1-5 fill in when ready.
// On second open: imageCache[word.base] has all 6 URLs — skips both phases.
// ─────────────────────────────────────────
let _modalLoadId = 0;

async function openImageModal(word) {
  const myLoadId = ++_modalLoadId;

  const overlay   = document.getElementById('modal-overlay');
  const wordEl    = document.getElementById('modal-word');
  const badgeEl   = document.getElementById('modal-badge');
  const imagesEl  = document.getElementById('modal-images');

  // Header text
  if (word.type === 'noun') {
    wordEl.textContent = (word.article ? word.article + '\u00A0' : '') + word.base;
  } else if (word.type === 'verb') {
    wordEl.textContent = word.surface +
      (word.base && word.base !== word.surface ? ' (\u2192\u00A0' + word.base + ')' : '');
  } else {
    wordEl.textContent = word.base;
  }

  badgeEl.className   = 'modal-badge ' + word.type;
  badgeEl.textContent = word.type === 'noun' ? 'nom'
                      : word.type === 'verb' ? 'verbe'
                      : 'adjectif';

  // Clear previous images
  while (imagesEl.firstChild) imagesEl.removeChild(imagesEl.firstChild);

  const enc = encodeURIComponent(word.base);
  const placeholder = 'https://placehold.co/400x400/EDE8DF/999?text=' + enc;

  // Build 6 slots with placeholders immediately so the modal opens fast
  const slots = [];
  for (let i = 0; i < 6; i++) {
    const a = document.createElement('a');
    a.className = 'modal-img-link';
    a.href      = '#';
    a.target    = '_blank';
    a.rel       = 'noopener noreferrer';

    const img = document.createElement('img');
    img.src       = placeholder;
    img.alt       = word.base;
    img.className = 'img-loading';

    a.appendChild(img);
    imagesEl.appendChild(a);
    slots.push({ a, img });
  }

  overlay.classList.add('open');
  document.addEventListener('keydown', handleEscape);

  // Auto-play pronunciation + wire replay button
  speakFrench(wordSpeakText(word));
  document.getElementById('modal-speak').onclick = function () {
    speakFrench(wordSpeakText(word));
  };

  // Helper: wire up a slot with a real URL. On first failure, retries once
  // with a new random seed before falling back to the placeholder.
  function loadSlot(slot, url) {
    slot.a.href = url;
    slot.img.onload = function () { this.classList.remove('img-loading'); };
    slot.img.onerror = function () {
      if (!slot._retried) {
        slot._retried = true;
        // Swap in a fresh seed — different enough to get a new Pollinations result.
        const retryUrl = url.replace(/&seed=\d+/, '&seed=' + Math.floor(Math.random() * 1000000));
        slot.a.href   = retryUrl;
        slot.img.src  = retryUrl;
      } else {
        this.classList.remove('img-loading');
        this.src    = placeholder;
        slot.a.href = placeholder;
      }
    };
    slot.img.src = url;
  }

  // If already cached, fill all 6 slots instantly and done.
  if (imageCache[word.base]) {
    imageCache[word.base].forEach(function (url, i) {
      if (i < slots.length) loadSlot(slots[i], url);
    });
    return;
  }

  // Phase 1 — slot 0: use the preloaded URL if available (already in browser cache),
  // otherwise build a new one.
  const firstUrl = wordPreloadUrls[word.base] || buildImageUrls([word.prompt || word.base])[0];
  loadSlot(slots[0], firstUrl);

  // Optimistic fill — slots 1-5 start loading immediately with seed variants of the
  // first prompt so the modal isn't blank while the Haiku call runs.
  const optimisticUrls = buildImageUrls(Array(5).fill(word.prompt || word.base));
  optimisticUrls.forEach(function (url, i) {
    if (i + 1 < slots.length) loadSlot(slots[i + 1], url);
  });

  // Phase 2 — fetch 5 diverse prompts from Haiku; replace slots 1-5 when ready.
  const apiKey = (typeof CONFIG !== 'undefined' && CONFIG.ANTHROPIC_KEY) ? CONFIG.ANTHROPIC_KEY : '';
  const variantPrompts = await fetchVariantPrompts(word, apiKey);

  // Guard: if the modal was closed and reopened for a different word, bail out.
  if (myLoadId !== _modalLoadId) return;

  if (variantPrompts) {
    const variantUrls = buildImageUrls(variantPrompts);
    imageCache[word.base] = [firstUrl].concat(variantUrls);
    variantUrls.forEach(function (url, i) {
      if (i + 1 < slots.length) loadSlot(slots[i + 1], url);
    });
  } else {
    // Phase 2 failed — keep optimistic images, cache them.
    imageCache[word.base] = [firstUrl].concat(optimisticUrls);
  }
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.removeEventListener('keydown', handleEscape);
}

function handleEscape(e) {
  if (e.key === 'Escape') closeModal();
}

function handleOverlayClick(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

// ─────────────────────────────────────────
// CONTEXT MENU (right-click on tile)
// ─────────────────────────────────────────
let _ctxWord = null;

document.addEventListener('contextmenu', function (e) {
  const tile = e.target.closest('.word-tile');
  if (!tile) return;
  e.preventDefault();
  _ctxWord = currentWords.find(function (w) {
    return w.base === tile.dataset.word && w.type === tile.dataset.type;
  }) || null;
  if (!_ctxWord) return;
  const menu = document.getElementById('tile-context-menu');
  menu.style.display = 'block';
  // Keep menu on screen
  const mw = 195, mh = 90;
  menu.style.left = Math.min(e.clientX, window.innerWidth  - mw - 8) + 'px';
  menu.style.top  = Math.min(e.clientY, window.innerHeight - mh - 8) + 'px';
});

document.addEventListener('click', function () {
  document.getElementById('tile-context-menu').style.display = 'none';
});

document.getElementById('ctx-voir-images').addEventListener('click', function () {
  if (_ctxWord) openImageModal(_ctxWord);
});

document.getElementById('ctx-mode-discussion').addEventListener('click', function () {
  if (_ctxWord) openFocusMode(_ctxWord);
});

// ─────────────────────────────────────────
// FOCUS / DISCUSSION MODE
// ─────────────────────────────────────────
function openFocusMode(word) {
  const overlay  = document.getElementById('focus-overlay');
  const wordEl   = document.getElementById('focus-word');
  const imgEl    = document.getElementById('focus-img');
  const badgeEl  = document.getElementById('focus-badge');

  // Word text
  if (word.type === 'noun') {
    wordEl.textContent = (word.article ? word.article + '\u00A0' : '') + word.base;
  } else if (word.type === 'verb') {
    wordEl.textContent = word.surface +
      (word.base && word.base !== word.surface ? ' \u2192 ' + word.base : '');
  } else {
    wordEl.textContent = word.base;
  }

  badgeEl.className   = 'focus-badge ' + word.type;
  badgeEl.textContent = word.type === 'noun' ? 'nom'
                      : word.type === 'verb' ? 'verbe'
                      : 'adjectif';

  // Image — one slot, placeholder first then real image
  const enc         = encodeURIComponent(word.base);
  const placeholder = 'https://placehold.co/600x600/EDE8DF/999?text=' + enc;
  imgEl.src     = placeholder;
  imgEl.alt     = word.base;
  imgEl.onerror = function () { this.src = placeholder; };
  const urls = buildImageUrls([word.prompt || word.base]);
  // Small delay so overlay paints before heavy image request starts
  setTimeout(function () { imgEl.src = urls[0]; }, 50);

  // Wire speaker button
  document.getElementById('focus-speak-btn').onclick = function () {
    speakFrench(wordSpeakText(word));
  };
  document.getElementById('focus-close').onclick = closeFocusMode;

  overlay.classList.add('open');
  document.addEventListener('keydown', handleFocusEscape);

  // Auto-play pronunciation
  speakFrench(wordSpeakText(word));
}

function closeFocusMode() {
  document.getElementById('focus-overlay').classList.remove('open');
  document.removeEventListener('keydown', handleFocusEscape);
  window.speechSynthesis.cancel();
}

function handleFocusEscape(e) {
  if (e.key === 'Escape') closeFocusMode();
}

// ─────────────────────────────────────────
// MAIN ORCHESTRATOR
// ─────────────────────────────────────────
async function handleAnalyser() {
  if (isProcessing) return;
  clearError();

  // Guard: API key from config.js
  const apiKey = (typeof CONFIG !== 'undefined' && CONFIG.ANTHROPIC_KEY) ? CONFIG.ANTHROPIC_KEY : '';
  if (!apiKey || !apiKey.trim() || apiKey === 'PASTE_HERE') {
    showError('Clé API Anthropic manquante. Veuillez remplir config.js.');
    return;
  }

  // Reset UI
  document.getElementById('filter-bar').classList.remove('visible');
  document.getElementById('storyboard-toggle-row').classList.remove('visible');
  document.getElementById('storyboard-section').classList.remove('visible');
  document.getElementById('storyboard-toggle').checked = false;
  document.getElementById('ocr-preview').style.display = 'none';
  document.getElementById('empty-state').classList.remove('visible');
  const grid = document.getElementById('tile-grid');
  while (grid.firstChild) grid.removeChild(grid.firstChild);
  currentWords = [];

  isProcessing = true;
  document.getElementById('btn-analyser').disabled = true;
  let success = false;

  try {
    let text = '';

    // ── Get text ──────────────────────────────
    if (currentTab === 'text') {
      text = document.getElementById('text-input').value.trim();
      if (!text) {
        showError('Veuillez entrer du texte avant de cliquer sur Analyser.');
        return;
      }

    } else {
      // File tab
      if (!selectedFile) {
        showError('Veuillez choisir un fichier.');
        return;
      }

      try {
        text = await parseFile(selectedFile);
      } catch (parseErr) {
        if (parseErr.message === 'NO_TEXT_DETECTED') {
          showError('Aucun texte d\u00E9tect\u00E9. Essayez une image plus nette.');
        } else if (parseErr.message === 'UNSUPPORTED_FILE_TYPE') {
          showError('Format de fichier non support\u00E9. Utilisez JPG, PNG, WEBP, PDF, DOCX ou TXT.');
        } else {
          showError('Erreur lors de la lecture du fichier. R\u00E9essayez.');
        }
        return;
      }

      // Show extracted-text preview (label varies by file type)
      const ocrTextEl = document.getElementById('ocr-text');
      ocrTextEl.textContent = text;
      const fname = selectedFile.name.toLowerCase();
      const isPDF  = fname.endsWith('.pdf');
      const isDocx = fname.endsWith('.docx');
      const previewLabel = isPDF  ? 'Texte extrait (PDF)'
                         : isDocx ? 'Texte extrait (Word)'
                         : 'Texte extrait (OCR)';
      document.querySelector('#ocr-preview summary').textContent = previewLabel;
      document.getElementById('ocr-preview').style.display = 'block';
    }

    // Clean text
    text = text.replace(/\0/g, '').replace(/ {2,}/g, ' ').trim();

    // ── Call Claude API ───────────────────────
    showProgress('Extraction des mots\u2026', 95);

    let words;
    try {
      words = await extractFrenchWords(text, apiKey);
    } catch (apiErr) {
      if (apiErr instanceof TypeError) {
        showError('Erreur r\u00E9seau. V\u00E9rifiez votre connexion internet et r\u00E9essayez.');
      } else if (apiErr.message === 'API_KEY_MISSING' ||
                 apiErr.message === 'API_KEY_INVALID') {
        showError('Cl\u00E9 API invalide. V\u00E9rifiez votre cl\u00E9 Anthropic et r\u00E9essayez.');
      } else if (apiErr.message === 'NO_WORDS_FOUND') {
        showError('Aucun mot trouv\u00E9 dans ce texte.');
      } else if (apiErr.message === 'RESPONSE_TRUNCATED') {
        showError('Texte trop long. R\u00E9essayez avec un texte plus court.');
      } else if (apiErr.message === 'PARSE_FAILED') {
        showError('R\u00E9ponse API inattendue. R\u00E9essayez.');
      } else {
        showError('Erreur API. V\u00E9rifiez votre cl\u00E9 et r\u00E9essayez.');
      }
      return;
    }

    if (!words || words.length === 0) {
      showError('Aucun mot trouv\u00E9 dans ce texte.');
      return;
    }

    currentWords = words;
    showProgress('Termin\u00E9 \u2713 \u2014 ' + words.length + ' mots trouv\u00E9s', 100);
    renderTiles(words);
    success = true;

  } finally {
    isProcessing = false;
    document.getElementById('btn-analyser').disabled = false;
    // On success: keep the completion message for 2.5s then clear.
    // On error: hide progress immediately so the error message is unobstructed.
    if (success) {
      setTimeout(hideProgress, 2500);
    } else {
      hideProgress();
    }
  }
}

# VisualFrançais — Feature Spec

> **Note:** This is the original spec written before the build. Some sections are outdated
> (image source, key handling, architecture, scope). For the current implementation state,
> read `CLAUDE.md`. For the decision history, read `DEVLOG.md`.



## Purpose & Context

A French classroom vocabulary tool built for MIFI (Montréal Immigration and
French Integration). The professor uploads or pastes French text. The tool
extracts content words and displays them as clickable image tiles. Students
watch on the projected screen.

### Who Uses It
- **Operator:** The professor only. One user, one screen.
- **Audience:** A2–B1 level adult immigrants learning French. Many speak
  Farsi, Arabic, Spanish, or Haitian Creole. Visual image support is
  especially important — they may lack mental images for French words.
- **Platform:** Windows only. Chrome or Edge on the school projector computer
  and the professor's personal Windows laptop.

### Usage Pattern
- Classes are 3 hours long. The tool is used 5–15 times per session.
- Each use cycle: file upload or paste → ~30 seconds → tiles appear.
- The professor operates it while talking, often one-handed.
- **UI must be operable with one hand.** Large click targets. No tiny
  buttons. No modal dialogs that block the lesson. No terminal. No config.

---

## Delivery Phases

### Phase A — Browser App (current)
Single `index.html` file. No install. Runs in Chrome/Edge on Windows.
File upload or text paste as input. This is the file that gets built.

### Phase B — Desktop App (future)
Python desktop app packaged as a `.exe` (PyInstaller).
- Global hotkey triggers an instant screenshot mid-lesson — no window switching.
- pystray for system tray icon, pyautogui for screenshot capture.
- pytesseract for local OCR (no browser dependency).
- The hotkey is the vision; Phase A upload is the safety net.
- Do not build Phase B until Phase A is complete and validated.

---

## Phase A — Detailed Specification

### Core User Flow
1. Professor opens `index.html` in Chrome/Edge (no install, just open the file).
2. Enters Anthropic API key once in the key field at top.
3. Uploads a file OR pastes text into the text area.
4. Clicks "Analyser".
5. Word tiles appear, color-coded by part of speech.
6. Professor clicks any tile → image modal opens with 6 photos.
7. Optional: toggle "Mode histoire" to see one image per noun in story order.

---

### File Input Types

| Type | Handling | Library |
|---|---|---|
| Scanned image (JPG, PNG, WEBP) | OCR → text | Tesseract.js, `language: 'fra'` |
| Typed/digital PDF | Extract text layer | PDF.js |
| Word document (.docx) | Extract text | mammoth.js |
| Plain text paste | Direct — no processing | None |

All four input types are P0. File detection by MIME type and extension.

---

### OCR Behavior (Scanned Images)

**Language pack:** Always `'fra'` — never `'fr'`, never `'french'`. The French
pack handles accented characters: é, è, ê, ç, à, û, î, œ, etc.

**First-use download:** Tesseract.js downloads the French language pack (~4 MB)
on first OCR run. This takes 5–10 seconds on first use, then the browser caches
it permanently. Show status: "Chargement du module OCR français..." during
download.

**Scan quality:** Must handle both clean textbook scans and rough photocopied
worksheets. Expected accuracy floor: ~80% on rough scans. The professor
corrects verbally; the tool does not need to be perfect.

**OCR preview panel:** After OCR runs, show the raw extracted text in a
collapsible panel below the upload area (collapsed by default, labeled
"Texte extrait (OCR)"). This is informational only — not an editing interface.
It lets the professor understand why a garbled tile appeared. No edit step
before tile display.

**Garbled words:** If OCR misreads "maison" as "maisoh", a tile for "maisoh"
may appear. The image will return garbage or a placeholder. Professor says
"ignore that one" and moves on. Zero friction; class continues.

**Privacy:** Only the extracted text is sent to Claude API. The image itself
never leaves the browser. This is intentional and worth preserving.

---

### Word Extraction — Claude API Call

**Model:** `claude-sonnet-4-20250514`

**What to extract:** Nouns, verbs, and adjectives that are pedagogically
useful for A1–B2 learners. Claude handles the filtering as part of its prompt.

**What to exclude (instruct Claude to skip):**
- Auxiliary verbs and their conjugations: être, avoir, aller, faire
- High-frequency modal/support verbs: pouvoir, vouloir, devoir, savoir,
  mettre, prendre
- Subject pronouns: je, tu, il, elle, on, nous, vous, ils, elles
- Articles and determiners: le, la, les, un, une, des, du, de, d'
- Common prepositions: en, à, de, dans, sur, sous, avec, pour, par, sans

**Return format (JSON):**
```json
[
  {
    "surface": "allons",
    "base": "aller",
    "type": "verb"
  },
  {
    "surface": "maison",
    "base": "maison",
    "article": "la",
    "type": "noun"
  },
  {
    "surface": "grand",
    "base": "grand",
    "type": "adjective"
  }
]
```

- `surface`: the word exactly as it appears in the source text
- `base`: infinitive for verbs; singular masculine for adjectives; singular for nouns
- `article`: definite article for nouns only (le / la / les / l')
- `type`: "noun" | "verb" | "adjective"

**Limits:**
- Max 40 words per session.
- Deduplicate: same base form appearing multiple times = one tile.
- If the text is empty after OCR, do not call the API.

---

### Word Tile Display

**Layout:** Responsive grid. Large tiles — minimum 120×120px touch target.

**Per tile — Nouns:**
```
┌─────────────────────┐  ← green border
│  la maison          │  ← article + base form, large text
│  nom                │  ← small muted type label
└─────────────────────┘
```

**Per tile — Verbs (show BOTH surface form and infinitive):**
```
┌─────────────────────┐  ← red border
│  allons             │  ← surface form as it appears in text, large text
│  → aller            │  ← infinitive in muted subtitle text
│  verbe              │  ← small muted type label
└─────────────────────┘
```

**Per tile — Adjectives:**
```
┌─────────────────────┐  ← gold border
│  grand              │  ← base form (masculine singular), large text
│  adjectif           │  ← small muted type label
└─────────────────────┘
```

**Color coding:**
- Noun: green border (`#4CAF50`)
- Verb: red border (`#E53935`)
- Adjective: gold border (`#F9A825`)

**Filter bar:** Tabs/buttons above the grid: "Tous | Noms | Verbes | Adjectifs"
Active filter highlights. Clicking a filter immediately shows/hides tiles.

**XSS safety:** Build tiles with `document.createElement`, never `innerHTML`.

---

### Image Modal

**Trigger:** Click any word tile.

**Content:** 6 images in a 2×3 or 3×2 grid.

**Image source:** Unsplash source URLs — no API key required.
```
https://source.unsplash.com/400x400/?{base_form}
```
Use the base form of the word (not surface form) as the search term.
To get variation across the 6 slots, append a cache-busting parameter or
use different seeds/sizes.

**Fallback:** If an image fails to load (404, network error, or timeout),
show a placeholder:
```
https://placehold.co/400x400/EDE8DF/999?text={base_form}
```

**Interactions:**
- Click an image → open full size in new tab.
- Close modal: X button, click outside the modal, or press Escape.

---

### Storyboard Mode

**Toggle:** Checkbox labeled "Mode histoire" (P1 — professor uses it every class).

**Behavior:** Shows nouns only, in the order they first appear in the source
text. One image card per noun with the word + article label below.

**Card layout:**
```
┌───────────────┐
│  [image]      │
│  la maison    │
└───────────────┘
```

Clicking a card opens the full image modal for that word (same as tile click).

**Ordering:** Narrative order from the source text, not alphabetical.

---

### API Key Handling

- Input field at the top of the UI, labeled "Clé API Anthropic".
- Stored in a JS variable only. Never persisted to `localStorage`, `sessionStorage`,
  or cookies. Clears when the page is closed.
- If key is missing when "Analyser" is clicked: show error
  "Veuillez entrer votre clé API Anthropic." Do not proceed.
- Never log the key to the console. Never include it in any error messages.

---

### Progress & Status Messages

Display a single status line + progress bar during processing.

| State | Message |
|---|---|
| Tesseract pack downloading | "Chargement du module OCR français..." |
| OCR running | "OCR en cours... {percent}%" |
| Calling Claude API | "Extraction des mots..." |
| Complete | "Terminé ✓ — {n} mots trouvés" |

- Disable the "Analyser" button while processing.
- Progress bar fills from 0→100% during OCR (Tesseract emits progress events).
- API call phase shows indeterminate spinner or holds at 100%.

---

### Error States

| Condition | Message (shown in UI, French) |
|---|---|
| No text after OCR | "Aucun texte détecté. Essayez une image plus nette." |
| API key missing | "Veuillez entrer votre clé API Anthropic." |
| Claude API call fails | "Erreur API. Vérifiez votre clé et réessayez." |
| No words extracted | "Aucun mot trouvé dans ce texte." |
| Image fails to load | Show placeholder with word text |

All errors are displayed inline in the UI — never as browser `alert()` dialogs.

---

### Connectivity Requirements

Always online. WiFi at MIFI is reliable. Hard dependencies on internet:
- Claude API (word extraction)
- Unsplash (images)
- Tesseract.js CDN (first load; then cached by browser)
- PDF.js CDN
- mammoth.js CDN

No offline mode needed or planned.

---

## Technical Constraints

- Single `index.html` file — no build step, no bundler, no npm, no React.
- All libraries loaded from CDN inside the HTML file.
- Vanilla HTML/CSS/JS only.
- Must work in Chrome and Edge on Windows. No other browsers targeted.
- No server needed — file can be opened directly from the filesystem
  (`file://` protocol) or served via `python -m http.server 8080`.

---

## Out of Scope for Phase A

- Audio pronunciation
- Word definitions or translations
- Hover tooltips
- User accounts or saved history
- Multi-device sync
- Mobile / tablet optimization
- Offline mode
- Phase B desktop app features (hotkey, screenshot, .exe packaging)

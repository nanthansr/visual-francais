# VisualFrançais — Project Constitution

## What This Is
A French classroom vocabulary tool for MIFI (Montréal). The professor uploads
or pastes French text (scanned PDFs, Word docs, plain text). The tool extracts
content words, displays them as clickable image tiles, and shows photos when
clicked. Students watch on the projector screen.

## Current Phase
Phase A — Browser-only web app (single HTML file, no install, no server needed).
Phase B (future) — Python desktop app with global hotkey + .exe packaging.

## Stack
- Vanilla HTML/CSS/JS — single `index.html`, no build step, no frameworks
- Tesseract.js (CDN) — OCR for scanned images (`language: 'fra'`)
- PDF.js (CDN) — text extraction from typed/digital PDFs
- mammoth.js (CDN) — text extraction from Word .docx files
- Claude API (`claude-sonnet-4-20250514`) — French POS extraction + lemmatization
- Pollinations.ai — AI image generation, free, no API key, no CORS issues

## Key Files
- `index.html` — the entire Phase A application
- `config.js` — API keys (gitignored, NEVER commit, NEVER log)
- `config.example.js` — committed template showing structure with empty keys
- `SPEC.md` — full feature specification (read this first)
- `CLAUDE.md` — this file
- `.claude/agents/` — sub-agent definitions

## Commands
```
python3 server.py             # serves files + proxies /api/messages → Anthropic
open http://localhost:8080   # view in browser
```

## Platform
Windows only. Chrome or Edge. The professor is not technical — no terminal,
no config files, no API docs. The API key field is the only technical step.
UI must be operable with one hand (large targets, no tiny buttons, no blocking dialogs).

## Hard Rules
- NEVER use npm, webpack, React, or any build tool in Phase A
- NEVER commit or log API keys — they live in config.js (gitignored) only
- NEVER persist API keys to localStorage, sessionStorage, or cookies
- API keys are loaded via `<script src="config.js">` as `CONFIG.ANTHROPIC_KEY` and `CONFIG.POLLINATIONS_KEY`
- There is NO key input field in the UI — keys come from config.js exclusively
- ALWAYS test OCR with French text containing accents: é, è, ê, ç, à, û, î, œ
- App is split into index.html + css/app.css + js/app.js + server.py — keep it that way
- Images are generated via Pollinations.ai — zero API keys, zero stock photo issues
- Build tiles with createElement — NEVER innerHTML (XSS safety)
- All error messages must be in French and shown inline (never alert())
- When in doubt about a feature, read SPEC.md before asking
- Update DEVLOG.md **proactively mid-session** after each significant pivot — don't wait for session end. Inform the user with one line ("Updated DEVLOG") when you do.
- DEVLOG format (most recent date first):
  - **Pivots** — lead section, one bullet per "Tried X → broke because Y → switched to Z" moment. This is what gets posted to LinkedIn.
  - **Why** — decision rationale, one or two sentences per decision. The record of *why* not *what*.
  - **Also built** — quick bullet list of shipped items.
  - **Thing I learned** — one interesting tool or concept.
- Write in Nandy's casual voice. No jargon. Be honest about what broke. Never write "we" — always "I".

## What Claude Gets Wrong on This Project

**Tesseract language pack:** Always `'fra'` — never `'fr'`, never `'french'`.

**Images are generated, not fetched:** The Claude API response includes a `"prompt"` field
— a tailored English image generation prompt for each word.
`getGeneratedImageUrls(word.prompt || word.base, count)` builds Pollinations.ai URLs.
Correct URL format (verified from API docs):
`https://gen.pollinations.ai/image/{encodedPrompt}?width=400&height=400&model=flux&safe=true&seed={n}`
- Domain: `gen.pollinations.ai` (NOT the old `image.pollinations.ai`)
- Path: `/image/` (NOT `/prompt/`)
- `safe=true` — content safety filter, required for classroom use
- `model=flux` — supports per-seed variation
- `nologo` — no longer a valid parameter
Each of the 6 modal slots uses a different random seed for variation.
Never revert to Wikimedia Commons or Openverse — both returned inappropriate content in testing.

**Verb tile display — show BOTH forms:**
- Large text: surface form as it appears in the text (e.g., "allons")
- Small muted subtitle: infinitive prefixed with arrow (e.g., "→ aller")
- Small muted label: "verbe"
Do NOT show only the base form. Do NOT show only the surface form.
Claude API handles lemmatization — the JSON response includes both `surface`
and `base` fields. Use both.

**Noun tile display:**
- Large text: article + base form (e.g., "la maison")
- Small muted label: "nom"

**Adjective tile display:**
- Large text: base form / masculine singular (e.g., "grand")
- Small muted label: "adjectif"

**Word filtering:** Claude API prompt must exclude auxiliary verbs (être,
avoir, aller, faire), modals (pouvoir, vouloir, devoir, savoir, mettre,
prendre), subject pronouns, articles, and common prepositions. These are
function words — not worth showing tiles for. Max 40 words per session.

**OCR first-use latency:** Tesseract downloads the French pack (~4 MB) on
first OCR run. Show "Chargement du module OCR français..." during this.
After first use, the browser caches it permanently.

**Storyboard mode is P1 (not P2):** The professor uses it every class for
story-reading exercises. Nouns only, in narrative order from the source text.

**Privacy:** Only the extracted text is sent to Claude API. The image never
leaves the browser. Preserve this property.

## Claude API JSON Contract
The API call returns an array of objects:
```json
[
  { "surface": "allons", "base": "aller",   "type": "verb",      "article": "",   "prompt": "person happily walking along a sunny french street, photorealistic, no text, no watermark" },
  { "surface": "maison", "base": "maison",  "type": "noun",      "article": "la", "prompt": "charming french cottage with flower window boxes, sunny day, photorealistic, no text, no watermark" },
  { "surface": "grand",  "base": "grand",   "type": "adjective", "article": "",   "prompt": "tall impressive cathedral towering over a small french town, photorealistic, no text, no watermark" }
]
```
`surface` = word as it appears in text. `base` = lemma (always singular for nouns).
`article` = **singular** definite article only: "le", "la", "l'" — never "les".
`type` = "noun" | "verb" | "adjective".
`prompt` = English image generation prompt passed to `getGeneratedImageUrls()`. Always ends
with "photorealistic, no text, no watermark". Always classroom-safe.

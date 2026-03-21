# VisualFrançais — Dev Diary

Most recent first. Each entry has **Pivots** up top — the "Tried X, broke because Y, switched to Z" moments — so they're easy to pull for a LinkedIn post. **Why** section captures the reasoning so future-me remembers the decision. **Also built** is a quick list of what shipped.

---

## 2026-03-21

**Pivots**
- Tried full-border colored tiles → looked like every generic flashcard app ever built → switched to thick left-border accent only (5px). One line of CSS, completely different feel.
- Context menu for "Mode discussion" needed to stay on screen when professor right-clicks near edge → added a simple `Math.min(e.clientX, window.innerWidth - mw)` clamp so it never clips off.

**Why**
- Voice added via Web Speech API — zero dependencies, zero API key, built into Chrome. Classmate said audio would help; research confirms visual+verbal+audio is the strongest memory encoding combo. Slow rate (0.85) is intentional so the class can follow along.
- Full-screen focus/discussion overlay came directly from professor feedback: teachers who like visuals prefer to *discuss* the word with students, not just browse images. The 6-image modal is for the professor. The focus overlay is for the class — one big word, one image, dark background, Escape to dismiss.
- Modal auto-plays pronunciation on open. Tile shows a 🔊 button on hover (hidden at rest so the tile stays clean). Right-click context menu keeps left-click behavior unchanged (opens image modal as before).

**Also built**
- `speakFrench(text)` + `wordSpeakText(word)` utility functions
- Tile speaker button (absolute positioned, appears on hover)
- Modal speaker button + auto-play on open
- Right-click context menu on tiles: "Voir images" / "Mode discussion"
- Full-screen discussion overlay with image, word, badge, speaker button, Escape to close
- Tile label changed to pill/badge style (rounded, semi-transparent white background)

**Thing I learned**
- `window.speechSynthesis.cancel()` before every new utterance is necessary — otherwise Chrome queues them and the professor gets a word read 3 times if they click fast.

---

## 2026-03-05

**Pivots**
- Tried **Wikimedia Commons** → classroom projector showed a naked woman and a child with smallpox when searching "enfants" → switched to Openverse
- Tried **Openverse** (mature=false) → "baker" returned Baker Hotel photos, "pomme" returned Apple computers — stock search keywords don't work for French vocab → switched to Pollinations.ai
- Tried **Pollinations.ai** with old URL (`image.pollinations.ai/prompt/`) → domain was dead, all images fell back to placeholder immediately → fixed to `gen.pollinations.ai/image/`
- Tried **Pollinations.ai without auth** → got 401 "Authentication required" → signed up for free key, wired into config.js

**Why**
- AI generation beats stock photo search for a classroom tool. Stock archives are either unfiltered (Wikimedia) or keyword-ambiguous (Openverse). Claude writes the exact image prompt per word — "person baking bread in a french bakery" instead of searching "baker" — so no surname collisions, no random buildings, no surprise results.
- Keys moved out of the UI entirely into a gitignored `config.js`. No input field in the app, no keys in git history.
- Removed "les" from Claude's allowed article values. Base form is always singular, so the article must be le/la/l' — "les enfant" was broken French.

**Also built**
- BACKLOG.md — prioritized bug and feature tracker
- config.js pattern — gitignored file for both API keys, loaded via `<script src="config.js">`
- DEVLOG.md — this file

**Thing I learned**
- Pollinations.ai returns an image directly at a URL — just set `img.src` to the URL and the image loads. No JSON, no parsing needed. Each seed gives a different variation of the same prompt, so 6 tiles = 6 different images.

---

## 2026-03-04

**Pivots**
- Tried **Tesseract with `'fr'`** → silently downloaded the wrong language model, OCR failed quietly → fixed to `'fra'` (exact code Tesseract expects)
- Tried **parsing Claude's JSON response directly** → response came wrapped in markdown code fences (```json ... ```) and broke the parser → stripped fences before parsing
- Tried **Unsplash free URL trick** (`source.unsplash.com`) → URL pattern was dead, images 404'd → switched to Wikimedia Commons

**Why**
- Everything in one self-contained HTML file so the professor can double-click it — no install, no terminal, no config, nothing.
- Python server (`server.py`) for CORS — browsers block direct calls to the Anthropic API endpoint, so the local proxy handles it.
- Playwright tests (4 total, 2 skip automatically without an API key) — gives a regression net without requiring secrets in CI.

**Also built**
- Full Phase A app in one session — file upload, OCR, word extraction, tile grid, image modal.

**Thing I learned**
- Playwright's `setInputFiles()` lets you upload a file to a hidden `<input type="file">` in tests — something browsers normally block for security. Works perfectly for simulating OCR without clicking.

---

## 2026-03-03

**Pivots**
- No pivots — first session was planning and prototyping. Nothing broke dramatically.

**Why**
- Core idea: professor uploads French text → app extracts vocabulary words → shows clickable image tiles. Designed for a projector so students see the word and a picture simultaneously.
- Claude returns structured JSON directly instead of free text. Key trick: be very explicit in the prompt — "first character must be `[` and last must be `]`".
- Skip function words (prepositions, pronouns, auxiliaries, modals) — not worth tiles. Claude handles all the filtering in the system prompt.

**Also built**
- First working prototype — Claude word extraction, basic tile display, image modal.

---

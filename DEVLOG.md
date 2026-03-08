# VisualFrançais — Dev Diary

Most recent first. Each entry has **Pivots** up top — the "Tried X, broke because Y, switched to Z" moments — so they're easy to pull for a LinkedIn post. **Why** section captures the reasoning so future-me remembers the decision. **Also built** is a quick list of what shipped.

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

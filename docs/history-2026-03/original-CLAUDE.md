# VisualFrançais — Project Constitution

## What This Is
A French classroom vocabulary tool. The professor uploads or pastes French text
(including scanned PDFs and Word docs). The tool extracts nouns, verbs, and
adjectives, displays them as clickable image tiles, and shows photos when clicked.
Built for a MIFI French classroom in Montréal.

## Current Phase
Phase A — Browser-only web app (single HTML file, no install, no server needed).

## Stack
- Vanilla HTML/CSS/JS — single `index.html`, no build step, no frameworks
- Tesseract.js (CDN) — OCR for scanned images (use language: 'fra')
- PDF.js (CDN) — text extraction from typed/digital PDFs
- mammoth.js (CDN) — text extraction from Word .docx files
- Claude API (claude-sonnet-4-20250514) — French POS word extraction
- Unsplash source URLs — images, no API key needed

## Key Files
- `index.html` — the entire Phase A application
- `SPEC.md` — full feature specification
- `CLAUDE.md` — this file
- `.env` — API keys (NEVER read, NEVER commit, NEVER log)
- `.claude/agents/` — sub-agent definitions

## Commands
```
python -m http.server 8080   # serve locally for testing
open http://localhost:8080   # view in browser
```

## Hard Rules
- NEVER use npm, webpack, React, or any build tool in Phase A
- NEVER commit or log the API key — it lives in the UI input field only
- ALWAYS test OCR with French text containing accents: é, è, ê, ç, à, û, î
- ALWAYS keep index.html as one self-contained file
- Image fetching must work with zero API keys (Unsplash source URLs only)
- When in doubt about a feature, read SPEC.md before asking

## What Claude Gets Wrong on This Project
- Tesseract.js French: language pack is 'fra' not 'fr' or 'french'
- Unsplash source URL format: `https://source.unsplash.com/400x400/?{word}` (no API key)
- Word tiles must show the BASE FORM of the word (infinitive for verbs, singular for nouns)
- Do not use innerHTML for word tiles — use createElement for XSS safety

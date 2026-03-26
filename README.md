# VisualFrançais

A French classroom vocabulary tool. Paste or upload any French text — PDF, Word doc, image scan, or plain text — and it extracts the content words, shows them as clickable tiles, and displays AI-generated images when you click one.

Built for language classrooms. Teachers use it on a projector; students see pictures that match the vocabulary.

**[Live demo →](https://visual-francais.vercel.app)**

---

## What it does

- Accepts French text, PDFs, Word docs, scanned images (OCR), and plain text files
- Extracts nouns, verbs, and adjectives using Gemini AI — filters out filler words automatically
- Shows color-coded word tiles (green = noun, red = verb, gold = adjective)
- Click any tile to see 6 AI-generated images for that word
- Story mode: nouns only, in narrative order, one image per word — good for reading exercises
- Voice playback for every word (French pronunciation via Web Speech API)
- Works offline once loaded; only the word extraction step needs internet

---

## Run locally

You need a free Gemini API key: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

```bash
git clone https://github.com/nanthansr/visual-francais.git
cd visual-francais
export GEMINI_API_KEY=your_key_here
python3 server.py
# Open http://localhost:8080
```

No npm install, no build step. Python 3 stdlib only.

---

## Deploy to Vercel

1. Fork this repo
2. Connect it to [vercel.com](https://vercel.com)
3. Add `GEMINI_API_KEY` as an environment variable in the Vercel dashboard
4. Deploy — it's live

---

## Project structure

```
├── index.html          ← HTML shell
├── css/app.css         ← All styles (light + dark theme)
├── js/app.js           ← All app logic
├── server.py           ← Local dev server + Gemini API proxy
├── api/messages.js     ← Vercel serverless function (production proxy)
├── vercel.json         ← Vercel config
├── config.example.js   ← Key template for local dev
└── tests/test-app.js   ← Playwright end-to-end tests
```

---

## Stack

- Vanilla HTML/CSS/JS — no framework, no build step
- [Tesseract.js](https://tesseract.projectnaptha.com/) — OCR for scanned images (French language pack)
- [PDF.js](https://mozilla.github.io/pdf.js/) — text extraction from PDFs
- [mammoth.js](https://github.com/mwilliamson/mammoth.js) — Word document parsing
- [Gemini 2.0 Flash](https://ai.google.dev/) — French POS extraction and lemmatization (free tier)
- [Pollinations.ai](https://pollinations.ai/) — AI image generation (free, no API key)
- Python 3 stdlib — local dev server

---

## Roadmap

- **Phase A** (current): Browser web app — open in Chrome/Edge
- **Phase B** (planned): Windows desktop overlay — global hotkey scans screen text, no copy-paste needed

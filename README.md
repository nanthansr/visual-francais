# VisualFrançais

French classroom vocabulary tool — drop any file or paste text, click words to see images.

## Quick Start

```bash
cd visual-francais
python3 server.py
# Then open: http://localhost:8080
```

`server.py` serves static files and proxies `/api/messages` to the Anthropic API (handles CORS).

## Project Structure

```
visual-francais/
├── index.html              ← HTML shell
├── css/app.css             ← All styles (light + dark theme)
├── js/app.js               ← All app logic
├── server.py               ← Local server + Anthropic API proxy
├── config.js               ← API keys (gitignored, never commit)
├── config.example.js       ← Key template to share/commit
├── tests/test-app.js       ← Playwright end-to-end tests
├── playwright.config.js
├── CLAUDE.md               ← Claude Code reads this every session
├── SPEC.md                 ← Original feature specification (historical)
├── DEVLOG.md               ← Session diary — pivots and decisions
├── BACKLOG.md              ← Bug and feature tracker
└── .claude/
    └── agents/
        ├── file-parser.md
        ├── french-word-extractor.md
        ├── ui-builder.md
        ├── qa-tester.md
        └── french-content-tester.md
```

## API Keys

Keys live in `config.js` (gitignored). Copy `config.example.js` to `config.js` and fill in:

```js
const CONFIG = {
  ANTHROPIC_KEY: "sk-ant-...",
  POLLINATIONS_KEY: "sk_..."
};
```

There is no key input field in the UI — keys come from `config.js` only.

## How the Agents Work

You don't call agents manually. Claude Code reads their descriptions and
delegates automatically. Here's what each one does:

| Agent | Auto-triggered when... |
|---|---|
| `file-parser` | You work on upload/OCR/PDF/docx features |
| `french-word-extractor` | You work on the Claude API call or word extraction |
| `ui-builder` | You work on tiles, modal, storyboard, or styling |
| `qa-tester` | A feature is marked done — runs the checklist |
| `french-content-tester` | You need French text to test with |

## Phase Roadmap

- **Phase A** (current): Browser web app — `python3 server.py`, open in Chrome/Edge
- **Phase B** (next): Windows taskbar app — for professor's personal laptop

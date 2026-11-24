# VisualFrançais

French classroom vocabulary tool — drop any file or paste text, click words to see images.

## Quick Start

```bash
# No install needed. Just serve the file:
python -m http.server 8080
# Then open: http://localhost:8080
```

## Project Structure

```
visual-francais/
├── index.html              ← The entire Phase A app (build this first)
├── CLAUDE.md               ← Claude Code reads this every session
├── SPEC.md                 ← Full feature specification
├── .env                    ← API keys (never commit)
├── .gitignore
└── .claude/
    └── agents/
        ├── file-parser.md          ← Handles OCR, PDF, Word, plain text
        ├── french-word-extractor.md← Claude API call + prompt engineering
        ├── ui-builder.md           ← Word tiles, modal, storyboard UI
        ├── qa-tester.md            ← Verifies features after build
        └── french-content-tester.md← Generates French test samples
```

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

## Starting a Claude Code Session

```bash
cd visual-francais
claude
```

First time: paste the Session 1 prompt from the PRD document.
After spec is written: /clear, then paste the Session 2 build prompt.

## Phase Roadmap

- **Phase A** (now): Browser web app — works on any computer, zero install
- **Phase B** (next): Windows taskbar app — for professor's personal laptop

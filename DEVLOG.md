# VisualFrançais — Dev Diary

---

## 2026-03-05

**What I worked on:**
Spent most of the session fighting the image source. Also cleaned up a grammar bug and moved the API keys out of the UI.

**What broke or confused me:**
Wikimedia Commons was showing a naked woman and a child with smallpox on the classroom projector — completely unacceptable. Switched to Openverse which was safer but "baker" returned photos of Baker Hotel and random buildings, not actual bakers. Tried Pollinations.ai for AI-generated images but used the wrong URL format (the old domain was dead), and then found out the new API requires a key. Wasted time debugging before reading the actual docs.

**What I figured out or decided:**
Stock photo sites all have some version of this problem — either inappropriate archives (Wikimedia) or keyword ambiguity (Openverse). AI generation fixes both at once because Claude writes the exact prompt we want. Moved both API keys out of the UI into a gitignored config.js file so they're never accidentally committed. Also fixed a grammar bug where "les enfant" was showing instead of "l'enfant" — just had to tell Claude to never return "les" as an article.

**Interesting tool or concept I used:**
Pollinations.ai — generates an image directly from a URL, no JSON response, you just set `img.src` to the URL and the image loads. Each slot gets a different random seed so you get 6 variations of the same prompt.

---

## 2026-03-04

**What I worked on:**
Built the entire Phase A app in one session — the full index.html with file upload, OCR, word extraction, tiles, and image modal.

**What broke or confused me:**
Tesseract kept failing because I was passing `'fr'` as the language — it has to be exactly `'fra'` or it silently downloads the wrong model. The Claude API was returning JSON wrapped in markdown code fences which broke the parser — fixed by stripping the fences before parsing. Unsplash's free URL trick (`source.unsplash.com`) stopped working entirely, so switched to Wikimedia Commons.

**What I figured out or decided:**
Set up a Python server (`server.py`) to handle CORS for the Anthropic API call since browsers block direct requests. Wrote 4 Playwright tests to catch regressions — 2 tests skip automatically if there's no API key, which is useful for running in CI. The app needs to be one self-contained HTML file so the professor can just double-click it with no install.

**Interesting tool or concept I used:**
Playwright's `setInputFiles()` — lets you upload a file to a hidden file input in tests, which is something browsers normally block for security reasons. Works perfectly for testing OCR without clicking.

---

## 2026-03-03

**What I worked on:**
First session — brainstormed the idea, defined what the tool needs to do, and built a rough working prototype.

**What I figured out or decided:**
The core idea: professor uploads or pastes French text, the app extracts the interesting vocabulary words and shows clickable tiles, clicking a tile shows images of that word. Useful on a projector — students can see the word and a picture at the same time. Set up the Anthropic API key in the developer console. Got word extraction working with Claude, basic tile display, and a first version of the image modal. Committed everything once it was working.

**What broke or confused me:**
Nothing dramatic in this session — it was mostly planning and getting the basic pieces connected. The hard part was figuring out which words to skip (prepositions, pronouns, auxiliary verbs) and getting Claude to return clean JSON every time.

**Interesting tool or concept I used:**
Having Claude return a structured JSON array directly — instead of parsing free text, you tell the model "return only valid JSON, nothing else" and it works reliably. The trick is being very explicit in the prompt: "first character must be [ and last must be ]".

---

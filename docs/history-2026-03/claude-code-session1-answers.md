# My Answers to Your 10 Questions

---

## Q1 — Screen capture mechanism
Both, phased by delivery method:
- **Phase B (desktop app):** Global hotkey triggers an instant screenshot.
  Professor presses it mid-sentence, the tool reads the screen, tiles appear.
  No clicking, no switching windows.
- **Phase A (browser fallback):** Manual upload or paste. Professor drags in
  the file. This works on any computer with no install.

The hotkey is the vision. The upload is the safety net for days when the
school computer doesn't allow installs.

---

## Q2 — Who operates it
Professor only, on the projector computer. Students watch on the projected
screen. No multi-device sync needed. No student login. One user, one screen.

This means the UI must be operable with one hand while talking — large
click targets, no tiny buttons, no modal dialogs that block the lesson.

---

## Q3 — Verb form on tile
Show BOTH:
- Large text: the surface form as it appears in the text (e.g., "allons")
- Small subtitle below: the infinitive in muted text (e.g., "→ aller")

The professor teaches from the surface form students see, but the infinitive
is how dictionaries and conjugation tables are organized. Both are useful.
Use Claude API to lemmatize — do not add a separate NLP library.

---

## Q4 — Which words get tiles
Filter out ultra-common French function words. Specifically exclude:
- Auxiliary verbs: être, avoir, aller, faire and all their conjugated forms
- Common pronouns used as subjects: je, tu, il, elle, nous, vous, ils, elles
- Common prepositions and articles: le, la, les, un, une, des, de, du, en, à
- Ultra-high-frequency verbs: pouvoir, vouloir, devoir, savoir, mettre, prendre

Keep: content words that carry meaning and are worth showing an image for.
A student knows "est" — they probably don't know "boulangerie" or "chauve-souris".

Let Claude API handle this filtering as part of its extraction prompt — it
should already know what's pedagogically useful for A1-B2 learners. Max 40
words per session.

---

## Q5 — Image source
Start with Unsplash source URLs — free, no API key, good enough for now:
`https://source.unsplash.com/400x400/?{word}`

If the professor complains about image relevance (likely for abstract words
like "liberté" or verbs like "courir"), we'll upgrade to Pixabay API (free
tier, 5000 calls/month) or Google Custom Search JSON API.

For now: Unsplash. Move fast.

---

## Q6 — Scan quality
Mixed — both clean textbook scans AND rough photocopied worksheets.

This means Tesseract.js must be configured for robustness, not just speed:
- Use French language pack: language = 'fra' (not 'fr', not 'french')
- Pre-process images if possible: increase contrast before OCR
- Do NOT fail silently on rough scans — show the extracted text to the
  professor in a small preview panel so they can see what OCR picked up
  before tiles are generated
- Acceptable accuracy floor: ~80% on rough scans. Professor corrects verbally.

---

## Q7 — Privacy
Sending scanned pages to Claude API is fine. This is a language school
(MIFI, Montréal), not a hospital or law firm. Content is French grammar
exercises and textbook stories. No FERPA, no HIPAA, no sensitive data.

OCR can run in-browser via Tesseract.js (already planned). The extracted
TEXT (not the image) is what gets sent to Claude API for word extraction.
So the image itself never leaves the browser — only the text does. This is
an additional privacy benefit worth noting.

---

## Q8 — OCR errors
Show everything, zero friction. If OCR misreads "maison" as "maisoh", a
tile for "maisoh" appears. The image search will return garbage or nothing.
Professor says "ignore that one" and moves on. Class continues.

No edit step before display — that would break the flow.
One exception: show the raw OCR text in a collapsible panel below the upload
area. Professor can glance at it to understand why a weird tile appeared.
This is informational only — not an editing interface.

---

## Q9 — Connectivity
Always online. WiFi at MIFI is reliable. No offline mode needed.
Hard dependency on internet is acceptable:
- Claude API for word extraction
- Unsplash for images
- Tesseract.js language pack download on first use (then cached by browser)

One note: Tesseract.js downloads the French language pack (~4MB) on the
first OCR run. This takes 5-10 seconds on first use. After that it's cached.
Show a clear loading message: "Chargement du module OCR français..."

---

## Q10 — Platform
Windows only. Always. Both the school machine and the professor's personal
laptop are Windows. No macOS, no Linux needed.

For Phase A (browser): Chrome or Edge on Windows. Both are fine.
For Phase B (desktop): Python + pystray for the system tray icon,
pyautogui for screenshot capture, pytesseract for local OCR,
packaged as a .exe with PyInstaller so the professor installs it once
with no Python knowledge required.

---

## Additional Context You Didn't Ask But Should Know

**Session length:** A class is 3 hours. The tool might be used 5-15 times
per session (each time the professor encounters a new word cluster).
Each use = one file upload or one hotkey press → ~30 seconds to tiles.

**The professor is not technical.** The UI must be foolproof. No terminal,
no config files, no API documentation. The API key gets entered once and
that's the only technical step.

**The students are A2-B1 level immigrants learning French.** Many speak
Farsi, Arabic, Spanish, Creole. The visual image support is especially
important for this population — they may not have a strong mental image
for French words the way a native speaker would.

**Storyboard mode matters.** When the professor reads a story aloud, being
able to show one image per noun in narrative order helps students follow
the plot. This is a P1 feature but the professor would use it every class.

---

## What I Want From You Now

Based on all of the above:
1. Write a complete SPEC.md covering all features, edge cases, and decisions
2. Write a CLAUDE.md that gives future Claude Code sessions instant context
3. Flag anything that still seems underspecified or that I should decide now
   before we start building

Write both files. Then we'll start a fresh session to build Phase A.

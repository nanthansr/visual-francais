# VisualFrançais — Backlog

## 🐛 Bugs

- [x] **Inappropriate content from Wikimedia Commons** ⚠️ CRITICAL — Wikimedia is a
      historical/documentary archive. Confirmed inappropriate results on classroom
      projector: "enfants" returned a topless adult woman (top right), a child with
      severe smallpox lesions (bottom left), child labor documentation, and poverty
      images. "fille" returned a child mugshot. None of this is acceptable in a
      classroom. Root cause: Wikimedia Commons is an unfiltered archive, not a
      curated photo library. Must switch image source entirely.
      Wikipedia article thumbnails (REST API: `/api/rest_v1/page/summary/{word}`)
      are editorially reviewed and much safer — but only give 1 image per word.

- [x] **Surname/place ambiguity in Openverse** — resolved by switching to
      Pollinations.ai image generation. No search queries, no surname collisions.

- [x] **Semi-nude artwork passes `mature=false`** — resolved by switching to
      Pollinations.ai. Claude's prompt field controls content directly.

- [x] **"tableau" translation ambiguity** — resolved. Claude now generates a full
      scene prompt with full context, not a bare search keyword.

- [x] **"apple" returns Apple computers** — resolved by switching to generation.
      Claude's prompt describes the fruit scene explicitly.

- [x] **"les enfant" display bug** — fixed by removing "les" from the allowed
      article values in the Claude system prompt. Article is now always singular:
      "le", "la", or "l'".

- [x] **Image relevance** — Claude API now returns an `"english"` field per word.
      Wikimedia Commons is searched using the English translation instead of the
      French base form ("dog" not "chien"), giving far more relevant results.

- [x] **Verb tiles showing no useful image** — resolved by switching to generation.
      Claude's prompt for verbs shows a person actively performing the action.

- [x] **Word deduplication** — handled in Claude system prompt: "Deduplicate: if the same base form appears multiple times, include it once using the surface form from its first occurrence."

- [x] **Accented characters breaking search** — no longer applicable. Images are
      generated from Claude's English prompt field, not from the French word.

---

## ✨ Features (Planned)

- [ ] **Text + tiles layout** — show the original document text above (or
      side-by-side with) the word tiles so the professor can point to context
      while explaining. Currently only tiles are shown.

- [ ] **Multi-page PDF/document support** — paginated view so only the words
      from the current page are shown as tiles. Avoids crowding the screen
      with vocabulary from all pages at once. Include prev/next page controls.

- [ ] **Verb context sentences** — for verb tiles, show 2–3 example sentences
      using the verb in different tenses/contexts (e.g. "il fait un gâteau",
      "il fait chaud", "je fais le ménage") alongside or below the image.

- [ ] **Word difficulty filter** — allow toggling between showing ALL words vs.
      only UNCOMMON words (filter out basic vocabulary like "le", "la", "est").

- [x] **Click-to-pronounce** — implemented via Web Speech API (fr-FR, rate 0.85). Tile shows 🔊 on hover, modal auto-plays on open, focus overlay has replay button.

- [ ] **Favorite/save words** — professor can star a word tile to save it to a
      personal vocabulary list that persists between sessions.

- [ ] **Export vocabulary list** — export starred/all words from a session as
      a PDF or CSV for students to take home.

- [ ] **Image swap** — if the displayed image is wrong or unhelpful, clicking
      a "next image" arrow loads an alternative image for that word.

- [ ] **Grammar tag on tiles** — show a small label on each tile indicating
      the word's gender and type (e.g. "noun 🔵 masc", "verb 🟠", "adj 🟢")
      using the NLP data already being extracted.

---

## 🚀 Future / Phase B

- [ ] **Screen capture mode** — instead of uploading a file, take a screenshot
      of whatever is on screen and auto-extract the text (OCR pipeline).

- [ ] **Story/paragraph image storyboard** — paste a full paragraph and get a
      visual storyboard — one image per sentence — to help tell the story visually.

- [ ] **Student mode vs professor mode** — professor sees full controls,
      student mode is a read-only clean tile view.

- [ ] **Offline mode** — cache previously fetched images locally so the tool
      works without internet during class.

- [ ] **Nano Banana 2 / Gemini image generation** — for words where no good
      real photo exists, optionally generate a contextual illustration using
      Google's Gemini image API.

---

## ✅ Done

- [x] Word extraction from pasted text
- [x] Noun/verb filtering
- [x] Clickable word tiles UI
- [x] Image modal on tile click
- [x] Basic Lexica image integration
- [x] Switch to Pollinations.ai image generation — Claude generates a tailored prompt per word, 6 seeded variations per modal, zero API keys, no stock photo content issues

---

*Add new items at the top of the relevant section. Mark done items with [x] and
move them to the ✅ Done section. Always commit after completing a backlog item.*

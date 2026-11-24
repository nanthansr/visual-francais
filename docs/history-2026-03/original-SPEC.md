# VisualFrançais — Feature Spec (Phase A)

## Core User Flow
1. Professor opens `index.html` in browser (no install)
2. Enters Anthropic API key once in the key field at top
3. Uploads a file OR pastes text
4. Clicks "Analyser" button
5. Word tiles appear — color-coded by type
6. Professor clicks any tile → image modal opens with 6 photos
7. Optional: enable Storyboard Mode to see one image per noun in narrative order

## File Input Types (All P0)
| Type | How Handled | Library |
|---|---|---|
| Scanned image (JPG/PNG) | OCR → text | Tesseract.js, language='fra' |
| Typed/digital PDF | Extract text layer | PDF.js |
| Word document (.docx) | Extract text | mammoth.js |
| Plain text paste | Direct | None |

## Word Extraction Rules
- Call Claude API with the extracted text
- Model: claude-sonnet-4-20250514
- Extract: nouns, verbs, adjectives only (skip articles, pronouns, prepositions)
- Return base form: infinitive for verbs (manger not mange), singular for nouns
- Include French article for nouns (le chien, la maison, les enfants)
- Max 40 words per session
- Deduplicate — same word appearing twice = one tile

## Word Tile Display
- Color coding: green border = noun, red border = verb, gold border = adjective
- Show: word + article (for nouns) + type label
- Filter bar: All / Nouns / Verbes / Adjectifs
- Tiles are clickable — clicking opens image modal

## Image Modal
- Trigger: click any word tile
- Shows: 6 images in a 3x2 grid
- Source: https://source.unsplash.com/400x400/?{word} with different seeds
- Fallback: https://placehold.co/400x400/EDE8DF/999?text={word}
- Click image to open full size in new tab
- Close: X button or click outside modal or Escape key

## Storyboard Mode
- Toggle: checkbox labeled "Mode histoire"
- Shows nouns only, in the order they appear in the text
- One image card per noun with the word label below
- Clicking a card opens the full image modal for that word

## API Key
- Input field at top of UI labeled "Clé API Anthropic"
- Stored in JS variable only — never persisted to localStorage or cookies
- If key is missing when Analyser is clicked, show clear error message

## Progress / Status
- Show progress bar during OCR (Tesseract emits progress events)
- Show status message: "OCR en cours...", "Extraction des mots...", "Terminé ✓"
- Disable Analyser button during processing

## Error States
- No text after OCR: "Aucun texte détecté. Essayez une image plus nette."
- API key missing: "Veuillez entrer votre clé API Anthropic."
- API call fails: "Erreur API. Vérifiez votre clé et réessayez."
- Image fails to load: show placeholder with word text

## Out of Scope for Phase A
- Audio pronunciation
- Word definitions or translations
- User accounts or history
- Multi-device sync
- Mobile optimization

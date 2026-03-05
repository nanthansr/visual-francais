# VisualFrançais — Custom Commands

---

## /notelog

**Purpose:** Refine my daily OneNote log entry for VisualFrançais.

**How it works:**
When I type /notelog followed by my raw log text, you will:
1. Read it and understand what I did that session
2. Fill in any obvious missing points based on what we worked on
3. Keep my casual writing style — short sentences, no jargon, no bullet overkill
4. Never add technical details I didn't mention (no code snippets, no API names)
5. Return a clean refined version I can copy-paste directly into OneNote

**Format to return:**
- Same date/time style I use
- 4–7 lines max
- Plain sentences, not a numbered list
- Sound like me, not like a dev blog

**Example input:**
/notelog Brainstormed with claude on a prd. Started working on minimal browser mvp. Created api key. Prototype extracts words filters common words shows word tiles. Image from unsplash was not working now uses wiki something. Commited. Added backlog.md

**Example output:**
Brainstormed with Claude and defined the PRD for VisualFrançais.
Built a minimal browser-based MVP as a starting point.
Set up the Anthropic API key in the developer console.
Prototype now successfully extracts French words, filters common ones, and displays word tiles.
Switched image source from Unsplash (broken) to a Wikipedia-based fallback.
Committed all working changes to git.

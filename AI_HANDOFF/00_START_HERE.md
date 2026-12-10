# AI HANDOFF — START HERE (for AI assistants only)

Project: **NeonSurvivor3D** (in-game title **ASCENDANT**) — a 3D top-down survivor game, three.js 0.187 + TypeScript, shipped as ONE offline HTML file. Its identity is **attack effects/graphics**. They are the top priority of every task.

This folder is the single source of truth for any AI (or person) continuing the work on any PC. Chat history and Claude's own memory (`~/.claude/...`) are NOT portable between PCs; this folder is. If anything here contradicts older docs (`rule.md`, `HANDOFF.md`), this folder wins; the root `HANDOFF.md` is the older, shorter summary.

## Read in this order
1. `00_START_HERE.md` (this file) — rules + quick commands
2. `05_USER_PREFERENCES.md` — how the owner wants you to work (important!)
3. `01_PROJECT_STATE.md` — what exists, what is verified, what is NOT
4. `02_WORKFLOW.md` — build / run / test / release steps
5. `03_ENGINE_AND_EFFECTS.md` — rendering engine + the effect primitives you must reuse
6. `04_POWERS_REFERENCE.md` — every power, technique, key, file, and how to add a new one
7. `06_SESSION_LOG.md` — dated history of decisions and changes (newest last)
Then (as needed): `../docs/engine-guide.md` (long engine manual), `../docs/fusions.md`, `../docs/changelog.md`, `../rule.md`.

## Golden rules (never break)
- **Effects/graphics are the priority.** Layer every attack (halo, body, black ink core, thin hot rim, particles, ground glow, impact). Give each power its own look; do NOT copy-paste another power's effect.
- **Do not modify the Storm Lightning infusion.** The owner said: "dont tinker storm lighting".
- **Do not run browser tests unless the owner says so** (they burn usage). The owner playtests and reports. Only the cheap build check is always allowed: `node tools/check.mjs`. If a report is too vague to fix from the code, ask permission before opening the browser.
- Keep usage moderate: read only the files you need, avoid long page dumps, prefer targeted edits.
- Every game change adds an entry to `NOTES` at the top of `src/ui.ts` (bump version, tag NEW / CHANGED / FIXED, short lines). Current version: **0.30**.
- After every build, copy `Exports/NeonSurvivor3D.html` to `Play/PLAY ASCENDANT.html` (the file the owner opens).
- Be honest in reports: say what was verified and what was not.

## Quick commands (run from the project root `NeonSurvivor3D/`)
```bash
node tools/check.mjs                                   # bundle -> Exports/NeonSurvivor3D.html + syntax + import-order checks
cp Exports/NeonSurvivor3D.html "Play/PLAY ASCENDANT.html"   # (Windows: copy ... )
python3 -m http.server 8765 --directory Exports        # optional: serve for browser testing (only when the owner allows testing)
```
Success output of the check: `SYNTAX_OK` and `IMPORTS_OK (type-only Enemy ignored)`. These do NOT validate GLSL shaders.

## When the owner says "update the handoff folder"
Follow `06_SESSION_LOG.md` footer protocol: append a dated entry to the log, refresh `01_PROJECT_STATE.md` (version, status table, verified/unverified, open issues) and any of 03/04 that changed. Do not update this folder on your own; the owner triggers it to save usage.

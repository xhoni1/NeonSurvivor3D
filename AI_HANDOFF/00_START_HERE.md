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

## RIGHT NOW (read this first if you are continuing on another PC)
The owner is doing the **power rework one power at a time** (v0.32). Done: Claws, Esperanza, Cursed Blood Shrine, Void Sovereign, Space Law, Dust Release, Aethora, Mia. **Left: Shadow Paragon, Void Reaper, NullStar, the ultimates pass, then the 16 infusion powers in 4 batches.** Full status and the per-power checklist: `01_PROJECT_STATE.md` ("Rework status") and `04_POWERS_REFERENCE.md` ("Rework recipe"). Say "next" in the owner's voice = start the next power on that list.

## Golden rules (never break)
- **Effects/graphics are the priority.** Layer every attack (halo, body, black ink core, thin hot rim, particles, ground glow, impact). Give each power its own look; do NOT copy-paste another power's effect.
- **Do not modify the Storm Lightning infusion.** The owner said: "dont tinker storm lighting".
- **Do not run browser tests unless the owner says so** (they burn usage). The owner playtests and reports. Only the cheap build check is always allowed: `node tools/check.mjs`. If a report is too vague to fix from the code, ask permission before opening the browser.
- Keep usage moderate: read only the files you need, avoid long page dumps, prefer targeted edits.
- Every game change adds an entry to `NOTES` at the top of `src/ui.ts` (bump version, tag NEW / CHANGED / FIXED, short lines). Current version: **0.32**.
- After every build, copy `Exports/NeonSurvivor3D.html` to `Play/PLAY ASCENDANT.html` (the file the owner opens).
- **Every NEW power must ship complete:** a module with all **9 hotkey techniques** (3–9 must exist; dash + block in `FREE`), a **special LMB hold** AND a **special RMB hold** (the charged RMB must be a different attack, not just a bigger RMB: see Aethora's Soul Harvest), a full ultimate, and **creative, original effects** (new shared helpers in `vfx.ts`, nothing copy-pasted from other powers). Plan first, wait for approval, build in stages, stop for the owner's test.
- **Infusions stack damage:** every infusion level adds +18% to ALL damage (`G.infDmg`, `syncInf()` in `fuse.ts`, applied in `hurt`). Do not revert to effect-only stacking.
- **Rework rules (v0.32):** each power gets its OWN visual language (no shared rune-cage / orbiting panels / generic nova), effects must NOT cover the screen centre (anchor them ahead of or away from the player, cap big rings), ground damage is added **per power and by choice, never blanket** (the owner removed an automatic version), use the 00GameDevs library only for a few hero moments per power, and every rework includes animation (poses, hit-stop, zoom) for LMB, RMB, holds and techniques 3-9. The owner tests everything; report what is built vs verified.
- Be honest in reports: say what was verified and what was not.

## Quick commands (run from the project root `NeonSurvivor3D/`)
```bash
node tools/check.mjs                                   # bundle -> Exports/NeonSurvivor3D.html + syntax + import-order checks
cp Exports/NeonSurvivor3D.html "Play/PLAY ASCENDANT.html"   # (Windows: copy ... )
# Browser testing (ONLY when the owner allows): the preview server cannot read ~/Desktop (macOS privacy), so copy the build to a non-Desktop folder and serve it from there, e.g. copy docs/index.html to the session scratchpad and run python3 -m http.server there. launch.json must sit in the PARENT folder of the project ("Claude folder/.claude/launch.json").
```
Success output of the check: `SYNTAX_OK` and `IMPORTS_OK (type-only Enemy ignored)`. These do NOT validate GLSL shaders.

## When the owner says "push git"
The owner's standing rule: "push git" means update EVERYTHING that needs it first (this handoff folder: 01 state/verification/open issues, 03/04 if engine or powers changed, 06 session log; the NOTES entry in `src/ui.ts`; copy the build to `Play/` and `docs/index.html`; run `node tools/check.mjs`), then commit and push. Do not ask first.

## When the owner says "update the handoff folder"
Follow `06_SESSION_LOG.md` footer protocol (last updated 10 Dec 2026, after v0.32): append a dated entry to the log, refresh `01_PROJECT_STATE.md` (version, status table, verified/unverified, open issues) and any of 03/04 that changed. Do not update this folder on your own; the owner triggers it to save usage.

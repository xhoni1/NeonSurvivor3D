# Session log (newest at the bottom). Append an entry each time the owner asks for a handoff update.

## 2026-12-10 — Mac session (Claude Code, Sonnet 5.5)
- Project folder was copied from another PC; original chat history unavailable. Rebuilt understanding from files; created `HANDOFF.md`, `docs/engine-guide.md`, Claude-side memory notes (not portable).
- Got the game running in a browser (offline bundle served on localhost). Owner plays by opening `Play/PLAY ASCENDANT.html`.
- Fixed Space Law RMB-hold "black box for one frame": NaN/inf guard in shaders (v0.29). Unconfirmed.
- Added **Cursed Blood Shrine** from the owner's "Yuji Modulo" sheet; owner then said it is Sukuna: reworked its effects (shared `slash()` cut, Cleave, Barrage, Malevolent Shrine ultimate, LMB blade, Dismantle circle, RMB binding tendrils). Fixed an over-bright white Black Flash and deepened the palette.
- Decided with owner: no engine switch; upgrade the effect layer instead. Did the particle upgrade (instanced quads, streak sparks, 30k).
- Added universal hit and kill feedback for all powers.
- Unlocked dash and block from the start for all powers that have them; block moved to **E** (see 04).
- Owner preferences recorded in `05_USER_PREFERENCES.md` (they test the game; AI must not browser-test without OK; keep usage moderate).
- Created this `AI_HANDOFF/` folder.
- State at end: v0.30, `Play/PLAY ASCENDANT.html` up to date with all of the above, check passes. Not run-tested: hit/kill feedback, dash/block unlock, Shrine visuals after rework.

---
### Update protocol (for the AI that is asked to update this folder)
1. Append a dated entry above this line: what changed, why, files touched, what is verified vs not.
2. Refresh `01_PROJECT_STATE.md` (version, tables, verification status, open issues) and any of `03`/`04` that changed.
3. Keep `00_START_HERE.md` rules in sync with new owner preferences (`05`).
4. Re-run `node tools/check.mjs` and confirm `Play/PLAY ASCENDANT.html` matches `Exports/NeonSurvivor3D.html`.

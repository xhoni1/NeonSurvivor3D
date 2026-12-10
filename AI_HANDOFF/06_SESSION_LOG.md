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

## 2026-12-10 (later) — Mac session continued (v0.31)
- Set up git/GitHub (SSH, Pages) at the owner's request; pushed several times on request.
- Infusions: every rebirth gives one infusion, auto-mixed on LMB+RMB; later made infusions add +18% damage per level. Rebirth: level 20 first, 30 later; enemy scaling softened; fixed rebirth button click mismatch (`rbReq()`).
- Queen of Anguish ultimate reworked (buffed). Added `E` block help text.
- New powers: Mia (stages 1-3 completed in one go after the owner noticed 3–9 were missing) and Aethora (plan approved; stage 1 then all 9 techniques, charged RMB Soul Harvest, Midnight ultimate). New shared effects listed in 03.
- Aethora RMB freeze reported by the owner: could not find the cause by reading; added try/catch + console logging and removed angle `while` loops. UNRESOLVED.
- Brightness: palette de-whitening, infusion dimming, shader shoulder, bloom 0.3. Browser-checked once (Space Law Teleport + Meteor).
- Cleanup: deleted `_to_delete_ns3d.tgz`, `.DS_Store`; pushed commit `56c56b4`. This handoff was updated afterwards (owner asked); that edit is not committed until the owner says so.
- State at end: v0.31 built and pushed; `Play/` and `docs/` match `Exports/`.

## 2026-12-10 (evening) — Mac session continued (v0.31, pushed as cb366a7 and later)
- Added special charged RMB for all powers (`rmbx.ts`, Mia Triad, Aethora Soul Harvest); buffed Mia's and Aethora's ultimates.
- Aethora: found the real cause of the RMB cancel/freeze (duplicate `ghost` export in `vfx.ts`; renamed to `specter`); Midnight rebuilt as Soul Harvest Storm (owner picked it; clock and Reaper versions rejected), storm effects, removed the big polygon circle after a browser check; LMB grabs nearby enemies; ripped souls give XP.
- Void Sovereign: spear warp fix, dimmer RMB, refined Abyssal Maw. Brightness: shader shoulder retuned.
- Owner's standing rule: "push git" = update handoff/notes/builds first, then commit and push.
- State at end: all of the above built; browser-checked only the Aethora ultimate and Space Law teleport brightness.

---
### Update protocol (for the AI that is asked to update this folder)
1. Append a dated entry above this line: what changed, why, files touched, what is verified vs not.
2. Refresh `01_PROJECT_STATE.md` (version, tables, verification status, open issues) and any of `03`/`04` that changed.
3. Keep `00_START_HERE.md` rules in sync with new owner preferences (`05`).
4. Re-run `node tools/check.mjs` and confirm `Play/PLAY ASCENDANT.html` matches `Exports/NeonSurvivor3D.html`.

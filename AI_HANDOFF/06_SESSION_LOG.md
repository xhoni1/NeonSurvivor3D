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

## 2026-12-10 (night) — Mac session, v0.32: new powers, 00GameDevs library, power rework begins
- Powers: Void Reaper (rebuilt in the serrated-blade style), NullStar (new, from the owner's wiki images), Shadow Paragon confirmed good. `reaper.ts`, `nullstar.ts`, `paragon.ts`; ult ids 13/14/15.
- Downloaded the 00GameDevs library (144 assets) into `References/`; wrote `gdfx.ts` loader + vendored modules; ported six effects. Fixed black frames (removed starblade/annihilation-beam uses) and a white-out in the NullStar ult; moved the NullStar/Reaper ults and library effects away from the player (they covered the screen).
- Rework layer: `anim.ts` (poses, camera kick, zoom, hit-stop, slow-mo) and `sig.ts` (power-specific effects + ground damage). Reworked Claws, Esperanza, Cursed Blood Shrine, Void Sovereign, Space Law, Dust Release, Aethora, Mia (see 01 "Rework status"). Owner feedback: wanted real ground damage in the style of molten cracks (reference image), then asked NOT to add it blindly (hooks were removed); no cracks on Void LMB hold; Space RMB hold was too beam-like (rebuilt as tears); Dust RMB hold and ult too bright (dimmed), Dust ult needed more effects (added); Aethora RMB hold looked unchanged until rebuilt.
- At push time I found 8 library effects used by the rework were NOT vendored yet (magma-fissure, celestial-arrow-rain, hellfire-pillar, darkchain-detonation, hyperdimensional-meteor-arrow, lightning-fire-tornado, soul-siphon, doomsday-meteor); they are now copied into `src/vendor/gdfx/` and `spawnGd` got a `life` option (stops continuous effects). Without this they would have done nothing.
- Verified: `node tools/check.mjs` + Python undefined-call check only. NOT run in a browser: nothing of the rework, the library effect sizes (guesses), ground-scar density, ult brightness.
- Remaining: Shadow Paragon, Void Reaper and NullStar rework, ultimates pass, 16 infusions (4 batches). The owner will continue on another PC: start with `00_START_HERE.md` "RIGHT NOW".
- Git: pushed as the commit after `b5084d9` (Co-Authored-By Claude Sonnet 5.5).

## 2026-12-11 — Windows work PC session (v0.33)
- Continued from the Mac copy (NeonSurvivor3D-new). Owner removed the "don't touch Storm Lightning" rule; builds stay local (no artifact publishing); no npm/browser here.
- Planned the Shadow Paragon rework (not built yet). Owner shared two effect reference sheets and asked for the effects to be built first: added src/efx.ts (10 shared effects) + sandbox Effects gallery. Verified: check.mjs only.
- Next: Paragon rework using these pieces.

2026-12-11 (late, Windows): Shadow Paragon finished (own RMB/LMB holds, no library effects, red-slash palette bug fixed in vfx.ts slash()); sandbox ult glow for the selected power; Void Reaper reworked (palette, black stack saw pieces with feathered edges, Whirling Saw hold, Sawstorm RMB, ultimate rebuilt around the player; fixed a NaN animKick bug that blacked out the screen); NullStar first pass (poses/hit-stop/scars/gashes, ult centred on player). Files: reaper.ts, nullstar.ts, paragon.ts, holds.ts, vfx.ts, gdfx.ts, sandbox.ts, game.ts, ui.ts (NOTES), vendor/gdfx/thousand-slashes.js. Verified: node tools/check.mjs after every change; short sandbox browser checks (Reaper hold/Sawstorm/ult phases, NullStar techniques + ult, no console errors). NOT verified: Reaper Saw Arc/Ripsaw/3-9 in the new palette, whether the Whirling Saw void looks black (it looked white in screenshots, maybe the library slashes), NullStar holds, final ult brightness in a real run. Builds: Exports/ and Play/ are current.

2026-12-11 (later): library fixes (black hole size restored, gravity sphere scale via opt.__k, doomsday meteor cloud = instanced smoke mesh 27 + dust mesh 15 faded via FADE in gdfx.ts, Mia phoenix crater burns 3.2 s via BURN in mia.ts). Mist removed. vfx.ts wings() and nullStar() reworked (shared by Claws, NullStar power, gallery). Looked at in the gallery only, not in a real run.

2026-12-11 (Shadow Paragon rework, built): paragon.ts now has its own ink look per technique (shared tfx paragon3..9 flourishes removed), animPose/kick/zoom/hit-stop/slow, sigImpact/sigGash/sigScar floor damage, Void Step afterimage ghosts + blink, ink pools on Grip/Halo/Swarm/Dragon, Null Crush spawns the black-hole library effect, ult final cut has hit-stop + slow + gashes. Mechanics and damage unchanged. Verified only: build checks, no console errors firing keys 3-9 in sandbox, Null Crush scar seen. NOT done: Null Barrage hold (holds.ts) and Event Horizon charge visuals; ult light pass. NEXT: Void Reaper, NullStar, ultimates, infusions.

### 16 December 2026 • v0.34–0.53

- Finished the Void Reaper technique pass and polished NullStar. Reworked eleven power ultimates, then Neon Slash and Orbital Strike. See `src/ui.ts` for individual revisions.
- Updated power modules, shared effects, scene and shader code, pillar tracking and the offline bundle. Null Erase uses muted silver after brightness feedback. Orbital Strike now charges before a wider final hit and a moving shockwave.
- Build and simulation checks passed. The local post shader compiled with macOS OpenGL. Browser visuals remain for the owner to check. The next ultimate is Void Collapse.

---
### Update protocol (for the AI that is asked to update this folder)
1. Append a dated entry above this line: what changed, why, files touched, what is verified vs not.
2. Refresh `01_PROJECT_STATE.md` (version, tables, verification status, open issues) and any of `03`/`04` that changed.
3. Keep `00_START_HERE.md` rules in sync with new owner preferences (`05`).
4. Re-run `node tools/check.mjs` and confirm `Play/PLAY ASCENDANT.html` matches `Exports/NeonSurvivor3D.html`.

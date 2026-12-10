# NeonSurvivor3D (a.k.a. ASCENDANT) — handoff summary

> **AI assistants: read `AI_HANDOFF/00_START_HERE.md` first.** It is newer and more detailed than this file.

Reconstructed from the project files (original chat history lives on the other PC and was not available). Read `rule.md` and `docs/changelog.md` for detail.

## What it is
A 3D top-down survivor game in three.js (0.187.0) + TypeScript, shipped as a single HTML file. Dark obsidian + gold UI; the detail budget goes into attack VFX.

## Game model
- One **main power** per run, then an **ultimate** is chosen. Powers: Claws of Anguish (blood), Esperanza (dawn), Void Sovereign (abyss), Space Law (space), Dust Release (dust).
- Each power has **9 numbered techniques**. Start with 1 and 2; each level-up card unlocks the next; after 9 you get Mastery (+15% dmg, -4% cooldowns).
- Controls: WASD move, LMB tap = tech 1, LMB hold = power's channel (shared focus pool), RMB/E = tech 2 (chargeable), 1-9 fire techniques, Shift dash, Space ultimate, F auto-aim. LMB and RMB share one cooldown.
- Old weapons are **infusions** (src/fuse.ts, docs/fusions.md): rebirth reward, slots = min(rebirths, 5), attached to techniques; 2 on one technique form a named fusion (36 pairs).
- Sandbox arena from the menu to test any power/infusion/ultimate (src/sandbox.ts).

## Layout
- `src/` modules (core, audio, ui, fx, vfx, scene, fuse, tfx, weapons, holds, claws, sword, abyss, space, dust, ults, game, sandbox, main) + `shaders/`.
- `tools/bundle-offline.mjs` — dependency-free bundler (module `order` matters, no circular imports). `tools/check.mjs` builds + `node --check` + import check.
- `build.cmd` — Windows build; writes `Exports/NeonSurvivor3D.html` and copies to `Play/PLAY ASCENDANT.html`.
- Also has a normal Vite setup (`package.json`: `npm run dev` / `build`).
- Previously published as an artifact, slug `92eca119-d3e5-45e1-961b-13f5ac4b55d9` (file `Exports/NeonSurvivor3D.html` as `index.html`).
- Every change must add a NOTES entry at the top of `src/ui.ts` (version bump, NEW/CHANGED/FIXED, ≤8 words each).

## Important caveats
- It was built on a work PC with no npm and **no browser testing**: it has never been run in a browser by me. Shader compile errors would show up as missing visuals. Balance numbers are guesses. First thing to do here: run it (`npm install && npm run dev`, or open the Exports HTML) and fix what breaks.
- `rule.md` §0 says "no npm / no browser" — that no longer applies on this Mac.
- `build.cmd` is Windows-only; on macOS run `node tools/check.mjs`.
- Docs list `fuse`/`tfx` in the module order slightly inconsistently (rule.md omits `tfx`/`sandbox`); the bundler's `order` array is authoritative.
- `_to_delete_ns3d.tgz` in the folder is a leftover archive, safe to remove.

## Ideas not built yet
Ranged "red eyes" power, ultimate polish, sound design, boss patterns.

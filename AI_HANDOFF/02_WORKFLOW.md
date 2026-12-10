# Workflow: build, run, release

## Build pipeline
- Source: `src/*.ts` + `src/shaders/*.glsl`. `tools/bundle-offline.mjs` concatenates modules in a **fixed `order` array** into a single HTML (`Exports/NeonSurvivor3D.html`). Rules: a module may import only EARLIER modules in `order`; no circular imports. TypeScript is stripped with Node's `stripTypeScriptTypes` (needs a Node version that has it). three.js is loaded from a CDN via importmap (internet needed on first load).
- New module? Add it to `order` (Shrine sits after `dust` and before `ults`).
- `node tools/check.mjs` = bundle + syntax check + import-order check. Prints `SYNTAX_OK`, `IMPORTS_OK`.
- Vite config also exists (`npm run dev` / `npm run build`) but the offline bundle is what the owner plays.
- Release: copy `Exports/NeonSurvivor3D.html` -> `Play/PLAY ASCENDANT.html` AND -> `docs/index.html` (GitHub Pages serves `docs/` at https://xhoni1.github.io/NeonSurvivor3D/ once Pages is enabled in repo Settings, branch `main`, folder `/docs`). Windows alternative: `build.cmd`.

## Running to look at it
- Owner: opens `Play/PLAY ASCENDANT.html` in a browser (macOS: double-click or `open`). Choose **Sandbox arena** to test a power.
- AI testing (ONLY if the owner allows): serve `Exports/` (`python3 -m http.server 8765 --directory Exports`), open `http://localhost:8765/NeonSurvivor3D.html?v=N` (change N to bypass cache). Sandbox flow by script: click buttons by text ("Sandbox arena", power name, "5 Dummies", "Swarm ×20", "Resume"), then dispatch `KeyboardEvent('keydown', {code:'Digit5'})`. The game pauses if the tab loses focus -> click "Resume". Headless screenshots often catch the wrong frame; use sparingly.
- Cheap reload from JS: `location.href='...?v=N'` (avoids huge page dumps).

## Controls reference
WASD move · mouse aim · LMB tap = tech 1 / hold = channel · RMB = tech 2 (hold to charge) · 1–9 techniques · Shift dash · E block · Space/Q ultimate · F auto-aim · wheel zoom · Esc/P pause.
Key handling: `main.ts` keydown pushes digits into `G.cast`; modules read it via `pr(n)`. E pushes `G.blockSlot` (set by each power's `take…()`).

## Git
Repo: `git@github.com:xhoni1/NeonSurvivor3D.git` (SSH key per PC). Commit/push ONLY when the owner asks (they say e.g. "push git"). Commits end with the Co-Authored-By line. Pages: `docs/index.html` is a copy of the build (copy it on release along with `Play/PLAY ASCENDANT.html`). Never use passwords/tokens pasted in chat.

## Adding a change checklist
1. Edit source. 2. `node tools/check.mjs`. 3. Add NOTES entry in `src/ui.ts`. 4. Copy to `Play/`. 5. Report verified vs not. 6. Update this handoff folder only when the owner asks.

## v0.32 additions
- New modules `anim`, `sig`, `gdfx` are in the bundler `order` (see 03). Vendored library effects live in `src/vendor/gdfx/*.js` and are embedded automatically by the bundler; to use another library effect copy it from `References/00GameDevs-VFX-Library/downloads/effects/<id>.js`, add its radius to `NOM` in `src/gdfx.ts`, and `preloadGd([id])` in the power's `take…()`.
- Browser test recipe used this session (only with owner OK): copy `Exports/NeonSurvivor3D.html` to the scratchpad as `site/index.html`, put `launch.json` in the PARENT folder `Claude folder/.claude/` with `sh -c "cd <site> && exec python3 -m http.server 8123"`, delete the launch.json afterwards.
- Python regex check for undefined call names (check.mjs does not catch them) is worth running after big edits.

## Pitfalls learned
- Never put a `//` comment mid-line before more code on the same line (it swallowed code once); use `/* */`.
- A module may import only EARLIER modules in the bundler `order` (no cycles). New powers go after `shrine`/previous powers and before `ults`.
- The preview/browser server cannot read ~/Desktop on macOS: serve a copy from the scratchpad (see 00).
- Ground plane is **XZ**; game "y" goes into the `z` argument of draw calls. Height above ground is the draw call's `y`.
- BSD `sed -i` on macOS needs `-i ''`; prefer small Python scripts for multi-line edits.
- File paths contain a space (`Claude folder`) — quote them.
- Immediate-mode FX: anything not re-submitted every frame vanishes instantly. Keep persistent effects in a state list and redraw each frame.

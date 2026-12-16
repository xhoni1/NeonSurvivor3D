# ASCENDANT release notes

## v0.53 • 16 December 2026

- Orbital Strike now lasts 6.9 seconds. Three prisms converge for a double-damage final pillar and a rolling shockwave.
- Neon Slash sends two echoes across the arena. The colliding trails split into lightning and neon glass.
- All eleven power-specific ultimates received individual effects. Null Erase now uses muted silver, and surviving enemies can be swept again on later casts.
- Added the effects gallery and updated Void Reaper and NullStar techniques since v0.32.

See `../AI_HANDOFF/00_START_HERE.md` for current development status and `../src/ui.ts` for version-by-version changes.

## Archived project notes
Where the work stands; read this first in a new session.

- Build: `build.cmd` (or `node tools/check.mjs`) → `Exports/NeonSurvivor3D.html`. Publish to artifact `92eca119-d3e5-45e1-961b-13f5ac4b55d9` (latest `base_version` from the last publish result).
- Rules for new powers: `rule.md`. Infusions: `docs/fusions.md`.
- Powers: Claws of Anguish, Esperanza, Void Sovereign, Space Law, Dust Release. 9 numbered techniques each, LMB tap/hold, RMB charge, Shift dash, Space ultimate (chosen at start, matching one recommended).
- Aim: powers and infusions use `G.tgt` (set each frame in game.ts update) → `AP`/`aim`. Never `G.aim` directly in a technique.
- Untested in a browser (work PC). Balance numbers are guesses.
- Ideas not built yet: ranged "red eyes" power, per-power ultimates polish, sound design, boss patterns.
- LMB and RMB share one cooldown in every power; RMB damage scaled by SPF (.4) in core.ts cm2().
- Texts reworked (power blurbs, technique descriptions, menu key legend).
- VFX upgrade: shell/runeRing/cosmicEye + new shader kinds (see rule.md). Untested in browser: shader compile errors would show as missing visuals.
- Infusions are a Rebirth reward: slots = min(rebirths,5); no infusion cards before first rebirth.
- Sandbox arena (menu button): src/sandbox.ts panel + sb* functions in game.ts. Any new power/infusion/ultimate should be selectable there.

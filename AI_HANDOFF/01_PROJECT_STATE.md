# Project state — version 0.30 (last updated 10 Dec 2026)

## What the game is
One main power per run (+ one ultimate), 9 numbered techniques per power unlocked by levelling, LMB tap = technique 1, LMB hold = per-power channel (shares a focus pool), RMB = technique 2 (hold to charge), shared LMB/RMB cooldown, Shift = dash, **E = block**, Space/Q = ultimate, F = auto-aim, mouse wheel zoom. Rebirth (level 30+) unlocks "infusions" (old weapons attachable to techniques; 36 named fusions). A sandbox arena exists for testing (pick a power, spawn dummies/swarms, attach infusions, god mode, no cooldowns).

## Powers (6)
| Power | File | Palette key | Ultimate id |
|---|---|---|---|
| Claws of Anguish (blood) | `src/claws.ts` | `PAL.blood` | 5 (Queen of Anguish) |
| Esperanza (dawn/sword) | `src/sword.ts` | `PAL.dawn` | 6 (The Sword That Never Was) |
| Void Sovereign (abyss) | `src/abyss.ts` | `PAL.abyss` | 7 (Void Eclipse) |
| Space Law | `src/space.ts` | `PAL.space` | 8 (Ultimate Space Law) |
| Dust Release (Jinton) | `src/dust.ts` | `PAL.dust` | 9 (Jinton: Genesis Annihilation) |
| **Cursed Blood Shrine** (new, Sukuna-style) | `src/shrine.ts` | `PAL.shrine` | 10 (Malevolent Shrine) |
Generic ultimates: 0 Neon Slash, 1 Orbital Strike, 2 Void Collapse, 3 Celestial Ascension, 4 Faded: Global Erasure. Defined in `UD` (`src/ults.ts`); chosen per power in `game.ts` (`rid`).

## What was done in this project's life on this Mac (all in v0.29–v0.30)
- Reconstructed project state from files (no chat history existed), wrote `HANDOFF.md`, `docs/engine-guide.md`.
- v0.29: fix for a "black rectangle for one frame after big flashes" glitch (Space Law RMB hold). Root cause suspected = NaN/inf pixels spreading through bloom; fix = NaN-safe `normalize`, and NaN/inf-discarding fragment outputs in orb/pillar/panel/particle/ground/ribbon shaders. **Not confirmed by the owner.**
- v0.30:
  - New power **Cursed Blood Shrine** (see 04).
  - Shared Sukuna-style cut effect `slash()` in `src/vfx.ts`.
  - Particle engine upgrade (instanced quads, motion-streak sparks, 30,000 cap, partial buffer upload) — see 03. Owner confirmed it "looked fine".
  - Universal hit feedback + kill effects for all powers (`hurt`/`kill` in `src/core.ts`).
  - **Dash and block unlocked from the start; block on E** (per-power `FREE` slot lists; RMB no longer has an E alias).

## Verification status (be honest about this)
| Item | Status |
|---|---|
| `node tools/check.mjs` syntax/imports | passes (SYNTAX_OK, IMPORTS_OK) |
| Shrine: all 9 techniques + ultimate fire in sandbox without JS errors | verified once (first version of the effects) |
| Shrine effect visuals after the Sukuna rework (cuts, cleave, barrage, Malevolent Shrine, LMB blade, Dismantle, RMB binding) | **built, not visually verified by the AI**; owner has not reported on them |
| Particle upgrade | verified: no console/shader errors; owner: looked fine |
| Hit/kill feedback in `core.ts` | built, **not run-tested** |
| Dash/block unlock + E key (`FREE` lists, `G.blockSlot`) | built, **not run-tested** |
| Black-rectangle fix | **not confirmed** by owner |
| Shader compile on other GPUs / Windows | unknown |

## Open issues / ideas
- Esperanza has no block technique; Dust has no dash (E / Shift do nothing there). Owner may want new ones designed.
- Older five powers' individual techniques were not re-polished yet; owner will name which look weak.
- Ideas not built: ranged "red eyes" power, ultimate polish, sound design, boss patterns, hot-core spark kind, spinning shard debris kind for more effects.
- If the black-rectangle glitch returns: ask for a screen recording, check outlier-brightness frames with ffmpeg signalstats, then look for other NaN sources (enemy.frag.glsl `normalize(cross(dFdx..))`, lens shader `normalize`, JS NaN positions).
- Leftovers: `_to_delete_ns3d.tgz` (safe to delete), `build.cmd` is Windows-only, `rule.md` says "no npm / no browser" (outdated; the project can be run in a browser and npm is allowed).

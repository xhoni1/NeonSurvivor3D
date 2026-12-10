# Project state — version 0.31 (last updated 10 Dec 2026)

## What the game is
One main power per run (+ one ultimate), 9 numbered techniques per power unlocked by levelling, LMB tap = technique 1, LMB hold = per-power channel (shares a focus pool), RMB = technique 2 (hold to charge), shared LMB/RMB cooldown, Shift = dash, **E = block**, Space/Q = ultimate, F = auto-aim, mouse wheel zoom. **Rebirth** (first rebirth of a run at level 20, later ones at level 30; `rbReq()` in `core.ts`, `G.rbRun` resets on a new run) grants **one infusion** each time (no slot unlocking); an infusion is auto-attached to BOTH LMB and RMB (`INF[id] = 12`), is kept through rebirth and resets on a new run. Infusions: 12 old weapons, 36 named fusions; each infusion level adds +18% damage to everything. Enemy scaling per rebirth: HP +18%, damage +5%, speed +2%, spawn rate +7%. A sandbox arena exists for testing (pick a power, spawn dummies/swarms, attach infusions, god mode, no cooldowns).

## Powers (8)
| Power | File | Palette key | Ultimate id |
|---|---|---|---|
| Claws of Anguish (blood) | `src/claws.ts` | `PAL.blood` | 5 (Queen of Anguish) |
| Esperanza (dawn/sword) | `src/sword.ts` | `PAL.dawn` | 6 (The Sword That Never Was) |
| Void Sovereign (abyss) | `src/abyss.ts` | `PAL.abyss` | 7 (Void Eclipse) |
| Space Law | `src/space.ts` | `PAL.space` | 8 (Ultimate Space Law) |
| Dust Release (Jinton) | `src/dust.ts` | `PAL.dust` | 9 (Jinton: Genesis Annihilation) |
| Cursed Blood Shrine (Sukuna-style) | `src/shrine.ts` | `PAL.shrine` | 10 (Malevolent Shrine) |
| **Mia, the Cosmic Enchantress** (new) | `src/mia.ts` | `PAL.mia` | 11 (Beyond All) |
| **Aethora, Soul Manipulation** (new) | `src/aethora.ts` | `PAL.aethora` | 12 (Midnight) |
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

## v0.31 summary (this session, after the first handoff)
- Git set up (SSH, GitHub Pages serves `docs/index.html` at https://xhoni1.github.io/NeonSurvivor3D/); all work through commit `56c56b4` is pushed.
- Rebirth/infusion rules changed (see above). Rebirth button click now uses `rbReq()` (it used an old rule, so the button showed ready but did nothing).
- Queen of Anguish ultimate reworked (14s reign, nova, wing lashes, orbiting blades, spikes; `G.qn`).
- New powers Mia and Aethora (see 04). New shared effects in `vfx.ts`: `constellation`, `accretion`, `ghost`, `clockFace`, `soulWisp/tickWisps/clearWisps`.
- Brightness: palettes dawn/space/abyss/dust de-whitened; post shader has a colour-preserving shoulder (`post.frag.glsl`, before `aces`); bloom base 0.3; each infusion draws dimmer the more you own (`infAm()` in `fuse.ts`, min 0.5). Verified in the browser only for Space Law Teleport + Meteor: rings/tint visible, centre flash still bright.
- Aethora's per-frame code is wrapped in try/catch (`tickAeth`) and logs `[Aethora] ...` to the console, because the owner reported her RMB (Spirit Bind) freezing the game; cause NOT found by reading. Angle `while` loops were replaced by atan2(sin,cos).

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
| Mia (all 9 + ult) | owner: "looks ok"; dragon/phoenix shapes may still need tuning |
| Aethora (all 9, Soul Harvest, Midnight) | built, **not run-tested**; her RMB freeze report is **unresolved** (see above) |
| Infusion +18% damage, rebirth 20/30 + softer scaling, rebirth-button fix | built, **not run-tested** |
| Brightness fixes | partly checked (see v0.31 summary); Esperanza and others not checked |
| Shader compile on other GPUs / Windows | unknown |

## Open issues / ideas
- **Aethora RMB (Spirit Bind) freeze**: if it still happens ask the owner for the `[Aethora]` console line.
- Mia/Shrine have a normal charged RMB (only Aethora got a special RMB hold); the owner may ask for one for them and for the older powers.
- Brightness may still need tuning (shader numbers in `post.frag.glsl`, palettes in `vfx.ts`).
- Esperanza has no block technique; Dust has no dash (E / Shift do nothing there). Owner may want new ones designed.
- Older five powers' individual techniques were not re-polished yet; owner will name which look weak.
- Ideas not built: ranged "red eyes" power, ultimate polish, sound design, boss patterns, hot-core spark kind, spinning shard debris kind for more effects.
- If the black-rectangle glitch returns: ask for a screen recording, check outlier-brightness frames with ffmpeg signalstats, then look for other NaN sources (enemy.frag.glsl `normalize(cross(dFdx..))`, lens shader `normalize`, JS NaN positions).
- Leftovers: `build.cmd` is Windows-only, `rule.md` says "no npm / no browser" (outdated; the project can be run in a browser and npm is allowed).

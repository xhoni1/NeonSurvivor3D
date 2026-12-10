# rule.md — how a new main power must be built

Living document. Edit it whenever a power teaches us something; every new power is checked against it before it is published.

## 0. Hard constraints
- Work PC: network/ports are blocked. **No npm, no browser testing.** Build with `node tools/bundle-offline.mjs` (output `Exports/NeonSurvivor3D.html`, three.js is loaded from unpkg at runtime).
- Bundler rules: modules in `order` (tools/bundle-offline.mjs) — **no circular imports**; a module may only import from modules earlier in the list. Current order: core, audio, ui, fx, vfx, scene, fuse, weapons, holds, claws, sword, abyss, space, dust, ults, game, main. A new power goes after `dust` and before `ults`.
- Use `import { a } from './x'`, `export const|function|let|class`, `?raw` GLSL. Types are stripped (no enums/namespaces/decorators). `!` and annotations are fine.
- Verify after every build with `node tools/check.mjs` (or `build.cmd`): it builds, runs `node --check` on the module script and checks cross-module imports.
- In bash, never put `$(` or backticks inside `node -e "..."`; write a `.cjs` file in `$TEMP` and run it.
- Publish: `publish_files` to artifact slug `92eca119-d3e5-45e1-961b-13f5ac4b55d9`, `base_version` = latest version, file `Exports/NeonSurvivor3D.html` as `index.html`.

## 1. Game model (do not break)
- **One main power per run**, chosen at the start (then an ultimate is chosen). Powers: Claws of Anguish (blood), Esperanza (dawn), Void Sovereign (abyss), Space Law (space), Dust Release (dust).
- A power has **9 numbered techniques** (`1`–`9`). Start with 1 and 2 unlocked (`st = 2`); every level-up card unlocks the next (`st++`); after 9 it gives Mastery (+15% dmg, −4% cooldowns per rank).
- **Pressing a number key fires the technique** (it never "equips"). `G.cast` holds the numbers pressed this frame; check with `pr(n)`; it is cleared after the tick.
- Mouse: **LMB tap = technique 1**, **RMB (or E) = technique 2**, **Shift = the dash/teleport technique** (`G.dashReq`), **Space = ultimate**, **F = auto-aim**, **LMB hold = the power's own channel** (see §4).
- Old weapons are **infusions** (src/fuse.ts, see docs/fusions.md), not powers: attached to a technique via level-up cards. `fuseCast(slot)` (imported as `infuse`) must be called whenever a technique fires; the LMB hold calls `fuseHold` through holds.ts. Infusions always fire at the aim point (`G.tgt`); any two on one technique form a named fusion (36 pairs).
- Pace is slow and readable: enemies telegraph attacks, cooldowns are long, one big effect at a time. World visuals stay dark/simple; **attack effects are where the detail goes.**

## 2. Files a new power `foo` must touch (checklist — all of them)
1. `src/vfx.ts`: add `PAL.foo = { core: [r,g,b], mid: [...], hot: [...] }` (values >1 are HDR; `hot` near-white). Add reusable primitives to vfx.ts when a visual could be reused (cube, galaxy, grid, portal, rift, spear, chains…). Never inline-copy a visual into the power file if another power could use it.
2. `src/foo.ts` exports exactly: `FOO` (`id, n, c (hex), d`), `FSTAGES` (9 entries `{n, s (short slot label), d}` — index = slot−1), state object, `resetFoo()`, `keepFoo()` (soft reset on rebirth), `takeFoo()` (sets `on=true, st=2`), `evolveFoo()`, `fooSlots()` (returns `[{k, n, cd, max, on}]` for the hotbar), `tickFoo(dt)`, `startFooUlt()`; plus `fooAbsorb(dmg)` if it has a defensive technique.
3. `src/holds.ts`: add a `kind === 'foo'` branch (the LMB-hold channel). Call it from `tickFoo`: `hold('foo', dt, pal, ang, sd(), AP);`
4. `src/ults.ts`: add the ultimate to `UD` (unique `id`, no `req`), a `castUlt` branch calling `startFooUlt()`, and the import. Ultimates must work **even if the power is not the main** (they are pickable from all). Keep state in the power's module and tick it every frame regardless of `on`.
5. `src/game.ts`: import; `fullReset` (`resetFoo()` on new run, `keepFoo()` on rebirth); `startPick` (add the option + `ultPick()` after `setMain(FOO.c, PAL.foo)`; the "none owned" condition must include `!FOO.on`); `mainSlots()` (add `fooSlots()`); `levelCards` (evolve/mastery card, label `UNLOCK [n]`); `update()` (`tickFoo(dt)` next to the other ticks); `ultPick` recommended id (`rid`); enemy-hit absorb chain `dAbsorb(vAbsorb(absorb(dmg)))` if defensive.
6. `src/main.ts`: add to the `sl` chain that builds the hotbar (`... : FOO.on ? fooSlots() : ...`).
7. `tools/bundle-offline.mjs`: add `'foo'` to `order`.
8. `rule.md`: add the power to §1 list and note anything new learned.

## 3. Standard tick skeleton (copy from `src/dust.ts` — the cleanest reference)
- `let AP = {x:0,y:0}` and set `AP = aim` every tick, where `let aim = G.tgt || G.aim;` (`G.tgt` is the auto-aim target when F is on and an enemy is in range, else the cursor; set once per frame in game.ts). **Every ground-target / direction / spawn position must use `AP`, never `G.aim` directly** (that was a bug: spells ignored auto-lock).
- Inputs: `(G.fire1 || pr(1) || G.auto)` for technique 1, `(G.spReq || pr(2))` for 2, `pr(n)` for 3–9, `(pr(k) || G.dashReq)` for the dash technique.
- Cooldowns: `KCD[]` base table, `use(n)` sets `k[n] = KCD[n] * cdm()` **and calls `infuse(n)`**; LMB/RMB cooldown variables must also call `infuse(1)` / `infuse(2)`. `cdm = cdMul() * 0.96^mast`. Damage base `sd() = (21 + 3.6*P.lv) * (1 + .15*mast)`.
- Charge: RMB hold scales technique 2 via `cm2()` (damage) and `sz(cm2())` (size); LMB charge is not used (LMB hold is the channel). `cm1()`/`cm2()` return 1 when not charged.
- Gate everything that needs the power with `S.on`-style flag, but let ultimates, projectiles and visuals keep ticking when they were started by an ultimate.
- Use `play = G.state === 'play' && dt > 0`; only advance timers/damage when `play`, but keep drawing.
- Enemy interaction helpers: `hurt(e, dmg, ox, oy, knock)`, `kill(e)`, `e.hold` (freeze seconds, only `e.type < 4`; bosses `type 4` use `e.sil` instead), `e.bleed`, `e.curse`, `e.chain`. Heal with `P.hp = Math.min(P.mhp, ...)`.
- Reset every array and timer in `soft()`.

## 4. LMB-hold channel (per power, different from the others)
- Shares the **focus pool** `H` in holds.ts: holding drains it (capacity `3 + .25*lv` seconds), damage multiplier `.25 + .75*focus`, refills after 0.5 s idle (rate `.25 + .02*lv`/s). No overheat/lockout.
- It must feel distinct from the power's tap attack and from the other powers' channels (Claws: siphon tendrils; Esperanza: sword volley; Void: follow-cursor singularity; Space: spatial tear; Dust: thin Jinton laser).

## 5. VFX rules ("attacks look amazing, world stays simple")
- Reuse vfx.ts primitives and the palette; write new primitives there, palette-driven so any power can reuse them with a different colour.
- **Layer every effect**: wide soft halo → coloured body → hot thin rim → particles → ground glow → impact. Then add fast sparks (speed ≥ 2× the body) and a short-lived second layer. More layers + faster particles = better.
- Ribbon kinds (fx.rib): 0 beam, 1 lightning, 2 trail, 3 glitch, 4 ink (black), 5 blade, **6 energy beam (flowing noise, pulses)**, **7 wisp/tendril with sparkles**. Black ink only reads over a glow: halo → black → rim (`stroke()` in vfx).
- Every attack needs: anticipation (form/telegraph), a payoff (flash/shake/shock ring/impact), and a tail (fade, embers). Use `impact()`, `addShock()`, `V.shake`, `V.flash` sparingly and scaled to the move's size.
- Particle budget: 9000 particles, 40000 ribbon vertices. Prefer a few big layered effects over hundreds of tiny ones; keep `fx.burst` counts small (it already multiplies ×1.8 and adds spark layers).
- Palette discipline: one hue family per power; `hot` is near white; never mix another power's colour.
- Black shapes are invisible on the dark floor; always give them a coloured halo/rim.

## 6. UI rules
- Obsidian + gold theme (see `index.html` CSS variables). No neon gradients. Serif display font. Hotbar slots show key, short name, cooldown veil, and `✦Infusion`.
- Slot labels (`s`) must be one short word. Card text: one sentence on what it does, plus any cost.
- Ultimate cards: the one matching the main power is shown first as RECOMMENDED (`rid` in `ultPick`).

## 7. Balance defaults
- Technique 1 ≈ 1× `sd()` per .5 s; technique 2 ≈ 3–4× `sd()` with a 6–7 s cooldown; utility techniques 4–14 s; ultimate = ~8–10× `sd()` area + control. Self-damage costs (HP) only where the power's theme demands it (Claws).
- No technique may make the screen unreadable for more than ~1.5 s.

## 8. Before publishing a new power
- [ ] Every item in §2 done; imports/exports consistent (name check passes).
- [ ] `node --check` passes on the built module script.
- [ ] Uses `AP` for all aiming; calls `infuse` for every technique; resets in `soft()`.
- [ ] Ultimate works without the power being main.
- [ ] Hold channel distinct and uses `H`.
- [ ] Described in the reply: keys, what each of the 9 techniques does, ultimate, hold channel, and that it was not run in a browser.

## Shared LMB/RMB cooldown (mandatory for every power)
- Techniques 1 (LMB) and 2 (RMB) share ONE cooldown (~.4–.65 s): using either blocks both. After the special line in the tick add `{ const m = Math.max(X.cd, X.sp); X.cd = X.sp = m; }` (claws: `C.cd[1]`/`C.cd[2]`).
- Because RMB is no longer slow, its damage goes through `cm2()`, which already includes `SPF = .4` (tap = 40%, full charge ≈ old strength). Always use `cm2()`/`sz(cm2())` for technique 2 damage/size.
- Otherwise players would stack every infusion on LMB.

## Text rules
- Power `d`: "<flavour>. TAP: … HOLD: … RMB: … Every level unlocks the next technique."
- Technique `d`: start with `[1] LMB.`/`[2] RMB.` for the first two (mention the hold/charge), then one plain sentence with the numbers (duration, count, cost). Passives start with "Passive:".

## Advanced VFX primitives (vfx.ts) — use these before inventing new visuals
- `shell(x,y,R,a,pal,t,seed,k)` glass energy dome (fresnel, flowing noise, chromatic rainbow rings, sparkles, lightning, curling base splash). `k=-1` steady (barriers/shields); `k∈[0,1]` plays the frame-by-frame sequence: star flash → bright dome → glass + core dot → shrink to a dot with sparkles. One-shot: `shellFx(x,y,R,pal,dur,seed)` (ticked by tickFuse). `dome()` now uses it.
- `runeRing(x,y,R,a,pal,t,n,seed)` ground magic circle (ground kind 7) + ring of floating glowing cards (`fx.pan`, max 48) + wisps. Use for locks, zones, domains.
- `cosmicEye(x,y,R,a,pal,t,seed)` nebula layers (ground kind 8), vortex core, almond plasma outline, radial `plasma()` bolts (ribbon kind 8), rock debris (particle kind 5.x) and star sparkles (particle kind 4). Use for ultimates.
- New kinds: orb 3 glass shell (t = solidity), ground 7 rune / 8 nebula, ribbon 8 plasma, particle 4 star / 5.x shard (fraction = seed), `fx.pan` panels.
- Every big effect should have a LIFE CYCLE (flash → bloom → hold → collapse → sparkle dust), not just appear/disappear.

## Update notes (mandatory)
- Every change to the game adds an entry (newest first) to `NOTES` at the top of `src/ui.ts`: bump the version, tag items NEW / CHANGED / FIXED, ONE SHORT line each (max ~8 words, plain words, no explanations). The user reads them on the start screen to see what changed.

## Sandbox
- Every new power must be added to `POW` in `src/sandbox.ts` and to the `M` table in `sbPower()` (game.ts); new ultimates appear automatically from `UD`; new infusions from `WD`.

## Screen distortion (lens)
- `lens(x,z,R,strength,ring?)` (call every frame; it eases in and out by itself; ring=true for anything centred on the player so the player is never warped; max 6) pulls + swirls the picture around a world point; `lensPulse(x,z,R,s,dur)` is a one-shot expanding pulse. Built into blackHole/eclipse/galaxy/portal/shell. Every power's special (RMB) and every ultimate must use one (post.frag `uLens`).

## Technique FX (src/tfx.ts)
- Every technique on keys 3-9 gets a signature flourish from `techFx(power, slot, aim)`, called from the power's `use()`. Add a line to the table there when adding a technique. Primitives: tFan, tBolts, tStrike, tCage, tDash, tOrbit, tSweep, tWall, tImplode, tNova.

## Light and shadow
- Effects light the world automatically: `fx.gnd/pil/orb/rib` and big soft particles call `fx.lit()` (max 16 per frame, strongest win). The floor (grid.frag) and enemies (enemy.frag) read `uL/uLC`. Contact shadows are one instanced mesh in scene.ts. Do not add per-effect lights by hand unless an effect has no ground/pillar/ribbon.

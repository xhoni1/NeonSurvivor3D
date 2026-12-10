# Powers reference

## Module anatomy (cleanest example: `src/dust.ts`; newest: `src/shrine.ts`)
Exports `FOO` (id, n, c colour, d description), `FSTAGES` (9 techniques: n name, s HUD short name, d description), state object, `resetFoo / keepFoo / takeFoo / evolveFoo`, `fooSlots()` (HUD), `tickFoo(dt)`, `startFooUlt()`. Aim point: `AP = G.tgt || G.aim` (G.tgt = auto-aim). `use(n)` calls `infuse(n)` (infusions) and `techFx(power, n, AP)`. Cooldown = base * `cdMul()`; strength `cm1()`/`cm2()` (hold-charge), size `sz()`. Damage via `hurt(e, dmg, fromX, fromY, knockback)`.
Per-power `FREE` = slots unlocked from the start; `rdy(n)` honours it; `evolve…` skips free slots; `take…` sets `G.blockSlot`.

## Wiring checklist for a NEW power (all required)
1. `src/vfx.ts`: `PAL.foo = {core, mid, hot}` (HDR values).
2. `src/foo.ts` (new module) + add to `order` in `tools/bundle-offline.mjs` (after `dust`, before `ults`).
3. `src/holds.ts`: branch `kind === 'foo'` + `hold('foo', …)` call in the module.
4. `src/tfx.ts`: palette map entry (`foo: PAL.foo`) and `T('foo3')…T('foo9')` flourish lines.
5. `src/ults.ts`: `UD` entry (next free id), `castUlt` branch (`k === id`), import `startFooUlt`.
6. `src/game.ts`: imports; `fullReset` reset (+ keep on rebirth); `startPick` option (`opts.push` with `takeFoo(); setMain(col, PAL.foo); ultPick()`, and add `&& !FOO.on` to the "no main power yet" condition); `mainSlots`; `levelCards` evolve/mastery card; tick call in update; `ultPick` `rid`; sandbox power table `M` (take/evolve/def/palette) and `sbRefresh`; damage-absorb chain if the power has a shield (`shAbsorb(dAbsorb(vAbsorb(absorb(dmg))))`).
7. `src/main.ts`: HUD slot chain `sl` (`… : FOO.on ? fooSlots() : []`).
8. `src/sandbox.ts`: `POW` list entry.
9. `src/ui.ts`: NOTES entry. 10. `rule.md`/docs if wanted.

## Per-power table (slots = technique numbers 1–9)
| Power | Dash (Shift) | Block (E) | FREE from start | Notes |
|---|---|---|---|---|
| Claws of Anguish | 7 Dance of Suffering | 5 Blood Shield | [5,7] | HP-cost blood magic; LMB hold = siphon tether |
| Esperanza | 7 Phase Blink | none | [7] | has `trySave()` auto-revive at stage 9 |
| Void Sovereign | 7 Abyssal Descent | 5 Defensive Construct | [5,7] | `vAbsorb` shards block attacks |
| Space Law | 5 Spatial Translation | 3 Spatial Barrier | [3,5] | Absolute Positioning makes 1/4 teleports free |
| Dust Release | none | 8 Disintegration Barrier | [8] | `dAbsorb` |
| Cursed Blood Shrine | 5 Black Flash lunge | 6 Blood Shield | [5,6] | `shAbsorb` |
| Mia | 5 Dimensional Step | 6 Energy Absorption | [5,6] | `mAbsorb`; Void Orb/telekinesis hold, Black Hole, Constellation Lance, Void Illusions, Void Dragon, Shadow Phoenix, Star Devourer |
| Aethora | 5 Soul Walk | 4 Soul Shield | [4,5] | `aAbsorb`; RMB hold = Soul Harvest (ring of giant ghost hands, 14 targets); LMB hold = soul clock; 3 Life Drain, 6 Restless Legion, 7 Hourglass Stasis, 8 Wailing Banshee, 9 Reaping |

## Charged RMB specials (`src/rmbx.ts`) and Mia/Aethora (v0.31)
Charged RMB (hold, release): Claws Crimson Coronation (3 rings of blood thorns, heals), Esperanza Dawn Rain (34 falling swords + colossal sword), Void Sovereign Abyssal Maw (pit + chains + eruption), Space Law Dimensional Fold (4 reality cuts), Dust Cube Storm (cube tornado), Shrine Dismantle Storm (cut hail + cross-cut), Mia Galactic Triad (3 orbiting black holes merge), Aethora Soul Harvest (ring of giant ghost hands).

## Mia and Aethora (v0.31)
Both follow the module anatomy above. Mia: `PAL.mia` core [2.0,.06,.3] mid [.7,.01,.17] hot [3.0,2.0,1.05] (crimson, black, gold). Aethora: `PAL.aethora` core [.2,2.2,.55] mid [.03,.7,.2] hot [3.0,2.4,.8] (toxic green, black, gold). Absorb chain in `game.ts` (enemy hit): `aAbsorb(mAbsorb(shAbsorb(dAbsorb(vAbsorb(absorb(dmg))))))`. Ultimates: id 11 Beyond All (eclipse, meteors, void dragons, a phoenix, final collapse), id 12 Midnight = Soul Harvest Storm (4.4s: every soul on screen streams into a soul tornado above you, drains + holds enemies, then a giant slam with banshee scream + 14 hunting spirits; NO clock, the owner rejected the clock and Reaper versions). Both set `G.blockSlot` in `take…()` (Mia 6, Aethora 4). Mia hold (holds.ts `'mia'`): 5 orbs + pentagram constellation; Aethora hold (`'aethora'`): clock whose minute hand rips souls. Shared cooldown pattern: `rdy(n)`/`use(n)` with `KCD` base cooldowns. `FREE` lists: Mia [5,6], Aethora [4,5].

## Cursed Blood Shrine (Sukuna-style) — design
Palette `PAL.shrine` = core [2.3,.02,.1], mid [.8,0,.07], hot [2.6,.5,.38] (deep blood red, black ink, small white-hot accents). Colour 0xe0143c. File `src/shrine.ts` (+ `holds.ts` branch, `vfx.ts` slash, `tfx.ts` lines, `ults.ts` id 10).
| Key | Technique | Behaviour |
|---|---|---|
| LMB tap | Blood Projectile | flying crescent blade (halo/black body/red edge/white rim), widening blood trail, droplets, pierces 3, slashes each enemy passed |
| LMB hold | Dismantle (in holds.ts) | judgement circle at cursor (240r) with rotating notches; 4 nearest enemies get lock-on rings then X-cuts + damage |
| RMB | Blood Binding | blood pool spreads; twin tendril helices spiral up around each enemy (≤14), enemies held (bosses slowed); squeeze, then 2 cuts each + blast |
| 3 | Blood Spear | heavy lance, pierces line, detonates at end; costs 2% HP |
| 4 | Piercing Blood | fan of 9 needles; 2% HP |
| 5 / Shift | Black Flash: Crimson Dismantle | charge -> lunge -> black lightning with crimson edge + Shrine blast; invulnerable while lunging; heals 6% (impact frame once) |
| 6 / E | Blood Shield | rotating blood shield 7s, absorbs damage then bursts |
| 7 | Cleave | warning hairline, then huge cross-cut (+2 flank cuts), extra damage vs durability, per-enemy cuts, crescent sweep |
| 8 | Blood Tendril Trap | web of blood 6s, slows and shreds |
| 9 | Shrine Barrage | red circle telegraph then volleys of 3 parallel cuts; 2% HP |
| Space | **Malevolent Shrine** (ult id 10) | domain disc anchored where cast (R=540): black field, red rim, 8 rising pillars, nonstop cuts for 8s, Black Flash on nearest enemy every 1.5s, heal 3%/s, move speed x1.4, ends with huge cross-cut + blast |
Known tuning risks: Black Flash brightness (was a white blob once, fixed), ultimate density/performance (≤90 slashes alive), tendril thickness on small enemies.

## Other powers — where to look
Each has its techniques in its `…STAGES` array (name, HUD label, description) at the top of its file; ultimates in `ults.ts` `castUlt`; LMB holds in `holds.ts`; per-technique flourishes in `tfx.ts`. Details of the old powers are in `../docs/engine-guide.md` and `../docs/changelog.md`.

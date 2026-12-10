# Engine & VFX guide (how the game really works)

Read this + `rule.md` before adding a power. `rule.md` = the rules/checklist; this file = how the pieces fit and how to make effects look great.

## 1. Frame loop (main.ts → game.ts)
`loop(now)`: `stepFrame` (ultimate cutscene may slow time) → `fx.begin()` (clears per-frame buffers) → `update(dt)` (all `tickXxx`, enemies, spawns) → `updateVisuals` (camera, enemy/gem meshes, post uniforms) → `fx.end()` (uploads buffers) → `render()`.
**Everything visual is immediate-mode: you re-submit every effect every frame.** A power keeps arrays of live things (`LN`, `CB`, `WV`…), and each tick loops them, advances `t`, applies damage, and re-emits the drawing calls. Nothing persists on the GPU between frames. If you stop calling `fx.rib/gnd/...`, it vanishes instantly — so fade by scaling alpha, never by just stopping.

## 2. Coordinates
Ground plane is XZ. In game code the ground "y" is passed as the **z** argument: `fx.gnd(x, z, ...)`, `fx.p(x, HEIGHT, z, ...)`, `fx.rib([x, HEIGHT, z, ...])`. Height 0 = floor, ~20 = player/chest height. Camera is a tilted perspective looking down at the player (`cam.position = (P.x, 590, P.y+300)`). Enemies have `x,y` (y = ground z).

## 3. The five draw primitives (fx.ts) — budgets are hard caps
| call | what | cap |
|---|---|---|
| `fx.p(x,y,z, vx,vy,vz, life,size, col, kind, drag, grav, a)` | particle. kind 0 soft glow, 1 square, 2 spark streak, 3 ring, 4 four-point star, 5.x shard (fraction = seed) | 9000 ring buffer |
| `fx.burst(...)` | many particles (×1.8 + extra white sparks) | ≤120 per call |
| `fx.rib(pts, w0, w1, col, a, kind, taper)` | camera-facing ribbon through `[x,y,z,...]`. kinds 0 beam, 1 lightning, 2 trail, 3 glitch, 4 ink(black), 5 blade, 6 flowing energy, 7 wisp/sparkles, 8 plasma. taper>0 = lens shape | 40000 verts (~108 per 19-pt ribbon) |
| `fx.gnd(x,z,r,col,a,kind,t,seed,rot,y)` | floor quad (circular, shader decides look). kind 0 soft disc, 1 ring, 2 rune/sigil, 3 smoke, 4 dashed target, 5 spiral galaxy/vortex, 6 glitch cells, 7 magic circle, 8 nebula | 800 |
| `fx.pil(x,z,rad,h,col,a,t,seed)` | vertical light pillar | 160 |
| `fx.orb(x,y,z,r,col,a,kind,t,seed)` | sphere: 0 aegis veins, 1 erasure, 2 striped, 3 glass shell | 24 |
| `fx.pan(...)` | floating glowing rune card | 48 |
Colours are **HDR**: values >1 are fine and wanted (core ≈ 2.7, hot ≈ 3). Additive-ish premultiplied blending + UnrealBloom turns >1 into glow. Output per fragment is clamped to 24 and NaN/inf pixels are discarded (v0.29). `fx.am` = global alpha multiplier (holds use it); `fx.tint` remaps hue to the power's palette (use `fx.tint=null` for fixed colours like chromatic-aberration RGB fringes, then restore).
Every ground/pillar/orb/big-particle/ribbon also registers a **dynamic light** (`fx.lit`, 16 max) that lights the floor and enemies automatically — don't add lights by hand.

## 4. Post-processing (shaders/post.frag.glsl) — the "screen magic"
Driven by `V` in core.ts and helpers in vfx.ts/scene.ts:
- `lens(x,z,R,strength,ring?)` call EVERY frame it should exist (eased in/out, max 6); `lensPulse` = one-shot expanding warp. Use on every special/ultimate.
- `addShock(x,z,r0,speed,strength,life)` expanding refraction ring (max 4).
- `V.flash` (white lift), `V.shake`, `V.ab` (chromatic aberration), `V.gl` (glitch), `V.pinch` (suck-in), `V.zoom`.
- `impact(x,y,t,pal)` = shared "impact frame": screen goes inverted/black-white for ~0.09s + starburst. **Use sparingly**; it's a big deal.
- Ultimate cutscene (`seqTick` in ults.ts): zoom → inverted frames → slash → `castUlt`. Set `V.inv` 1 = threshold B/W, 2 = inverted colours.

## 5. The look: how existing effects are built (copy this recipe)
Layer order for any attack: **wide soft halo → coloured body → black ink core (only over a glow) → hot thin rim → particles → ground glow → impact**. Add fast sparks (≥2× body speed) and a short second layer.
Reusable primitives (all palette-driven, in vfx.ts): `stroke` (halo+black body+rim), `crescent`, `lance`, `spikes`, `ringBurst`, `gush`, `dome`/`shell`/`shellFx` (glass dome with life cycle), `runeRing`, `cosmicEye`, `plasma`, `wings`, `starburst`, `beam`, `trail`, `helix`, `sword`/`swordUp`, `spearV`, `blackHole`, `eclipse`, `chains`, `galaxy`, `grid`, `portal`, `rift`, `constellation`, `ghost`, `cube`, `pop`, `mark`, `sigil`. tfx.ts has queue-based flourishes for techniques 3-9: `tFan, tBolts, tStrike, tCage, tDash, tOrbit, tSweep, tWall, tImplode, tNova`.
Palettes: `PAL.x = {core, mid, hot}` in vfx.ts (HDR RGB arrays). `palFromHex(0xRRGGBB)` makes one from any colour. One hue family per power; `hot` near-white.
**Life cycle rule:** every big effect = anticipation (telegraph, 0.1–0.5s) → flash/bloom → hold → collapse → sparkle dust. Don't just appear/disappear.
**Variation:** jitter ribbon points with `Math.random()` per frame for crackle; seed-based hash for stable shape (see `rift`). Chromatic split = 3 offset ribbons in R/G/B with `fx.tint=null`.

## 6. Power module anatomy (dust.ts is the cleanest; all 5 follow it)
Exports: `FOO {id,n,c,d}`, `FSTAGES[9]`, state `S {on,st,mast,cd,sp,k[],...}`, `resetFoo/keepFoo/takeFoo/evolveFoo`, `fooSlots()`, `tickFoo(dt)`, `startFooUlt()`, optional `fooAbsorb`.
`tickFoo`: set `AP = G.tgt || G.aim` (always aim with AP); handle input (`G.fire1/pr(1)`, `G.spReq/pr(2)`, `pr(3..9)`, `G.dashReq`); `hold('foo',dt,pal,ang,sd(),AP)`; shared LMB/RMB cooldown line; per-technique `use(n)` (sets cooldown, calls `infuse(n)` + `techFx('foo',n,AP)`); then per-entity loops (move → damage → draw → splice when done). `hurt(e,dmg,fromX,fromY,knockback)`, `kill(e)`, `e.hold` (freeze), `e.sil` (silence/slow bosses), `e.bleed`, `e.curse`, `e.slow`.
Wiring checklist (grep "dust"/"Dust" to see every spot): vfx.ts PAL · foo.ts · holds.ts branch · tfx.ts palette map + `T('foo3')…` lines · ults.ts UD + castUlt + import · game.ts (imports, fullReset/keep, startPick, mainSlots, levelCards, update tick, ultPick rid, sbPower M-table, sbRefresh) · main.ts slot chain (2 places: `sl` HUD) · sandbox.ts `POW` · tools/bundle-offline.mjs `order` (after dust, before ults) · ui.ts NOTES · rule.md.
Bundler constraint: modules in `order`, a module may only import earlier ones (no cycles). `game.ts` imports everything; powers must not import game.

## 7. Performance rules of thumb (target 60fps on a laptop)
- Prefer few big layered effects over hundreds of tiny ones. A ribbon of 19 points ≈ 108 verts; budget 40000 total.
- Particles: ≤ ~40 per effect per frame; use `kind 4/5` for sparkle instead of many glows.
- Guard against empty lists / zero lengths (`|| 1` on hypot) — NaN positions poison the bloom.
- Frame time adaptive quality: `fx.q` drops particle spawn probability automatically when fps is low.
- Use `play` (= `G.state==='play' && dt>0`) so effects freeze correctly on pause/cutscene but keep drawing.

## 8. Known gotchas
- Black ink ribbons need a glow behind them; never draw ink alone.
- Always use `AP` not `G.aim` (auto-aim).
- Ultimates must work when the power isn't main; keep their state alive in `tickFoo` regardless of `on`.
- `impact()` + `V.flash` stack: use one big flash per technique max.
- Update `docs/changelog.md`/`NOTES` and test in the sandbox (every power/ult/infusion appears there).

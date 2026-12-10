# Engine & effects cheat-sheet (short; full manual = `../docs/engine-guide.md`)

## Rendering model
- three.js 0.187 `WebGLRenderer`, HDR (HalfFloat) target, UnrealBloom, custom post shader (`src/shaders/post.frag.glsl`): lens warps (`lens`, `lensPulse`), shocks (`addShock`), `V.flash/shake/ab/gl/pinch/zoom/inv` (inv = impact frame), ACES tone map, split-tone grade, vignette. Colours above 1.0 are intentional (bloom). Blend is premultiplied additive.
- **Immediate mode:** every effect is re-submitted EVERY FRAME through the `FX` class (`src/fx.ts`) via `ctx.fx`. Persistent effects keep state lists in their module and redraw each frame.
- Draw primitives & caps: particles `fx.p`/`fx.burst` (**30,000** ring buffer; kinds 0 soft, 1 square, 2 spark, 3 ring, 4 star, 4.25 streak (auto), 5.x shard) · ribbons `fx.rib(pts,w0,w1,col,a,kind,taper)` (40,000 verts; kinds 0 beam,1 lightning,2 trail,3 glitch,4 ink(black),5 blade,6 energy,7 wisp,8 plasma) · ground quads `fx.gnd` (800; kinds 0 glow,1 ring,2 sigil,3 black smoke,4 dashed,… up to 8) · pillars `fx.pil` (160) · orbs `fx.orb` (24; kind 3 glass shell) · panels `fx.pan` (48) · dynamic lights `fx.lit` (16, added automatically).
- Ground plane is XZ; game "y" is passed as the z argument. Camera is a tilted perspective above the player.

## Reusable helpers (use these, don't reinvent)
- `src/vfx.ts`: `PAL.*` palettes ({core, mid, hot}), `stroke`, `ink`, `crescent`, `lance`, `spikes`, `splat`, `ringBurst`, `gush`, `dome`, `shell/shellFx`, `lens`, `lensPulse`, `sigil`, `runeRing`, `pop`, `impact` (full-screen impact frame; use sparingly), `starburst`, and **`slash/tickSlashes/clearSlashes`** (Sukuna-style cut, see below).
- `src/tfx.ts`: numbered-technique flourishes (`techFx(power, n, aim)`; `tNova`, `tCage`, `tDash`, `tFan`, `tOrbit`, `tSweep`, `tImplode`, …). `src/holds.ts`: LMB-hold channels per power (`hold('power', dt, pal, ang, base, aim)`).
- Layered-effect recipe: wide soft halo → coloured body → black ink core → thin hot rim → particles → ground glow → impact. Give every big effect a life cycle: telegraph, flash, hold, collapse, sparkle dust.

## Changes made in v0.30 (engine level)
1. **Particle upgrade (`src/fx.ts`, `shaders/particle.vert/frag.glsl`, `scene.ts`)**: particles were GL points (size limit 140px, 9,000 ring, full-buffer upload). Now instanced quads: size cap 240px, ring 30,000, only the dirty slice is uploaded, `instanceCount` follows a high-water mark. Sparks (kind 2) spawned with speed > 130 become **kind 4.25 streaks** automatically: stretched along their on-screen velocity (longer when faster) with a bright head. `burst()` max 180. New uniform `uRes` set in `scene.ts`. (Simulation was already GPU-side/closed-form in the vertex shader: position = origin + v*(1-e^{-d t})/d, gravity on y.)
2. **NaN/inf protection** in all fragment shaders (discard bad pixels, clamp to 24) + NaN-safe `normalize` in orb/pillar.
3. **`slash()` (vfx.ts)**: hairline shoots out in 45ms, gapes open (black fissure with red lips, sparks), seals slowly, leaves a floor scar (0.9s). Max 90 alive. Ticked by `tickSlashes(dt)` inside `tickShrine`. Used by Shrine techniques and `holds.ts` Dismantle.
4. **Universal hit/kill feedback (`core.ts` `hurt`/`kill`)**: per-hit flash + 3 streak sparks in the main power's `G.pal.hot` colour (throttled 0.07s per enemy via `e.ht`), death ring pulse + streak sparks + spinning shards (kind 5.x) in enemy colour.
5. **Dash/block**: `FREE` slot lists per power module; `G.blockSlot` set by each `take…()`; `main.ts` E key pushes it into `G.cast`.

## Changes made in v0.31 (engine level)
- New shared helpers in `vfx.ts`: `constellation(pts, pal, a, t, closed)` (twinkling stars joined by thin gold ribbons), `accretion(x, y, R, pal, a, t)` (black hole disc: lens, haze, slanted rings, spiral arms, photon ring, inward streaks), `specter(x, y, h, hd, env, t, pal, sc)` (NOT `ghost`, which is the older Space Law clone helper) (hooded ribbon ghost with gold eyes), `clockFace(x, y, R, pal, a, t, ang)` (ground clock with ticks and hands), `soulWisp(x, y, healFrac)` + `tickWisps(dt, tx, ty)` (soul flames that fly to the caster and return healing).
- `hurt()` in `core.ts` multiplies damage by `G.infDmg` (infusion stacking).
- `fuse.ts`: `syncInf()`, `infAm()` (infusion dimming), `fuseHold`/`tickFuse` wrap their inner functions to scale `fx.am`.
- `post.frag.glsl`: colour-preserving highlight shoulder before `aces`; `scene.ts` bloom base 0.3.

## Later v0.31 engine notes
- `src/rmbx.ts` (module order: after `holds`, before `claws`): charged-RMB specials for the six older powers; per-power charge-up visuals are drawn from `tickRmbx`.
- `soulWisp(x, y, heal, xp)`: wisps can carry XP; `G.addXp` is set in `game.ts`.
- Do NOT export two functions with the same name from `vfx.ts` (the later one silently wins).
- When a big effect looks like a hard-edged circle or polygon: it is usually a flat `fx.gnd` plate raised high or a ribbon with too few points; use particles/smoke or more points.

## Known engine limits
Ribbons are rebuilt on the CPU each frame (40k vertex cap, `fx.rib` skips when full). Dynamic lights capped at 16. A shader error would break all particles: always check the console after touching `*.glsl`.

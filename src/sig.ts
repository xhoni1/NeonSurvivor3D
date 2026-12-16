// Signature technique effects: flourishes that belong to ONE power each, so powers stop sharing the same rune-ring / orbiting-panel look.
// Each primitive is queued with sigXxx(...) and drawn every frame by tickSig(dt) (called from tickTfx). Add new powers' motifs here.
// Claws of Anguish: living blood. Veins that pulse, thorns that burst from the floor, drops that stream home, a spray trail.
import { P, G, ctx, rnd, TAU } from './core';
import { spawnGd } from './gdfx';
import { type Pal } from './vfx';

type S = { k: string; t: number; dur: number; a: any };
const Q: S[] = [];
const add = (k: string, dur: number, a: any) => { if (Q.length < 90) Q.push({ k, t: 0, dur, a }); };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function clearSig() { Q.length = 0; }
/** deterministic pseudo-random from a seed, so a vein network keeps its shape from frame to frame */
const hr = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** a heartbeat vein network spreading over the floor from (x,y); pulses of light run outward along every vein */
export function sigVeins(x: number, y: number, R: number, pal: Pal, dur: number, follow = false) { add('veins', dur, { x, y, R, pal, follow, s: Math.random() * 90 }); }
/** curved thorns bursting from the floor on a ring, bending inward over the middle */
export function sigThorns(x: number, y: number, R: number, n: number, H: number, pal: Pal, dur: number) { add('thorns', dur, { x, y, R, n, H, pal, s: Math.random() * 90 }); }
/** drops that stream from each point back to the player, like blood being drawn home */
export function sigDrain(tg: { x: number; y: number }[], pal: Pal, dur: number) { add('drain', dur, { tg: tg.map(e => ({ x: e.x, y: e.y })), pal, s: Math.random() * 90 }); }
/** a splattering trail along a dash: wobbling ink body, drops thrown off to both sides */
export function sigSpray(x0: number, y0: number, x1: number, y1: number, pal: Pal) { add('spray', .7, { x0, y0, x1, y1, pal }); }

// Esperanza: dawn light. Sunburst rays, drifting feathers, a light-blade blink.
/** sunburst: rays of light fanning out over the floor from (x,y), slowly turning */
export function sigRays(x: number, y: number, R: number, pal: Pal, dur: number, follow = false) { add('rays', dur, { x, y, R, pal, follow, s: Math.random() * 9 }); }
/** feathers of light thrown up from (x,y) that sway down again */
export function sigFeathers(x: number, y: number, R: number, n: number, pal: Pal, dur: number) { add('feathers', dur, { x, y, R, n, pal, s: Math.random() * 90 }); }
/** blink: a clean blade of light between two points, feathers left at both ends */
export function sigBlink(x0: number, y0: number, x1: number, y1: number, pal: Pal) { add('blink', .7, { x0, y0, x1, y1, pal }); }

// Cursed Blood Shrine: a shrine's own language. Torii gates, red cleave slashes, rising embers.
/** a torii gate standing at (x,y), facing angle `ang`, that burns away over `dur` */
export function sigTorii(x: number, y: number, ang: number, w: number, pal: Pal, dur: number) { add('torii', dur, { x, y, ang, w, pal }); }
/** quick red cleave slashes flickering at random angles inside radius R */
export function sigSlashes(x: number, y: number, R: number, n: number, pal: Pal, dur: number) { add('slashes', dur, { x, y, R, n, pal, s: Math.random() * 90 }); }
/** embers drifting up from a ring of radius R */
export function sigEmbers(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false) { add('embers', dur, { x, y, R, n, pal, follow, s: Math.random() * 90 }); }

/** short ground impact: jagged cracks race out from (x,y), a ring expands, debris jumps. Lasts ~0.7s. */
let lx = 0, ly = 0, lt = 0, lg = 0;
const hex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v * 110))).toString(16).padStart(2, '0')).join('');
/** ground damage in the style of molten fissures: bright cracked plates, a smoke ring, rising sparks, then a scar that cools. Big hits also play the library's magma-fissure tinted in the power's colour. */
export function sigImpact(x: number, y: number, R: number, pal: Pal, heavy = false, small = false) {
  const n = performance.now(); if (n - lt < 350 && Math.hypot(x - lx, y - ly) < 70) return; lt = n; lx = x; ly = y; R = Math.min(R, 320);
  add('impact', heavy ? 1.1 : .8, { x, y, R, pal, heavy, small, s: Math.random() * 90 }); sigScar(x, y, small ? R * .9 : R, pal, heavy);
  if (heavy && !small && n - lg > 1400) { lg = n; spawnGd('magma-fissure', x, y, { r: R * 1.1, color: hex(pal.core), speed: 1.15, max: 3 }); }
}
/** lasting ground damage: a scorched crater with cracks that glow, cool, then fade (4-6s). Oldest scars are dropped first. */
export function sigScar(x: number, y: number, R: number, pal: Pal, heavy = false) { add('scar', heavy ? 7 : 5, { x, y, R: Math.min(R, 300) * .8, pal, s: Math.random() * 90 }); }
/** lasting gash: a jagged cut torn into the floor from (x0,y0) to (x1,y1) that glows, cools and fades (3-4s) */
export function sigGash(x0: number, y0: number, x1: number, y1: number, pal: Pal, w = 12) { add('gash', 3.6, { x0, y0, x1, y1, pal, w, s: Math.random() * 90 }); }

// Void Sovereign: warped space. Tears in the floor that bleed violet light, and streaks pulled into a point.
/** a tear in space: a jagged black slit with bright, bent edges, from (x,y) along `ang`, length L. It twitches, then seals. */
export function sigRift(x: number, y: number, ang: number, L: number, pal: Pal, dur: number) { add('rift', dur, { x, y, ang, L: Math.min(L, 480), pal, s: Math.random() * 90 }); }
/** streaks of light dragged inward to (x,y) from radius R, like space being sucked into a point */
export function sigPull(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false) { add('pull', dur, { x, y, R: Math.min(R, 300), n, pal, follow, s: Math.random() * 90 }); }

// Space Law: cut space. Standing panes of sliced space, drifting glass shards, portals.
/** a standing pane of cut space centred at (x,y), facing `ang`: a glowing frame with a faint glassy fill that shears slightly */
export function sigPlane(x: number, y: number, ang: number, w: number, h: number, pal: Pal, dur: number) { add('plane', dur, { x, y, ang, w, h, pal, s: Math.random() * 90 }); }
/** glass shards hanging in the air around (x,y), slowly turning; `spin` swirls them */
export function sigShards(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false, spin = .5) { add('shards', dur, { x, y, R: Math.min(R, 260), n, pal, follow, spin, s: Math.random() * 90 }); }
/** a portal: a standing ring of light with a dark mouth, opened at (x,y) facing `ang` */
export function sigPortal(x: number, y: number, ang: number, R: number, pal: Pal, dur: number) { add('portal', dur, { x, y, ang, R, pal, s: Math.random() * 90 }); }

// Dust Release: golden sand. Rising spirals of grains, cubes that fall and shatter, a wave of sand.
/** immediate-mode sand spiral: `n` helices of grains rising from (x,y) to height H, radius R at the base, tightening upward */
export function drawSpiral(x: number, y: number, R: number, H: number, pal: Pal, al: number, T: number, n = 3) {
  const f = ctx.fx;
  for (let h = 0; h < n; h++) { const pts: number[] = [], dir = h % 2 ? -1 : 1; for (let k = 0; k <= 18; k++) { const u = k / 18, a = T * 2.4 * dir + h * TAU / n + u * 5.5 * dir, r = R * (1 - u * .55) * (.92 + .08 * Math.sin(T * 5 + k)); pts.push(x + Math.cos(a) * r, 4 + u * H, y + Math.sin(a) * r); }
    f.rib(pts, 9, 1, pal.mid, .45 * al, 0, 0); f.rib(pts, 3.5, .5, pal.core, .85 * al, 0, 0);
    const u = (T * .8 + h * .33) % 1, a = T * 2.4 * dir + h * TAU / n + u * 5.5 * dir, r = R * (1 - u * .55); f.p(x + Math.cos(a) * r, 4 + u * H, y + Math.sin(a) * r, 0, 0, 0, .12, 12, pal.hot, 1, 0, 0, al); }
}
/** a rotating wireframe cube at height h */
function wireCube(x: number, h: number, z: number, s: number, rot: number, pal: Pal, al: number) {
  const f = ctx.fx, c = Math.cos(rot), sn = Math.sin(rot), V: number[][] = []; for (let i = 0; i < 8; i++) { const px = (i & 1 ? 1 : -1) * s, py = (i & 2 ? 1 : -1) * s, pz = (i & 4 ? 1 : -1) * s; V.push([x + px * c - pz * sn, h + py, z + px * sn + pz * c]); }
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const j = i | b; f.rib([...V[i], ...V[j]], 3, 3, pal.core, .85 * al, 0, 0); }
  f.p(x, h, z, 0, 0, 0, .1, s * 1.6, pal.mid, 0, 0, 0, .35 * al);
}
/** a spiral of sand that rises at (x,y) and lasts `dur` */
export function sigSpiral(x: number, y: number, R: number, H: number, pal: Pal, dur: number, follow = false) { add('spiral', dur, { x, y, R: Math.min(R, 200), H, pal, follow }); }
/** cubes of sand falling onto the area around (x,y); each lands, shatters to dust and fades */
export function sigCubes(x: number, y: number, R: number, n: number, pal: Pal, dur: number) { add('cubes', dur, { x, y, R: Math.min(R, 240), n, pal, s: Math.random() * 90 }); }
/** a wave of sand streaking forward from (x,y) along `ang`, `width` wide, travelling `dist` */
export function sigSandWave(x: number, y: number, ang: number, width: number, dist: number, pal: Pal) { add('sandwave', .95, { x, y, ang, width, dist, pal, s: Math.random() * 90 }); }

// Aethora: souls. Ghost hands that rise out of the floor, and soul wisps that drift on curling tails.
/** one ghostly hand: a forearm rising from the floor at (x,y) that reaches toward `ang` and opens its fingers */
export function drawHand(x: number, y: number, ang: number, size: number, rise: number, open: number, pal: Pal, al: number, T: number, seed: number) {
  const f = ctx.fx, c = Math.cos(ang), s = Math.sin(ang), arm: number[] = [];
  for (let k = 0; k <= 8; k++) { const u = k / 8; arm.push(x + c * u * size * .7 * rise + Math.sin(T * 3 + seed + u * 4) * 5 * u, 6 + Math.pow(u, .8) * size * 1.1 * rise, y + s * u * size * .7 * rise); }
  f.rib(arm, size * .34, size * .2, pal.mid, .45 * al, 7, 1); f.rib(arm, size * .16, size * .1, pal.core, .85 * al, 7, 1);
  const tx = arm[24], ty = arm[25], tz = arm[26];
  for (let fi = 0; fi < 4; fi++) { const sp = (fi - 1.5) * .5 * open, fa = ang + sp, fl = size * (.42 + (fi === 0 || fi === 3 ? -.08 : .06)) * rise, pts = [tx, ty, tz, tx + Math.cos(fa) * fl * .6, ty + fl * .35, tz + Math.sin(fa) * fl * .6, tx + Math.cos(fa + .5 * open) * fl, ty + fl * .45 - fl * .25 * open, tz + Math.sin(fa + .5 * open) * fl];
    f.rib(pts, size * .09, size * .03, pal.core, .85 * al, 7, 1); }
  f.p(tx, ty, tz, 0, 0, 0, .1, size * .5, pal.hot, 0, 0, 0, .35 * al);
}
/** ghost hands rise from the floor on a ring of radius R around (x,y), reach inward, then sink away */
export function sigHands(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false) { add('hands', dur, { x, y, follow, R: Math.min(R, 260), n, pal, s: Math.random() * 90 }); }
/** soul wisps: glowing heads on curling tails drifting up and around (x,y) */
export function sigWisps(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false) { add('wisps', dur, { x, y, R: Math.min(R, 260), n, pal, follow, s: Math.random() * 90 }); }

// Mia: constellations. Stars that light one by one and join into gold threads, hexagram wards.
const star = (x: number, h: number, z: number, s: number, pal: Pal, al: number, rot: number) => { const f = ctx.fx; for (let k = 0; k < 2; k++) { const a = rot + k * .7854, c = Math.cos(a) * s, sn = Math.sin(a) * s; f.rib([x - c, h, z - sn, x + c, h, z + sn], 3, 3, pal.core, .9 * al, 0, 1); } f.p(x, h, z, 0, 0, 0, .1, s * 1.1, pal.hot, 4, 0, 0, al); };
/** a constellation of `n` stars around (x,y) that light one after another and join into gold threads; `inward` pulls the stars into the centre at the end */
export function sigStars(x: number, y: number, R: number, n: number, pal: Pal, dur: number, follow = false, inward = false) { add('stars', dur, { x, y, R: Math.min(R, 240), n, pal, follow, inward, s: Math.random() * 90 }); }
/** stars strung along a line from (x0,y0) to (x1,y1), lighting in order and joined by a thread */
export function sigStarLine(x0: number, y0: number, x1: number, y1: number, n: number, pal: Pal, dur: number) { add('starline', dur, { x0, y0, x1, y1, n, pal, s: Math.random() * 90 }); }
/** a hexagram ward: two counter-turning triangles with a star on each point */
export function sigHexagram(x: number, y: number, R: number, pal: Pal, dur: number, follow = false) { add('hexa', dur, { x, y, R, pal, follow }); }

export function tickSig(dt: number) {
  const play = G.state === 'play' && dt > 0, f = ctx.fx, T = performance.now() * .001;
  for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; if (play) q.t += dt; const A = q.a, pal: Pal = A.pal, p = clamp(q.t / q.dur), env = Math.min(1, q.t / .15) * Math.min(1, (q.dur - q.t) / .35);
    if (q.k === 'veins') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y, g = 1 - Math.pow(1 - clamp(q.t / .6), 3), beat = Math.pow(Math.max(0, Math.sin(T * 7)), 6);
      f.gnd(cx, cy, A.R * (.55 + .12 * beat), pal.mid, .35 * env, 0, 0, 0, 0, .8);
      const NV = 7; for (let v = 0; v < NV; v++) { const a0 = v / NV * TAU + hr(A.s + v) * .6, len = A.R * (.6 + .4 * hr(A.s + v * 3)) * g; let px = cx, py = cy, a = a0; const pts: number[] = [cx, 3, cy];
        for (let j = 1; j <= 9; j++) { a += (hr(A.s + v * 11 + j) - .5) * .7; const sl = len / 9; px += Math.cos(a) * sl; py += Math.sin(a) * sl; pts.push(px, 3, py);
          if (j === 4 || j === 7) { const ta = a + (j === 4 ? .9 : -.9), tl = len * .28, tp = [px, 3, py, px + Math.cos(ta) * tl * .5, 3, py + Math.sin(ta) * tl * .5 + 4, px + Math.cos(ta) * tl, 3, py + Math.sin(ta) * tl]; f.rib(tp, 4, .6, [0, 0, 0], .9 * env, 4, 0); f.rib(tp, 1.2, .3, pal.hot, .6 * env, 0, 0); } }
        f.rib(pts, 9, 1.6, [0, 0, 0], .95 * env, 4, 0); f.rib(pts, 3, .6, pal.core, .85 * env, 0, 0);
        const u = (T * 1.4 + v * .31) % 1, m = Math.min(8, (u * 9) | 0) * 3; if (u * 9 < 9) f.p(pts[m], 6, pts[m + 2], 0, 0, 0, .1, 16 + 10 * beat, pal.hot, 0, 0, 0, .8 * env); } }
    else if (q.k === 'thorns') { const cx = A.x, cy = A.y; f.gnd(cx, cy, A.R * 1.05, pal.core, .4 * env, 1, .2, 0, T * .2, 1.2); f.gnd(cx, cy, A.R * .9, [0, 0, 0], .45 * env, 3, T * .1, A.s, 0, .5);
      for (let k = 0; k < A.n; k++) { const a = k / A.n * TAU + hr(A.s + k) * .2, g = clamp((q.t - k * .03) / .22), eg = 1 - Math.pow(1 - g, 3); if (g <= 0) continue;
        const bx = cx + Math.cos(a) * A.R, by = cy + Math.sin(a) * A.R, ix = -Math.cos(a), iy = -Math.sin(a), H = A.H * (.75 + .5 * hr(A.s + k * 5)) * eg, pts: number[] = [];
        for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(bx + ix * A.R * .45 * u * u * eg, H * u, by + iy * A.R * .45 * u * u * eg); }
        f.rib(pts, 14, .6, [0, 0, 0], .97 * env, 4, 0); f.rib(pts, 4.5, .3, pal.core, .8 * env, 0, 0); f.rib(pts.slice(0, 15), 1.5, .3, pal.hot, .7 * env, 0, 0);
        if (g < 1 && play && Math.random() < .5) f.p(bx, 6, by, rnd(-60, 60), rnd(60, 200), rnd(-60, 60), .5, rnd(6, 11), pal.core, 5.2 + Math.random() * .8, 1.2, 0, 1); } }
    else if (q.k === 'drain') { const px = P.x, py = P.y; for (let j = 0; j < A.tg.length; j++) { const e = A.tg[j], mx = (e.x + px) / 2, my = (e.y + py) / 2, dx = px - e.x, dy = py - e.y, l = Math.hypot(dx, dy) || 1, bow = l * .2 * (j % 2 ? 1 : -1), qx = mx - dy / l * bow, qy = my + dx / l * bow, pts: number[] = [];
        for (let k = 0; k <= 10; k++) { const u = k / 10, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; pts.push(a * e.x + b * qx + c * px, 24 + Math.sin(u * 3.14) * 22, a * e.y + b * qy + c * py); }
        f.rib(pts, 6, 1.2, [0, 0, 0], .6 * env, 4, 0); f.rib(pts, 1.6, .5, pal.core, .6 * env, 0, 0);
        for (let d = 0; d < 6; d++) { const u = (q.t * 1.7 + d / 6 + j * .13) % 1, m = Math.min(30, (u * 10 | 0) * 3), nx = pts[m], nz = pts[m + 2]; f.p(nx, pts[m + 1], nz, 0, 0, 0, .1, 12 + 6 * Math.sin(u * 3.14), pal.hot, 5.2 + (d % 3) * .3, 0, 0, env); } } }
    else if (q.k === 'spray') { const dx = A.x1 - A.x0, dy = A.y1 - A.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, nz = dx / l, fa = 1 - p, pts: number[] = [];
      for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(A.x0 + dx * u + nx * Math.sin(u * 11 + T * 18) * 8 * fa, 20, A.y0 + dy * u + nz * Math.sin(u * 11 + T * 18) * 8 * fa); }
      f.rib(pts, 30 * fa + 4, 3, [0, 0, 0], .8 * fa, 4, 1.4); f.rib(pts, 8, 1.5, pal.core, .85 * fa, 4, 1); f.rib(pts, 2.4, .6, pal.hot, fa, 0, 1);
      if (!q.a.done) { q.a.done = true; for (let k = 0; k < 40; k++) { const u = Math.random(), sd = Math.random() < .5 ? -1 : 1, v = rnd(60, 340); f.p(A.x0 + dx * u, 20, A.y0 + dy * u, nx * sd * v, rnd(40, 200), nz * sd * v, rnd(.5, 1), rnd(6, 15), Math.random() < .3 ? pal.hot : pal.core, 5.2 + Math.random() * .8, .8, -300, 1); } } }
    else if (q.k === 'rays') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y, g = 1 - Math.pow(1 - clamp(q.t / .5), 3), N = 14; f.gnd(cx, cy, A.R * .5 * g, pal.mid, .3 * env, 0, 0, 0, 0, .8);
      for (let r = 0; r < N; r++) { const a = r / N * TAU + T * .25 + A.s, L = A.R * (r % 2 ? .6 : 1) * g * (.85 + .15 * Math.sin(T * 3 + r)), c = Math.cos(a), s = Math.sin(a), pts = [cx + c * 20, 4, cy + s * 20, cx + c * L * .5, 4, cy + s * L * .5, cx + c * L, 4, cy + s * L];
        f.rib(pts, r % 2 ? 7 : 12, .5, pal.core, .55 * env, 0, 1); f.rib(pts, 3, .3, pal.hot, .8 * env, 0, 1); }
      f.p(cx, 8, cy, 0, 0, 0, .1, A.R * .22, pal.hot, 4, 0, 0, .7 * env); }
    else if (q.k === 'feathers') { if (!A.init) { A.init = 1; A.f = []; for (let k = 0; k < A.n; k++) A.f.push({ a: Math.random() * TAU, d: Math.random() * A.R, vy: 140 + Math.random() * 220, w: 1 + Math.random() * 2, ph: Math.random() * 6 }); }
      for (const o of A.f) { const t = q.t, h = Math.max(0, o.vy * t - 150 * t * t), sw = Math.sin(t * 3 * o.w + o.ph) * 26, bx = A.x + Math.cos(o.a) * o.d + sw, bz = A.y + Math.sin(o.a) * o.d, tl = Math.sin(t * 3 * o.w + o.ph) * .6;
        const pts = [bx - 9, h + 5, bz, bx, h + 2, bz + tl * 6, bx + 9, h + 9, bz]; f.rib(pts, 5, .4, pal.core, .85 * env, 5, 1); f.rib(pts, 1.5, .3, pal.hot, .9 * env, 0, 1); } }
    else if (q.k === 'blink') { const dx = A.x1 - A.x0, dy = A.y1 - A.y0, fa = 1 - p, pts = [A.x0, 18, A.y0, A.x0 + dx * .5, 18, A.y0 + dy * .5, A.x1, 18, A.y1];
      f.rib(pts, 26 * fa + 2, 1, pal.core, .8 * fa, 5, 1); f.rib(pts, 5, .5, pal.hot, fa, 0, 1);
      if (!A.done) { A.done = true; for (const e of [[A.x0, A.y0], [A.x1, A.y1]]) sigFeathers(e[0], e[1], 50, 9, pal, 1.3); sigRays(A.x1, A.y1, 90, pal, .7); } }
    else if (q.k === 'torii') { const g = clamp(q.t / .3), eg = 1 - Math.pow(1 - g, 3), c = Math.cos(A.ang + 1.5708), s = Math.sin(A.ang + 1.5708), H = 150 * eg, W = A.w, ox = A.x, oz = A.y, flick = .85 + .15 * Math.sin(T * 30);
      const P3 = (u: number, h: number) => [ox + c * u * W, h, oz + s * u * W];
      const post = (u: number) => [...P3(u, 0), ...P3(u, H * .5), ...P3(u, H)], beam1 = [...P3(-1.25, H * .88), ...P3(0, H * .8), ...P3(1.25, H * .88)], beam2 = [...P3(-.9, H * .65), ...P3(0, H * .65), ...P3(.9, H * .65)];
      for (const pts of [post(-.9), post(.9), beam1, beam2]) { f.rib(pts, 16, 6, [0, 0, 0], .95 * env, 4, 0); f.rib(pts, 6, 3, pal.core, .85 * env * flick, 0, 0); f.rib(pts, 2, 1, pal.hot, .8 * env, 0, 0); }
      f.gnd(ox, oz, W * 1.1, pal.mid, .35 * env, 0, 0, 0, 0, .8); if (play && Math.random() < .6) f.p(ox + c * rnd(-W, W), 4, oz + s * rnd(-W, W), 0, rnd(60, 160), 0, .8, rnd(5, 9), pal.hot, 5.2, 1, 0, 1); }
    else if (q.k === 'slashes') { for (let k = 0; k < A.n; k++) { const t0 = hr(A.s + k) * q.dur * .8, u = (q.t - t0) / .14; if (u < 0 || u > 2) continue; const a = hr(A.s + k * 7) * TAU, d = Math.sqrt(hr(A.s + k * 3)) * A.R, cx = A.x + Math.cos(d + k) * d * Math.cos(a * .3) , cz = A.y + Math.sin(a) * d * .6, ang = hr(A.s + k * 5) * 3.14, L = 90 + hr(A.s + k * 9) * 110, c = Math.cos(ang), s = Math.sin(ang), g = Math.min(1, u), fa = u > 1 ? 2 - u : 1;
        const pts = [cx - c * L * (1 - g * .2), 22, cz - s * L * (1 - g * .2), cx, 22, cz, cx + c * L * g, 22, cz + s * L * g]; f.rib(pts, 12 * fa, .5, pal.core, .9 * fa, 5, 1); f.rib(pts, 3, .3, pal.hot, fa, 0, 1); } }
    else if (q.k === 'embers') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y; if (play) for (let k = 0; k < A.n * dt * 2.2; k++) { const a = Math.random() * TAU, d = A.R * (.4 + Math.random() * .6); f.p(cx + Math.cos(a) * d, 4, cy + Math.sin(a) * d, rnd(-20, 20), rnd(70, 190), rnd(-20, 20), rnd(.8, 1.6), rnd(4, 9), Math.random() < .35 ? pal.hot : pal.core, 5.2 + Math.random() * .8, .4, -20, env); } }
    else if (q.k === 'impact') { const g = 1 - Math.pow(1 - clamp(q.t / .14), 3), fa = Math.pow(1 - p, 1.4);
      f.gnd(A.x, A.y, A.R * .55 * g, pal.hot, .6 * fa, 0, 0, 0, 0, 1); f.gnd(A.x, A.y, A.R * (.3 + .9 * g), pal.core, .55 * fa, 1, 0, 0, 0, 1.2);
      if (!A.done) { A.done = true; const big = A.heavy ? 1 : A.small ? .35 : .7;
        for (let k = 0; k < 6 + 14 * big; k++) { const a = Math.random() * TAU, d = A.R * (.55 + Math.random() * .5), vo = rnd(10, 40); f.p(A.x + Math.cos(a) * d, 6, A.y + Math.sin(a) * d, Math.cos(a) * vo, rnd(25, 70), Math.sin(a) * vo, rnd(1.1, 1.9), rnd(26, 50) * (.6 + big * .5), [.5, .48, .5], 0, .5, 0, .22); }
        for (let k = 0; k < 10 + 40 * big; k++) { const a = Math.random() * TAU, v = rnd(60, 260) * (.6 + big * .5), r0 = Math.random() * A.R * .5; f.p(A.x + Math.cos(a) * r0, 8, A.y + Math.sin(a) * r0, Math.cos(a) * v, rnd(160, 520), Math.sin(a) * v, rnd(.6, 1.5), rnd(3, 8), Math.random() < .4 ? pal.hot : pal.core, 2, .5, -420, 1); } } }
    else if (q.k === 'scar') { const g = 1 - Math.pow(1 - clamp(q.t / .2), 3), fade = Math.min(1, (q.dur - q.t) / 1.3), heat = Math.max(0, 1 - q.t / 2.2) * fade, flick = .85 + .15 * Math.sin(T * 9 + A.s);
      f.gnd(A.x, A.y, A.R * .8 * g, [0, 0, 0], .5 * fade, 3, 0, A.s, 0, .3);
      for (let r = 0; r < 10; r++) { let a = r / 10 * TAU + hr(A.s + r) * .6, px = A.x, py = A.y; const L = A.R * (.55 + .45 * hr(A.s + r * 3)) * g, pts = [px, 1, py];
        for (let j = 1; j <= 5; j++) { a += (hr(A.s + r * 9 + j) - .5) * 1; px += Math.cos(a) * L / 5; py += Math.sin(a) * L / 5; pts.push(px, 1, py); }
        f.rib(pts, 10, 1, [0, 0, 0], .85 * fade, 4, 0); if (heat > 0) { f.rib(pts, 7, .8, pal.core, .8 * heat * flick, 5, 1); f.rib(pts, 2.2, .4, pal.hot, heat, 0, 0); } else f.rib(pts, 1, .3, pal.mid, .3 * fade, 0, 0); }
      if (heat > 0) for (let k = 0; k < 7; k++) { const a = hr(A.s + k * 13) * TAU, d = A.R * .55 * hr(A.s + k * 17) * g; f.gnd(A.x + Math.cos(a) * d, A.y + Math.sin(a) * d, 12 + 20 * hr(A.s + k * 5), pal.hot, .85 * heat * flick, 0, 0, 0, 0, .5); } }
    else if (q.k === 'rift') { const g = 1 - Math.pow(1 - clamp(q.t / .18), 3), seal = Math.min(1, (q.dur - q.t) / .4), w = (22 + 6 * Math.sin(T * 21 + A.s)) * seal, c = Math.cos(A.ang), s = Math.sin(A.ang), nx = -s, nz = c, pts: number[] = [];
      for (let k = 0; k <= 12; k++) { const u = k / 12, e = Math.sin(u * 3.14159), j = (hr(A.s + k) - .5) * 26 + Math.sin(T * 12 + k * 1.7) * 3; pts.push(A.x + c * A.L * u * g + nx * j, 6, A.y + s * A.L * u * g + nz * j); }
      f.rib(pts, w * 2.2, 1, pal.mid, .55 * env, 0, 1); f.rib(pts, w * 1.3, 1, [0, 0, 0], .98 * env, 4, 1); f.rib(pts, w * .22, .4, pal.hot, .95 * env, 0, 1);
      const mx = A.x + c * A.L * .5, mz = A.y + s * A.L * .5; if (play && Math.random() < .5) f.p(mx + nx * rnd(-30, 30), 10, mz + nz * rnd(-30, 30), nx * rnd(-60, 60), rnd(30, 140), nz * rnd(-60, 60), .7, rnd(4, 9), pal.hot, 2, .4, 0, env); }
    else if (q.k === 'pull') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y; f.gnd(cx, cy, 36 + 14 * Math.sin(T * 8), [0, 0, 0], .8 * env, 5, T, 0, 0, 1.2);
      for (let k = 0; k < A.n; k++) { const u = (q.t * .9 + hr(A.s + k) * 3) % 1, a = hr(A.s + k * 7) * TAU + u * 1.4, r1 = A.R * (1 - u * u), r0 = A.R * (1 - Math.pow(Math.max(0, u - .22), 2)), pts = [cx + Math.cos(a - .3) * r0, 14, cy + Math.sin(a - .3) * r0, cx + Math.cos(a - .15) * (r0 + r1) / 2, 14, cy + Math.sin(a - .15) * (r0 + r1) / 2, cx + Math.cos(a) * r1, 14, cy + Math.sin(a) * r1];
        f.rib(pts, 7, .5, pal.core, .8 * env * Math.min(1, u * 4), 0, 1); f.rib(pts, 2, .3, pal.hot, env, 0, 1); } }
    else if (q.k === 'plane') { const g = 1 - Math.pow(1 - clamp(q.t / .25), 3), c = Math.cos(A.ang + 1.5708), s = Math.sin(A.ang + 1.5708), W = A.w * g, H = A.h * g, sh = Math.sin(T * 5 + A.s) * 5;
      const P3 = (u: number, v: number) => [A.x + c * u * W + sh * v, 2 + v * H, A.y + s * u * W];
      f.rib([...P3(-1, .5), ...P3(1, .5)], H * .95, H * .95, pal.mid, .16 * env, 0, 0);
      f.rib([...P3(-1, 0), ...P3(1, 0), ...P3(1, 1), ...P3(-1, 1), ...P3(-1, 0)], 4, 4, pal.core, .85 * env, 0, 0); f.rib([...P3(-1, 0), ...P3(1, 1)], 2, 2, pal.hot, .5 * env, 0, 1);
      f.rib([...P3(-1, 0), ...P3(1, 0)], 7, 2, [0, 0, 0], .6 * env, 4, 0); }
    else if (q.k === 'shards') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y, g = 1 - Math.pow(1 - clamp(q.t / .3), 3);
      for (let k = 0; k < A.n; k++) { const a = hr(A.s + k) * TAU + T * A.spin * (.6 + hr(A.s + k * 3)), d = A.R * (.35 + .65 * hr(A.s + k * 5)) * g, h = 20 + hr(A.s + k * 7) * 90 + Math.sin(T * 2 + k) * 8, sz = 14 + hr(A.s + k * 11) * 22, r = T * 2 + k, bx = cx + Math.cos(a) * d, bz = cy + Math.sin(a) * d;
        const pts = [bx + Math.cos(r) * sz, h, bz + Math.sin(r) * sz, bx - Math.sin(r) * sz * .5, h + sz * .6, bz + Math.cos(r) * sz * .5, bx - Math.cos(r) * sz, h, bz - Math.sin(r) * sz]; f.rib(pts, 7, 1, pal.core, .8 * env, 5, 1); f.rib(pts, 2, .5, pal.hot, .9 * env, 0, 1); } }
    else if (q.k === 'portal') { const g = 1 - Math.pow(1 - clamp(q.t / .3), 3), close = Math.min(1, (q.dur - q.t) / .35), R = A.R * g * close, c = Math.cos(A.ang + 1.5708), s = Math.sin(A.ang + 1.5708), ring: number[] = [], cy = R + 4;
      for (let j = 0; j <= 28; j++) { const an = j / 28 * TAU; ring.push(A.x + c * Math.cos(an) * R * .8, cy + Math.sin(an) * R, A.y + s * Math.cos(an) * R * .8); }
      f.rib(ring, 12, 12, pal.mid, .5 * env, 0, 0); f.rib(ring, 4, 4, pal.core, .9 * env, 0, 0); f.rib(ring, 1.5, 1.5, pal.hot, env, 0, 0);
      f.p(A.x, cy, A.y, 0, 0, 0, .1, R * 1.5, [0, 0, 0], 0, 0, 0, .9 * env); f.p(A.x, cy, A.y, 0, 0, 0, .1, R * .5, pal.mid, 0, 0, 0, .5 * env);
      if (play && Math.random() < .6) { const an = Math.random() * TAU; f.p(A.x + c * Math.cos(an) * R * .8, cy + Math.sin(an) * R, A.y + s * Math.cos(an) * R * .8, 0, rnd(20, 80), 0, .5, rnd(4, 8), pal.hot, 2, .3, 0, env); } }
    else if (q.k === 'spiral') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y; drawSpiral(cx, cy, A.R, A.H * (1 - Math.pow(1 - clamp(q.t / .5), 3)), pal, env, T, 3); f.gnd(cx, cy, A.R * 1.1, pal.mid, .25 * env, 0, 0, 0, 0, .6); }
    else if (q.k === 'cubes') { for (let k = 0; k < A.n; k++) { const t0 = k * .07 + hr(A.s + k) * .25, u = (q.t - t0) / .38; if (u < 0) continue; const a = hr(A.s + k * 3) * TAU, d = Math.sqrt(hr(A.s + k * 5)) * A.R, bx = A.x + Math.cos(a) * d, bz = A.y + Math.sin(a) * d, sz = 12 + hr(A.s + k * 9) * 14, h = u < 1 ? sz + 280 * Math.pow(1 - u, 2) : sz;
        if (u >= 1 && !(A.l || (A.l = {}))[k]) { A.l[k] = 1; for (let j = 0; j < 8; j++) { const aa = Math.random() * TAU, v = rnd(60, 220); f.p(bx, 8, bz, Math.cos(aa) * v, rnd(60, 220), Math.sin(aa) * v, rnd(.5, 1), rnd(5, 11), j % 3 ? pal.core : pal.hot, 1, .6, -300, 1); } f.gnd(bx, bz, sz * 2.6, pal.hot, .8, 1, 0, 0, 0, 1); }
        const fa = u >= 1 ? Math.max(0, 1 - (u - 1) * .9) * Math.min(1, (q.dur - q.t) * 3) : 1; if (fa > 0) wireCube(bx, h, bz, sz, q.t * 2 + k, pal, fa * env); } }
    else if (q.k === 'sandwave') { const e = 1 - Math.pow(1 - p, 2), fr = A.dist * e, c = Math.cos(A.ang), s = Math.sin(A.ang), nx = -s, nz = c, fa = 1 - Math.pow(p, 3);
      for (let j = 0; j < 9; j++) { const lat = (j / 8 - .5) * 2 * A.width * (.9 + .1 * Math.sin(A.s + j)), tail = Math.min(fr, 150 + 70 * hr(A.s + j)), pts: number[] = [];
        for (let k = 0; k <= 10; k++) { const u = k / 10, d = fr - tail * (1 - u), w = Math.sin(d * .05 + T * 12 + j) * 10; pts.push(A.x + c * d + nx * (lat + w), 12 + Math.sin(u * 3) * 14, A.y + s * d + nz * (lat + w)); }
        f.rib(pts, 9, 1, pal.core, .75 * fa, 7, 1); f.rib(pts, 2.4, .4, pal.hot, .9 * fa, 0, 1);
        if (play) f.p(A.x + c * fr + nx * lat, rnd(6, 50), A.y + s * fr + nz * lat, c * 60 + rnd(-40, 40), rnd(30, 120), s * 60 + rnd(-40, 40), rnd(.4, .8), rnd(5, 10), Math.random() < .4 ? pal.hot : pal.core, 1, .6, 0, fa); }
      f.gnd(A.x + c * fr * .6, A.y + s * fr * .6, A.width * .9, pal.mid, .22 * fa, 0, 0, 0, 0, .6); }
    else if (q.k === 'hands') { if (A.follow) { A.x = P.x; A.y = P.y; } for (let k = 0; k < A.n; k++) { const a = k / A.n * TAU + hr(A.s + k) * .3, t0 = k * .05, rise = clamp((q.t - t0) / .45) * (1 - clamp((q.t - (q.dur - .5)) / .5)), bx = A.x + Math.cos(a) * A.R, bz = A.y + Math.sin(a) * A.R;
        if (rise > 0) drawHand(bx, bz, a + Math.PI, 70 + 20 * hr(A.s + k * 3), Math.pow(rise, .7), .6 + .8 * clamp((q.t - t0 - .3) / .5), pal, env, T, k); }
      f.gnd(A.x, A.y, A.R * 1.05, pal.mid, .25 * env, 0, 0, 0, 0, .6); }
    else if (q.k === 'wisps') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y; for (let k = 0; k < A.n; k++) { const ph = hr(A.s + k), a0 = ph * TAU, sp = .5 + hr(A.s + k * 3) * .7, u = (q.t * sp * .6 + ph) % 1, pts: number[] = [];
        for (let j = 0; j <= 7; j++) { const uu = Math.max(0, u - j * .035), a = a0 + uu * 5 * (k % 2 ? 1 : -1), r = A.R * (.35 + .65 * Math.sin(uu * 3.14)); pts.push(cx + Math.cos(a) * r, 16 + uu * 150 + Math.sin(T * 3 + k) * 6, cy + Math.sin(a) * r); }
        f.rib(pts, 11, 1, pal.mid, .45 * env, 7, 1); f.rib(pts, 4, .5, pal.core, .9 * env, 7, 1); f.p(pts[0], pts[1], pts[2], 0, 0, 0, .1, 15, pal.hot, 0, 0, 0, .9 * env); } }
    else if (q.k === 'stars') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y, pull = A.inward ? Math.pow(clamp((q.t - q.dur * .55) / (q.dur * .45)), 2) : 0, pts: number[][] = [];
      for (let k = 0; k < A.n; k++) { const a = hr(A.s + k) * TAU + T * .15, d = A.R * (.3 + .7 * hr(A.s + k * 3)) * (1 - pull); pts.push([cx + Math.cos(a) * d, 30 + hr(A.s + k * 5) * 70 + Math.sin(T * 2 + k) * 4, cy + Math.sin(a) * d]); }
      for (let k = 0; k < A.n; k++) { const lit = clamp((q.t - k * .09) / .15); if (lit <= 0) continue; const tw = .7 + .3 * Math.sin(T * 9 + k * 2); star(pts[k][0], pts[k][1], pts[k][2], (7 + 7 * hr(A.s + k * 7)) * lit * tw, pal, env, T * .5 + k);
        if (k > 0) { const th = clamp((q.t - k * .09 - .08) / .14); if (th > 0) { const a = pts[k - 1], b = pts[k]; f.rib([a[0], a[1], a[2], a[0] + (b[0] - a[0]) * th, a[1] + (b[1] - a[1]) * th, a[2] + (b[2] - a[2]) * th], 3, 1.5, pal.core, .7 * env, 0, 1); } } } }
    else if (q.k === 'starline') { const dx = A.x1 - A.x0, dy = A.y1 - A.y0, pts: number[][] = []; for (let k = 0; k < A.n; k++) { const u = k / (A.n - 1); pts.push([A.x0 + dx * u + (hr(A.s + k) - .5) * 30, 34 + Math.sin(u * 6 + A.s) * 18, A.y0 + dy * u + (hr(A.s + k * 3) - .5) * 30]); }
      for (let k = 0; k < A.n; k++) { const lit = clamp((q.t - k * .06) / .12); if (lit <= 0) continue; star(pts[k][0], pts[k][1], pts[k][2], (8 + 6 * hr(A.s + k * 7)) * lit * (.7 + .3 * Math.sin(T * 10 + k)), pal, env, T + k);
        if (k > 0) { const a = pts[k - 1], b = pts[k]; f.rib([a[0], a[1], a[2], b[0], b[1], b[2]], 3, 1.5, pal.core, .7 * env, 0, 1); } } }
    else if (q.k === 'hexa') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y, g = clamp(q.t / .3), R = A.R * g;
      for (let tri = 0; tri < 2; tri++) { const pts: number[] = []; for (let k = 0; k <= 3; k++) { const a = T * .6 * (tri ? -1 : 1) + (k % 3) * TAU / 3 + tri * Math.PI / 3; pts.push(cx + Math.cos(a) * R, 8, cy + Math.sin(a) * R); } f.rib(pts, 4, 4, pal.core, .75 * env, 0, 0);
        for (let k = 0; k < 3; k++) star(pts[k * 3], 14, pts[k * 3 + 2], 9 * g, pal, env, T + k); } }
    else if (q.k === 'gash') { const g = 1 - Math.pow(1 - clamp(q.t / .12), 3), fade = Math.min(1, (q.dur - q.t) / 1), heat = Math.max(0, 1 - q.t / 1.3) * fade, dx = A.x1 - A.x0, dy = A.y1 - A.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, nz = dx / l, pts: number[] = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10 * g, j = (hr(A.s + k) - .5) * 16; pts.push(A.x0 + dx * u + nx * j, 1, A.y0 + dy * u + nz * j); }
      f.rib(pts, A.w, 1, [0, 0, 0], .9 * fade, 4, 1); if (heat > 0) { f.rib(pts, A.w * .35, .5, pal.core, .85 * heat, 0, 1); f.rib(pts, A.w * .15, .3, pal.hot, heat, 0, 1); } }
    if (q.t >= q.dur) Q.splice(i, 1); }
}

// Ground damage is added per power, during each power's rework (no automatic hooks). GH hooks in core/scene/vfx stay unset on purpose.
const gp = () => (G as any).pal as Pal | undefined;
let hk = 0, hh = 0;
/** periodic ground damage while a hold is channelling */
export function sigHoldGround(x: number, y: number, R: number) { const p = gp(), n = performance.now(); if (!p || n - hk < 450) return; hk = n; sigImpact(x, y, R, p, false, true); }

// Technique FX (hotkeys 3-9 of every main power): one layered signature flourish per technique, drawn on top of the technique's own logic.
// Primitives: blade fan, plasma bolts, sky strike, rune cage, dash streak, orbit motes, sweeping wave, panel wall, implosion.
import { E, P, G, ctx, rnd, TAU } from './core';
import { PAL, plasma, lens, lensPulse, shellFx, runeRing, gush, ringBurst, type Pal } from './vfx';

type Fx = { k: string; t: number; dur: number; a: any; done?: boolean };
const Q: Fx[] = [];
const add = (k: string, dur: number, a: any) => { if (Q.length < 60) Q.push({ k, t: 0, dur, a, done: false }); };
const RED = [2.4, .12, .18], CY = [.25, 1.7, 2.7], GO = [2.7, 1.8, .4];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function clearTfx() { Q.length = 0; }

function chroma(pts: number[], nx: number, nz: number, w: number, a: number) {
  const f = ctx.fx, tt = f.tint; f.tint = null;
  for (const c of [-1, 1]) { const o: number[] = []; for (let i = 0; i < pts.length; i += 3) o.push(pts[i] + nx * c * w, pts[i + 1], pts[i + 2] + nz * c * w); f.rib(o, 2, 1, c < 0 ? [2.6, .3, .9] : CY, .55 * a, 7, 0); }
  f.tint = tt;
}
function blade(pts: number[], w: number, pal: Pal, a: number, nx = 0, nz = 0) {
  const f = ctx.fx; f.rib(pts, w * 1.9, w * 1.9, [0, 0, 0], .5 * a, 4, 1.4); f.rib(pts, w * 1.2, 1, pal.core, .9 * a, 5, 1); f.rib(pts, w * .5, 1, pal.hot, a, 8, 1); chroma(pts, nx, nz, w * .7, a);
}

/** fan of curved blade streaks starting at (x,y) pointing at `ang` */
export function tFan(x: number, y: number, ang: number, spread: number, n: number, L: number, pal: Pal, w = 16) { add('fan', .5, { x, y, ang, spread, n, L, pal, w }); }
/** plasma bolts from (x,y) to enemy list (or points) */
export function tBolts(x: number, y: number, tg: { x: number; y: number }[], pal: Pal, w = 9) { add('bolts', .32, { x, y, tg: tg.map(e => ({ x: e.x, y: e.y })), pal, w }); }
/** a plasma column falling from the sky onto (x,y), ending in a dome burst */
export function tStrike(x: number, y: number, R: number, pal: Pal, delay = 0) { add('strike', .55 + delay, { x, y, R, pal, delay }); }
/** rune circle with standing glowing cards, lasting `dur` */
export function tCage(x: number, y: number, R: number, pal: Pal, dur: number, follow = false, n = 12) { add('cage', dur, { x, y, R, pal, follow, n, s: Math.random() * 9 }); }
/** inked streak from p0 to p1 with after-images and star ends */
export function tDash(x0: number, y0: number, x1: number, y1: number, pal: Pal, w = 30) { add('dash', .5, { x0, y0, x1, y1, pal, w }); }
/** motes orbiting the player */
export function tOrbit(n: number, R: number, dur: number, pal: Pal, ph = 0) { add('orbit', dur, { n, R, pal, ph }); }
/** a sweeping line of force moving along `ang` */
export function tSweep(x: number, y: number, ang: number, width: number, dist: number, pal: Pal) { add('sweep', .75, { x, y, ang, width, dist, pal }); }
/** wall of glowing panels across `ang` at (x,y) */
export function tWall(x: number, y: number, ang: number, width: number, pal: Pal, dur: number) { add('wall', dur, { x, y, ang, width, pal }); }
/** shards and stars pulled into a point */
export function tImplode(x: number, y: number, R: number, pal: Pal) { add('imp', .7, { x, y, R, pal }); }
/** immediate impact: dome + distortion + shards */
export function tNova(x: number, y: number, R: number, pal: Pal, ring = false) {
  shellFx(x, y, R * .8, pal, 1.2, Math.random() * 9); lensPulse(x, y, R * 1.3, .9, .6, ring); gush(x, y, pal, 18, R * 2);
  const f = ctx.fx; for (let q = 0; q < 14; q++) { const a = Math.random() * TAU, s = 160 + Math.random() * 300; f.p(x, 14, y, Math.cos(a) * s, 60 + Math.random() * 160, Math.sin(a) * s, 1, 12 + Math.random() * 10, pal.hot, 5 + Math.random() * .95, .6, -240, 1); if (q < 6) f.p(x, 20, y, Math.cos(a) * s * .6, 40, Math.sin(a) * s * .6, .8, 22, pal.hot, 4, .5, 0, 1); }
}

export function tickTfx(dt: number) {
  const play = G.state === 'play' && dt > 0, f = ctx.fx, T = performance.now() * .001;
  for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; if (play) q.t += dt; const p = clamp(q.t / q.dur), A = q.a, pal: Pal = A.pal, env = Math.min(1, q.t / .2) * Math.min(1, (q.dur - q.t) / .3);
    if (q.k === 'fan') { for (let b = 0; b < A.n; b++) { const t0 = b * .05, u = clamp((q.t - t0) / .1), fa = 1 - clamp((q.t - t0 - .1) / .3); if (u <= 0 || fa <= 0) continue;
        const ai = A.ang + (A.n > 1 ? (b / (A.n - 1) - .5) * A.spread : 0), c = Math.cos(ai), s = Math.sin(ai), nx = -s, nz = c, bow = (b % 2 ? -1 : 1) * A.L * .12; const pts: number[] = [];
        for (let k = 0; k <= 10; k++) { const d = k / 10 * u * A.L, lat = bow * Math.sin(Math.PI * k / 10 * u); pts.push(A.x + c * d + nx * lat, 22, A.y + s * d + nz * lat); }
        blade(pts, A.w, pal, fa, nx, nz); const hx = pts[pts.length - 3], hz = pts[pts.length - 1]; f.p(hx, 22, hz, 0, 0, 0, .1, 50 * fa, pal.hot, 4, 0, 0, 1); if (Math.random() < .7) f.p(hx, 22, hz, rnd(-90, 90), 30, rnd(-90, 90), .5, 9, pal.hot, 2, 1.5, 0, fa); } }
    else if (q.k === 'bolts') { const fa = 1 - p; for (const t of A.tg) { plasma(A.x, 22, A.y, t.x, 22, t.y, A.w, pal, fa, 26, 1); f.p(t.x, 22, t.y, 0, 0, 0, .1, 56 * fa, pal.hot, 4, 0, 0, 1); lens(t.x, t.y, 70, .3 * fa); } f.p(A.x, 22, A.y, 0, 0, 0, .1, 40 * fa, pal.hot, 4, 0, 0, 1); }
    else if (q.k === 'strike') { const t = q.t - A.delay; if (t < 0) continue; const u = clamp(t / .14);
      if (u < 1) { plasma(A.x, 900 * (1 - u), A.y, A.x, 0, A.y, 14, pal, 1, 40, 1); f.pil(A.x, A.y, 16 + 10 * u, 900, pal.core, .5, T, 5); }
      else { if (!q.done) { q.done = true; tNova(A.x, A.y, A.R, pal); } const fa = 1 - clamp((t - .14) / .4); f.pil(A.x, A.y, 18 * fa + 4, 900, pal.core, .4 * fa, T, 5); f.gnd(A.x, A.y, A.R * (.6 + .6 * (1 - fa)), pal.hot, .6 * fa, 1, .3, 0, 0, 1.2); lens(A.x, A.y, A.R * 1.1, .4 * fa, true); } }
    else if (q.k === 'cage') { const cx = A.follow ? P.x : A.x, cy = A.follow ? P.y : A.y; runeRing(cx, cy, A.R * .9, .6 * env, pal, T, A.n, A.s); lens(cx, cy, A.R * 1.1, .3 * env, true);
      for (let k = 0; k < A.n; k++) { const an = k / A.n * TAU + T * .2, px = cx + Math.cos(an) * A.R, pz = cy + Math.sin(an) * A.R; f.pan(px, 26 * env, pz, A.R * .3, 46 * env, an + 1.5708, pal.core, .65 * env, k + A.s); }
      if (play && Math.random() < .5) { const an = Math.random() * TAU; f.p(cx + Math.cos(an) * A.R, 4, cy + Math.sin(an) * A.R, 0, 90, 0, 1, 12, pal.hot, 4, .3, 0, env); } }
    else if (q.k === 'dash') { const fa = 1 - p, dx = A.x1 - A.x0, dy = A.y1 - A.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, nz = dx / l, pts: number[] = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(A.x0 + dx * u + nx * Math.sin(u * 9 + T * 20) * 6 * fa, 22, A.y0 + dy * u + nz * Math.sin(u * 9 + T * 20) * 6 * fa); }
      f.rib(pts, A.w * 2, A.w * .6, [0, 0, 0], .55 * fa, 4, 1.4); f.rib(pts, A.w, 2, pal.core, .9 * fa, 5, 1); f.rib(pts, A.w * .4, 1, pal.hot, fa, 8, 1); chroma(pts, nx, nz, A.w * .5, fa);
      for (const [x, y] of [[A.x0, A.y0], [A.x1, A.y1]]) { f.p(x, 22, y, 0, 0, 0, .1, 70 * fa, pal.hot, 4, 0, 0, 1); f.gnd(x, y, 44 * (1 + p), pal.core, .6 * fa, 1, .3, 0, 0, 1.2); } if (!q.done) { q.done = true; lens((A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2, 160, .6); lensPulse((A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2, 200, .7, .45); } }
    else if (q.k === 'orbit') { const pts: number[] = []; for (let k = 0; k < A.n; k++) { const an = T * 2.2 + A.ph + k / A.n * TAU, x = P.x + Math.cos(an) * A.R, z = P.y + Math.sin(an) * A.R; pts.push(x, 24, z); f.p(x, 24, z, 0, 0, 0, .1, 34 * env, pal.core, 4, 0, 0, env); f.p(x, 24, z, 0, 0, 0, .1, 70 * env, pal.mid, 0, 0, 0, .5 * env); }
      if (A.n > 2) { pts.push(pts[0], pts[1], pts[2]); f.rib(pts, 4 * env, 4 * env, pal.core, .7 * env, 8, 0); } f.gnd(P.x, P.y, A.R, pal.mid, .35 * env, 1, .3, 0, 0, 1.1); }
    else if (q.k === 'sweep') { const d = A.dist * clamp(p * 1.4), fa = 1 - clamp((p - .5) / .5), c = Math.cos(A.ang), s = Math.sin(A.ang), nx = -s, nz = c, cx = A.x + c * d, cy = A.y + s * d; const pts: number[] = [];
      for (let k = 0; k <= 12; k++) { const u = (k / 12 - .5) * 2 * A.width, bend = -Math.abs(u) * .18; pts.push(cx + nx * u + c * bend, 20, cy + nz * u + s * bend); }
      f.rib(pts, 40, 40, [0, 0, 0], .5 * fa, 4, 1.2); f.rib(pts, 26, 3, pal.core, .85 * fa, 5, 1); f.rib(pts, 9, 1, pal.hot, fa, 8, 1); chroma(pts, c, s, 12, fa); lens(cx, cy, 160, .4 * fa);
      if (play) for (let k = 0; k < 3; k++) { const u = rnd(-1, 1) * A.width; f.p(cx + nx * u, 20, cy + nz * u, c * 120 + rnd(-50, 50), 40, s * 120 + rnd(-50, 50), .5, 10, pal.hot, 4, 1, 0, fa); } }
    else if (q.k === 'wall') { const c = Math.cos(A.ang + 1.5708), s = Math.sin(A.ang + 1.5708); const n = 9; for (let k = 0; k < n; k++) { const u = (k / (n - 1) - .5) * 2 * A.width; f.pan(A.x + c * u, 30 * env, A.y + s * u, A.width * .24, 60 * env, A.ang, pal.core, .7 * env, k); }
      const pts: number[] = [A.x - c * A.width, 6, A.y - s * A.width, A.x + c * A.width, 6, A.y + s * A.width]; f.rib(pts, 10, 10, pal.hot, .8 * env, 8, 0); lens(A.x, A.y, A.width * .9, .3 * env, true); }
    else if (q.k === 'imp') { const fa = 1 - p; for (let k = 0; k < 6; k++) { const an = Math.random() * TAU, r = A.R * (1 - p * .9) * (.6 + Math.random() * .5); f.p(A.x + Math.cos(an) * r, 18, A.y + Math.sin(an) * r, -Math.cos(an) * A.R * 1.3, 0, -Math.sin(an) * A.R * 1.3, .45, 14, pal.hot, 5 + Math.random() * .95, 0, 0, fa); }
      f.gnd(A.x, A.y, A.R * (1 - p), pal.core, .7 * fa, 1, .3, 0, 0, 1.2); lens(A.x, A.y, A.R * .9 * (1 - p * .5), .6 * fa); if (p > .85 && !q.done) { q.done = true; tNova(A.x, A.y, A.R * .6, pal); } }
    if (q.t >= q.dur) Q.splice(i, 1); }
  void E; void RED; void GO; void PAL; void ringBurst;
}

/* ------- per-power, per-technique signature table: called when a technique is used ------- */
const near = (x: number, y: number, R: number, n: number) => E.filter(e => !e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < R * R).sort((a, b) => ((a.x - x) ** 2 + (a.y - y) ** 2) - ((b.x - x) ** 2 + (b.y - y) ** 2)).slice(0, n);
const clampTo = (ax: number, ay: number, R: number) => { const dx = ax - P.x, dy = ay - P.y, l = Math.hypot(dx, dy); return l > R ? { x: P.x + dx / l * R, y: P.y + dy / l * R } : { x: ax, y: ay }; };
export function techFx(pw: string, n: number, aim: { x: number; y: number }) {
  const pal: Pal = ({ claws: PAL.blood, sword: PAL.dawn, void: PAL.abyss, space: PAL.space, dust: PAL.dust, shrine: PAL.shrine, mia: PAL.mia, aethora: PAL.aethora } as any)[pw]; if (!pal || n < 3) return;
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x), c = Math.cos(ang), s = Math.sin(ang), a = clampTo(aim.x, aim.y, 520);
  const T = (k: string) => pw + n === k;
  if (T('claws3')) { tFan(P.x, P.y, ang, 1.5, 3, 300, pal, 20); lensPulse(P.x + c * 150, P.y + s * 150, 150, .5, .4); }
  else if (T('claws4')) { tBolts(P.x, P.y, near(P.x, P.y, 420, 5), pal, 10); lensPulse(P.x, P.y, 300, .5, .4, true); }
  else if (T('claws5')) { tOrbit(6, 70, 7, pal); tCage(P.x, P.y, 70, pal, 1.2, true, 8); shellFx(P.x, P.y, 60, pal, 1.4, 1); }
  else if (T('claws6')) { tBolts(P.x, P.y, near(P.x, P.y, 400, 3), pal, 8); tOrbit(3, 56, 3, pal); }
  else if (T('claws7')) { let vx = P.vx, vy = P.vy; if (Math.hypot(vx, vy) < 30) { vx = c; vy = s; } const l = Math.hypot(vx, vy) || 1; tDash(P.x, P.y, P.x + vx / l * 230, P.y + vy / l * 230, pal, 34); }
  else if (T('claws8')) { tCage(aim.x, aim.y, 150, pal, 2.6, false, 16); tNova(aim.x, aim.y, 90, pal); }
  else if (T('claws9')) { tNova(P.x, P.y, 420, pal, true); tImplode(P.x, P.y, 300, pal); }
  else if (T('sword3')) { tFan(P.x, P.y, ang, .72, 3, 420, pal, 18); lensPulse(P.x + c * 200, P.y + s * 200, 200, .5, .4); }
  else if (T('sword4')) { tBolts(P.x, P.y, near(P.x, P.y, 450, 6), pal, 7); lensPulse(P.x, P.y, 300, .45, .4, true); }
  else if (T('sword5')) { tOrbit(3, 74, 7, pal); shellFx(P.x, P.y, 70, pal, 1.2, 2); }
  else if (T('sword6')) { const q = clampTo(aim.x, aim.y, 450); tStrike(q.x, q.y, 270, pal); tCage(q.x, q.y, 200, pal, 1.2, false, 12); }
  else if (T('sword7')) { tDash(P.x, P.y, P.x + c * 310, P.y + s * 310, pal, 36); }
  else if (T('sword8')) { for (let k = 0; k < 5; k++) tStrike(a.x + (k ? rnd(-170, 170) : 0), a.y + (k ? rnd(-170, 170) : 0), 120, pal, k * .12); tCage(a.x, a.y, 220, pal, 1.4, false, 12); }
  else if (T('sword9')) { for (let k = 0; k < 4; k++) setTimeout(() => tNova(P.x, P.y, 170, pal, true), k * 550); tCage(P.x, P.y, 150, pal, 2.4, true, 10); }
  else if (T('void3')) { tFan(P.x, P.y, ang, 0, 1, 720, pal, 42); tFan(P.x, P.y, ang, .12, 2, 640, pal, 20); lensPulse(P.x + c * 300, P.y + s * 300, 240, .6, .5); }
  else if (T('void4')) { for (let k = 0; k < 8; k++) { const an = k / 8 * TAU; tStrike(aim.x + Math.cos(an) * 190, aim.y + Math.sin(an) * 190, 80, pal, k * .05); } tCage(aim.x, aim.y, 200, pal, 1.2, false, 14); }
  else if (T('void5')) { tOrbit(4, 78, 9, pal); shellFx(P.x, P.y, 70, pal, 1.2, 3); }
  else if (T('void6')) { tBolts(P.x, P.y, near(P.x, P.y, 330, 8), pal, 7); tNova(P.x, P.y, 300, pal, true); tCage(P.x, P.y, 300, pal, 1.5, true, 16); }
  else if (T('void7')) { tImplode(P.x, P.y, 220, pal); tCage(P.x, P.y, 90, pal, .8, true, 8); }
  else if (T('void8')) { tCage(P.x, P.y, 420, pal, 3, true, 22); tImplode(P.x, P.y, 420, pal); }
  else if (T('void9')) { tOrbit(5, 60, 2, pal); tCage(P.x, P.y, 90, pal, 1.6, true, 8); shellFx(P.x, P.y, 80, pal, 1.4, 4); }
  else if (T('space3')) { tCage(P.x, P.y, 170, pal, 6, true, 18); shellFx(P.x, P.y, 150, pal, 1.3, 5); }
  else if (T('space4')) { tCage(aim.x, aim.y, 130, pal, 3, false, 12); tImplode(aim.x, aim.y, 130, pal); }
  else if (T('space5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 30); tNova(aim.x, aim.y, 100, pal); tNova(P.x, P.y, 80, pal); }
  else if (T('space6')) { tNova(aim.x, aim.y, 200, pal); tCage(aim.x, aim.y, 160, pal, 1.2, false, 12); }
  else if (T('space7')) { tOrbit(2, 90, 7, pal); shellFx(P.x, P.y, 80, pal, 1.2, 6); }
  else if (T('space8')) { tCage(aim.x, aim.y, 200, pal, 1.8, false, 16); tImplode(aim.x, aim.y, 200, pal); }
  else if (T('space9')) { tImplode(P.x, P.y, 520, pal); tNova(P.x, P.y, 420, pal, true); }
  else if (T('mia3')) { tFan(P.x, P.y, ang, 0, 1, 600, pal, 22); }
  else if (T('mia4')) { tOrbit(6, 66, 7, pal); }
  else if (T('mia5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 30); }
  else if (T('mia6')) { tOrbit(6, 62, 7, pal); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('mia7')) { tSweep(P.x, P.y, ang, 300, 420, pal); }
  else if (T('mia8')) { tNova(aim.x, aim.y, 150, pal); }
  else if (T('mia9')) { tCage(aim.x, aim.y, 190, pal, 1.4, false, 12); tImplode(aim.x, aim.y, 190, pal); }
  else if (T('aethora3')) { tFan(P.x, P.y, ang, 0, 1, 460, pal, 20); }
  else if (T('aethora4')) { tOrbit(5, 66, 7, pal); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('aethora5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 30); }
  else if (T('aethora6')) { tSweep(P.x, P.y, ang, 300, 420, pal); }
  else if (T('aethora7')) { tCage(aim.x, aim.y, 200, pal, 1.4, false, 12); }
  else if (T('aethora8')) { tNova(P.x, P.y, 200, pal); }
  else if (T('aethora9')) { tOrbit(8, 70, 7, pal); }
  else if (T('shrine3')) { tFan(P.x, P.y, ang, 0, 1, 540, pal, 26); lensPulse(P.x + c * 180, P.y + s * 180, 160, .5, .4); }
  else if (T('shrine4')) { tFan(P.x, P.y, ang, .6, 5, 440, pal, 9); }
  else if (T('shrine5')) { tDash(P.x, P.y, a.x, a.y, pal, 34); }
  else if (T('shrine6')) { tOrbit(5, 62, 7, pal); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('shrine7')) { tSweep(P.x, P.y, ang, 300, 420, pal); }
  else if (T('shrine8')) { tCage(aim.x, aim.y, 190, pal, 1.4, false, 12); tImplode(aim.x, aim.y, 190, pal); }
  else if (T('shrine9')) { tCage(aim.x, aim.y, 330, pal, 2.2, false, 14); tNova(aim.x, aim.y, 120, pal); }
  else if (T('dust3')) { tFan(P.x, P.y, ang, .9, 5, 520, pal, 9); }
  else if (T('dust4')) { for (let k = 0; k < 7; k++) { const an = k / 7 * TAU; tStrike(aim.x + Math.cos(an) * 110, aim.y + Math.sin(an) * 110, 60, pal, k * .06); } tCage(aim.x, aim.y, 120, pal, 1.2, false, 10); }
  else if (T('dust5')) { tSweep(P.x, P.y, ang, 340, 620, pal); lensPulse(P.x + c * 100, P.y + s * 100, 200, .5, .4); }
  else if (T('dust6')) { for (let k = 0; k < 5; k++) tCage(aim.x + rnd(-170, 170), aim.y + rnd(-170, 170), 44, pal, 1, false, 6); tNova(aim.x, aim.y, 120, pal); }
  else if (T('dust7')) { tFan(P.x, P.y, ang, 0, 1, 360, pal, 26); lensPulse(P.x + c * 120, P.y + s * 120, 120, .5, .3); }
  else if (T('dust8')) { tCage(P.x, P.y, 130, pal, 6, true, 14); shellFx(P.x, P.y, 120, pal, 1.3, 7); }
  else if (T('dust9')) { tWall(aim.x, aim.y, ang, 220, pal, 5); tNova(aim.x, aim.y, 90, pal); }
}

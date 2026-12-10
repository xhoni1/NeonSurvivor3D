// Technique FX (hotkeys 3-9 of every main power): one layered signature flourish per technique, drawn on top of the technique's own logic.
// Primitives: blade fan, plasma bolts, sky strike, rune cage, dash streak, orbit motes, sweeping wave, panel wall, implosion.
import { E, P, G, ctx, rnd, TAU } from './core';
import { sigVeins, sigThorns, sigDrain, sigSpray, sigRays, sigFeathers, sigBlink, sigTorii, sigSlashes, sigEmbers, sigGash, sigRift, sigPull, sigPlane, sigShards, sigPortal, sigSpiral, sigCubes, sigSandWave, sigHands, sigWisps, sigStars, sigStarLine, sigHexagram, clearSig, tickSig } from './sig';
import { PAL, plasma, lens, lensPulse, shellFx, runeRing, gush, ringBurst, type Pal } from './vfx';

type Fx = { k: string; t: number; dur: number; a: any; done?: boolean };
const Q: Fx[] = [];
const add = (k: string, dur: number, a: any) => { if (Q.length < 60) Q.push({ k, t: 0, dur, a, done: false }); };
const RED = [2.4, .12, .18], CY = [.25, 1.7, 2.7], GO = [2.7, 1.8, .4];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function clearTfx() { Q.length = 0; clearSig(); }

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
  tickSig(dt);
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
  const pal: Pal = ({ claws: PAL.blood, sword: PAL.dawn, void: PAL.abyss, space: PAL.space, dust: PAL.dust, shrine: PAL.shrine, mia: PAL.mia, aethora: PAL.aethora, reaper: PAL.reaper, paragon: PAL.paragon, nullstar: PAL.nullstar } as any)[pw]; if (!pal || n < 3) return;
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x), c = Math.cos(ang), s = Math.sin(ang), a = clampTo(aim.x, aim.y, 520);
  const T = (k: string) => pw + n === k;
  if (T('claws3')) { for (const k of [-.55, 0, .55]) sigGash(P.x + Math.cos(ang + k) * 70, P.y + Math.sin(ang + k) * 70, P.x + Math.cos(ang + k * .6) * 330, P.y + Math.sin(ang + k * .6) * 330, pal, 14); tFan(P.x, P.y, ang, 1.5, 3, 300, pal, 20); lensPulse(P.x + c * 150, P.y + s * 150, 150, .5, .4); }
  else if (T('claws4')) { const tg = near(P.x, P.y, 420, 5); tBolts(P.x, P.y, tg, pal, 10); for (const e of tg) sigThorns(e.x, e.y, 46, 6, 120, pal, .9); lensPulse(P.x, P.y, 300, .5, .4, true); }
  else if (T('claws5')) { sigVeins(P.x, P.y, 150, pal, 2.4, true); shellFx(P.x, P.y, 60, pal, 1.4, 1); }
  else if (T('claws6')) { const tg = near(P.x, P.y, 400, 3); tBolts(P.x, P.y, tg, pal, 8); sigDrain(tg, pal, 3); }
  else if (T('claws7')) { let vx = P.vx, vy = P.vy; if (Math.hypot(vx, vy) < 30) { vx = c; vy = s; } const l = Math.hypot(vx, vy) || 1; sigSpray(P.x, P.y, P.x + vx / l * 230, P.y + vy / l * 230, pal); sigGash(P.x, P.y, P.x + vx / l * 230, P.y + vy / l * 230, pal, 16); }
  else if (T('claws8')) { sigVeins(aim.x, aim.y, 150, pal, 2.6); }
  else if (T('claws9')) { sigVeins(P.x, P.y, 300, pal, 1.8, false); tNova(P.x, P.y, 300, pal); tImplode(P.x, P.y, 220, pal); }
  else if (T('sword3')) { for (const k of [-.36, 0, .36]) sigGash(P.x + Math.cos(ang + k) * 60, P.y + Math.sin(ang + k) * 60, P.x + Math.cos(ang + k) * 420, P.y + Math.sin(ang + k) * 420, pal, 10); tFan(P.x, P.y, ang, .72, 3, 420, pal, 18); lensPulse(P.x + c * 200, P.y + s * 200, 200, .5, .4); }
  else if (T('sword4')) { tBolts(P.x, P.y, near(P.x, P.y, 450, 6), pal, 7); lensPulse(P.x, P.y, 300, .45, .4, true); }
  else if (T('sword5')) { tOrbit(3, 74, 7, pal); sigFeathers(P.x, P.y, 70, 12, pal, 1.8); shellFx(P.x, P.y, 70, pal, 1.2, 2); }
  else if (T('sword6')) { const q = clampTo(aim.x, aim.y, 450); tStrike(q.x, q.y, 270, pal); sigRays(q.x, q.y, 260, pal, 1.2); }
  else if (T('sword7')) { sigBlink(P.x, P.y, P.x + c * 310, P.y + s * 310, pal); sigGash(P.x, P.y, P.x + c * 310, P.y + s * 310, pal, 9); }
  else if (T('sword8')) { for (let k = 0; k < 5; k++) tStrike(a.x + (k ? rnd(-170, 170) : 0), a.y + (k ? rnd(-170, 170) : 0), 120, pal, k * .12); sigFeathers(a.x, a.y, 200, 22, pal, 2.2); }
  else if (T('sword9')) { for (let k = 0; k < 4; k++) setTimeout(() => tNova(P.x, P.y, 170, pal, true), k * 550); sigRays(P.x, P.y, 230, pal, 2.4, true); sigFeathers(P.x, P.y, 160, 18, pal, 2.4); }
  else if (T('void3')) { sigRift(P.x + c * 60, P.y + s * 60, ang, 460, pal, 1.4); tFan(P.x, P.y, ang, 0, 1, 720, pal, 42); lensPulse(P.x + c * 300, P.y + s * 300, 240, .6, .5); }
  else if (T('void4')) { for (let k = 0; k < 8; k++) { const an = k / 8 * TAU; tStrike(aim.x + Math.cos(an) * 190, aim.y + Math.sin(an) * 190, 80, pal, k * .05); sigRift(aim.x + Math.cos(an) * 150, aim.y + Math.sin(an) * 150, an + 1.57, 90, pal, 1.2); } }
  else if (T('void5')) { tOrbit(4, 78, 9, pal); sigPull(P.x, P.y, 110, 8, pal, 2, true); shellFx(P.x, P.y, 70, pal, 1.2, 3); }
  else if (T('void6')) { const tg = near(P.x, P.y, 330, 8); tBolts(P.x, P.y, tg, pal, 7); tNova(P.x, P.y, 240, pal, true); for (const e of tg) sigRift(e.x - 30, e.y, 0, 60, pal, 1.4); }
  else if (T('void7')) { tImplode(P.x, P.y, 220, pal); sigPull(P.x, P.y, 160, 14, pal, .9, true); }
  else if (T('void8')) { sigPull(P.x, P.y, 300, 22, pal, 3.2, true); tImplode(P.x, P.y, 300, pal); }
  else if (T('void9')) { sigPull(P.x, P.y, 120, 12, pal, 1.8, true); shellFx(P.x, P.y, 80, pal, 1.4, 4); }
  else if (T('space3')) { sigShards(P.x, P.y, 170, 16, pal, 6, true, .5); shellFx(P.x, P.y, 150, pal, 1.3, 5); }
  else if (T('space4')) { for (let k = 0; k < 4; k++) sigPlane(aim.x + Math.cos(k * 1.5708) * 130, aim.y + Math.sin(k * 1.5708) * 130, k * 1.5708, 130, 120, pal, 3); }
  else if (T('space5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 30); sigPortal(P.x, P.y, ang, 60, pal, 1); sigPortal(a.x, a.y, ang, 60, pal, 1.2); }
  else if (T('space6')) { tNova(aim.x, aim.y, 160, pal); sigShards(aim.x, aim.y, 190, 18, pal, 3.2, false, 2.2); }
  else if (T('space7')) { for (const k of [-1, 1]) sigPortal(P.x - s * 90 * k, P.y + c * 90 * k, ang, 46, pal, 1.2); shellFx(P.x, P.y, 80, pal, 1.2, 6); }
  else if (T('space8')) { for (let k = 0; k < 4; k++) sigPlane(aim.x + Math.cos(k * 1.5708 + .78) * 150, aim.y + Math.sin(k * 1.5708 + .78) * 150, k * 1.5708 + .78, 105, 150, pal, 1.4); tImplode(aim.x, aim.y, 200, pal); }
  else if (T('space9')) { tImplode(P.x, P.y, 320, pal); tNova(P.x, P.y, 300, pal, true); sigShards(P.x, P.y, 240, 22, pal, 1.6, true, 3); }
  else if (T('mia3')) { sigStarLine(P.x + c * 40, P.y + s * 40, P.x + c * 640, P.y + s * 640, 9, pal, 1.2); sigGash(P.x + c * 40, P.y + s * 40, P.x + c * 640, P.y + s * 640, pal, 12); }
  else if (T('mia4')) { sigStars(P.x, P.y, 130, 9, pal, 1.6, true); }
  else if (T('mia5')) { sigStarLine(P.x, P.y, a.x, a.y, 8, pal, 1.2); }
  else if (T('mia6')) { sigHexagram(P.x, P.y, 75, pal, 6, true); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('mia7')) { sigStarLine(P.x + c * 60, P.y + s * 60, P.x + c * 700, P.y + s * 700, 12, pal, 1.3); }
  else if (T('mia8')) { sigStars(a.x, a.y, 150, 10, pal, 1.6); }
  else if (T('mia9')) { sigStars(a.x, a.y, 200, 12, pal, 2.4, false, true); tImplode(a.x, a.y, 190, pal); }
  else if (T('aethora3')) { for (const e of near(P.x, P.y, 420, 3)) sigHands(e.x, e.y, 46, 4, pal, 2); sigWisps(P.x, P.y, 60, 8, pal, 2.2, true); }
  else if (T('aethora4')) { sigWisps(P.x, P.y, 70, 10, pal, 7, true); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('aethora5')) { sigHands(P.x, P.y, 60, 5, pal, 1.2); sigWisps(P.x, P.y, 50, 12, pal, 1.4); }
  else if (T('aethora6')) { sigWisps(P.x + c * 140, P.y + s * 140, 120, 16, pal, 1.6); }
  else if (T('aethora7')) { sigHands(aim.x, aim.y, 190, 9, pal, 2.4); }
  else if (T('aethora8')) { tNova(P.x, P.y, 160, pal); sigWisps(P.x, P.y, 190, 18, pal, 1.8, true); }
  else if (T('aethora9')) { sigWisps(P.x, P.y, 90, 16, pal, 3, true); }
  else if (T('reaper3')) { tFan(P.x, P.y, ang, 0, 1, 420, pal, 22); }
  else if (T('reaper4')) { tOrbit(5, 70, 7, pal); shellFx(P.x, P.y, 76, pal, 1.2, 4); }
  else if (T('reaper5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 34); }
  else if (T('reaper6')) { tBolts(P.x, P.y, near(P.x, P.y, 600, 3), pal, 12); }
  else if (T('reaper7')) { tOrbit(6, 70, 8, pal); }
  else if (T('reaper8')) { tNova(P.x, P.y, 260, pal); }
  else if (T('reaper9')) { tImplode(P.x, P.y, 200, pal); lensPulse(P.x, P.y, 320, .8, .5, true); }
  else if (T('nullstar3')) { tCage(aim.x, aim.y, 170, pal, 1.2, false, 8); }
  else if (T('nullstar4')) { tOrbit(4, 70, 6, pal); shellFx(P.x, P.y, 76, pal, 1.2, 9); }
  else if (T('nullstar5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 30); }
  else if (T('nullstar6')) { tImplode(aim.x, aim.y, 170, pal); }
  else if (T('nullstar7')) { tNova(aim.x, aim.y, 160, pal); }
  else if (T('nullstar8')) { tCage(aim.x, aim.y, 220, pal, 1.4, false, 12); }
  else if (T('nullstar9')) { tNova(P.x, P.y, 280, pal); }
  else if (T('paragon3')) { tCage(aim.x, aim.y, 180, pal, 1.4, false, 10); }
  else if (T('paragon4')) { tOrbit(6, 66, 7, pal); shellFx(P.x, P.y, 76, pal, 1.2, 9); }
  else if (T('paragon5')) { tDash(P.x, P.y, aim.x, aim.y, pal, 34); }
  else if (T('paragon6')) { tNova(aim.x, aim.y, 190, pal); }
  else if (T('paragon7')) { tImplode(aim.x, aim.y, 150, pal); }
  else if (T('paragon8')) { tCage(aim.x, aim.y, 200, pal, 1.4, false, 12); tImplode(aim.x, aim.y, 200, pal); }
  else if (T('paragon9')) { tSweep(P.x, P.y, ang, 300, 520, pal); }
  else if (T('shrine3')) { sigGash(P.x + c * 50, P.y + s * 50, P.x + c * 560, P.y + s * 560, pal, 20); tFan(P.x, P.y, ang, 0, 1, 540, pal, 26); lensPulse(P.x + c * 180, P.y + s * 180, 160, .5, .4); }
  else if (T('shrine4')) { tFan(P.x, P.y, ang, .6, 5, 440, pal, 9); }
  else if (T('shrine5')) { sigGash(P.x, P.y, a.x, a.y, pal, 18); tDash(P.x, P.y, a.x, a.y, pal, 34); sigSlashes(a.x, a.y, 110, 7, pal, .7); }
  else if (T('shrine6')) { sigEmbers(P.x, P.y, 60, 26, pal, 7, true); shellFx(P.x, P.y, 70, pal, 1.2, 8); }
  else if (T('shrine7')) { for (const k of [-.8, -.4, 0, .4, .8]) sigGash(P.x + Math.cos(ang + k) * 80, P.y + Math.sin(ang + k) * 80, P.x + Math.cos(ang + k) * 340, P.y + Math.sin(ang + k) * 340, pal, 11); tSweep(P.x, P.y, ang, 300, 420, pal); }
  else if (T('shrine8')) { sigTorii(aim.x, aim.y, ang, 120, pal, 2.2); sigEmbers(aim.x, aim.y, 170, 30, pal, 2.4); }
  else if (T('shrine9')) { sigTorii(aim.x, aim.y, ang, 170, pal, 2.2); sigSlashes(aim.x, aim.y, 260, 26, pal, 2.1); }
  else if (T('dust3')) { sigSandWave(P.x + c * 50, P.y + s * 50, ang, 70, 420, pal); sigSpiral(P.x + c * 60, P.y + s * 60, 34, 70, pal, .6); }
  else if (T('dust4')) { sigCubes(aim.x, aim.y, 130, 10, pal, 1.2); sigSpiral(aim.x, aim.y, 90, 150, pal, 1.2); }
  else if (T('dust5')) { sigSandWave(P.x + c * 40, P.y + s * 40, ang, 190, 600, pal); lensPulse(P.x + c * 100, P.y + s * 100, 200, .5, .4); }
  else if (T('dust6')) { sigCubes(aim.x, aim.y, 190, 12, pal, 1.4); }
  else if (T('dust7')) { sigSandWave(P.x + c * 40, P.y + s * 40, ang, 40, 360, pal); lensPulse(P.x + c * 120, P.y + s * 120, 120, .5, .3); }
  else if (T('dust8')) { sigSpiral(P.x, P.y, 80, 170, pal, 6, true); shellFx(P.x, P.y, 120, pal, 1.3, 7); }
  else if (T('dust9')) { sigCubes(aim.x, aim.y, 170, 14, pal, 1.6); sigSpiral(aim.x, aim.y, 60, 140, pal, 5); }
}

// Reusable, palette-driven VFX primitives. Every function takes a Pal, so the same
// shapes (crescent, lance, spikes, dome, wings...) can be re-coloured for any power.
import { ctx, TAU, V, G, rnd, GH } from './core';

export type Pal = { core: number[]; mid: number[]; hot: number[] };
export const PAL: Record<string, Pal> = {
  blood: { core: [2.7, .18, .26], mid: [1.5, .06, .14], hot: [2.8, 1.5, 1.0] },
  void: { core: [1.7, .5, 2.7], mid: [.9, .25, 1.6], hot: [2.4, 1.6, 2.8] },
  frost: { core: [.4, 1.5, 2.7], mid: [.2, .8, 1.6], hot: [1.8, 2.4, 2.8] },
  gold: { core: [2.7, 1.6, .3], mid: [1.5, .8, .1], hot: [2.8, 2.4, 1.4] },
  dawn: { core: [1.3, 1.9, 3.0], mid: [.45, .7, 1.4], hot: [2.0, 2.4, 3.0] },
  abyss: { core: [1.3, 1.9, 3.2], mid: [.25, .4, 1.15], hot: [1.9, 2.3, 3.1] },
  space: { core: [1.3, .9, 2.9], mid: [.4, .25, 1.2], hot: [2.0, 1.8, 3.0] },
  dust: { core: [2.8, 2, .5], mid: [1.2, .75, .1], hot: [2.6, 2.2, 1.1] },
  aethora: { core: [.2, 2.2, .55], mid: [.03, .7, .2], hot: [3.0, 2.4, .8] },
  mia: { core: [2.0, .06, .3], mid: [.7, .01, .17], hot: [3.0, 2.0, 1.05] },
  shrine: { core: [2.3, .02, .1], mid: [.8, 0, .07], hot: [2.6, .5, .38] },
  nullstar: { core: [.95, 1.05, 1.35], mid: [.16, .18, .28], hot: [1.7, 1.8, 2.1] },
  reaper: { core: [.85, .9, 1.45], mid: [.2, .17, .36], hot: [1.7, 1.8, 2.3] },   // void: nullstar's silver-white with only a trace of violet
  paragon: { core: [1.0, 1.15, 1.5], mid: [.22, .26, .4], hot: [1.6, 1.75, 2.1] },
  toxic: { core: [.4, 2.6, .5], mid: [.2, 1.5, .3], hot: [1.8, 2.8, 1.4] },
};
const fx = () => ctx.fx;

/** black "ink" ribbon (occludes the glow behind it → dark silhouettes) */
export function ink(pts: number[], w0: number, w1: number, a = .9, taper = 0) { fx().rib(pts, w0, w1, [0, 0, 0], a, 4, taper); }
export function glow(pts: number[], w0: number, w1: number, c: number[], a = 1, taper = 0) { fx().rib(pts, w0, w1, c, a, 0, taper); }

/**
 * Layered stroke — the core look: wide coloured halo BEHIND a black body, with thin hot rim lines on both edges.
 * (black only reads against a glow, so the halo is what makes the silhouette visible.)
 */
export function stroke(pts: number[], w0: number, w1: number, pal: Pal, a = 1, taper = 0, halo = 2.6, rim = true) {
  const f = fx(); const n = pts.length / 3 | 0; if (n < 2) return;
  f.rib(pts, w0 * halo, w1 * halo, pal.mid, .6 * a, 0, taper);                 // red halo
  f.rib(pts, w0, w1, [0, 0, 0], .96 * a, 4, taper);                           // black body
  if (!rim) return;
  const L: number[] = [], Rr: number[] = [];
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); const tx = pts[i1 * 3] - pts[i0 * 3], tz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2]; const l = Math.hypot(tx, tz) || 1; const nx = -tz / l, nz = tx / l;
    const u = i / (n - 1); let w = (w0 + (w1 - w0) * u) * .5; if (taper > 0) w *= Math.max(.04, Math.pow(Math.sin(Math.PI * u), taper));
    L.push(pts[i * 3] + nx * w, pts[i * 3 + 1] + 1, pts[i * 3 + 2] + nz * w); Rr.push(pts[i * 3] - nx * w, pts[i * 3 + 1] + 1, pts[i * 3 + 2] - nz * w);
  }
  f.rib(L, 3.5, 3.5, pal.core, a, 0, taper * .5); f.rib(Rr, 2.5, 2.5, pal.mid, .9 * a, 0, taper * .5);
}

/** sweeping crescent slash. prog 0..1 sweeps the arc; tail fades behind the head */
export function crescent(x: number, y: number, ang: number, R: number, arc: number, prog: number, pal: Pal, w = 24, a = 1, rev = false) {
  const p = Math.min(1, prog), a0 = ang - arc / 2; const t0 = Math.max(0, p - .7), N = 22; const pts: number[] = [];
  const fade = a * (1 - Math.max(0, prog - .8) / .2);
  for (let i = 0; i <= N; i++) { const u = t0 + (p - t0) * i / N; const aa = rev ? a0 + arc * (1 - u) : a0 + arc * u; const r = R * (1 + Math.sin(u * Math.PI) * .1); pts.push(x + Math.cos(aa) * r, 22, y + Math.sin(aa) * r); }
  stroke(pts, w * 1.5, w * 1.5, pal, fade, 1.0, 2.2);
  const hx = pts[pts.length - 3], hz = pts[pts.length - 1];
  fx().gnd(x, y, R * .95, pal.mid, .12 * fade, 0, 0, 0, 0, 1.1);
  for (let k = 0; k < 6; k++) { const u = t0 + (p - t0) * (k + .5) / 6, aa = rev ? a0 + arc * (1 - u) : a0 + arc * u, c = Math.cos(aa), sn = Math.sin(aa), px = x + c * R * 1.04, pz = y + sn * R * 1.04, hh = 16 + 20 * Math.abs(Math.sin(k * 7.3)); stroke([px, 0, pz, px + c * 6, hh * .5, pz + sn * 6, px + c * 14, hh, pz + sn * 14], 9, 1, pal, .85 * fade, 0, 2, false); }
  if (prog < .95) { fx().p(hx, 22, hz, 0, 20, 0, .22, 16, pal.hot, 0, 1); if (Math.random() < .8) fx().p(hx, 22, hz, (Math.random() - .5) * 200, 30, (Math.random() - .5) * 200, .45, 8, pal.core, 2, 1.5); }
}

/** long black lance with a red-hot head (head at x,y heading `ang`) */
export function lance(x: number, y: number, ang: number, len: number, pal: Pal, a = 1) {
  const c = Math.cos(ang), s = Math.sin(ang), N = 8, pts: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push(x - c * len * (1 - u), 18, y - s * len * (1 - u)); }
  stroke(pts, 5, 30, pal, a, 0, 2.4); helix(x, y, ang, len * 1.15, pal, performance.now() * .001, 12, a);
  fx().p(x, 18, y, 0, 0, 0, .1, 40, pal.mid, 0, 0, 0, a); fx().p(x, 18, y, 0, 0, 0, .1, 74, pal.core, 3, 0, 0, a * .9); fx().p(x, 18, y, 0, 0, 0, .1, 14, pal.hot, 0, 0, 0, a);
  if (Math.random() < .9) fx().p(x - c * len * Math.random(), 18, y - s * len * Math.random(), (Math.random() - .5) * 70, 20 + Math.random() * 40, (Math.random() - .5) * 70, .5, 8, pal.core, 2, 1.5);
}

/** ground spikes. ring=true → evenly spaced cage, otherwise scattered inside radius. grow 0..1 */
export function spikes(x: number, y: number, R: number, n: number, grow: number, pal: Pal, seed = 0, h = 70, ring = false, a = 1) {
  const g = 1 - Math.pow(1 - Math.min(1, grow), 3);
  for (let i = 0; i < n; i++) {
    const fr = (i * .618 + seed * .37) % 1; const ang = ring ? (i / n) * TAU + seed : i * 2.399 + seed * 1.7; const rr = ring ? R : R * (.15 + .85 * fr);
    const c = Math.cos(ang), s = Math.sin(ang), sx = x + c * rr, sz = y + s * rr; const hh = h * g * (.6 + .6 * fr);
    const pts = [sx, 0, sz, sx + c * hh * .12, hh * .5, sz + s * hh * .12, sx + c * hh * .3, hh, sz + s * hh * .3];
    stroke(pts, 18, 1, pal, a, 0, 2.2, false); if (g > .15) fx().gnd(sx, sz, 20, pal.mid, .55 * a * g, 0, 0, 0, 0, 1.1);
    if (g < .6) fx().p(sx, 6, sz, 0, 60, 0, .3, 8, pal.core, 2);
  }
}

/** lingering dark blood stains on the floor */
const stains: any[] = [];
export function splat(x: number, y: number, r: number, pal: Pal) { stains.push({ x, y, r, t: 0, life: 3.2, pal, seed: Math.random() * 9 }); if (stains.length > 36) stains.shift(); }
export function clearStains() { stains.length = 0; }
export function tickStains(dt: number) {
  tickPops(dt);
  for (let i = stains.length - 1; i >= 0; i--) {
    const s = stains[i]; s.t += dt; const k = s.t / s.life; if (k >= 1) { stains.splice(i, 1); continue; }
    fx().gnd(s.x, s.y, s.r * 1.15, s.pal.mid, .4 * (1 - k), 0, 0, 0, 0, .55); fx().gnd(s.x, s.y, s.r, [0, 0, 0], .85 * (1 - k), 3, k, s.seed, 0, .6);
  }
}

/** Sukuna-style cut. A white-hot hairline fires out instantly, the world gapes open along it (dark, red lips, sparks spitting off the edges),
 *  then it seals slowly and leaves a fading scar on the floor. One renderer shared by every Shrine attack. */
const slashes: any[] = [];
export function slash(x: number, y: number, a: number, len: number, w = 1, pl?: Pal) { if (slashes.length >= 90) slashes.shift(); slashes.push({ x, y, a, len, w, t: 0, life: .9, j: Math.random() * 9, sp: false, pl }); }
export function clearSlashes() { slashes.length = 0; }
export function tickSlashes(dt: number) {
  const f = fx(), N = 8;
  for (let i = slashes.length - 1; i >= 0; i--) {
    const s = slashes[i], pal = s.pl || PAL.shrine; s.t += dt; const k = s.t / s.life; if (k >= 1) { slashes.splice(i, 1); continue; }
    const c = Math.cos(s.a), sn = Math.sin(s.a), nx = -sn, nz = c;
    const grow = Math.min(1, s.t / .045), h = s.len / 2 * (1 - Math.pow(1 - grow, 3));                                  // hairline shoots out from the middle
    const open = s.t < .045 ? 0 : Math.sin(Math.min(1, (s.t - .045) / .16) * Math.PI / 2) * (1 - Math.max(0, (s.t - .22) / .55)); // opens fast, seals slowly
    const fade = 1 - Math.max(0, (k - .4) / .6), g = open * 8 * s.w;
    const ln = (off: number, y: number) => { const q: number[] = []; for (let n = 0; n <= N; n++) { const u = n / N * 2 - 1, wob = Math.sin(n * 2.3 + s.j) * 2.4 * (1 - u * u); q.push(s.x + c * h * u + nx * (off + wob), y, s.y + sn * h * u + nz * (off + wob)); } return q; };
    if (!s.sp) { s.sp = true; // one-off: flash at the centre and sparks spat out along the line
      f.p(s.x, 20, s.y, 0, 0, 0, .14, 60 * Math.min(1.6, s.w + .3), [3, 2.4, 2.2], 4, 0, 0, 1);
      for (let n = 0; n < 9; n++) { const u = (Math.random() * 2 - 1) * s.len * .5, sd = Math.random() < .5 ? 1 : -1, v = 120 + Math.random() * 160; f.p(s.x + c * u, 12, s.y + sn * u, nx * v * sd, 40 + Math.random() * 80, nz * v * sd, .4, 6 + Math.random() * 4, pal.hot, 2, 1.8, 0, 1); } }
    f.rib(ln(0, 3), 8 + g * 2, 8 + g * 2, pal.mid, .32 * fade, 0, 1.2);                                                   // red underglow on the floor
    f.rib(ln(0, 4), 2 + g * 1.7, 2 + g * 1.7, [0, 0, 0], .96 * fade, 4, 1);                                              // the black fissure
    if (open > .03) { f.rib(ln(g * .55, 6), 2.4, 2.4, pal.core, .95 * open * fade, 0, 1.3); f.rib(ln(-g * .55, 6), 2.4, 2.4, pal.core, .95 * open * fade, 0, 1.3); } // glowing lips
    const hot = Math.max(0, 1 - s.t / .15);
    if (hot > 0) { f.rib(ln(0, 22), 7 * hot + 1, 1, [3, 2.6, 2.4], hot, 5, 1); f.rib(ln(0, 22), 26 * hot + 4, 26 * hot + 4, pal.mid, .55 * hot, 0, 1.3); } // white-hot flash line
  }
}

/** Constellation: star points joined by thin twinkling gold threads. pts = flat [x,y,z,...]; closed joins the last point back to the first. */
export function constellation(pts: number[], pal: Pal, a = 1, t = 0, closed = false) {
  const f = fx(), n = pts.length / 3 | 0; if (n < 1) return;
  for (let i = 0; i < n; i++) { const tw = .65 + .35 * Math.sin(t * 6 + i * 2.3); f.p(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], 0, 0, 0, .1, 30 * tw, pal.hot, 4, 0, 0, a); f.p(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], 0, 0, 0, .1, 10 * tw, [3, 3, 3], 0, 0, 0, a); }
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const j = (i + 1) % n, seg = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2]]; f.rib(seg, 8, 8, pal.mid, .3 * a, 0, 0); f.rib(seg, 2.2, 2.2, pal.hot, .75 * a, 0, 0); }
}
/** Accretion disc around a black disc: slanted glowing rings (bright on one side), spiral arms, a hot photon ring, gravity lens and stars streaking inward. */
export function accretion(x: number, y: number, R: number, pal: Pal, a = 1, t = 0) {
  const f = fx(); lens(x, y, R * 1.8, .8 * a);
  f.gnd(x, y, R * 1.6, pal.mid, .26 * a, 0, 0, 0, 0, .8); f.gnd(x, y, R * .84, [0, 0, 0], .98 * a, 3, 0, 1, 0, 1.2);
  const cols = [pal.hot, [pal.hot[0] * .8, pal.hot[1] * .55, pal.hot[2] * .35], pal.core, pal.mid];
  for (let r = 0; r < 4; r++) { const rr = R * (1.08 + r * .24); for (let h = 0; h < 2; h++) { const pts: number[] = []; for (let j = 0; j <= 20; j++) { const an = (h * 20 + j) / 40 * TAU; pts.push(x + Math.cos(an) * rr, 15 + r, y + Math.sin(an) * rr * .62); }
    f.rib(pts, 9 - r * 1.6, 9 - r * 1.6, cols[r], (h ? .35 : 1) * a * (1 - r * .12), 0, .6); } }
  for (let k = 0; k < 3; k++) { const pts: number[] = []; for (let j = 0; j <= 14; j++) { const u = j / 14, an = k / 3 * TAU + t * 1.3 + u * 2.4, rr = R * (2.5 - 1.55 * u); pts.push(x + Math.cos(an) * rr, 13, y + Math.sin(an) * rr * .62); } f.rib(pts, 3, 9, pal.core, .5 * a, 0, 0); }
  const ph: number[] = []; for (let j = 0; j <= 36; j++) { const an = j / 36 * TAU; ph.push(x + Math.cos(an) * R * .9, 17, y + Math.sin(an) * R * .9 * .98); } f.rib(ph, 3, 3, pal.hot, .9 * a, 0, 0);
  for (let i = 0; i < 3; i++) { const an = Math.random() * TAU, rr = R * (1.8 + Math.random() * .8); f.p(x + Math.cos(an) * rr, 12, y + Math.sin(an) * rr * .7, -Math.cos(an) * 190 - Math.sin(an) * 170, 0, -Math.sin(an) * 190 * .7 + Math.cos(an) * 170, .55, 7, pal.hot, 2, 1, 0, a); }
}

/** A ghost: hooded silhouette with a black body and green edge, hollow gold eyes, reaching arms and a tail of wisps. hd = heading, h = head height. */
export function specter(x: number, y: number, h: number, hd: number, env: number, t: number, pal: Pal, sc = 1) {
  const f = fx(), fc = Math.cos(hd), fs = Math.sin(hd), pc = -fs, ps = fc, body: number[] = [];
  for (let j = 0; j <= 7; j++) { const u = j / 7, sw = Math.sin(t * 4 + u * 5) * 11 * u * sc; body.push(x - fc * u * 70 * sc + pc * sw, h * (1 - u * .86), y - fs * u * 70 * sc + ps * sw); }
  f.rib(body, 56 * sc, 4, pal.mid, .4 * env, 0, 0); f.rib(body, 36 * sc, 2, [0, 0, 0], .95 * env, 4, 0); f.rib(body, 6 * sc, 1, pal.core, .75 * env, 0, 0);
  for (let sd = -1; sd <= 1; sd += 2) { const arm: number[] = []; for (let j = 0; j <= 4; j++) { const u = j / 4; arm.push(x + fc * (u * 40 * sc) + pc * sd * (12 + u * 20) * sc, h - 12 * sc - u * 8 * sc + Math.sin(t * 5 + u * 3 + sd) * 4 * sc, y + fs * (u * 40 * sc) + ps * sd * (12 + u * 20) * sc); }
    f.rib(arm, 11 * sc, 2, [0, 0, 0], .93 * env, 4, 0); f.rib(arm, 4 * sc, 1, pal.core, .7 * env, 0, 0); }
  for (let sd = -1; sd <= 1; sd += 2) f.p(x + fc * 12 * sc + pc * sd * 7 * sc, h + 4 * sc, y + fs * 12 * sc + ps * sd * 7 * sc, 0, 0, 0, .1, 15 * sc, pal.hot, 4, 0, 0, env);
  f.p(x, h * .6, y, 0, 0, 0, .1, 90 * sc, pal.core, 0, 0, 0, .3 * env); if (Math.random() < .5) f.p(x - fc * 40 * sc + rnd(-12, 12), rnd(4, h), y - fs * 40 * sc + rnd(-12, 12), -fc * 30, rnd(10, 40), -fs * 30, .7, 7 * sc, pal.core, 0, 1.2, 0, env);
}
/** A gold clock laid on the ground: ticks, two rings, sweeping hands (ang = minute hand), green glow. */
export function clockFace(x: number, y: number, R: number, pal: Pal, a = 1, t = 0, ang = 0) {
  const f = fx(); f.gnd(x, y, R * 1.3, pal.mid, .28 * a, 0, 0, 0, 0, .6); f.gnd(x, y, R, [0, 0, 0], .55 * a, 3, t * .05, 3, 0, .7); f.gnd(x, y, R * 1.02, pal.core, .65 * a, 1, .3, 0, 0, 1.1);
  for (const [rr, w] of [[1.04, 4], [.9, 2]] as number[][]) { const pts: number[] = []; for (let j = 0; j <= 44; j++) { const an = j / 44 * TAU; pts.push(x + Math.cos(an) * R * rr, 5, y + Math.sin(an) * R * rr); } f.rib(pts, w, w, pal.hot, .9 * a, 0, 0); }
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU - Math.PI / 2, big = i % 3 === 0, r0 = R * (big ? .74 : .84), r1 = R * (big ? 1.0 : .96); f.rib([x + Math.cos(an) * r0, 6, y + Math.sin(an) * r0, x + Math.cos(an) * r1, 6, y + Math.sin(an) * r1], big ? 5 : 2.4, big ? 5 : 2.4, pal.hot, a, 0, 0); }
  const hand = (an: number, L: number, w: number, c: number[]) => { const q = [x, 7, y, x + Math.cos(an) * L * .5, 7, y + Math.sin(an) * L * .5, x + Math.cos(an) * L, 7, y + Math.sin(an) * L]; f.rib(q, w * 2.6, w * .8, pal.mid, .45 * a, 0, 0); f.rib(q, w, w * .3, c, a, 0, 0); };
  hand(ang - Math.PI / 2, R * .82, 3.6, pal.hot); hand(ang / 12 - Math.PI / 2, R * .5, 6, pal.core); hand(ang * 9 - Math.PI / 2, R * .9, 1.5, [1, 3, 1.2]);
  f.p(x, 12, y, 0, 0, 0, .1, 34, pal.hot, 4, 0, 0, a); sigil(x, y, R * .62, pal, .3 * a, 6, -t * .2);
}
/** Soul wisps: green flames torn out of enemies that curl through the air back to the caster. tickWisps returns the healing (fraction of max HP) delivered this frame. */
const wisps: any[] = [];
export function soulWisp(x: number, y: number, heal = 0, xp = 0) { if (wisps.length < 70) wisps.push({ x0: x, y0: y, t: 0, dur: .55 + Math.random() * .25, heal, xp, s: Math.random() * 6.28 }); else if (xp && G.addXp) G.addXp(xp); }
export function clearWisps() { wisps.length = 0; }
export function tickWisps(dt: number, tx: number, ty: number): number {
  const f = fx(), pal = PAL.aethora; let heal = 0;
  for (let i = wisps.length - 1; i >= 0; i--) {
    const w = wisps[i]; w.t += dt; const u = w.t / w.dur; if (u >= 1) { heal += w.heal; if (w.xp && G.addXp) G.addXp(w.xp); f.p(tx, 30, ty, 0, 0, 0, .25, 46, pal.hot, 4, 0, 0, .8); wisps.splice(i, 1); continue; }
    const pt = (uu: number) => { const e = uu * uu * (3 - 2 * uu), dx = tx - w.x0, dy = ty - w.y0, L = Math.hypot(dx, dy) || 1, cur = Math.sin(uu * Math.PI) * 80 * Math.cos(w.s); return [w.x0 + dx * e - dy / L * cur, 22 + Math.sin(uu * Math.PI) * 70, w.y0 + dy * e + dx / L * cur]; };
    const tr: number[] = []; for (let k = 6; k >= 0; k--) { const q = pt(Math.max(0, u - k * .045)); tr.push(q[0], q[1], q[2]); }
    f.rib(tr, 1, 13, pal.mid, .55, 0, 0); f.rib(tr, 1, 6, pal.core, .9, 0, 0); const h = pt(u); f.p(h[0], h[1], h[2], 0, 0, 0, .1, 26, pal.hot, 0, 0, 0, 1); f.p(h[0], h[1] + 4, h[2], 0, 0, 0, .1, 12, [3, 3, 3], 0, 0, 0, 1);
  }
}

/** expanding shock ring on the floor, p = 0..1 */
export function ringBurst(x: number, y: number, R: number, p: number, pal: Pal) {
  const r = R * (1 - Math.pow(1 - p, 3)), f = fx();
  f.gnd(x, y, r, pal.mid, .5 * (1 - p), 0, 0, 0, 0, 1.15);                                  // red glow disc
  f.gnd(x, y, r * .95, [0, 0, 0], .75 * (1 - p * .7), 3, p, 2, 0, 1.25);                    // black smoke fill
  f.gnd(x, y, r * 1.05, [pal.core[0] * .75, pal.core[1] * .6, pal.core[2] * .6], 1 - p * .7, 1, p, 0, 0, 1.3); // sharp shock edge
}
export function gush(x: number, y: number, pal: Pal, n = 24, spd = 300) { fx().burst(x, 12, y, n, spd, .7, 12, pal.core, 0, .7); fx().burst(x, 12, y, n >> 1, spd * .8, .6, 9, pal.hot, 2, .6); }

/** energy dome around a point (steady glass shell) */
export function dome(x: number, y: number, R: number, a: number, pal: Pal) { shell(x, y, R * 1.35, a, pal, performance.now() * .001, 3, -1); }

/** screen-space distortion (gravitational lens): pulls + swirls the picture around a world point. Call every frame it should be visible (max 6). */
const LREQ: any[] = [], LST: any[] = [];
export function lens(x: number, z: number, R: number, s: number, ring = false) { if (LREQ.length < 12) LREQ.push({ x, z, R, s, ring }); }
/** called once per frame before rendering: matches this frame's lens requests to persistent lenses and eases each IN when it appears and OUT when it stops (never pops) */
export function resolveLens(dt: number) {
  for (const p of LST) p.hit = false;
  for (const r of LREQ) { let b: any = null, bd = 140 * 140; for (const p of LST) { if (p.hit || p.ring !== r.ring) continue; const d = (p.x - r.x) ** 2 + (p.z - r.z) ** 2; if (d < bd) { bd = d; b = p; } }
    if (!b) { b = { x: r.x, z: r.z, R: r.R, cur: 0, tgt: 0, ring: r.ring, hit: false }; LST.push(b); }
    b.hit = true; b.x = r.x; b.z = r.z; b.R = r.R; b.tgt = r.s; }
  LREQ.length = 0; const kIn = 1 - Math.exp(-dt * 9), kOut = 1 - Math.exp(-dt * 6);
  for (let i = LST.length - 1; i >= 0; i--) { const p = LST[i]; if (!p.hit) p.tgt = 0; p.cur += (p.tgt - p.cur) * (p.tgt > p.cur ? kIn : kOut); if (!p.hit && p.cur < .01) { LST.splice(i, 1); continue; }
    if (V.lens.length < 6) { const e = Math.min(1, p.cur / Math.max(.05, p.max = Math.max(p.max || 0, p.tgt))); V.lens.push({ x: p.x, z: p.z, r: p.R * (.65 + .35 * e), s: p.cur, ring: p.ring }); } }
}
const LP: any[] = [];
/** one-shot distortion pulse that expands and fades */
export function lensPulse(x: number, z: number, R: number, s: number, dur = .6, ring = false) { if (LP.length < 4) LP.push({ x, z, R, s, dur, t: 0, ring }); }
const RAIN = [[2.6, .25, .2], [.35, 2.2, .45], [.3, .55, 2.7]];
/** Glass energy shell. life k in 0..1 plays the frame-by-frame sequence:
 *  0–.15 four-point star flash → .15–.4 bright filled dome → .4–.75 clear glass with chromatic rings + core dot → .75–1 shrinks to a dot and fades in sparkles.
 *  k < 0 = steady state (barriers / shields): glass with rings, no flash. */
export function shell(x: number, y: number, R: number, a: number, pal: Pal, t = 0, seed = 0, k = -1) {
  const f = fx(), steady = k < 0; if (steady) k = .5; if (R > 80) lens(x, y, R * 1.05, steady ? .3 * a : .5 * a, true);
  const rise = Math.min(1, k / .3), ease = 1 - Math.pow(1 - rise, 3), fall = k > .75 ? 1 - (k - .75) / .25 : 1;
  const sol = steady ? 0 : k < .15 ? 1 : Math.max(0, 1 - (k - .15) / .3); const sc = steady ? 1 : (.55 + .45 * ease) * (k > .75 ? .35 + .65 * fall : 1); const al = a * (steady ? 1 : k > .75 ? fall : 1); const Rk = R * sc;
  if (!steady && k < .2) { const s = 1 - k / .2; f.p(x, R * .45, y, 0, 0, 0, .1, R * 2.6 * (.5 + .5 * s), pal.hot, 4, 0, 0, s * a); f.p(x, R * .45, y, 0, 0, 0, .1, R * .9, pal.hot, 0, 0, 0, s * a); }
  if (steady || k >= .08) f.orb(x, 0, y, Rk, pal.mid, (steady ? .6 : .7) * al, 3, sol, seed);
  f.gnd(x, y, Rk * 1.15, pal.mid, .28 * al, 0, 0, 0, 0, .5); f.gnd(x, y, Rk * 1.03, pal.core, .8 * al, 1, .4, 0, 0, 1.2);
  if (Rk > 50) f.gnd(x, y, Rk * .92, pal.mid, .5 * al, 7, 0, seed, 0, .8);
  // chromatic rings: three offset copies in R/G/B give the rainbow fringe of the reference
  const tt = f.tint; const rings = steady ? 2 : k < .3 ? 0 : 3;
  for (let r = 0; r < rings; r++) { const sp = (r % 2 ? -1 : 1) * (t * (.8 + .3 * r) + seed + r * 2), tilt = .18 + .2 * r, y0 = Rk * (.35 + .13 * r), rho = Rk * (.97 - .1 * r) * (1 + .03 * (steady ? 0 : 1 - fall));
    for (let ch = -1; ch <= 1; ch++) { const pts: number[] = [];
      for (let i = 0; i <= 44; i++) { const u = i / 44 * TAU + sp, cx = Math.cos(u) * rho, cz = Math.sin(u) * rho; pts.push(x + cx, Math.max(3, y0 + cx * tilt + ch * 1.6), y + cz); }
      if (!steady) f.tint = null; f.rib(pts, 3.2, 3.2, steady ? pal.hot : RAIN[ch + 1], (steady ? .8 : .75) * al, 7, 0); f.tint = tt; } }
  // bright core dot (glass phase) and drifting sparkle dust
  if (!steady && k > .25 && k < .98) f.p(x, Rk * .3, y, 0, 0, 0, .1, R * (.28 + .6 * Math.max(0, k - .75)), [3, 3, 3], 0, 0, 0, Math.min(1, (k - .25) * 5) * al);
  if (Math.random() < (steady ? .5 : .9)) { const th = Math.random() * TAU, e = .1 + Math.random() * 1.3, rr = Rk * Math.cos(e); f.p(x + Math.cos(th) * rr, Rk * Math.sin(e), y + Math.sin(th) * rr, 0, 16, 0, .8, 12 + Math.random() * 16, pal.hot, 4, 0, 0, al); }
  if (!steady || Math.random() < .5) { f.tint = null; const th = Math.random() * TAU, c = RAIN[(Math.random() * 3) | 0], sp = 90 + Math.random() * 120, e = Math.random() * 1.2;
    f.p(x + Math.cos(th) * Rk * 1.05, Rk * .4, y + Math.sin(th) * Rk * 1.05, Math.cos(th) * sp, 40 + Math.random() * 60 + e * 20, Math.sin(th) * sp, .6, 7, c, 2, 1.4, -30, al * .8); f.tint = tt; }
  if (Math.random() < (steady ? .1 : .14)) { const th = Math.random() * TAU, e = .3 + Math.random() * .8; f.bolt(x + Math.cos(th) * Rk * Math.cos(e), Rk * Math.sin(e), y + Math.sin(th) * Rk * Math.cos(e), x + Math.cos(th) * Rk * (Math.cos(e) + .5), Rk * Math.sin(e) + Rk * .3, y + Math.sin(th) * Rk * (Math.cos(e) + .5), 4, pal.hot, .9 * al, 16, 7, false); }
  // curling base splash
  if (!steady || Rk > 70) for (let q = 0; q < 5; q++) { const th = seed + q * TAU / 5 + t * .6, pts: number[] = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, an = th + u * 1.4, rr = Rk * (.95 + .3 * u); pts.push(x + Math.cos(an) * rr, 5 + Math.sin(u * Math.PI) * Rk * .2, y + Math.sin(an) * rr); }
    f.rib(pts, 22, 4, q % 2 ? pal.hot : pal.core, .7 * al, 5, 1.2); }
}
const SHL: any[] = [];
/** one-shot shell that plays the whole frame-by-frame sequence (flash → dome → glass → dot → sparkles) */
export function shellFx(x: number, y: number, R: number, pal: Pal, dur = 1.4, seed = 0) { if (SHL.length < 6) SHL.push({ x, y, R, pal, dur, t: 0, seed }); }
export function tickShells(dt: number) { for (let i = LP.length - 1; i >= 0; i--) { const l = LP[i]; l.t += dt; const k = l.t / l.dur; if (k >= 1) { LP.splice(i, 1); continue; } lens(l.x, l.z, l.R * (.4 + .8 * k), l.s * (k < .15 ? k / .15 : (1 - k) / .85), l.ring); } for (let i = SHL.length - 1; i >= 0; i--) { const s = SHL[i]; s.t += dt; const k = s.t / s.dur; if (k >= 1) { SHL.splice(i, 1); continue; } shell(s.x, s.y, s.R, 1, s.pal, performance.now() * .001, s.seed, k); } }
export function clearShells() { SHL.length = 0; LP.length = 0; }

/** magic circle on the floor + a ring of floating glowing rune cards + rising wisps */
export function runeRing(x: number, y: number, R: number, a: number, pal: Pal, t = 0, n = 10, seed = 0) {
  const f = fx(); f.gnd(x, y, R * 1.25, pal.mid, .22 * a, 0, 0, 0, 0, .4); f.gnd(x, y, R * 1.05, pal.core, a, 7, 0, seed, 0, .6);
  for (let i = 0; i < n; i++) { const th = i / n * TAU + t * .25, px = x + Math.cos(th) * R, pz = y + Math.sin(th) * R, yaw = Math.atan2(-Math.cos(th), -Math.sin(th));
    f.pan(px, 14 + Math.sin(t * 1.6 + i * 1.7) * 6, pz, R * .2, R * .55, yaw, pal.core, a * .9, seed + i); }
  f.pil(x, y, R * .1, R * .8, pal.core, .45 * a, t, seed);
  if (Math.random() < .7) { const th = Math.random() * TAU, rr = Math.random() * R * .6; f.p(x + Math.cos(th) * rr, 4, y + Math.sin(th) * rr, Math.cos(th) * 14, 70 + Math.random() * 70, Math.sin(th) * 14, 1.1, 12, pal.core, 0, 1, 0, a); }
  if (Math.random() < .4) { const th = Math.random() * TAU, rr = Math.random() * R; f.p(x + Math.cos(th) * rr, 20 + Math.random() * 60, y + Math.sin(th) * rr, 0, 30, 0, .8, 14, pal.hot, 4, 0, 0, a); }
}

function zig(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, j: number, n = 10) {
  const pts: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, e = Math.pow(Math.sin(Math.PI * u), .6);
    pts.push(x1 + (x2 - x1) * u + (Math.random() - .5) * j * e, y1 + (y2 - y1) * u + (Math.random() - .5) * j * e * .5, z1 + (z2 - z1) * u + (Math.random() - .5) * j * e); }
  return pts;
}
/** thick plasma lightning with side branches (re-randomised each call → crackles) */
export function plasma(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, w: number, pal: Pal, a = 1, j = 40, branches = 2) {
  const f = fx(); f.rib(zig(x1, y1, z1, x2, y2, z2, j), w, w * .35, pal.core, a, 8, 1.1);
  for (let b = 0; b < branches; b++) { const u = .2 + Math.random() * .6, bx = x1 + (x2 - x1) * u, by = y1 + (y2 - y1) * u, bz = z1 + (z2 - z1) * u, an = Math.random() * TAU, L = Math.hypot(x2 - x1, z2 - z1) * (.18 + Math.random() * .2);
    f.rib(zig(bx, by, bz, bx + Math.cos(an) * L, by + (Math.random() - .4) * L * .5, bz + Math.sin(an) * L, j * .6, 7), w * .5, w * .08, pal.core, a * .8, 8, 1); }
}
/** cosmic eye: layered nebula, a swirling core, almond-shaped plasma outline, radial bolts, drifting rock debris and star sparkles */
export function cosmicEye(x: number, y: number, R: number, a: number, pal: Pal, t = 0, seed = 0) {
  const f = fx(), ax = t * .2 + seed;
  f.gnd(x, y, R * 1.4, pal.mid, .5 * a, 8, 0, seed, t * .1, .3); f.gnd(x, y, R * 1.12, pal.core, .45 * a, 8, 0, seed + 3, -t * .15, .7); f.gnd(x, y, R * .8, pal.hot, .3 * a, 8, 0, seed + 7, t * .3, 1);
  f.gnd(x, y, R * .38, pal.core, a, 5, .5, 0, t * 1.4, 1.4); f.gnd(x, y, R * .16, pal.hot, .9 * a, 1, .3, 0, 0, 1.6);
  f.p(x, 30, y, 0, 0, 0, .1, R * .7, pal.core, 0, 0, 0, .35 * a); f.p(x, 34, y, 0, 0, 0, .1, R * .22, [3, 3, 3], 0, 0, 0, .8 * a);
  for (let sd = -1; sd <= 1; sd += 2) for (let k = 0; k < 2; k++) { const pts: number[] = [];
    for (let i = 0; i <= 18; i++) { const u = -1 + i / 9, lx = u * R, lz = sd * R * .42 * (1 - u * u) * (.75 + .35 * k), e = Math.sin(Math.PI * i / 18) * 16;
      const jx = (Math.random() - .5) * e, jz = (Math.random() - .5) * e; pts.push(x + lx * Math.cos(ax) - lz * Math.sin(ax) + jx, 24 + Math.sin(u * 3 + t) * 10, y + lx * Math.sin(ax) + lz * Math.cos(ax) + jz); }
    f.rib(pts, 17 - k * 7, 3, pal.core, a * .95, 8, 1); }
  for (let i = 0; i < 3; i++) { const th = Math.random() * TAU, L = R * (.5 + Math.random() * .6); plasma(x, 36, y, x + Math.cos(th) * L, 18, y + Math.sin(th) * L, 11, pal, a * .9, 36, 2); }
  for (let i = 0; i < 2; i++) { const th = Math.random() * TAU, rr = R * (.4 + Math.random() * .8);
    f.p(x + Math.cos(th) * rr, 8 + Math.random() * 80, y + Math.sin(th) * rr, -Math.sin(th) * 80 - Math.cos(th) * 25, 25, Math.cos(th) * 80 - Math.sin(th) * 25, 1.8, 14 + Math.random() * 14, pal.hot, 5 + Math.random() * .95, .3, 0, a); }
  if (Math.random() < .7) { const th = Math.random() * TAU, rr = R * Math.random(); f.p(x + Math.cos(th) * rr, 30 + Math.random() * 60, y + Math.sin(th) * rr, 0, 20, 0, .8, 18, pal.hot, 4, 0, 0, a); }
}

/** pair of feathered wings: a glowing arm bone, two rows of curved feathers that ripple with the flap, a halo and drifting feathers. env = 0..1 size/opacity */
export function wings(x: number, y: number, env: number, t: number, pal: Pal, halo = true) {
  const f = fx(); if (env < .02) return; const N = 10, flap = Math.sin(t * 4.2), fl2 = Math.sin(t * 4.2 - .9);
  f.p(x, 80, y, 0, 0, 0, .1, 260 * env, pal.mid, 0, 0, 0, .16 * env);
  for (const sd of [-1, 1]) {
    const rot = (u: number, v: number, lag: number) => { const a = (flap * .26 + .12) * (.4 + lag), dv = v - 58, c = Math.cos(a), s2 = Math.sin(a); return [u * c - dv * s2, 58 + u * s2 + dv * c, u]; };
    const W = (u: number, v: number, lag: number): number[] => { const r = rot(u * env, 58 + (v - 58) * env, lag); return [x + sd * (10 + r[0]), 40 + (r[1] - 58) * .5, y + 6 + (58 - r[1]) * .95 + r[2] * .12 * (1 + flap * .35)]; };
    const arm: number[] = []; for (let j = 0; j <= 10; j++) { const q = j / 10; arm.push(...W(6 + 170 * Math.pow(q, .85), 60 + 74 * Math.sin(q * Math.PI * .72), q)); }
    f.rib(arm, 9, 3, pal.mid, .55 * env, 0, 1); f.rib(arm, 3.4, 1.2, pal.hot, .9 * env, 0, 1);
    for (let k = 0; k < N; k++) {
      const s0 = k / (N - 1), q0 = .12 + s0 * .88, au = 6 + 170 * Math.pow(q0, .85), av = 60 + 74 * Math.sin(q0 * Math.PI * .72);
      const phi = .42 - s0 * 1.62 + fl2 * .1 * (1 - s0), L = 175 - s0 * 78 + Math.sin(k * 2.1) * 6, bend = .5 - s0 * .25;
      const pts: number[] = []; for (let j = 0; j <= 7; j++) { const q = j / 7, a = phi - bend * q * q; pts.push(...W(au + Math.cos(a) * L * q, av + Math.sin(a) * L * q * 1.05 - q * q * 16, q0 + q * .5)); }
      stroke(pts, 20 - s0 * 5, 2, pal, .95 * env, .85, 2.3);
      const cv: number[] = []; for (let j = 0; j <= 4; j++) { const q = j / 4, a = phi + .1 - bend * q * q * .8; cv.push(...W(au + Math.cos(a) * L * .46 * q, av + Math.sin(a) * L * .46 * q - 6, q0 + q * .3)); }
      f.rib(cv, 8, 1.4, [0, 0, 0], .9 * env, 4, 1); f.rib(cv, 2, .8, pal.core, .55 * env, 0, 1);
      if (k % 3 === 0 && Math.random() < .5) { const tp = pts.length - 3; f.p(pts[tp], pts[tp + 1], pts[tp + 2], rnd(-30, 30), rnd(-20, 30), rnd(-30, 30), .55, 7, pal.hot, 4, 1, 0, .8 * env); }
    }
    if (Math.random() < .5 * env) { const q = Math.random(), p = W(40 + q * 150, 60 + q * 40, q); f.p(p[0], p[1], p[2], sd * rnd(10, 50), rnd(-10, 20), rnd(-20, 20), 1.6, 10, pal.core, 4, 1.5, -30, .7 * env); }
  }
  if (!halo) return;
  const h: number[] = []; for (let j = 0; j <= 28; j++) { const aa = j / 28 * TAU + t * 1.6; h.push(x + Math.cos(aa) * 30 * env, 92 * env + 8, y + Math.sin(aa) * 30 * env); } glow(h, 4, 4, pal.hot, env);
  const h2: number[] = []; for (let j = 0; j <= 28; j++) { const aa = j / 28 * TAU - t * 1.1; h2.push(x + Math.cos(aa) * 44 * env, 92 * env + 8, y + Math.sin(aa) * 44 * env); } glow(h2, 2, 2, pal.core, .5 * env);
}

/** rotating sigil mark under a target (curse / lock-on) */
export function mark(x: number, y: number, r: number, pal: Pal, t: number, seed = 0) { fx().gnd(x, y, r, pal.mid, .8, 4, 0, seed, t, 1.4); }

/** impact-frame starburst: radiating speed lines + cross flare. p = 0..1 life */
export function starburst(x: number, y: number, p: number, R: number, pal: Pal, seed = 1, n = 22) {
  const a = 1 - p, e = 1 - Math.pow(1 - Math.min(1, p * 3), 3);
  for (let i = 0; i < n; i++) {
    const h = Math.sin(i * 91.7 + seed * 13.1) * 43758.5; const fr = h - Math.floor(h); const ang = (i / n) * TAU + fr * .3; const c = Math.cos(ang), s = Math.sin(ang);
    const r0 = R * (.12 + .25 * fr) * e, r1 = R * (.5 + .9 * fr) * e; const pts = [x + c * r0, 24, y + s * r0, x + c * (r0 + r1) * .5, 24, y + s * (r0 + r1) * .5, x + c * r1, 24, y + s * r1];
    ink(pts, 14 * a, 1, .9 * a); glow(pts, 3 * a, .4, i % 3 ? pal.hot : pal.core, a);
  }
  for (const k of [0, 1]) { const c = k ? 0 : 1, s = k ? 1 : 0, L = R * 1.3 * e; glow([x - c * L, 26, y - s * L, x, 26, y, x + c * L, 26, y + s * L], 10 * a, 10 * a, pal.hot, a, 1.4); }
  ctx.fx.p(x, 26, y, 0, 0, 0, .12, 150 * a + 20, pal.hot, 0, 0, 0, a);
}

/** palette derived from any 0xRRGGBB colour */
export function palFromHex(h: number): Pal {
  const r = (h >> 16 & 255) / 255, g = (h >> 8 & 255) / 255, b = (h & 255) / 255; const m = Math.max(r, g, b) || 1; const core = [r / m * 2.6, g / m * 2.6, b / m * 2.6];
  return { core, mid: core.map(v => v * .55), hot: [2.8, 2.3, 2.0] };
}
/** colour remap: keeps each effect's brightness, swaps its hue for the palette's (hot highlights stay near-white) */
export function makeTint(p: Pal) {
  return (c: number[]) => { const L = Math.max(c[0], c[1], c[2]); if (L <= 0) return c; const k = L / 2.6, h = Math.max(0, L - 1.9) * .4; return [p.core[0] * k + h, p.core[1] * k + h * .7, p.core[2] * k + h * .6]; };
}

const hash = (n: number) => { const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };

/** twisting double-helix ribbons around a heading (Wyrmdash release look); head at x,y */
export function helix(x: number, y: number, ang: number, len: number, pal: Pal, t: number, amp = 11, a = 1) {
  const c = Math.cos(ang), s = Math.sin(ang), nx = -s, nz = c, N = 16;
  for (const ph of [0, Math.PI]) { const pts: number[] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, off = Math.sin(u * 9 + t * 14 + ph) * amp * (.25 + u); pts.push(x - c * len * (1 - u) + nx * off, 18 + Math.cos(u * 9 + t * 14 + ph) * 5, y - s * len * (1 - u) + nz * off); }
    fx().rib(pts, 1, 5, pal.core, .9 * a, 0, 0); fx().rib(pts, .6, 2, pal.hot, .7 * a, 0, 0); }
}

/** thick jagged beam (layered body + thin hot lightning on top + star flashes at both ends) */
export function beam(x1: number, y1: number, x2: number, y2: number, pal: Pal, seed: number, a = 1, w = 13) {
  const dx = x2 - x1, dz = y2 - y1, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, N = Math.max(6, Math.min(18, (L / 28) | 0)); const sh = Math.floor(performance.now() / 80);
  const pts: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, env = Math.sin(Math.PI * u); const o = (hash(seed * 13 + i + sh * .37) - .5) * 2 * (16 + L * .05) * env; pts.push(x1 + dx * u + nx * o, 24, y1 + dz * u + nz * o); }
  stroke(pts, w, w * .7, pal, a, .5, 2.4);
  fx().bolt(x1, 26, y1, x2, 22, y2, 3, pal.hot, .9 * a, 22, N, false);
  for (const [px, pz] of [[x1, y1], [x2, y2]]) { fx().p(px, 24, pz, 0, 0, 0, .1, 70, pal.core, 2, 0, 0, a); fx().p(px, 24, pz, 0, 0, 0, .1, 26, pal.hot, 0, 0, 0, a); }
}

/** Tron-style comet trail: soft tapered glow + black core + parallel speed lines. pts tail→head */
export function trail(pts: number[], w: number, pal: Pal, a = 1) {
  const n = pts.length / 3 | 0; if (n < 2) return; const f = fx();
  f.rib(pts, w * .4, w * 2.4, pal.mid, .55 * a, 2, 0); f.rib(pts, w * .3, w * 1.1, [0, 0, 0], .9 * a, 4, 0);
  for (const off of [-.7, -.25, .3, .75]) { const q: number[] = [];
    for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); const tx = pts[i1 * 3] - pts[i0 * 3], tz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2], l = Math.hypot(tx, tz) || 1; const u = i / (n - 1), o = off * w * (.3 + u);
      q.push(pts[i * 3] - tz / l * o, pts[i * 3 + 1] + 1, pts[i * 3 + 2] + tx / l * o); }
    f.rib(q, .5, 2.4, off > 0 ? pal.core : pal.hot, .85 * a, 2, 0); }
}

/** rune sigil flat on the floor */
export function sigil(x: number, y: number, r: number, pal: Pal, a = 1, seed = 0, rot = 0) { fx().gnd(x, y, r, pal.mid, a, 2, 0, seed, rot, 1.2); }

/** short impact pop: sigil + ring + starburst */
const pops: any[] = [];
export function pop(x: number, y: number, r: number, pal: Pal, life = .4) { pops.push({ x, y, r, t: 0, life, pal, seed: Math.random() * 9 }); if (pops.length > 30) pops.shift(); }
export function tickPops(dt: number) {
  for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; const k = q.t / q.life; if (k >= 1) { pops.splice(i, 1); continue; }
    sigil(q.x, q.y, q.r * (.7 + .5 * k), q.pal, 1 - k, q.seed, k * 2); fx().gnd(q.x, q.y, q.r * (.4 + k), q.pal.core, (1 - k) * .8, 1, k, 0, 0, 1.3); starburst(q.x, q.y, k, q.r * 2.2, q.pal, q.seed, 9); }
}

/** a sword lying in the floor plane, hilt at x,y pointing along ang. Black blade, white rim, dawn-glow at the guard, smoke wisps */
export function sword(x: number, y: number, ang: number, len: number, pal: Pal, a = 1, t = 0) {
  const f = fx(), c = Math.cos(ang), s = Math.sin(ang), nx = -s, nz = c; const pts: number[] = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(x + c * len * u, 22, y + s * len * u); }
  stroke(pts, 15, 1.2, pal, a, 0, 2.3);
  const gx = x + c * len * .1, gz = y + s * len * .1;
  stroke([gx - nx * 34 + c * 14, 22, gz - nz * 34 + s * 14, gx - nx * 14, 22, gz - nz * 14, gx + nx * 14, 22, gz + nz * 14, gx + nx * 34 + c * 14, 22, gz + nz * 34 + s * 14], 9, 9, pal, a, .5, 2, true);
  stroke([x, 22, y, gx, 22, gz], 7, 7, pal, a, 0, 2, false);
  f.p(gx, 22, gz, 0, 0, 0, .1, 56, pal.hot, 0, 0, 0, .8 * a); f.p(gx, 22, gz, 0, 0, 0, .1, 118, pal.mid, 0, 0, 0, .45 * a);
  for (let k = 0; k < 3; k++) { const u = .25 + .22 * k + ((t * .7 + k * .31) % 1) * .12, px = x + c * len * u, pz = y + s * len * u, o = Math.sin(t * 3 + k * 2) * 14;
    stroke([px, 22, pz, px + nx * o, 30, pz + nz * o, px + nx * o * 2, 40, pz + nz * o * 2], 9, 1, pal, .7 * a, 0, 2, false); }
  if (Math.random() < .6) f.p(x + c * len * Math.random(), 22, y + s * len * Math.random(), (Math.random() - .5) * 60, 20 + Math.random() * 40, (Math.random() - .5) * 60, .5, 7, pal.hot, 2, 1.5);
}

/** an upright sword (point down) for plunging / planted swords. tipY = height of the tip, len = blade+hilt length, k = scale */
export function swordUp(x: number, z: number, tipY: number, len: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), w = 14 * k; const pts = [x, tipY, z, x, tipY + len * .5, z, x, tipY + len, z], gy = tipY + len;
  f.rib(pts, 1.2 * k, w * 2.6, pal.mid, .6 * a, 0, 0); f.rib(pts, 1.2 * k, w, [0, 0, 0], .96 * a, 4, 0);
  for (const sd of [-1, 1]) f.rib([x + sd * k, tipY, z, x + sd * w * .5, tipY + len * .5, z, x + sd * w * .5, gy, z], 1.5, 3.2, pal.core, .9 * a, 0, 0);
  const g = [x - 38 * k, gy, z, x, gy, z, x + 38 * k, gy, z]; f.rib(g, 9 * k, 9 * k, [0, 0, 0], .95 * a, 4, .6); f.rib(g, 3, 3, pal.core, a, 0, .6);
  f.p(x, gy, z, 0, 0, 0, .1, 110 * k, pal.hot, 0, 0, 0, .7 * a); f.p(x, gy, z, 0, 0, 0, .1, 220 * k, pal.mid, 0, 0, 0, .4 * a);
  if (Math.random() < .7) f.p(x + (Math.random() - .5) * 30 * k, tipY + Math.random() * len, z, (Math.random() - .5) * 40, 30 + Math.random() * 50, 0, .7, 7, pal.hot, 2, 1.2);
}

/** shared impact frame (inverted colours + starburst) for any power */
const IM: any = { imp: 0, bst: 0, x: 0, y: 0, pal: PAL.dawn };
export function impact(x: number, y: number, t = .09, pal: Pal = PAL.dawn) { if (GH.imp) GH.imp(x, y, pal); IM.imp = t; IM.bst = .4; IM.x = x; IM.y = y; IM.pal = pal; V.flash = Math.max(V.flash, .5); }
export function tickImpact(dt: number) {
  if (IM.imp > 0) { IM.imp -= Math.max(dt, .016); if (!G.seq) V.inv = IM.imp > 0 ? 1 : 0; }
  if (IM.bst > 0) { IM.bst -= Math.max(dt, .016); starburst(IM.x, IM.y, Math.min(1, 1 - IM.bst / .4), 260, IM.pal, IM.x); }
}

/** crystalline spear / shard floating at height h, head at x,y pointing along ang (lens-shaped black body, cold rim) */
export function spearV(x: number, y: number, ang: number, len: number, pal: Pal, a = 1, h = 24) {
  const c = Math.cos(ang), s = Math.sin(ang), pts: number[] = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(x - c * len * (1 - u), h, y - s * len * (1 - u)); }
  stroke(pts, 15, 15, pal, a, 1.0, 2.3); fx().p(x, h, y, 0, 0, 0, .1, 34, pal.hot, 2, 0, 0, a); fx().p(x, h, y, 0, 0, 0, .1, 22, pal.core, 0, 0, 0, a * .8);
}

/** black hole: dark vortex disc with a bright accretion ring and inward-streaming sparks */
export function blackHole(x: number, y: number, R: number, pal: Pal, t = 0) {
  const f = fx(); lens(x, y, R * 1.7, .9); f.gnd(x, y, R * 1.3, pal.mid, .3, 0, 0, 0, 0, 1.1); f.gnd(x, y, R, pal.core, 1, 5, .5, 0, 0, 1.25); f.gnd(x, y, R * 1.02, pal.hot, .45, 1, .8, 0, 0, 1.3);
  for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = R * (.7 + .3 * Math.random()); f.p(x + Math.cos(a) * r, 12, y + Math.sin(a) * r, -Math.cos(a) * r * 1.6 - Math.sin(a) * 140, 0, -Math.sin(a) * r * 1.6 + Math.cos(a) * 140, .5, 7, pal.core, 2, 0); }
}

/** eclipse / void domain: black disc with a bright corona ring and a slow rune circle */
export function eclipse(x: number, y: number, R: number, a: number, pal: Pal, t = 0) {
  const f = fx(); lens(x, y, R * 1.3, .8 * a, true); f.gnd(x, y, R * 1.08, pal.mid, .22 * a, 0, 0, 0, 0, .5); f.gnd(x, y, R, [0, 0, 0], .92 * a, 3, .2, 1, 0, .6); f.gnd(x, y, R * .96, [0, 0, 0], .75 * a, 3, .35, 4, 0, .7);
  f.gnd(x, y, R * 1.02, pal.core, .9 * a, 1, .35, 0, 0, .85); f.gnd(x, y, R * .8, pal.mid, .45 * a, 2, 0, 3, t * .3, .9);
}

/** chains looped around a target (two tilted rings) */
export function chains(x: number, y: number, r: number, pal: Pal, t = 0) {
  for (let k = 0; k < 2; k++) { const pts: number[] = [];
    for (let i = 0; i <= 14; i++) { const aa = i / 14 * TAU + t * 1.5 * (k ? -1 : 1); pts.push(x + Math.cos(aa) * r, 12 + r * .5 + Math.sin(aa + k * 2) * r * .45, y + Math.sin(aa) * r); }
    stroke(pts, 5, 5, pal, .9, 0, 2, true); }
}

/** spiral galaxy lying on the floor (vortex disc + faint rune ring + drifting stars) */
export function galaxy(x: number, y: number, R: number, pal: Pal, a = 1, t = 0) {
  const f = fx(); lens(x, y, R * 1.4, .7 * a); f.gnd(x, y, R * 1.2, pal.mid, .25 * a, 0, 0, 0, 0, .8); f.gnd(x, y, R, pal.core, a, 5, .5, 0, 0, .9); f.gnd(x, y, R * .9, pal.mid, .35 * a, 2, 0, 5, -t * .2, 1);
  for (let i = 0; i < 2; i++) { const an = Math.random() * TAU, r = R * Math.random(); f.p(x + Math.cos(an) * r, 6, y + Math.sin(an) * r, -Math.sin(an) * 60, 10, Math.cos(an) * 60, .8, 7, pal.hot, 2, 0); }
}

/** a lattice of thin lines on the floor, light-grid look */
export function grid(x: number, y: number, R: number, n: number, pal: Pal, a = 1, t = 0) {
  const f = fx(), step = R * 2 / n;
  for (let i = 0; i <= n; i++) { const o = -R + i * step; const w = Math.sqrt(Math.max(0, R * R - o * o));
    f.rib([x + o, 4, y - w, x + o, 4, y + w], 2.4, 2.4, pal.core, .55 * a, 0, 0); f.rib([x - w, 4, y + o, x + w, 4, y + o], 2.4, 2.4, pal.core, .55 * a, 0, 0); }
  f.gnd(x, y, R * 1.05, pal.mid, .25 * a, 0, 0, 0, 0, .6); f.gnd(x, y, R, pal.core, .8 * a, 1, .4, 0, 0, .8);
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + cx * R * .7, pz = y + cz * R * .7; stroke([px, 0, pz, px, 60, pz], 8, 2, pal, a, 0, 2, false); f.p(px, 62, pz, 0, 0, 0, .1, 30, pal.hot, 2, 0, 0, a); }
}

/** ring portal facing the camera-ish: glowing rim, dark inside, swirling sparks */
export function portal(x: number, y: number, r: number, pal: Pal, a = 1, t = 0) {
  const f = fx(); lens(x, y, r * 2.2, .5 * a, true); f.gnd(x, y, r * 1.1, pal.mid, .5 * a, 0, 0, 0, 0, 1.2); f.gnd(x, y, r, [0, 0, 0], .9 * a, 3, .2, 2, 0, 1.25); f.gnd(x, y, r * 1.02, pal.core, a, 1, .3, 0, 0, 1.3); f.gnd(x, y, r * .7, pal.core, .5 * a, 5, .5, 0, 0, 1.28);
  f.p(x, 10, y, 0, 0, 0, .1, r * 1.2, pal.core, 3, 0, 0, a * .6);
}

/** jagged glowing crack in space from (x1,y1) to (x2,y2) */
export function rift(x1: number, y1: number, x2: number, y2: number, pal: Pal, a = 1, w = 10, seed = 0, grow = 1) {
  const f = fx(); x2 = x1 + (x2 - x1) * grow; y2 = y1 + (y2 - y1) * grow;
  const dx = x2 - x1, dz = y2 - y1, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, N = Math.max(6, Math.min(20, (L / 24) | 0)); const pts: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, env = Math.sin(Math.PI * u); pts.push(x1 + dx * u + nx * (hash(seed * 7 + i) - .5) * 2 * 14 * env, 20, y1 + dz * u + nz * (hash(seed * 7 + i) - .5) * 2 * 14 * env); }
  f.rib(pts, w * 2.8, w * 2.8, [0, 0, 0], .7 * a, 4, 1.4);                    // dark gash in space
  stroke(pts, w, w, pal, a, 1.2, 2.6);                                           // glow
  const live: number[] = []; for (let i = 0; i < pts.length; i += 3) live.push(pts[i] + (Math.random() - .5) * 8, pts[i + 1], pts[i + 2] + (Math.random() - .5) * 8);
  f.rib(live, w * .9, w * .25, pal.core, a, 8, 1);                               // crackling plasma edge
  { const tt = f.tint; f.tint = null; for (let c = -1; c <= 1; c += 2) { const o: number[] = []; for (let i = 0; i < pts.length; i += 3) o.push(pts[i] + nx * c * w * .75, pts[i + 1], pts[i + 2] + nz * c * w * .75); f.rib(o, 2, 2, c < 0 ? [2.6, .3, .9] : [.2, 1.8, 2.7], .55 * a, 7, 0); } f.tint = tt; }  // chromatic split
  f.p(x2, 22, y2, 0, 0, 0, .1, 70 * a, pal.hot, 4, 0, 0, a); f.p(x1, 22, y1, 0, 0, 0, .1, 44 * a, pal.hot, 4, 0, 0, a * .8);   // star flashes at both ends
  if (Math.random() < .7) { const u = Math.random(), sd = Math.random() < .5 ? 1 : -1; f.p(x1 + dx * u, 22, y1 + dz * u, nx * sd * 90, 40, nz * sd * 90, .5, 10, pal.hot, 2, 2, 0, a); }
  lens((x1 + x2) / 2, (y1 + y2) / 2, Math.min(220, L * .35), .35 * a);
}

/** constellation: star points joined by thin bright lines */
export function constellation(pts: number[], pal: Pal, a = 1) {
  const n = pts.length / 3 | 0; for (let i = 0; i < n; i++) { if (i + 1 < n) fx().rib([pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[i * 3 + 3], pts[i * 3 + 4], pts[i * 3 + 5]], 1.6, 1.6, pal.core, .9 * a, 0, 0); fx().p(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], 0, 0, 0, .1, 26, pal.hot, 2, 0, 0, a); }
}

/** translucent silhouette afterimage of the player (clone) */
export function ghost(x: number, y: number, pal: Pal, a = 1, t = 0) {
  const f = fx(); f.gnd(x, y, 22, pal.mid, .5 * a, 0, 0, 0, 0, 1); f.p(x, 16, y, 0, 0, 0, .1, 40, pal.core, 0, 0, 0, .7 * a); f.p(x, 16, y, 0, 0, 0, .1, 18, pal.hot, 0, 0, 0, a);
  stroke([x, 4, y, x, 18, y, x, 30, y], 14, 5, pal, .9 * a, .6, 2.2, false); stroke([x - 12, 22, y, x + 12, 22, y], 5, 5, pal, .8 * a, .4, 2, false);
}

/** wireframe cube of light (size s = half edge), slowly turning, with motes inside */
export function cube(x: number, y: number, s: number, pal: Pal, a = 1, t = 0) {
  const f = fx(), c = Math.cos(t * .6), n = Math.sin(t * .6), h = 2 * s * .9; const cs: number[][] = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cs.push([x + (sx * c - sz * n) * s, y + (sx * n + sz * c) * s]);
  f.gnd(x, y, s * 1.35, pal.mid, .28 * a, 0, 0, 0, 0, .8);
  for (let i = 0; i < 4; i++) { const p = cs[i], q = cs[(i + 1) % 4];
    f.rib([p[0], 3, p[1], q[0], 3, q[1]], 3, 3, pal.core, .9 * a, 0, 0); f.rib([p[0], 3 + h, p[1], q[0], 3 + h, q[1]], 3, 3, pal.core, .9 * a, 0, 0); f.rib([p[0], 3, p[1], p[0], 3 + h, p[1]], 3, 3, pal.hot, .8 * a, 0, 0); }
  for (let i = 0; i < 3; i++) f.p(x + rnd2(s), 3 + Math.random() * h, y + rnd2(s), 0, 20, 0, .6, 8, pal.hot, 2, 0, 0, a);
}
const rnd2 = (s: number) => (Math.random() - .5) * 2 * s * .8;


// ---------------- Null Star style: hairlines, specks, mist, black four-point stars ----------------
/** Soft ink silhouette with a narrow silver filament. Widths are in world units. */
export function starRay(path: number[], w: number, tip: number, al: number) {
  if (al <= 0 || w <= 0) return;
  const f = fx(), ink = [0, 0, 0], silver = PAL.nullstar.hot;
  f.rib(path, w * 2.1, tip * 2, ink, .2 * al, 4);
  f.rib(path, w * 1.45, tip * 1.4, ink, .42 * al, 4);
  for (let i = 0; i < 3; i++) f.rib(path, w, tip, ink, .96 * al, 4);
  f.rib(path, Math.min(w, 12), Math.min(tip, 7), silver, .12 * al);
  f.rib(path, 3.6, 1.6, silver, .27 * al);
  f.rib(path, 1.2, .45, silver, .8 * al);
}

/** a four-point sparkle */
export function glint(x: number, h: number, y: number, size: number, al = 1, pl: Pal = PAL.nullstar) { const f = fx(); f.p(x, h, y, 0, 0, 0, .1, size, pl.hot, 4, 0, 0, al); f.p(x, h, y, 0, 0, 0, .1, size * .32, [2.2, 2.3, 2.6], 0, 0, 0, .9 * al); }
/** the Null Star, built like a stacked annihilation beam: four arms, each a wide colour glow, a torn black edge on both sides, a white-hot core, crackling arcs and flying chips, around a black star at the centre */
export function nullStar(x: number, y: number, h: number, R: number, al = 1, t = 0, pl: Pal = PAL.nullstar) {
  const f = fx(), pulse = .92 + .08 * Math.sin(t * 6), tq = Math.floor(t * 14), WH = [2.6, 2.6, 2.9], L = R * 6;
  const nz = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 13.1 + tq * 7.3) * 43758.5; return v - Math.floor(v); };
  f.p(x, h, y, 0, 0, 0, .1, R * 4.5, pl.mid, 0, 0, 0, .03 * al); f.p(x, h, y, 0, 0, 0, .1, R * 2.2, pl.mid, 0, 0, 0, .05 * al);
  for (let k = 0; k < 4; k++) {
    const ang = k * Math.PI / 2 + t * .06, c = Math.cos(ang), s2 = Math.sin(ang), px = -s2, pz = c, N = 18;
    const P = (q: number, lat: number) => { const w = Math.sin(q * 8 - t * 5 + k) * R * .1 * q; const d = R * .5 + L * q; return [x + c * d + px * (w + lat), h, y + s2 * d + pz * (w + lat)]; };
    const mk = (lat: (q: number) => number) => { const o: number[] = []; for (let j = 0; j <= N; j++) { const q = j / N; o.push(...P(q, lat(q))); } return o; };
    const spine = mk(() => 0);
    f.rib(spine, R * 2.65, R * .55, [0,0,0], .24 * al, 4, 0);
    for (let d = 0; d < 3; d++) f.rib(spine, R * 1.5, R * .34, [0,0,0], al, 4, 0);
    for (const sd of [-1, 1]) f.rib(mk(q => sd * R * (.62 * (1 - q * .5) + (nz(k * 40 + sd * 7, q * 30 | 0) - .5) * .3)), R * .26, R * .04, [0, 0, 0], .95 * al, 4, 1); // torn edges
    for (const sd of [-1, 1]) f.rib(mk(q => sd * R * .3 * (1 - q * .7)), R * .06, R * .01, [2.2, 2.2, 2.5], .8 * al, 0, 1);
    f.rib(spine, R * .48, R * .08, pl.hot, .18 * al, 0, 1);
    f.rib(spine, R * .105, R * .012, WH, .88 * al, 0, 1);
    for (let j = 0; j < 2; j++) { const q1 = Math.random() * .8, q2 = Math.min(1, q1 + .15 + Math.random() * .3), a1 = P(q1, (Math.random() - .5) * R * .5), a2 = P(q2, (Math.random() - .5) * R * .9); f.bolt(a1[0], h, a1[2], a2[0], h, a2[2], 1.6, [2.2, 2.3, 2.9], .85 * al, R * .22, 6, false); }
    for (let n = 0; n < 7; n++) { const q = Math.random() * Math.random(), p = P(q, rnd(-R * .4, R * .4)), r2 = Math.random(), out = rnd(30, 200);
      f.p(p[0], h + rnd(-4, 8), p[2], c * out + px * rnd(-70, 70), rnd(0, 40), s2 * out + pz * rnd(-70, 70), rnd(.5, 1.3), r2 < .5 ? rnd(5, 12) : rnd(2, 4), r2 < .25 ? WH : r2 < .7 ? pl.hot : pl.core, r2 < .5 ? 0 : (r2 < .8 ? 1 : 2), .6, 0, (r2 < .5 ? .6 : .95) * al); }
  }
  for (let n = 0; n < 6; n++) { const a = Math.random() * TAU, sp = rnd(40, 220); f.p(x, h, y, Math.cos(a) * sp, rnd(-10, 30), Math.sin(a) * sp, rnd(.5, 1.1), rnd(3, 9), n % 2 ? WH : pl.hot, n % 3 ? 0 : 2, 1.2, 0, .8 * al); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + Math.PI / 8 - t * .2, tp = R * 1.5 * pulse; f.rib([x, h, y, x + Math.cos(a) * tp * .5, h, y + Math.sin(a) * tp * .5, x + Math.cos(a) * tp, h, y + Math.sin(a) * tp], R * .45, .3, [0, 0, 0], .95 * al, 4, 1); }
  const ring: number[] = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * TAU; ring.push(x + Math.cos(a) * R * .55, h, y + Math.sin(a) * R * .55); } f.rib(ring, R * .05, R * .05, pl.hot, .75 * al, 0, 0);
  for (let i = 0; i < 5; i++) { const a = t * (.9 + i * .07) + i * 1.25, rr = R * (1.1 + .2 * Math.sin(t * 2 + i)); glint(x + Math.cos(a) * rr, h, y + Math.sin(a) * rr, R * (.1 + .04 * (i % 3)), .8 * al, pl); }
  glint(x, h, y, R * .6 * pulse, .75 * al, pl);
}
/** rune compass on the floor: rune rings, tick marks, a diamond frame and star glints at the cardinal points */
export function runeCompass(x: number, y: number, R: number, al = 1, t = 0, pl: Pal = PAL.nullstar) {
  const f = fx(); runeRing(x, y, R, .38 * al, pl, t, 12, 3);
  const d: number[] = []; for (let i = 0; i <= 4; i++) { const a = t * .2 + i * Math.PI / 2; d.push(x + Math.cos(a) * R * 1.18, 8, y + Math.sin(a) * R * 1.18); } f.rib(d, 2, 2, pl.hot, .5 * al, 0, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 - t * .1, c = Math.cos(a), s = Math.sin(a); f.rib([x + c * R * .93, 6, y + s * R * .93, x + c * R * (i % 6 ? .98 : 1.05), 6, y + s * R * (i % 6 ? .98 : 1.05)], 1.4, 1.4, pl.hot, .3 * al, 0, 0); }
  for (let k = 0; k < 4; k++) { const a = t * .2 + k * Math.PI / 2; glint(x + Math.cos(a) * R * 1.18, 10, y + Math.sin(a) * R * 1.18, R * .1 + 8, .8 * al, pl); }
}
/** a pillar made of fine specks with a star glint at its top */
export function dustPillar(x: number, y: number, H: number, w: number, al = 1, pl: Pal = PAL.nullstar) {
  const f = fx(); f.rib([x, 0, y, x, H * .5, y, x, H, y], w * 1.3, w * .7, pl.mid, .16 * al, 0, .4);
  for (let i = 0; i < 16; i++) { const u = Math.random(); f.p(x + rnd(-w, w) * (1 - u * .4), u * H, y + rnd(-w, w) * (1 - u * .4), rnd(-10, 10), rnd(20, 90), rnd(-10, 10), rnd(.25, .5), rnd(3, 7), Math.random() < .2 ? [2.2, 2.3, 2.6] : pl.hot, 0, .8, 0, .8 * al); }
  glint(x, H, y, w * 1.3 * (.7 + .3 * Math.random()), al, pl);
}
/** hairline streaks crossing the view */
export function streakRain(cx: number, cy: number, R: number, n: number, al = 1, ang = 1, pl: Pal = PAL.nullstar) {
  const f = fx(), c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < n; i++) f.p(cx + rnd(-R, R), rnd(120, 520), cy + rnd(-R, R), c * 520, -1000, s * 520, .3, 5, i % 7 === 0 ? [2.2, 2.3, 2.6] : pl.hot, 2, 0, 0, .7 * al);
}
/** a parallel bundle of thin black threads streaming between two points */
export function inkStream(x0: number, y0: number, x1: number, y1: number, n: number, w: number, t: number, al = 1, pl: Pal = PAL.nullstar) {
  const f = fx(), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w, pts: number[] = []; for (let j = 0; j <= 9; j++) { const u = j / 9, k = o * (1 - u * .75) + Math.sin(u * 7 + t * 3 + i) * 6 * u; pts.push(x0 + dx * u + nx * k, 24 + Math.sin(u * 3.14) * 18, y0 + dy * u + ny * k); }
    f.rib(pts, 4, 1.2, [0, 0, 0], .95 * al, 4, 0); if (i % 3 === 0) f.rib(pts, 1.2, .5, pl.hot, .5 * al, 0, 0); }
}

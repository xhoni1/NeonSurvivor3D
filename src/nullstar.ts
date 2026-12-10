import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// NullStar — a celestial sword power: it hangs a black four-pointed Null Star over the battlefield and lets it fall.
// Core mechanic: STAR MARKS. Meteor marks, rifts and black holes land after a short windup (mark, then fall); marks that sit close together
// RESONATE: each neighbour makes the blast bigger and drags its own timer forward. Style: hairlines, specks, rune compasses, black stars.
// Every numbered ability is cast with its key (1-9). LMB = 1, RMB = 2. Dash (5) and block (4) are unlocked from the start.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd, clearGd } from './gdfx';
import { PAL, ringBurst, pop, lens, lensPulse, shellFx, rift, slash, impact, blackHole, glint, nullStar, runeCompass, dustPillar, streakRain, inkStream } from './vfx';

let AP: any = { x: 0, y: 0 }; let errT = 0;
const pal = PAL.nullstar;
export const NULLSTAR = { id: 'nullstar', n: 'NullStar', c: 0xb4c0d8,
  d: 'A celestial sword power. TAP: Star Slash. HOLD: Starfall Barrage, tiny stars rain at your cursor. RMB: Nullstrike, mark the ground and a meteor falls; hold RMB for the Awakened Nullstrike. Marks close together resonate and hit harder. Every level unlocks the next technique.' };
export const NSTAGES = [ // index = slot-1
  { n: 'Star Slash', s: 'Slash', d: '[1] LMB. A fast sword slash that ends in a four-point star flare. Hold LMB for Starfall Barrage: tiny stars and hairline streaks rain at your cursor.' },
  { n: 'Nullstrike', s: 'Strike', d: '[2] RMB. A rune compass marks the cursor; after a short windup a meteor falls on it. Hold RMB and release for the Awakened Nullstrike: a huge mark, a longer windup and a giant meteor.' },
  { n: 'Null Slash', s: 'Null', d: 'Windup, then a ring slash around you. You raise a giant sword, then plunge it for a second, bigger explosion in a ring of speck pillars.' },
  { n: 'Star Guard', s: 'Guard', d: 'A Null Star hovers in front of you for 5s and soaks damage; when it ends it releases four cross-flare beams. Press E. Unlocked from the start.' },
  { n: 'Star Step', s: 'Step', d: 'Vanish into a glint and reappear along your aim. A star is left behind that drags enemies in and then bursts. SHIFT too. Unlocked from the start.' },
  { n: 'Null Rift', s: 'Rift', d: 'A rift opens at your cursor and sucks enemies in for 3s, then throws them out damaged.' },
  { n: 'Null Distortion', s: 'Distort', d: 'A clap marks the nearest enemy; a black hole drops on it a moment later and there is no escaping it.' },
  { n: 'Pillar Constellation', s: 'Pillars', d: 'Six pillars of specks rise around you, joined by lines of light that cut everything they cross.' },
  { n: 'Singularity Plunge', s: 'Plunge', d: 'A Null Star forms above you, then collapses outward in a cross of four giant beams.' },
];
const KCD = [0, .5, .6, 6, 8, 3, 10, 11, 12, 15];
const FREE = [4, 5];   // block and dash are unlocked from the start
export const NS: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: [0, .5, .6, 6, 8, 3, 10, 11, 12, 15], ult: 0, sh: 0, shT: 0, abs: 0 };
const SL: any[] = [], MK: any[] = [], NSL: any[] = [], STR: any[] = [], RF: any[] = [], ND: any[] = [], BH: any[] = [], PC: any[] = [], SP: any[] = [], CB: any[] = [], DP: any[] = [], FL: any[] = [], NV: any[] = [], UL: any[] = [];
const clearAll = () => { clearGd(); SL.length = MK.length = NSL.length = STR.length = RF.length = ND.length = BH.length = PC.length = SP.length = CB.length = DP.length = FL.length = NV.length = UL.length = 0; };

function soft() { NS.cd = NS.sp = NS.ult = NS.sh = NS.shT = NS.abs = 0; for (let i = 0; i < 10; i++) NS.k[i] = 0; clearAll(); }
export function resetNullstar() { NS.on = false; NS.st = 0; NS.mast = 0; soft(); }
export function keepNullstar() { if (NS.on) soft(); }
export function takeNullstar() { preloadGd(['black-hole', 'dimensional-rend', 'dark-gravity-sphere']); NS.on = true; NS.st = 2; soft(); while (FREE.includes(NS.st + 1)) NS.st++; G.blockSlot = 4; }
export function evolveNullstar() { if (NS.st < NSTAGES.length) { NS.st++; while (FREE.includes(NS.st + 1)) NS.st++; } else NS.mast++; }

const cdm = () => cdMul() * Math.pow(.96, NS.mast);
const md = () => (22 + 3.7 * P.lv) * (1 + .15 * NS.mast);
export const nullstarSlots = () => NSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? NS.cd : i === 1 ? NS.sp : NS.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .6 : NS.mx[i + 1] || 1, on: NS.st >= i + 1 || FREE.includes(i + 1) }));
const rdy = (n: number) => (NS.st >= n || FREE.includes(n)) && NS.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('nullstar', n, AP); NS.mx[n] = KCD[n] * cdm(); NS.k[n] = NS.mx[n]; };
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
const dist2 = (a: any, b: any) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function hit(e: any, d: number, ox: number, oy: number, kb: number) { if (!e.dead) hurt(e, d, ox, oy, kb); }
function blast(x: number, y: number, R: number, d: number, big = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 260); }
  NV.push({ x, y, R, t: 0, dur: .55 }); FL.push({ x, y, t: 0, dur: .4, R: big ? 40 : 22 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .3); snd.boom();
}
/** a ring of speck pillars that stand for a moment */
function pillarsAt(x: number, y: number, R: number, n: number, H: number, dur = .9) { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .2; DP.push({ x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, H: H * (.7 + Math.random() * .5), w: 14 + Math.random() * 10, t: -i * .03, dur }); } }
/** Star Guard soaks damage and releases cross beams */
export function nsAbsorb(dmg: number) {
  if (!NS.on || NS.shT <= 0 || NS.sh <= 0 || dmg <= 0) return dmg;
  const a = Math.min(NS.sh, dmg); NS.sh -= a; NS.abs += a; pop(P.x, P.y, 70, pal, .22); FL.push({ x: P.x, y: P.y, t: 0, dur: .3, R: 16 }); if (NS.sh <= 0) { NS.shT = 0; guardEnd(); } return dmg - a;
}
function guardEnd() { const d = md() * 2 + NS.abs * 1.4, a0 = Math.atan2(AP.y - P.y, AP.x - P.x); NS.abs = 0; NS.sh = 0; for (let k = 0; k < 4; k++) CB.push({ x: P.x, y: P.y, a: a0 + k * TAU / 4, L: 600, t: 0, dur: .6, d, w: 44, done: false }); lensPulse(P.x, P.y, 340, .9, .5, true); snd.boom(); }
/** resonance: nearby live meteor marks make a detonation bigger and pull their own timers forward */
function resonate(m: any) { let k = 0; for (const o of MK) { if (o === m || o.t >= o.dur) continue; if (dist2(o, m) < 340 ** 2) { k++; o.t = Math.min(o.dur - .05, o.t + .45); } } return k; }

function step() {   // Star Step
  use(5); const q = aimPt(450), x0 = P.x, y0 = P.y, a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
  for (const e of E) { if (!e.dead && segDist(e.x, e.y, x0 + Math.cos(a) * L / 2, y0 + Math.sin(a) * L / 2, a, L / 2) < e.r + 56) { hit(e, md() * 2.2, x0, y0, 140); slash(e.x, e.y, a + rnd(-.9, .9), 190, 1); } }
  for (let i = 0; i < 26; i++) { const u = Math.random(); ctx.fx.p(x0 + (q.x - x0) * u, 20 + rnd(0, 30), y0 + (q.y - y0) * u, rnd(-40, 40), rnd(30, 140), rnd(-40, 40), .6, rnd(5, 10), pal.hot, 2, 1.2, 0, 1); }
  STR.push({ x: x0, y: y0, t: 0, dur: 1.8 }); FL.push({ x: x0, y: y0, t: 0, dur: .4, R: 22 }); FL.push({ x: q.x, y: q.y, t: 0, dur: .4, R: 26 }); lensPulse(x0, y0, 200, .8, .4, true); lensPulse(q.x, q.y, 230, .9, .4, true);
  P.x = q.x; P.y = q.y; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .4); V.shake = Math.max(V.shake, .25); snd.whoosh();
}
function meteorBoom(m: any) {
  const k = resonate(m), sc = 1 + .25 * k, R = m.R * sc, d = m.d * sc; blast(m.x, m.y, R, d, true); lensPulse(m.x, m.y, R * 2.6, 1.1, .9, true); impact(m.x, m.y, m.big ? .08 : .05, pal);
  pillarsAt(m.x, m.y, R * .75, m.big ? 14 : 7, m.big ? 340 : 240, 1); NV.push({ x: m.x, y: m.y, R: R * 1.4, t: -.08, dur: .7 }); if (m.big) { addShock(m.x, m.y, 12, 1400, 1.4, .7); V.shake = Math.max(V.shake, 1); heal(.04); }
}
/** the vendored black-hole effect (00GameDevs) sits under my rune compass and star; if it is not loaded yet the old drawing is used */
const holeGd = (b: any) => { b.gd = spawnGd('black-hole', b.x, b.y, { r: b.R * 1.15, speed: 1.1, color: '#c9d3f2', opts: { density: 1 }, max: 6 }); };
function holeEnd(b: any) { if (b.gd) b.gd.stop(); blast(b.x, b.y, b.R * .95, md() * (b.big ? 8 : 6), true); lensPulse(b.x, b.y, b.R * 2.6, 1.1, .8, true); impact(b.x, b.y, .07, pal); pillarsAt(b.x, b.y, b.R * .6, 8, 260, .9); }

export function startNullstarUlt() { { const hd0 = Math.atan2(AP.y - P.y, AP.x - P.x); UL.push({ cx: P.x + Math.cos(hd0) * 520, cy: P.y + Math.sin(hd0) * 520, t: 0, dur: 9, hd: hd0, q: [false, false, false, false], marked: false, fin: false, gd: null }); } NS.ult = 9; V.flash = Math.max(V.flash, .3); lensPulse(P.x, P.y, 600, 1, 1, true); addShock(P.x, P.y, 10, 900, 1, .6); snd.boom(); }

export function tickNullstar(dt: number) { try { tickIn(dt); } catch (err) { clearAll(); const n = performance.now(); if (n - errT > 1000) { errT = n; console.error('[NullStar]', err); } } }
function tickIn(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (NS.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && NS.on) {
    NS.cd -= dt; NS.sp -= dt;
    // 1 — Star Slash
    if ((G.fire1 || pr(1) || G.auto) && NS.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 420)) { NS.cd = .5 * cdm(); infuse(1); techFx('nullstar', 1, AP); const m = cm1(); SL.push({ a: ang, t: 0, d: md() * 1.5 * m, done: false }); snd.zap(); } }
    hold('nullstar', dt, pal, ang, md(), AP);
    // 2 — Nullstrike / Awakened Nullstrike
    if (G.rdown && G.c2 > .25 && !G.auto) { const k = Math.min(1, G.c2 / 1.1), q = aimPt(560); runeCompass(q.x, q.y, 60 + 250 * k, .5 + .4 * k, T, pal); streakRain(q.x, q.y, 120 + 200 * k, 6, .8, 1, pal); }
    if ((G.spReq || pr(2)) && NS.sp <= 0) { const big = G.spReq && G.cm2 > 1.15; NS.sp = (big ? 1.6 : .6) * cdm(); infuse(2); techFx('nullstar', 2, AP); const m = cm2(), q = aimPt(560);
      MK.push({ gd: null, x: q.x, y: q.y, t: 0, dur: big ? 2.4 : 1.2, R: (big ? 340 : 160) * sz(m), d: md() * (big ? 11 : 4) * m, big, seed: Math.random() * 9, hit: false }); lensPulse(q.x, q.y, 260, .6, .6); snd.boom(); }
    { const m = Math.max(NS.cd, NS.sp); NS.cd = NS.sp = m; }
    for (let i = 3; i < 10; i++) NS.k[i] -= dt;
    if (NS.shT > 0) { NS.shT -= dt; if (NS.shT <= 0 && NS.abs > 0) guardEnd(); }
    // 3 — Null Slash
    if (pr(3) && rdy(3)) { use(3); NSL.push({ x: P.x, y: P.y, t: 0, d: md() * 3, st: 0 }); P.inv = Math.max(P.inv, 1.6); snd.boom(); }
    // 4 — Star Guard (E)
    if (pr(4) && rdy(4)) { use(4); NS.sh = 60 + 9 * P.lv; NS.shT = 5; NS.abs = 0; shellFx(P.x, P.y, 90, pal, 1.2, 4); snd.boom(); }
    // 5 — Star Step (SHIFT)
    if ((pr(5) || G.dashReq) && rdy(5)) step();
    // 6 — Null Rift
    if (pr(6) && rdy(6)) { use(6); const q = aimPt(520); RF.push({ x: q.x, y: q.y, t: 0, dur: 3, R: 270, tk: 0, a0: Math.random() * TAU, out: false, gd: spawnGd('dimensional-rend', q.x, q.y, { r: 420, speed: .8, color: '#c9d3f2', rot: Math.random() * TAU, max: 4 }) }); lensPulse(q.x, q.y, 380, .9, .7, true); snd.boom(); }
    // 7 — Null Distortion
    if (pr(7) && rdy(7)) { use(7); const tg = nearest(P.x, P.y, 700); ND.push({ e: tg, x: tg ? tg.x : P.x + c * 250, y: tg ? tg.y : P.y + s * 250, t: 0 }); NV.push({ x: P.x, y: P.y, R: 220, t: 0, dur: .5 }); lensPulse(P.x, P.y, 300, .8, .4, true); snd.boom(); }
    // 8 — Pillar Constellation
    if (pr(8) && rdy(8)) { use(8); PC.push({ x: P.x, y: P.y, t: 0, dur: 4.2, tk: 0, a0: Math.random() * TAU, d: md() * 1.1 }); lensPulse(P.x, P.y, 360, .8, .6, true); snd.boom(); }
    // 9 — Singularity Plunge
    if (pr(9) && rdy(9)) { use(9); { const sx = P.x + c * 420, sy = P.y + s * 420; SP.push({ x: sx, y: sy, a: ang, t: 0, done: false, d: md() * 8, gd: spawnGd('dark-gravity-sphere', sx, sy, { r: 330, speed: 2.8, max: 5 }) }); } P.inv = Math.max(P.inv, 1.9); snd.boom(); }
  }

  // ---- Star Slash: a hairline blade sweep that ends in a star flare ----
  for (let i = SL.length - 1; i >= 0; i--) { const o = SL[i]; if (play) o.t += dt; const p = Math.min(1, o.t / .22), e3 = 1 - Math.pow(1 - p, 3), lead = o.a - .95 + 1.9 * e3, al = o.t < .22 ? 1 : Math.max(0, 1 - (o.t - .22) / .22), pts: number[] = [];
    for (let j = 0; j <= 14; j++) { const a = Math.max(o.a - .95, lead - 1.5) + (lead - Math.max(o.a - .95, lead - 1.5)) * j / 14; pts.push(P.x + Math.cos(a) * 190, 30, P.y + Math.sin(a) * 190); }
    fx.rib(pts, 3, 26, pal.mid, .4 * al, 0, 1); fx.rib(pts, 1, 8, pal.hot, al, 5, 1); fx.rib(pts, .5, 2.4, [2.2, 2.3, 2.6], al, 0, 1);
    if (play && o.t < .24) { glint(P.x + Math.cos(lead) * 190, 30, P.y + Math.sin(lead) * 190, 36, al, pal); lens(P.x + Math.cos(lead) * 190, P.y + Math.sin(lead) * 190, 80, .35 * al, true); }
    if (play && !o.done && o.t >= .1) { o.done = true; let n = 0; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 250 + e.r) continue; const da = Math.atan2(Math.sin(Math.atan2(dy, dx) - o.a), Math.cos(Math.atan2(dy, dx) - o.a)); if (Math.abs(da) < .95 || d < e.r + 40) { hit(e, o.d, P.x, P.y, 170); n++; slash(e.x, e.y, o.a + Math.PI / 2 + rnd(-.4, .4), 170, 1); } } FL.push({ x: P.x + c * 190, y: P.y + s * 190, t: 0, dur: .4, R: 24 }); if (n) snd.hit(); }
    if (o.t >= .5) SL.splice(i, 1); }

  // ---- Nullstrike: a rune compass marks the ground, then a meteor falls ----
  for (let i = MK.length - 1; i >= 0; i--) { const m = MK[i]; if (play) m.t += dt; const k = Math.min(1, m.t / m.dur), R = m.R * (1.25 - .25 * k), fall = Math.max(0, (m.t - (m.dur - .5)) / .5);
    runeCompass(m.x, m.y, R, Math.min(1, m.t * 4) * (m.big ? 1 : .85), T + m.seed, pal); if (m.big) { runeCompass(m.x, m.y, R * .55, .7, -T, pal); streakRain(m.x, m.y, R, 8, .9, 1, pal); }
    fx.gnd(m.x, m.y, R * .5, [0, 0, 0], .5 * k, 3, T * .1, m.seed, 0, .5);
    if (fall > 0 && m.t < m.dur && !(m.gd && m.gd.fx)) { const hy = (m.big ? 1500 : 900) * Math.pow(1 - fall, 1.6) + 20, off = 330 * (1 - fall), mx = m.x + off, my = m.y - off * .3, rr = m.big ? 90 : 52;
      fx.rib([m.x + 330 * 1.5, hy + 700, m.y - 330 * .45, mx, hy, my], rr * .9, rr * .4, [0, 0, 0], .95, 4, 0); fx.rib([m.x + 330 * 1.5, hy + 700, m.y - 330 * .45, mx, hy, my], 3, 1.5, pal.hot, .8, 0, 0);
      nullStar(mx, my, hy, rr * .5, 1, T, pal); lens(m.x, m.y, R * (.5 + fall), .5 * fall, true); }
    if (m.t >= m.dur) { meteorBoom(m); MK.splice(i, 1); } }

  // ---- Null Slash: windup, ring slash, a giant sword raised, then plunged ----
  for (let i = NSL.length - 1; i >= 0; i--) { const o = NSL[i]; if (play) { o.t += dt; P.inv = Math.max(P.inv, .3); } const t = o.t, up = Math.min(1, t / .6), sh = t < 1.5 ? 300 + 220 * up : 300 + 220 - 520 * Math.min(1, (t - 1.5) / .1);
    runeCompass(P.x, P.y, 60 + 90 * Math.min(1, t / .6), .8 * (t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / .4)), T, pal);
    if (t < 1.65) { const al = t < .2 ? t / .2 : 1; fx.rib([P.x, Math.max(30, sh - 280), P.y, P.x, sh, P.y], 7, 14, [0, 0, 0], .96 * al, 4, 0); fx.rib([P.x, Math.max(30, sh - 280), P.y, P.x, sh, P.y], 1.6, 3.4, pal.hot, .9 * al, 0, 0); glint(P.x, Math.max(30, sh - 280), P.y, 30, al, pal); fx.rib([P.x - 40, sh - 100, P.y, P.x + 40, sh - 100, P.y], 3, 3, pal.hot, .6 * al, 0, 0); streakRain(P.x, P.y, 160, 3, al, 1, pal); }
    if (play && o.st === 0 && t >= .6) { o.st = 1; blast(P.x, P.y, 200, o.d * 1.1); lensPulse(P.x, P.y, 420, 1, .6, true); NV.push({ x: P.x, y: P.y, R: 260, t: 0, dur: .6 }); }
    if (play && o.st === 1 && t >= 1.6) { o.st = 2; blast(P.x, P.y, 350, o.d * 1.8, true); pillarsAt(P.x, P.y, 200, 10, 300, 1); lensPulse(P.x, P.y, 700, 1.3, .9, true); impact(P.x, P.y, .07, pal); V.shake = Math.max(V.shake, .9); }
    if (t >= 2) NSL.splice(i, 1); }

  // ---- Star Step's left-behind star ----
  for (let i = STR.length - 1; i >= 0; i--) { const o = STR[i]; if (play) o.t += dt; const u = o.t / o.dur, al = Math.min(1, o.t * 5, (o.dur - o.t) * 3);
    nullStar(o.x, o.y, 54, 22 + 6 * Math.sin(T * 6), al, T, pal); fx.gnd(o.x, o.y, 120, [0, 0, 0], .4 * al, 3, T * .2, 2, 0, .5); lens(o.x, o.y, 190, .5 * al, true);
    if (play) for (const e of E) { if (e.dead) continue; const dx = o.x - e.x, dy = o.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (270 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4) { e.x += dx / d * 210 * dt; e.y += dy / d * 210 * dt; } }
    if (u >= 1) { blast(o.x, o.y, 170, md() * 2.2); STR.splice(i, 1); } }

  // ---- Null Rift: sucks enemies in, then throws them back out ----
  for (let i = RF.length - 1; i >= 0; i--) { const r = RF[i]; if (play) r.t += dt; const g = 1 - Math.pow(1 - Math.min(1, r.t / .4), 3), al = Math.min(1, r.t * 4, (r.dur - r.t) * 3 + .2), R = r.R * g;
    runeCompass(r.x, r.y, R, .8 * al, T + r.a0, pal); fx.gnd(r.x, r.y, R * .7, [0, 0, 0], .85 * al, 3, T * .15, r.a0, 0, .6); lens(r.x, r.y, R * 1.6, .7 * al, true);
    for (let k = 0; k < 2; k++) { const a = r.a0 + T * .6 + k * 1.57, L = R * .9; rift(r.x - Math.cos(a) * L, r.y - Math.sin(a) * L, r.x + Math.cos(a) * L, r.y + Math.sin(a) * L, pal, .9 * al, 9, r.a0 + k, 1); }
    nullStar(r.x, r.y, 46, 20 * g, al, T, pal); let n = 0;
    if (play) { r.tk -= dt; const tick = r.tk <= 0; if (tick) r.tk = .4; const last = r.t > r.dur - .5;
      for (const e of E) { if (e.dead) continue; const dx = r.x - e.x, dy = r.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R * 1.4 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4) { const f = 330 * dt; e.x += dx / d * Math.min(d, f); e.y += dy / d * Math.min(d, f); } if (n++ < 10) inkStream(e.x, e.y, r.x, r.y, 3, 7, T, .8, pal); if (last) { e.hold = Math.max(e.hold || 0, .3); e.sil = Math.max(e.sil, .9); } if (tick) hit(e, md() * .8, r.x, r.y, 0); }
      if (r.t >= r.dur) { for (const e of E) { if (!e.dead && dist2(e, r) < (R * 1.4 + e.r) ** 2) hit(e, md() * 5, r.x, r.y, 360); } NV.push({ x: r.x, y: r.y, R: R * 1.5, t: 0, dur: .7 }); FL.push({ x: r.x, y: r.y, t: 0, dur: .5, R: 36 }); lensPulse(r.x, r.y, R * 2.6, 1.2, .9, true); addShock(r.x, r.y, 12, 1000, 1.2, .6); V.shake = Math.max(V.shake, .7); pillarsAt(r.x, r.y, R * .6, 8, 260, .9); snd.boom(); RF.splice(i, 1); } } }

  // ---- Null Distortion: a clap, a mark on the target, then a black hole drops on it ----
  for (let i = ND.length - 1; i >= 0; i--) { const o = ND[i]; if (play) o.t += dt; if (o.e && !o.e.dead) { o.x = o.e.x; o.y = o.e.y; if (play) o.e.sil = Math.max(o.e.sil, .6); }
    const k = Math.min(1, o.t / .9); runeCompass(o.x, o.y, 150 * (1.2 - .7 * k), .9, T, pal); glint(o.x, 90 + 40 * Math.sin(T * 8), o.y, 30 + 16 * k, 1, pal); fx.rib([o.x, 0, o.y, o.x, 160, o.y], 1.5, 1.5, pal.hot, .6 * k, 0, 0);
    if (play && o.t >= .9) { { const nb: any = { x: o.x, y: o.y, t: 0, dur: 2.4, R: 230, tk: 0, big: false, lock: o.e }; holeGd(nb); BH.push(nb); } lensPulse(o.x, o.y, 400, 1, .7, true); snd.boom(); ND.splice(i, 1); } }
  for (let i = BH.length - 1; i >= 0; i--) { const b = BH[i]; if (play) b.t += dt; const g = 1 - Math.pow(1 - Math.min(1, b.t / .4), 3), sh = Math.min(1, Math.max(0, (b.dur - b.t) / .5)), R = b.R * g * (.4 + .6 * sh);
    if (!(b.gd && b.gd.fx)) blackHole(b.x, b.y, R, pal, T); nullStar(b.x, b.y, 60, R * .22, g * sh, T, pal); runeCompass(b.x, b.y, R * 1.3, .6 * sh, -T, pal); lens(b.x, b.y, R * 2, .8, true);
    if (play) { b.tk -= dt; const tick = b.tk <= 0; if (tick) b.tk = .3; for (const e of E) { if (e.dead) continue; const dx = b.x - e.x, dy = b.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R * 2 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4 || e === b.lock) { const f = 300 * dt; e.x += dx / d * Math.min(d, f); e.y += dy / d * Math.min(d, f); } if (e === b.lock) e.hold = Math.max(e.hold || 0, .3); if (tick && d < R + e.r) hit(e, md() * 1.3, b.x, b.y, 0); }
      if (b.t >= b.dur) { holeEnd(b); BH.splice(i, 1); } } }

  // ---- Pillar Constellation: pillars of specks joined by cutting lines of light ----
  for (let i = PC.length - 1; i >= 0; i--) { const c2 = PC[i]; if (play) c2.t += dt; const g = Math.min(1, c2.t / .5), al = Math.min(1, (c2.dur - c2.t) * 2 + .1), R = 250, H = 300 * g, base: number[][] = [];
    for (let k = 0; k < 6; k++) { const a = c2.a0 + k / 6 * TAU; base.push([c2.x + Math.cos(a) * R, c2.y + Math.sin(a) * R]); dustPillar(base[k][0], base[k][1], H, 22, al * g, pal); }
    runeCompass(c2.x, c2.y, R, .5 * al, T, pal);
    const segs: number[][] = []; for (let k = 0; k < 6; k++) { segs.push([k, (k + 1) % 6]); segs.push([k, (k + 2) % 6]); }
    for (const [a, b] of segs) { fx.rib([base[a][0], H, base[a][1], base[b][0], H, base[b][1]], 2.2, 2.2, pal.hot, .75 * al * g, 0, 0); fx.rib([base[a][0], H, base[a][1], base[b][0], H, base[b][1]], 14, 14, pal.mid, .18 * al * g, 0, 0); }
    if (play) { c2.tk -= dt; const tick = c2.tk <= 0; if (tick) c2.tk = .3; if (tick) for (const e of E) { if (e.dead) continue; let on = false; for (const [a, b] of segs) { const dx = base[b][0] - base[a][0], dy = base[b][1] - base[a][1], an = Math.atan2(dy, dx), L = Math.hypot(dx, dy) / 2; if (segDist(e.x, e.y, (base[a][0] + base[b][0]) / 2, (base[a][1] + base[b][1]) / 2, an, L) < 32 + e.r) { on = true; break; } } if (on) { hit(e, c2.d, c2.x, c2.y, 70); fx.burst(e.x, e.r, e.y, 3, 150, .35, 7, pal.hot, 2, .5); } }
      if (c2.t >= c2.dur) { blast(c2.x, c2.y, 280, md() * 2.5, true); lensPulse(c2.x, c2.y, 500, 1, .7, true); PC.splice(i, 1); } } }

  // ---- Singularity Plunge: a Null Star above you collapses outward in a cross ----
  for (let i = SP.length - 1; i >= 0; i--) { const o = SP[i]; if (play) { o.t += dt; P.inv = Math.max(P.inv, .3); } const up = Math.min(1, o.t / 1.45), e2 = up * up * (3 - 2 * up);
    if (o.t < 1.45) { runeCompass(o.x, o.y, 80 + 160 * e2, .8, T, pal); streakRain(o.x, o.y, 200, 6, 1, 1, pal); }
    if (o.t < 1.45 && !(o.gd && o.gd.fx)) { nullStar(o.x, o.y, 60 + 220 * e2, 18 + 56 * e2, 1, T, pal); runeCompass(o.x, o.y, 80 + 160 * e2, .8, T, pal); streakRain(o.x, o.y, 200, 6, 1, 1, pal); lens(o.x, o.y, 160 + 140 * e2, .5, true); }
    if (play && !o.done && o.t >= 1.45) { o.done = true; for (let k = 0; k < 4; k++) CB.push({ x: o.x, y: o.y, a: o.a + k * TAU / 4, L: 760, t: 0, dur: .8, d: o.d, w: 56, done: false }); blast(o.x, o.y, 280, o.d * .8, true); NV.push({ x: o.x, y: o.y, R: 420, t: 0, dur: .8 }); lensPulse(o.x, o.y, 800, 1.4, 1, true); impact(o.x, o.y, .09, pal); addShock(o.x, o.y, 14, 1500, 1.3, .7); V.shake = Math.max(V.shake, 1); heal(.04); }
    if (o.t >= 1.5) SP.splice(i, 1); }

  // ---- cross-flare beams (Star Guard end, Singularity Plunge) ----
  for (let i = CB.length - 1; i >= 0; i--) { const b = CB[i]; if (play) b.t += dt; const u = b.t / b.dur, al = u < .15 ? u / .15 : Math.max(0, 1 - (u - .15) / .85), ca = Math.cos(b.a), sa = Math.sin(b.a), ex = b.x + ca * b.L, ey = b.y + sa * b.L, w = b.w * al;
    fx.rib([b.x, 26, b.y, ex, 26, ey], w * .9, w * .3, [0, 0, 0], .9 * al, 4, 0); fx.rib([b.x, 26, b.y, ex, 26, ey], 4, 1.5, pal.hot, .95 * al, 0, 1); fx.rib([b.x, 26, b.y, ex, 26, ey], 1.5, .6, [2.2, 2.3, 2.6], al, 0, 1); glint(ex, 26, ey, 30 * al, al, pal);
    if (play && !b.done && b.t >= .08) { b.done = true; for (const e of E) { if (!e.dead && segDist(e.x, e.y, b.x + ca * b.L / 2, b.y + sa * b.L / 2, b.a, b.L / 2) < e.r + b.w * .6) { hit(e, b.d, b.x, b.y, 200); fx.burst(e.x, e.r, e.y, 5, 220, .4, 8, pal.hot, 2, .5); } } NV.push({ rift: 1, x: b.x, y: b.y, x2: ex, y2: ey, t: 0, dur: 1.2, s: Math.random() * 9 }); }
    if (b.t >= b.dur) CB.splice(i, 1); }

  // ---- speck pillars, star flares, shock rings, space tears ----
  for (let i = DP.length - 1; i >= 0; i--) { const d = DP[i]; if (play) d.t += dt; if (d.t < 0) continue; const al = Math.min(1, d.t * 6, (d.dur - d.t) * 3 + .1); if (d.t >= d.dur) { DP.splice(i, 1); continue; } dustPillar(d.x, d.y, d.H * Math.min(1, d.t * 5), d.w, al, pal); }
  for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i]; if (play) f.t += dt; const p = f.t / f.dur; if (p >= 1) { FL.splice(i, 1); continue; } nullStar(f.x, f.y, 30 + 20 * p, f.R * (.6 + .6 * p), 1 - p, T, pal); }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = n.t / n.dur; if (p >= 1) { NV.splice(i, 1); continue; } if (p < 0) continue; if (n.rift) rift(n.x, n.y, n.x2, n.y2, pal, 1 - p * p, 8, n.s, Math.min(1, p * 5)); else ringBurst(n.x, n.y, n.R, p, pal); }

  // ---- Awakening (ultimate): the Null Star rises, every enemy is marked, four quadrants collapse in turn, then the star falls ----
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) { u.t += dt; P.inv = Math.max(P.inv, .3); } const t = u.t, hd = u.hd, dk = t < 1.2 ? t / 1.2 : (t > 7.6 ? Math.max(0, 1 - (t - 7.6) / 1.4) : 1);
    fx.gnd(u.cx, u.cy, 950, [0, 0, 0], .55 * dk, 3, T * .05, 9, 0, .5); lens(u.cx, u.cy, 700, .25 * dk, true); streakRain(u.cx, u.cy, 700, 12 * dk, .7, hd, pal);
    runeCompass(u.cx, u.cy, 420 * Math.min(1, t / 1.8), .45 * dk, T, pal); runeCompass(u.cx, u.cy, 250 * Math.min(1, t / 1.8), .3 * dk, -T, pal);
    const live = E.filter(e => !e.dead && dist2(e, { x: u.cx, y: u.cy }) < 1300 ** 2); if (play && t < 7.4) for (const e of live) { e.hold = Math.max(e.hold || 0, .25); e.sil = Math.max(e.sil, .6); }
    const rise = Math.min(1, t / 1.8), fall = t >= 6.4 ? Math.min(1, (t - 6.4) / 1.0) : 0, sh = fall > 0 ? 380 * (1 - fall * fall) + 30 : 60 + 320 * (rise * rise * (3 - 2 * rise)), sr = fall > 0 ? 40 + 60 * fall : 16 + 30 * rise;
    const hasGd = u.gd && u.gd.fx; if (hasGd ? t < 4.4 : t < 7.45) { nullStar(u.cx, u.cy, hasGd ? Math.min(sh, 560) : sh, sr, dk, T, pal); if (fall > 0 && !hasGd) fx.rib([u.cx, sh + 900, u.cy, u.cx, sh, u.cy], sr * 1.1, sr * .5, [0, 0, 0], .9, 4, 0); }
    if (t >= 1.8 && t < 3.2) for (const e of live) { const k = Math.min(1, (t - 1.8) / .6); fx.gnd(e.x, e.y, (e.r + 16) * (1 + 1.5 * (1 - k)), pal.hot, .7 * k, 1, 0, 0, T, 1.1); glint(e.x, 50 + e.r, e.y, 26 * k, k, pal); }
    if (play && !u.marked && t >= 1.8) { u.marked = true; NV.push({ x: u.cx, y: u.cy, R: 900, t: 0, dur: .9 }); lensPulse(u.cx, u.cy, 900, 1, .8, true); snd.boom(); }
    if (t >= 3.0 && t < 6.6) { const pulse = Math.min(1, (t - 3.0) * 2) * (t > 6.2 ? Math.max(0, (6.6 - t) / .4) : 1); for (let k = 0; k < 4; k++) { const a = hd + k * TAU / 4; fx.rib([u.cx, 30, u.cy, u.cx + Math.cos(a) * 1000, 30, u.cy + Math.sin(a) * 1000], 3, 3, pal.hot, .85 * pulse, 0, 1); fx.rib([u.cx, 30, u.cy, u.cx + Math.cos(a) * 1000, 30, u.cy + Math.sin(a) * 1000], 18, 18, [0, 0, 0], .5 * pulse, 4, 1); } }
    for (let k = 0; k < 4; k++) { if (play && !u.q[k] && t >= 3.2 + k * .85) { u.q[k] = true; const a = hd + TAU / 8 + k * TAU / 4; { const nb: any = { x: u.cx + Math.cos(a) * 330, y: u.cy + Math.sin(a) * 330, t: 0, dur: 1.6, R: 300, tk: 0, big: true, lock: null }; holeGd(nb); BH.push(nb); } lensPulse(u.cx + Math.cos(a) * 330, u.cy + Math.sin(a) * 330, 500, 1, .7, true); snd.boom(); } }
    if (play && !u.fin && t >= 7.4) { u.fin = true; for (const e of E) { if (e.dead || dist2(e, { x: u.cx, y: u.cy }) > 1300 ** 2) continue; hit(e, md() * 14, u.cx, u.cy, 420); } blast(u.cx, u.cy, 500, 0, true); pillarsAt(u.cx, u.cy, 420, 22, 420, 1.2); pillarsAt(u.cx, u.cy, 760, 28, 520, 1.2);
      for (let q = 0; q < 3; q++) NV.push({ x: u.cx, y: u.cy, R: 600 + q * 300, t: -q * .12, dur: 1.1 }); for (let k = 0; k < 4; k++) CB.push({ x: u.cx, y: u.cy, a: hd + k * TAU / 4, L: 1100, t: 0, dur: 1, d: 0, w: 90, done: true });
      lensPulse(u.cx, u.cy, 1100, 1.6, 1.3, true); impact(u.cx, u.cy, .12, pal); addShock(u.cx, u.cy, 14, 2000, 1.6, .9); V.shake = Math.max(V.shake, 1.5); V.flash = Math.max(V.flash, .8); heal(.15); snd.boom(); }
    if (t >= u.dur) { UL.splice(i, 1); NS.ult = 0; } else NS.ult = u.dur - t; }
}

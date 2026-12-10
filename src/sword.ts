import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Esperanza — the blade of dawn. A mouse-driven melee-combo power that evolves through 9 stages.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact } from './sig';
import { animPose, animKick, animZoom, animStop } from './anim';
import { bigRmb } from './rmbx';
import { PAL, crescent, sword, swordUp, spikes, ringBurst, gush, sigil, pop, beam, trail, impact, tickImpact, splat, lensPulse, lens, shellFx, runeRing, plasma } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.dawn;
export const SWORD = { id: 'sword', n: 'Esperanza', c: 0xdfe6ff,
  d: 'A black blade wreathed in dawn. TAP: 3-hit combo toward your cursor. HOLD: a rising volley of swords. RMB: a sword falls at your cursor. Every level unlocks the next technique.' };
export const SSTAGES = [ // index = slot-1
  { n: 'Dawn Slash', s: 'Slash', d: '[1] LMB. Slash, reverse slash, then a lunging thrust toward your cursor. Hold LMB for a rising sword volley.' },
  { n: 'Dawn Beacon', s: 'Beacon', d: '[2] RMB. A sword falls at your cursor, stuns and plants a beacon that ends in a light explosion. Hold RMB to charge it.' },
  { n: 'Light Wave', s: 'Wave', d: 'Fire a fan of three piercing crescents of light.' },
  { n: 'Threads of Possibility', s: 'Threads', d: 'Threads of light lash up to 6 enemies near you.' },
  { n: 'Eyes of Consummation', s: 'Eyes', d: 'Three eyes orbit you for 7s and fire light at enemies.' },
  { n: 'Dawnbreak', s: 'Dawnbreak', d: 'A blinding burst at your cursor that stuns enemies.' },
  { n: 'Phase Blink', s: 'Blink', d: 'Blink 310 units toward your cursor (SHIFT too), cutting everything on the way.' },
  { n: 'Sword Rain', s: 'Rain', d: 'Five swords fall from the sky around your cursor.' },
  { n: 'Tides of Darkness', s: 'Tides', d: 'Waves of black thorns burst around you. Passive: Hope Unyielding refuses one killing blow every 80s.' },
];
const KCD = [0, .4, 6, 4.5, 6, 12, 8, 3, 11, 9];
export const S: any = { on: false, st: 0, mast: 0, cd: 0, combo: 0, comboT: 0, cnt: 0, sp: 0, spMax: .5, dc: 0, eyeT: 1, tide: 0, tideN: 0, eyeOn: 0, save: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: KCD.slice() };
const SW: any[] = [], WV: any[] = [], BC: any[] = [], TH: any[] = [], TD: any[] = [], TR: any[] = [], NV: any[] = [];

function soft() { S.cd = S.comboT = S.sp = S.dc = S.save = 0; S.combo = S.cnt = 0; S.eyeT = 1; S.tide = 0; S.tideN = 0; S.eyeOn = 0; for (let i = 0; i < 10; i++) S.k[i] = 0; SW.length = WV.length = BC.length = TH.length = TD.length = TR.length = NV.length = 0; }
export function resetSword() { S.on = false; S.st = 0; S.mast = 0; soft(); }
export function keepSword() { if (S.on) soft(); }
export function takeSword() { preloadGd(['celestial-arrow-rain']); S.on = true; S.st = 2; while (FREE.includes(S.st + 1)) S.st++; G.blockSlot = 0; soft(); }
export function evolveSword() { if (S.st < SSTAGES.length) { S.st++; while (FREE.includes(S.st + 1)) S.st++; } else S.mast++; }

const cdm = () => cdMul() * Math.pow(.96, S.mast);
const FREE = [7];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (S.st >= n || FREE.includes(n)) && S.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('sword', n, AP); S.mx[n] = KCD[n] * cdm(); S.k[n] = S.mx[n]; };
export const swordSlots = () => SSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? S.cd : i === 1 ? S.sp : S.k[i + 1]), max: i === 0 ? .4 : i === 1 ? S.spMax : S.mx[i + 1] || 1, on: S.st >= i + 1 || FREE.includes(i + 1) }));
const sd = () => (22 + 3.8 * P.lv) * (1 + .15 * S.mast);

function threads(e: any, d: number) {
  const skip = new Set<any>([e]);
  for (let k = 0; k < 2; k++) { const n = nearest(e.x, e.y, 200, (x) => skip.has(x)); if (!n) break; skip.add(n); TH.push({ x1: e.x, y1: e.y, x2: n.x, y2: n.y, t: .22, seed: Math.random() * 99 }); hurt(n, d * .4, e.x, e.y, 20); }
}
function hit(e: any, d: number, ox: number, oy: number, kb: number, thr = true) {
  if (e.dead) return;
  hurt(e, d, ox, oy, kb); ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5);
}
function dawnbreak(x: number, y: number, R: number, d: number) {
  animStop(.07); sigImpact(x, y, R, pal);
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) { hit(e, d, x, y, 300, false); if (e.type < 4) e.hold = Math.max(e.hold || 0, .9); else e.sil = Math.max(e.sil, 1); } }
  NV.push({ x, y, R, t: 0, dur: .6, s: Math.random() * 9 }); addShock(x, y, 10, 800, 1.2, .6); V.shake = Math.max(V.shake, .7); gush(x, y, pal, 36, 400); impact(x, y, .09, pal); snd.boom();
}

function primary(a: number) { infuse(1);
  S.comboT = 1.1; const k = S.combo; animPose(k < 2 ? 'slash' : 'lance', a); animKick(a, k < 2 ? 3 : 7); S.combo = (S.combo + 1) % 3; const cm = cm1(), d = sd() * cm, z = sz(cm);
  if (k < 2) { S.cd = .34 * cdm(); SW.push({ k: 'arc', a, dir: k ? -1 : 1, t: 0, dur: .3, d: k ? d * 1.05 : d, R: 165 * z, done: false }); }
  else { S.cd = .56 * cdm(); S.cnt++; SW.push({ k: 'thr', a, t: 0, dur: .38, d: d * 1.7, R: 330 * z, done: false, last: S.cnt }); }
  snd.zap();
}
function special() { infuse(2); animPose('rise');
  S.sp = S.spMax * cdm(); if (bigRmb('sword', sd())) return; lensPulse(AP.x, AP.y, 240, .8, .7); const m = cm2(); let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > 520) { tx = P.x + dx / l * 520; ty = P.y + dy / l * 520; }
  const n = 1;
  for (let k = 0; k < n; k++) BC.push({ x: tx + (k ? rnd(-140, 140) : 0), y: ty + (k ? rnd(-140, 140) : 0), t: -k * .16, fall: .45, dur: 3.2, R: (k ? 150 : 200) * sz(m), d: sd() * (k ? 1.8 : 3) * m, landed: false, tk: 0, s: Math.random() * 9, k: 1 });
  snd.boom();
}
export function startSwordUlt() {
  let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > 300) { tx = P.x + dx / l * 300; ty = P.y + dy / l * 300; }
  BC.push({ x: tx, y: ty, t: 0, fall: .8, dur: 4, R: 640, d: sd() * 8, landed: false, tk: 0, s: 5, k: 3.4, big: true });
}
function blink() {
  let vx = P.vx, vy = P.vy; if (Math.hypot(vx, vy) < 30) { vx = AP.x - P.x; vy = AP.y - P.y; } const n = Math.hypot(vx, vy) || 1; const dx = vx / n, dy = vy / n, D = 310; const x0 = P.x, y0 = P.y;
  for (const e of E) { if (e.dead) continue; const ex = e.x - x0, ey = e.y - y0; const pr = ex * dx + ey * dy; if (pr < -20 || pr > D + e.r) continue; const lat = Math.abs(-ex * dy + ey * dx); if (lat < e.r + 38) hit(e, sd() * 1.5, x0, y0, 160); }
  P.x += dx * D; P.y += dy * D; P.inv = Math.max(P.inv, .4); S.dc = 3 * cdm(); TR.push({ x0, y0, x1: P.x, y1: P.y, t: 0 });
  pop(x0, y0, 44, pal, .35); pop(P.x, P.y, 44, pal, .35); snd.boom(); impact(x0, y0, .05, pal);
}
export function trySave() {
  if (!S.on || S.st < 9 || S.save > 0) return false;
  S.save = 80; P.hp = P.mhp * .35; P.inv = 1.6; dawnbreak(P.x, P.y, 420, sd() * 4); return true;
}


export function tickSword(dt: number) {
  tickImpact(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  let aim = G.tgt || G.aim;
  if (G.mouse && play && S.on) { fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4); }
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim;
  if (play && S.on) {
    S.cd -= dt; S.sp -= dt; S.dc -= dt; S.save -= dt; S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; for (let i = 3; i < 10; i++) S.k[i] -= dt;
    if ((G.fire1 || pr(1) || G.auto) && S.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 330)) primary(ang); }
    hold('sword', dt, pal, ang, sd(), AP);
    if ((G.spReq || pr(2)) && S.sp <= 0) special();
    { const m = Math.max(S.cd, S.sp); S.cd = S.sp = m; }
    if (pr(3) && rdy(3)) { use(3); animPose('rend', ang); animKick(ang, 6); for (let k = -1; k <= 1; k++) { const a = ang + k * .36; WV.push({ x: P.x + Math.cos(a) * 60, y: P.y + Math.sin(a) * 60, a, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, life: .85, d: sd() * .9, hit: new Set<number>() }); } snd.zap(); }
    if (pr(4) && rdy(4)) { animPose('shiver'); const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 450 * 450).slice(0, 6); if (tg.length) { use(4); for (const e of tg) { TH.push({ x1: P.x, y1: P.y, x2: e.x, y2: e.y, t: .25, seed: Math.random() * 99 }); hit(e, sd() * 1.1, P.x, P.y, 40, false); threads(e, sd()); } snd.zap(); } }
    if (pr(5) && rdy(5)) { use(5); animPose('brace'); S.eyeOn = 7; snd.boom(); }
    if (pr(6) && rdy(6)) { use(6); animPose('burst'); animZoom(.06); let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > 450) { tx = P.x + dx / l * 450; ty = P.y + dy / l * 450; } dawnbreak(tx, ty, 270, sd() * 1.6); }
    if ((pr(7) || G.dashReq) && rdy(7)) { use(7); animPose('dash', ang); animKick(ang, 10); animZoom(.04); blink(); }
    if (pr(8) && rdy(8)) { use(8); animPose('stomp'); animZoom(.05); let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > 520) { tx = P.x + dx / l * 520; ty = P.y + dy / l * 520; }
      for (let k = 0; k < 5; k++) BC.push({ x: tx + (k ? rnd(-170, 170) : 0), y: ty + (k ? rnd(-170, 170) : 0), t: -k * .16, fall: .45, dur: 3, R: 140, d: sd() * 1.8, landed: false, tk: 0, s: Math.random() * 9, k: 1 }); snd.boom(); }
    if (pr(9) && rdy(9)) { use(9); animPose('brace'); animZoom(.05); S.tideN = 4; S.tide = 0; }
    if (S.tideN > 0) { S.tide -= dt; if (S.tide <= 0) { S.tide = .55; S.tideN--; TD.push({ t: 0, dur: .9, R: 150, done: false, s: Math.random() * 9 }); } }
  }
  // swings
  for (let i = SW.length - 1; i >= 0; i--) { const s = SW[i]; if (play) s.t += dt; const p = Math.min(1, s.t / s.dur);
    if (s.k === 'arc') { const sweep = 2.4, cur = s.a - s.dir * sweep / 2 + s.dir * sweep * p;
      sword(P.x, P.y, cur, 175, pal, 1 - Math.max(0, p - .85) / .15, T); crescent(P.x, P.y, s.a, s.R, sweep, p, pal, 22, 1, s.dir < 0);
      { const t0 = Math.max(0, p - .7), a0 = s.a - sweep / 2, rev = s.dir < 0, fa = 1 - Math.max(0, p - .8) / .2; const arcPts = (rm: number, j = 0) => { const o: number[] = []; for (let q = 0; q <= 16; q++) { const u = t0 + (p - t0) * q / 16, aa = rev ? a0 + sweep * (1 - u) : a0 + sweep * u, r = s.R * rm * (1 + Math.sin(u * Math.PI) * .1) + (Math.random() - .5) * j; o.push(P.x + Math.cos(aa) * r, 22, P.y + Math.sin(aa) * r); } return o; };
        fx.rib(arcPts(1), 36, 36, [0, 0, 0], .45 * fa, 4, 1.6);                  // dark cut under the light
        fx.rib(arcPts(1.04, 10), 9, 2, pal.core, fa, 8, 1);                       // crackling plasma edge
        fx.rib(arcPts(.94), 4, 1, pal.hot, fa, 0, 1);                             // thin white inner edge
        { const tt = fx.tint; fx.tint = null; fx.rib(arcPts(1.08), 2, 1, [2.6, 1.7, .4], .6 * fa, 7, 0); fx.rib(arcPts(.9), 2, 1, [.3, 1.6, 2.7], .6 * fa, 7, 0); fx.tint = tt; }  // gold / cyan fringe
        if (p < .95) { const aa = rev ? a0 + sweep * (1 - p) : a0 + sweep * p; fx.p(P.x + Math.cos(aa) * s.R, 22, P.y + Math.sin(aa) * s.R, 0, 0, 0, .1, 46 * fa, pal.hot, 4, 0, 0, 1); } }
      if (play && p >= .3 && !s.done) { s.done = true; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > s.R + e.r + 20) continue; let da = Math.atan2(dy, dx) - s.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < sweep / 2 + .12) { hit(e, s.d, P.x, P.y, 150); fx.p(e.x, e.r + 6, e.y, 0, 30, 0, .5, 38, pal.hot, 4, 0, 0, 1); } } lensPulse(P.x + Math.cos(s.a) * s.R * .7, P.y + Math.sin(s.a) * s.R * .7, 100, .35, .3); V.shake = Math.max(V.shake, .15); snd.hit(); }
    } else { const c = Math.cos(s.a), sn = Math.sin(s.a), reach = s.R * Math.min(1, p * 2.2);
      if (play && p < .4) { P.x += c * 260 * dt; P.y += sn * 260 * dt; }
      trail([P.x, 22, P.y, P.x + c * reach * .5, 22, P.y + sn * reach * .5, P.x + c * reach, 22, P.y + sn * reach], 30, pal, 1 - Math.max(0, p - .6) / .4);
      { const fa = 1 - Math.max(0, p - .6) / .4; plasma(P.x, 22, P.y, P.x + c * reach, 22, P.y + sn * reach, 8, pal, fa, 14, 1); if (p < .9) fx.p(P.x + c * reach, 22, P.y + sn * reach, 0, 0, 0, .1, 60 * fa, pal.hot, 4, 0, 0, 1); }
      sword(P.x + c * reach * .45, P.y + sn * reach * .45, s.a, 185, pal, 1 - Math.max(0, p - .85) / .15, T);
      if (play && p >= .25 && !s.done) { s.done = true;
        for (const e of E) { if (e.dead) continue; const ex = e.x - P.x, ey = e.y - P.y; const pr = ex * c + ey * sn; if (pr < -20 || pr > s.R + e.r) continue; if (Math.abs(-ex * sn + ey * c) < e.r + 40) hit(e, s.d, P.x - c * 40, P.y - sn * 40, 240); }
        V.shake = Math.max(V.shake, .35); snd.hit(); pop(P.x + c * s.R * .8, P.y + sn * s.R * .8, 44, pal, .3); lensPulse(P.x + c * s.R * .8, P.y + sn * s.R * .8, 130, .5, .4); shellFx(P.x + c * s.R * .8, P.y + sn * s.R * .8, 70, pal, .9, 2);
      } }
    if (p >= 1) SW.splice(i, 1); }
  // light waves
  for (let i = WV.length - 1; i >= 0; i--) { const w = WV[i]; if (play) { w.x += w.vx * dt; w.y += w.vy * dt; w.life -= dt;
      for (const e of E) { if (e.dead || w.hit.has(e.id)) continue; const dx = e.x - w.x, dy = e.y - w.y, rr = e.r + 55; if (dx * dx + dy * dy < rr * rr) { w.hit.add(e.id); hit(e, w.d, w.x - w.vx, w.y - w.vy, 120); pop(e.x, e.y, 30, pal, .25); } } }
    const c = Math.cos(w.a), s = Math.sin(w.a); crescent(w.x - c * 70, w.y - s * 70, w.a, 80, 1.5, .78, pal, 16, Math.min(1, w.life * 4));
    if (w.life <= 0) WV.splice(i, 1); }
  // threads of light
  for (let i = TH.length - 1; i >= 0; i--) { const b = TH[i]; if (play) b.t -= dt; beam(b.x1, b.y1, b.x2, b.y2, pal, b.seed, Math.min(1, b.t * 8), 5); if (b.t <= 0) TH.splice(i, 1); }
  // eyes of consummation
  if (S.eyeOn > 0) { if (play) S.eyeOn -= dt; const fire = play && (S.eyeT -= dt) <= 0; if (fire) S.eyeT = .9 * cdm();
    for (let k = 0; k < 3; k++) { const a = T * 1.4 + k * TAU / 3, ex = P.x + Math.cos(a) * 74, ey = P.y + Math.sin(a) * 74;
      fx.p(ex, 24, ey, 0, 0, 0, .1, 38, pal.core, 3, 0, 0, 1); fx.p(ex, 24, ey, 0, 0, 0, .1, 14, pal.hot, 0, 0, 0, 1); fx.p(ex, 24, ey, 0, 0, 0, .1, 60, pal.mid, 0, 0, 0, .5);
      if (fire) { const t = nearest(ex, ey, 400); if (t) { TH.push({ x1: ex, y1: ey, x2: t.x, y2: t.y, t: .22, seed: Math.random() * 99 }); hit(t, sd() * .55, ex, ey, 40, false); } } } }
  // blink streaks
  for (let i = TR.length - 1; i >= 0; i--) { const t = TR[i]; if (play) t.t += dt; const k = t.t / .5; if (k >= 1) { TR.splice(i, 1); continue; }
    trail([t.x0, 22, t.y0, (t.x0 + t.x1) / 2, 22, (t.y0 + t.y1) / 2, t.x1, 22, t.y1], 34 * (1 - k * .5), pal, 1 - k); }
  // darkness tides
  for (let i = TD.length - 1; i >= 0; i--) { const t = TD[i]; if (play) t.t += dt; const fade = 1 - Math.max(0, t.t - .6) / .3;
    spikes(P.x, P.y, t.R, 12, Math.min(1, t.t / .25), pal, t.s, 85, true, fade); spikes(P.x, P.y, t.R * .6, 7, Math.min(1, t.t / .25), pal, t.s + 4, 60, false, fade);
    if (play && !t.done && t.t > .2) { t.done = true; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (t.R + e.r) ** 2) { hit(e, sd() * .7, P.x, P.y, 90); e.sil = Math.max(e.sil, 1.5); } } }
    if (t.t >= t.dur) TD.splice(i, 1); }
  // novas (dawnbreak / beacon landings)
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
  // beacons: a sword falls, lands in a burst of light, stays planted for a while
  for (let i = BC.length - 1; i >= 0; i--) { const b = BC[i]; if (play) b.t += dt; if (b.t < 0) { sigil(b.x, b.y, 30, pal, .4, b.s, T); continue; }
    const k = b.k, len = 190 * k;
    if (b.t < b.fall) { const u = b.t / b.fall; sigil(b.x, b.y, b.R * (.4 + .6 * u), pal, .35 + .5 * u, b.s, T * 2); swordUp(b.x, b.y, 620 * Math.pow(1 - u, 2), len, pal, .6 + .4 * u, k, T);
      if (b.big) { lens(b.x, b.y, b.R * .9, .7 * u); runeRing(b.x, b.y, b.R * .6, .3 + .5 * u, pal, T, 12, b.s); fx.pil(b.x, b.y, 40 + 60 * u, 900, pal.core, .25 * u, T, 5); if (Math.random() < .8) { const a = Math.random() * TAU, r = b.R * Math.random(); fx.p(b.x + Math.cos(a) * r, 700 * (1 - u) * Math.random(), b.y + Math.sin(a) * r, 0, -200, 0, .6, 16, pal.hot, 4, 0, 0, u); } } }
    else { if (!b.landed && play) { b.landed = true; if (b.k === 1 && !b.rain) { b.rain = 1; spawnGd('celestial-arrow-rain', b.x, b.y, { r: 330, color: '#ffe3a0', speed: 1.1, max: 2 }); } sigImpact(b.x, b.y, b.R, pal, !!b.big); animStop(b.big ? .1 : .05); animZoom(b.big ? .08 : .04);
        for (const e of E) { if (e.dead) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (b.R + e.r) ** 2) { hit(e, b.d, b.x, b.y, 260, false); if (e.type < 4) e.hold = Math.max(e.hold || 0, .9); else e.sil = Math.max(e.sil, 1); } }
        NV.push({ x: b.x, y: b.y, R: b.R * 1.15, t: 0, dur: .6, s: b.s }); addShock(b.x, b.y, 10, b.big ? 1300 : 650, b.big ? 1.6 : 1, .6); V.shake = Math.max(V.shake, b.big ? 1.2 : .6); gush(b.x, b.y, pal, b.big ? 70 : 30, b.big ? 520 : 340); splat(b.x, b.y, b.R * .6, pal); impact(b.x, b.y, b.big ? .13 : .08, pal); snd.boom(); if (b.big) { V.flash = 1; shellFx(b.x, b.y, b.R * .9, pal, 2.2, 3); lensPulse(b.x, b.y, b.R * 1.6, 1.2, .9); for (let q = 0; q < 36; q++) { const a = Math.random() * TAU, sp = 220 + Math.random() * 420; fx.p(b.x, 14, b.y, Math.cos(a) * sp, 80 + Math.random() * 260, Math.sin(a) * sp, 1.4, 14 + Math.random() * 16, pal.hot, 5 + Math.random() * .95, .6, -260, 1); if (q < 18) fx.p(b.x, 20, b.y, Math.cos(a) * sp * .7, 60 + Math.random() * 120, Math.sin(a) * sp * .7, 1, 22, pal.hot, 4, .5, 0, 1); } } }
      const live = Math.max(0, Math.min(1, (b.dur - b.t) * 2));
      swordUp(b.x, b.y, 0, len * .7, pal, live, k, T); sigil(b.x, b.y, b.R, pal, .6 * live, b.s, T * .5);
      if (b.big) { runeRing(b.x, b.y, b.R * .62, .75 * live, pal, T, 12, b.s); lens(b.x, b.y, b.R * .7, .35 * live); const grow = Math.min(1, (b.t - b.fall) * 2.5); if (b.t - b.fall < 1.6) for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + b.s; plasma(b.x, 6, b.y, b.x + Math.cos(a) * b.R * (.35 + .6 * grow), 6, b.y + Math.sin(a) * b.R * (.35 + .6 * grow), 12, pal, live, 40, 1); } if (Math.random() < .7) { const a = Math.random() * TAU, r = Math.random() * b.R * .8; fx.p(b.x + Math.cos(a) * r, 6, b.y + Math.sin(a) * r, 0, 120 + Math.random() * 120, 0, 1.2, 14, pal.hot, 4, .5, 0, live); } } fx.pil(b.x, b.y, 18 * k, 700, pal.core, .22 * live, 0, 3); spikes(b.x, b.y, b.R * .75, b.big ? 18 : 10, Math.min(1, (b.t - b.fall) * 3), pal, b.s, 90, true, live);
      if (play) { b.tk -= dt; if (b.tk <= 0) { b.tk = .4; for (const e of E) { if (e.dead) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (b.R + e.r) ** 2) { e.sil = Math.max(e.sil, .6); hit(e, b.d * .12, b.x, b.y, 0, false); } } } }
      if (!b.big && b.t > b.dur - .6) { const w = (b.t - (b.dur - .6)) / .6; fx.gnd(b.x, b.y, b.R * (1.15 - .85 * w), pal.hot, .5 + .5 * w, 1, .3, 0, 0, 1.3); fx.p(b.x, 30 + 60 * w, b.y, 0, 0, 0, .1, 60 + 120 * w, pal.hot, 0, 0, 0, .5 * w); lens(b.x, b.y, b.R * .8, .3 * w); }  // the beacon swells before it bursts
      if (b.t >= b.dur) {
        if (!b.big && play) { const R = b.R * 1.15; for (const e of E) { if (e.dead) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, b.d * 1.3, b.x, b.y, 300, false); }
          shellFx(b.x, b.y, R * .9, pal, 1.5, b.s); lensPulse(b.x, b.y, R * 1.5, 1, .7); addShock(b.x, b.y, 10, 900, 1.2, .55); V.shake = Math.max(V.shake, .8); V.flash = Math.max(V.flash, .35); gush(b.x, b.y, pal, 50, 460); snd.boom();
          for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + b.s; plasma(b.x, 8, b.y, b.x + Math.cos(a) * R * .9, 8, b.y + Math.sin(a) * R * .9, 12, pal, 1, 36, 1); }
          for (let q = 0; q < 24; q++) { const a = Math.random() * TAU, sp = 200 + Math.random() * 380; fx.p(b.x, 14, b.y, Math.cos(a) * sp, 60 + Math.random() * 200, Math.sin(a) * sp, 1.1, 12 + Math.random() * 12, pal.hot, 5 + Math.random() * .95, .6, -240, 1); if (q < 12) fx.p(b.x, 20, b.y, Math.cos(a) * sp * .6, 50 + Math.random() * 100, Math.sin(a) * sp * .6, .9, 22, pal.hot, 4, .5, 0, 1); } }
        pop(b.x, b.y, b.R * .5, pal, .4); BC.splice(i, 1); } } }
}

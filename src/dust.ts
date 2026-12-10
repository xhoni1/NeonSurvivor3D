import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Dust Release (Jinton) — golden atomic-disintegration power: cubes, lances, waves, traps, barrier, wall. Every numbered ability is cast with its key.
import { E, P, G, V, ctx, rnd, TAU, hurt, kill, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { sigImpact, sigCubes, drawSpiral } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { bigRmb } from './rmbx';
import { PAL, cube, lance, dome, ringBurst, gush, sigil, pop, impact, tickImpact, stroke, lensPulse } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.dust;
export const DUST = { id: 'dust', n: 'Dust Release', c: 0xffc94a,
  d: 'Jinton: atomic disintegration. TAP: a piercing atomic lance. HOLD: a thin golden Jinton laser. RMB: a dismantling cube field. Every level unlocks the next technique.' };
export const DSTAGES = [ // index = slot-1
  { n: 'Piercing Atomic Lance', s: 'Lance', d: '[1] LMB. A condensed lance of dust that pierces its whole line. Hold LMB for a thin Jinton laser.' },
  { n: 'Atomic Dismantling Cube', s: 'Cube', d: '[2] RMB. A cube field at your cursor traps enemies, shreds them, then detonates. Hold RMB to charge it.' },
  { n: 'Micro Disintegration Shot', s: 'Shots', d: 'Fire a fan of five small dust projectiles.' },
  { n: 'Fragmentation Burst Field', s: 'Burst', d: 'Seven small cubes form around your cursor and detonate together.' },
  { n: 'Vacuum Erasure Wave', s: 'Wave', d: 'A wide horizontal wave of dust sweeps across the field, erasing what it touches.' },
  { n: 'Atomic Trap Grid', s: 'Traps', d: 'Five dust traps on the ground; anything that steps in is disintegrated.' },
  { n: 'Shatter Sphere', s: 'Sphere', d: 'A compact sphere flies out and explodes on impact.' },
  { n: 'Disintegration Barrier', s: 'Barrier', d: 'A barrier of dust for 6s: every attack that touches it is disintegrated.' },
  { n: 'Erasure Reflection Wall', s: 'Wall', d: 'A wall of dust at your cursor for 5s: blocks, erases and shreds enemies at it.' },
];
const KCD = [0, .55, 6, 3.5, 7, 8, 11, 6, 13, 12];
export const D: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: KCD.slice(), bar: 0, btk: 0 };
const LN: any[] = [], CB: any[] = [], FR: any[] = [], WV: any[] = [], TG: any[] = [], SPH: any[] = [], WL: any[] = [], NV: any[] = [], UL: any[] = [];

function soft() { D.cd = D.sp = D.bar = D.btk = 0; for (let i = 0; i < 10; i++) D.k[i] = 0; LN.length = CB.length = FR.length = WV.length = TG.length = SPH.length = WL.length = NV.length = UL.length = 0; }
export function resetDust() { D.on = false; D.st = 0; D.mast = 0; soft(); }
export function keepDust() { if (D.on) soft(); }
export function takeDust() { D.on = true; D.st = 2; while (FREE.includes(D.st + 1)) D.st++; G.blockSlot = 8; soft(); }
export function evolveDust() { if (D.st < DSTAGES.length) { D.st++; while (FREE.includes(D.st + 1)) D.st++; } else D.mast++; }

const cdm = () => cdMul() * Math.pow(.96, D.mast);
const sd = () => (21 + 3.6 * P.lv) * (1 + .15 * D.mast);
const FREE = [8];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (D.st >= n || FREE.includes(n)) && D.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('dust', n, AP); D.mx[n] = KCD[n] * cdm(); D.k[n] = D.mx[n]; };
export const dustSlots = () => DSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? D.cd : i === 1 ? D.sp : D.k[i + 1]), max: i === 0 ? .55 : i === 1 ? .55 : D.mx[i + 1] || 1, on: D.st >= i + 1 || FREE.includes(i + 1) }));
export function dAbsorb(dmg: number) { if (D.on && D.bar > 0 && dmg > 0) { pop(P.x, P.y, 80, pal, .25); return 0; } return dmg; }

function hit(e: any, d: number, ox: number, oy: number, kb: number) {
  if (e.dead) return; hurt(e, d, ox, oy, kb); ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5);
}
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function blast(x: number, y: number, R: number, d: number, big = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 200); }
  NV.push({ x, y, R, t: 0, dur: .5, s: Math.random() * 9 }); addShock(x, y, 10, R * 3, .9, .5); V.shake = Math.max(V.shake, big ? .7 : .35); gush(x, y, pal, big ? 40 : 16, big ? 400 : 260); snd.boom();
}
export function startDustUlt() { animPose('rise'); animZoom(.08); UL.push({ t: 0, dur: 4, cr: .3 }); V.flash = 1; V.shake = 1; impact(P.x, P.y, .12, pal); snd.boom(); }

export function tickDust(dt: number) {
  tickImpact(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  let aim = G.tgt || G.aim;
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim;
  if (D.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && D.on) {
    D.cd -= dt; D.sp -= dt; D.bar -= dt; for (let i = 3; i < 10; i++) D.k[i] -= dt;
    if ((G.fire1 || pr(1) || G.auto) && D.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 600)) { D.cd = .55 * cdm(); infuse(1); animPose('lance', ang); animKick(ang, 3); LN.push({ x: P.x, y: P.y, a: ang, vx: Math.cos(ang) * 1100, vy: Math.sin(ang) * 1100, life: .5, d: sd() * 1.5 * cm1(), hit: new Set<number>() }); snd.zap(); } }
    hold('dust', dt, pal, ang, sd(), AP);
    if ((G.spReq || pr(2)) && D.sp <= 0) { D.sp = .55 * cdm(); infuse(2); animPose('burst'); animZoom(.05); const q = aimPt(520); lensPulse(q.x, q.y, 220, .8, .9); (bigRmb('dust', sd()) ? [] : CB).push({ x: q.x, y: q.y, t: 0, dur: 2.4, R: 150 * sz(cm2()), tk: 0, m: cm2() }); snd.boom(); }
    { const m = Math.max(D.cd, D.sp); D.cd = D.sp = m; }
    if (pr(3) && rdy(3)) { use(3); animPose('shiver'); animKick(ang, 4); for (let k = -2; k <= 2; k++) { const a = ang + k * .17; SPH.push({ x: P.x, y: P.y, vx: Math.cos(a) * 950, vy: Math.sin(a) * 950, life: .5, d: sd() * .7, micro: true, hit: new Set<number>() }); } snd.zap(); }
    if (pr(4) && rdy(4)) { use(4); animPose('stomp'); animZoom(.04); const q = aimPt(500); const cs: any[] = [{ x: q.x, y: q.y }]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cs.push({ x: q.x + Math.cos(a) * 120, y: q.y + Math.sin(a) * 120 }); } FR.push({ cs, t: 0, fuse: .9 }); snd.boom(); }
    if (pr(5) && rdy(5)) { use(5); animPose('rend', ang); animKick(ang, 8); animZoom(.03); WV.push({ x: P.x, y: P.y, a: ang, t: 0, life: .95, d: sd() * 2.2, hit: new Set<number>() }); snd.boom(); }
    if (pr(6) && rdy(6)) { use(6); animPose('brace'); const q = aimPt(480); for (let i = 0; i < 5; i++) TG.push({ x: q.x + (i ? rnd(-170, 170) : 0), y: q.y + (i ? rnd(-170, 170) : 0), t: 0, life: 8, R: 58 }); snd.boom(); }
    if (pr(7) && rdy(7)) { use(7); animPose('lance', ang); animKick(ang, 6); SPH.push({ x: P.x, y: P.y, vx: Math.cos(ang) * 640, vy: Math.sin(ang) * 640, life: 1, d: sd() * 3.6, micro: false, hit: new Set<number>() }); snd.zap(); }
    if (pr(8) && rdy(8)) { use(8); animPose('brace'); animZoom(.04); D.bar = 6; snd.boom(); }
    if (pr(9) && rdy(9)) { use(9); animPose('stomp'); animZoom(.05); const q = aimPt(450); const nx = P.x - q.x, ny = P.y - q.y, l = Math.hypot(nx, ny) || 1; WL.push({ x: q.x, y: q.y, nx: nx / l, ny: ny / l, t: 0, dur: 5, half: 170, tk: 0 }); snd.boom(); }
    if (D.bar > 0) { D.btk -= dt; if (D.btk <= 0) { D.btk = .4; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (110 + e.r) ** 2) hit(e, sd() * .35, P.x, P.y, 80); } } }
  }
  if (D.bar > 0) { dome(P.x, P.y, 70, Math.min(1, D.bar * 2), pal); fx.gnd(P.x, P.y, 110, pal.core, .5, 1, .3, 0, 0, 1); }
  // lances
  for (let i = LN.length - 1; i >= 0; i--) { const l = LN[i]; if (play) { l.x += l.vx * dt; l.y += l.vy * dt; l.life -= dt;
      for (const e of E) { if (e.dead || l.hit.has(e.id)) continue; const dx = e.x - l.x, dy = e.y - l.y, rr = e.r + 16; if (dx * dx + dy * dy < rr * rr) { l.hit.add(e.id); hit(e, l.d, l.x - l.vx, l.y - l.vy, 100); pop(e.x, e.y, 30, pal, .25); snd.hit(); } } }
    lance(l.x, l.y, l.a, 170, pal, Math.min(1, l.life * 6)); if (l.life <= 0) { if (play) sigImpact(l.x, l.y, 70, pal, false, true); LN.splice(i, 1); } }
  // micro shots / shatter spheres
  for (let i = SPH.length - 1; i >= 0; i--) { const s = SPH[i]; let boom = false;
    if (play) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; for (const e of E) { if (e.dead || s.hit.has(e.id)) continue; const dx = e.x - s.x, dy = e.y - s.y, rr = e.r + (s.micro ? 10 : 24); if (dx * dx + dy * dy < rr * rr) { s.hit.add(e.id); if (s.micro) { hit(e, s.d, s.x, s.y, 60); pop(e.x, e.y, 18, pal, .2); } else boom = true; break; } } if (!s.micro && s.life <= 0) boom = true; }
    if (s.micro) { const m = Math.hypot(s.vx, s.vy); fx.rib([s.x - s.vx / m * 40, 20, s.y - s.vy / m * 40, s.x, 20, s.y], 7, 2, pal.core, .9, 2, 1); fx.p(s.x, 20, s.y, 0, 0, 0, .1, 22, pal.hot, 2, 0, 0, 1); if (s.life <= 0 || s.hit.size > 1) SPH.splice(i, 1); }
    else { fx.p(s.x, 24, s.y, 0, 0, 0, .1, 70, pal.mid, 2, 0, 0, .7); fx.p(s.x, 24, s.y, 0, 0, 0, .1, 36, pal.core, 0, 0, 0, 1); fx.p(s.x, 24, s.y, 0, 0, 0, .1, 18, pal.hot, 0, 0, 0, 1); fx.gnd(s.x, s.y, 36, pal.core, .8, 1, .4, 0, 0, 1);
      if (boom) { blast(s.x, s.y, 150, s.d, true); impact(s.x, s.y, .06, pal); if (!s.micro) { sigImpact(s.x, s.y, 150, pal, false); animStop(.05); } SPH.splice(i, 1); } } }
  // cubes: trap, shred, detonate
  for (let i = CB.length - 1; i >= 0; i--) { const c = CB[i]; if (play) c.t += dt; const g = Math.min(1, c.t / .3); cube(c.x, c.y, c.R * .55 * g, pal, Math.min(1, (c.dur - c.t) * 4 + .2), T + i);
    if (play) { c.tk -= dt; const tick = c.tk <= 0; if (tick) c.tk = .3;
      for (const e of E) { if (e.dead) continue; const dx = e.x - c.x, dy = e.y - c.y; if (dx * dx + dy * dy < (c.R + e.r) ** 2) { if (e.type < 4) e.hold = Math.max(e.hold || 0, .3); else e.sil = Math.max(e.sil, .5); if (tick) hit(e, sd() * .4, c.x, c.y, 0); } }
      if (c.t >= c.dur) { blast(c.x, c.y, c.R * 1.2, sd() * 4.2 * c.m, true); impact(c.x, c.y, .08, pal); sigImpact(c.x, c.y, c.R * 1.2, pal, false); animStop(.07); animZoom(.05); CB.splice(i, 1); } } }
  // fragmentation field
  for (let i = FR.length - 1; i >= 0; i--) { const f = FR[i]; if (play) f.t += dt; const k = Math.min(1, f.t / f.fuse);
    for (const c of f.cs) cube(c.x, c.y, 26 * (.4 + .6 * k), pal, .9, T * 2);
    if (play && f.t >= f.fuse) { for (const c of f.cs) blast(c.x, c.y, 95, sd() * 2.2); sigImpact(f.cs[0].x, f.cs[0].y, 190, pal, false); animStop(.06); FR.splice(i, 1); } }
  // vacuum erasure wave
  for (let i = WV.length - 1; i >= 0; i--) { const w = WV[i]; if (play) { w.t += dt; w.x += Math.cos(w.a) * 560 * dt; w.y += Math.sin(w.a) * 560 * dt; w.life -= dt;
      const nx = -Math.sin(w.a), nz = Math.cos(w.a), c = Math.cos(w.a), s = Math.sin(w.a);
      for (const e of E) { if (e.dead || w.hit.has(e.id)) continue; const ex = e.x - w.x, ey = e.y - w.y; if (Math.abs(ex * c + ey * s) < e.r + 40 && Math.abs(ex * nx + ey * nz) < 190 + e.r) { w.hit.add(e.id); hit(e, w.d, w.x, w.y, 160); } } }
    const nx = -Math.sin(w.a), nz = Math.cos(w.a), al = Math.min(1, w.life * 3); const pts: number[] = [];
    for (let j = 0; j <= 14; j++) { const u = (j / 14 - .5) * 2; pts.push(w.x + nx * u * 190 - Math.cos(w.a) * u * u * 40, 22 + Math.sin(T * 9 + j) * 3, w.y + nz * u * 190 - Math.sin(w.a) * u * u * 40); }
    stroke(pts, 22, 22, pal, al, .9, 2.2); for (let j = 0; j < 4; j++) { const u = rnd(-1, 1); fx.p(w.x + nx * u * 190, rnd(6, 60), w.y + nz * u * 190, -Math.cos(w.a) * 90, 10, -Math.sin(w.a) * 90, .6, 9, pal.hot, 2, 1.5, 0, al); }
    if (w.life <= 0) WV.splice(i, 1); }
  // trap grid
  for (let i = TG.length - 1; i >= 0; i--) { const t = TG[i]; if (play) t.t += dt; const al = Math.min(1, t.t * 4);
    fx.gnd(t.x, t.y, t.R, pal.mid, .4 * al, 0, 0, 0, 0, .7); fx.gnd(t.x, t.y, t.R * .9, pal.core, .8 * al, 2, 0, i, T * .8, .9); fx.gnd(t.x, t.y, t.R, pal.core, .7 * al, 1, .3, 0, 0, 1);
    if (play) { let trig = false; for (const e of E) { if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy < (t.R + e.r) ** 2) { trig = true; break; } }
      if (trig) { blast(t.x, t.y, 120, sd() * 2.6); sigImpact(t.x, t.y, 110, pal, false, true); TG.splice(i, 1); } else if (t.t >= t.life) TG.splice(i, 1); } }
  // reflection wall
  for (let i = WL.length - 1; i >= 0; i--) { const w = WL[i]; if (play) w.t += dt; const al = Math.min(1, w.t * 4, (w.dur - w.t) * 3), tx = -w.ny, tz = w.nx;
    for (let j = 0; j <= 6; j++) { const u = (j / 6 - .5) * 2 * w.half; fx.rib([w.x + tx * u, 3, w.y + tz * u, w.x + tx * u, 95, w.y + tz * u], 4, 4, pal.core, .8 * al, 0, 0); }
    fx.rib([w.x - tx * w.half, 95, w.y - tz * w.half, w.x + tx * w.half, 95, w.y + tz * w.half], 5, 5, pal.hot, al, 0, 0); fx.rib([w.x - tx * w.half, 3, w.y - tz * w.half, w.x + tx * w.half, 3, w.y + tz * w.half], 5, 5, pal.hot, al, 0, 0);
    fx.gnd(w.x, w.y, w.half, pal.mid, .25 * al, 0, 0, 0, 0, .6);
    if (play) { w.tk -= dt; const tick = w.tk <= 0; if (tick) w.tk = .4;
      for (const e of E) { if (e.dead) continue; const ex = e.x - w.x, ey = e.y - w.y; const lat = ex * tx + ey * tz; if (Math.abs(lat) > w.half) continue; const d = ex * w.nx + ey * w.ny;
        if (Math.abs(d) < e.r + 22) { const side = d >= 0 ? 1 : -1; e.x = w.x + tx * lat + w.nx * side * (e.r + 22); e.y = w.y + tz * lat + w.ny * side * (e.r + 22); if (tick) hit(e, sd() * .8, w.x, w.y, 0); } } }
    if (w.t >= w.dur) WL.splice(i, 1); }
  // ultimate: a vast cube erases everything inside
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) u.t += dt; const k = u.t / u.dur; cube(P.x, P.y, 400 * Math.min(1, u.t * 3), pal, .6 * (1 - Math.max(0, k - .85) * 6), T); cube(P.x, P.y, 220 * Math.min(1, u.t * 2), pal, .45, -T);
    { const sA = Math.min(1, u.t * 3), fadeA = 1 - Math.max(0, k - .85) * 6, cs = Math.cos(T * .6), sn = Math.sin(T * .6), S = 400 * sA;   // spirals climb the four edges of the cube
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) drawSpiral(P.x + (sx * cs - sz * sn) * S, P.y + (sx * sn + sz * cs) * S, 46, 230, pal, .4 * fadeA, T, 2);
      if (k > .78) drawSpiral(P.x, P.y, 380 * (1 - (k - .78) / .22 * .75), 150, pal, .5 * fadeA, T, 5);   // the sand closes in before the erase
      if (play) for (const e of E) { if (e.dead || Math.abs(e.x - P.x) > 400 || Math.abs(e.y - P.y) > 400 || Math.random() > .35) continue; fx.p(e.x + rnd(-e.r, e.r) * .6, rnd(6, e.r * 1.4), e.y + rnd(-e.r, e.r) * .6, rnd(-20, 20), rnd(60, 190), rnd(-20, 20), rnd(.6, 1.2), rnd(4, 8), Math.random() < .4 ? pal.hot : pal.core, 1, .5, 0, .8); } }
    if (play) { u.cr -= dt; if (u.cr <= 0 && k < .8) { u.cr = .55; sigCubes(P.x, P.y, 320, 9, pal, 1.3); } if (k > .92 && !u.sl) { u.sl = 1; animSlow(.5, .3); animZoom(.06); }
      for (const e of E) { if (e.dead) continue; if (e.type < 4) e.hold = Math.max(e.hold || 0, .25); else e.sil = Math.max(e.sil, .5); }
      if (k >= 1) { for (const e of E) { if (e.dead) continue; if (e.type < 4) { pop(e.x, e.y, e.r * 2, pal, .3); kill(e); } else hit(e, e.mhp * .4, P.x, P.y, 0); }
        NV.push({ x: P.x, y: P.y, R: 560, t: 0, dur: .7, s: 4 }); addShock(P.x, P.y, 10, 1400, 1.5, .7); V.flash = 1; V.shake = 1.3; gush(P.x, P.y, pal, 80, 480); impact(P.x, P.y, .1, pal); sigImpact(P.x, P.y, 320, pal, true); animStop(.12); animZoom(.1); snd.boom(); UL.splice(i, 1); } } }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
}

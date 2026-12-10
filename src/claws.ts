import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Claws of Anguish — blood power. Each numbered ability is a skill you CAST with its key (1-9). LMB = skill 1, RMB = skill 2.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact } from './sig';
import { animPose, animKick, animZoom, animStop } from './anim';
import { bigRmb } from './rmbx';
import { PAL, crescent, lance, spikes, splat, tickStains, clearStains, ringBurst, gush, dome, shellFx, lensPulse, mark, stroke, beam, trail, sigil, pop, impact, wings } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.blood;
export const CLAW = { id: 'claws', n: 'Claws of Anguish', c: 0xff2a3a,
  d: 'Blood magic that trades HP for power. TAP: blood lance. HOLD: siphon tether that drains enemies into you. RMB: Blood Burst (7% HP). Every level unlocks the next numbered technique.' };
export const STAGES = [ // index = slot-1
  { n: 'Blood Summon', s: 'Lance', d: '[1] LMB. Hurl a piercing blood lance at your cursor. Hold LMB to channel a siphon tether that heals you.' },
  { n: 'Blood Burst', s: 'Burst', d: '[2] RMB. Blood nova around you; hold RMB to charge a bigger one. Costs 7% HP.' },
  { n: 'Blood Rend', s: 'Rend', d: 'Tear a huge crescent toward your cursor. Hit enemies bleed.' },
  { n: 'Blood Lightning', s: 'Bolt', d: 'Crimson lightning strikes up to 5 enemies near you and paralyzes them.' },
  { n: 'Blood Shield', s: 'Shield', d: 'Hardened-blood shield for 7s. It absorbs damage, then lashes back.' },
  { n: 'Thirst of Anguish', s: 'Thirst', d: 'Lock beams onto 3 enemies for 3s, draining their life into yours.' },
  { n: 'Dance of Suffering', s: 'Dash', d: 'Blood dash toward your cursor (SHIFT too). Invulnerable while dashing; shreds what it crosses.' },
  { n: 'Blood Prison', s: 'Prison', d: 'A spiked cage at your cursor holds enemies in place, then detonates.' },
  { n: 'Curse of the Martyr', s: 'Curse', d: 'Curse every nearby enemy: +25% damage taken, and the curse spreads when they die.' },
];
const CD = [0, .4, .45, 3.5, 6, 14, 10, 4, 9, 14]; // base cooldown per slot
export const C: any = { on: false, st: 0, mast: 0, cd: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: CD.slice(), sh: 0, shT: 0, refl: 0, dash: 0, dx: 0, dy: 0, dhit: null };
const LN: any[] = [], SL: any[] = [], PR: any[] = [], NV: any[] = [], DT: any[] = [], BZ: any[] = [], DP: number[] = [], DR: any[] = [];

function softReset() { for (let i = 0; i < 10; i++) C.cd[i] = 0; C.sh = C.shT = C.refl = C.dash = 0; LN.length = SL.length = PR.length = NV.length = DT.length = BZ.length = DP.length = DR.length = 0; clearStains(); }
export function resetClaws() { C.on = false; C.st = 0; C.mast = 0; softReset(); }
export function keepClaws() { if (C.on) softReset(); }
export function takeClaws() { preloadGd(['magma-fissure']); C.on = true; C.st = 2; while (FREE.includes(C.st + 1)) C.st++; G.blockSlot = 5; softReset(); }
export function evolveClaws() { if (C.st < STAGES.length) { C.st++; while (FREE.includes(C.st + 1)) C.st++; } else C.mast++; }

const shMax = () => 30 + 4 * P.lv;
const cdm = () => cdMul() * Math.pow(.96, C.mast);
const bd = () => (20 + 3.5 * P.lv) * (1 + .15 * C.mast) * (1 + (1 - P.hp / P.mhp) * .6);
const heal = (v: number) => { P.hp = Math.min(P.mhp, P.hp + v); };
const pay = (pct: number) => { P.hp = Math.max(1, P.hp - P.mhp * pct); ctx.fx.burst(P.x, 14, P.y, 10, 160, .5, 9, pal.core, 0, .6); };
const FREE = [5, 7];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (C.st >= n || FREE.includes(n)) && C.cd[n] <= 0;
const use = (n: number) => { infuse(n); techFx('claws', n, AP); C.mx[n] = CD[n] * cdm(); C.cd[n] = C.mx[n]; };

function hit(e: any, d: number, ox: number, oy: number, kb: number, bleed = false) {
  if (e.dead) return;
  hurt(e, d, ox, oy, kb); if (bleed) { e.bleed = 3.5; animStop(.045); }
  ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5);
}
export function absorb(dmg: number) {
  if (C.shT <= 0 || C.sh <= 0) return dmg;
  const a = Math.min(C.sh, dmg); C.sh -= a; C.refl += a;
  if (C.sh <= 0) { C.sh = 0; C.shT = 0; gush(P.x, P.y, pal, 30, 360); addShock(P.x, P.y, 10, 420, .8, .4); snd.boom(); }
  return dmg - a;
}
function zapLine(x1: number, y1: number, x2: number, y2: number, w = 13) { BZ.push({ x1, y1, x2, y2, t: .2, seed: Math.random() * 99, w }); }

function lanceCast(a: number) { use(1); animPose('lance', a); animKick(a, 4); const m = cm1(), z = sz(m); LN.push({ x: P.x, y: P.y, vx: Math.cos(a) * 950, vy: Math.sin(a) * 950, a, d: bd() * m, life: .55, hit: new Set<number>(), len: 150 * z, w: 16 * z }); pop(P.x + Math.cos(a) * 34, P.y + Math.sin(a) * 34, 24, pal, .22); snd.zap(); }
function burst() {
  use(2); pay(.07); animPose('burst'); animZoom(.06); if (bigRmb('claws', bd())) return; const m = cm2(), R = 190 * sz(m), d = bd() * 3.2 * m; NV.push({ x: P.x, y: P.y, R, t: 0, dur: .55, s: Math.random() * 9 });
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) hit(e, d, P.x, P.y, 320, true); }
  sigImpact(P.x, P.y, R, pal); addShock(P.x, P.y, 10, 620, 1.1, .5); lensPulse(P.x, P.y, R * 1.5, .9, .6, true); shellFx(P.x, P.y, R * .85, pal, 1.1, 1); V.shake = Math.max(V.shake, .6); gush(P.x, P.y, pal, 34, 380); splat(P.x, P.y, R * .8, pal); snd.boom(); impact(P.x, P.y, .08, pal);
}
function rend(a: number) { use(3); animPose('rend', a); animKick(a, 8); animZoom(.03); SL.push({ a, t: 0, dur: .34, d: bd() * 1.7, R: 190, arc: 2.4, done: false }); snd.zap(); }
function lightning() {
  const near = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 420 * 420).sort((a, b) => ((a.x - P.x) ** 2 + (a.y - P.y) ** 2) - ((b.x - P.x) ** 2 + (b.y - P.y) ** 2)).slice(0, 5);
  if (!near.length) return; use(4); animPose('shiver');
  for (const e of near) { zapLine(P.x, P.y, e.x, e.y); hit(e, bd() * 1.1, P.x, P.y, 40); e.hold = Math.max(e.hold || 0, .9);
    const nn = nearest(e.x, e.y, 180, (x) => x === e || x.dead); if (nn) { zapLine(e.x, e.y, nn.x, nn.y); hit(nn, bd() * .5, e.x, e.y, 20); } }
  snd.zap();
}
function shield() { use(5); animPose('brace'); animZoom(.04); C.sh = shMax(); C.shT = 7; gush(P.x, P.y, pal, 14, 200); snd.boom(); }
function thirst() { if (!nearest(P.x, P.y, 400)) return; use(6); animPose('pulse'); DR.push({ t: 0, dur: 3, tk: 0 }); snd.zap(); }
function dash() {
  use(7); let vx = P.vx, vy = P.vy; const l = Math.hypot(vx, vy); if (l < 30) { vx = AP.x - P.x; vy = AP.y - P.y; }
  const n = Math.hypot(vx, vy) || 1; C.dx = vx / n; C.dy = vy / n; animPose('dash', Math.atan2(C.dy, C.dx)); animKick(Math.atan2(C.dy, C.dx), 12); animZoom(.05); C.dash = .22; C.dhit = new Set<number>(); DP.length = 0; pay(.04); P.inv = Math.max(P.inv, .34); snd.boom(); impact(P.x, P.y, .05, pal);
}
function prison() { use(8); animPose('stomp'); animZoom(.04); PR.push({ x: AP.x, y: AP.y, R: 150, t: 0, dur: 2.6, d: bd() * 5, tk: 0, s: Math.random() * 9 }); snd.boom(); }
function curse() { use(9); sigImpact(P.x, P.y, 200, pal); animPose('rise'); animZoom(.07); pay(.04); const R = 500; for (const e of E) { if (e.dead) continue; if ((e.x - P.x) ** 2 + (e.y - P.y) ** 2 < R * R) e.curse = 6; } NV.push({ x: P.x, y: P.y, R, t: 0, dur: .6, s: 7 }); impact(P.x, P.y, .06, pal); snd.boom(); }

const QD = 14;   // Queen of Anguish lasts 14s
const Q: any = { wt: 0, et: 0, at: 0, sw: [], ex: [] };
function queenNova(R: number, mul: number) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) hit(e, bd() * mul, P.x, P.y, 420, true); }
  NV.push({ x: P.x, y: P.y, R, t: 0, dur: .7, s: 4 }); addShock(P.x, P.y, 10, R * 2, 1.3, .6); lensPulse(P.x, P.y, R * 1.6, 1, .7, true); shellFx(P.x, P.y, R * .8, pal, 1.4, 2); gush(P.x, P.y, pal, 50, 460); splat(P.x, P.y, R * .8, pal); V.shake = 1; snd.boom();
}
/** Coronation: a blood nova throws everything back, then for 14s you reign: wing lashes, blood blades, impaling spikes, blood rain, 2x damage, fast cooldowns, invulnerable */
export function startQueen() { G.qn = QD; Q.wt = .3; Q.et = 1; Q.at = 0; Q.sw.length = Q.ex.length = 0; V.flash = 1; impact(P.x, P.y, .12, pal); P.hp = Math.min(P.mhp, P.hp + P.mhp * .3); queenNova(560, 9); }
export const clawsSlots = () => STAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, C.cd[i + 1]), max: C.mx[i + 1] || 1, on: C.st >= i + 1 || FREE.includes(i + 1) }));

export function tickClaws(dt: number) {
  tickStains(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001;
  if (G.qn > 0) {
    const env = Math.min(1, G.qn * 2, (QD - G.qn) * 3);
    if (play) { G.qn -= dt; P.inv = Math.max(P.inv, .05); heal(P.mhp * .04 * dt);
      Q.at -= dt; if (Q.at <= 0) { Q.at = .2; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (150 + e.r) ** 2) hit(e, bd() * .9, P.x, P.y, 140, true); } }   // blood blades shred whatever is close
      Q.wt -= dt; if (Q.wt <= 0) { Q.wt = .55; const tg = nearest(P.x, P.y, 420); if (tg) { const a0 = Math.atan2(tg.y - P.y, tg.x - P.x); Q.sw.push({ a: a0, t: 0 });   // wing lash toward the nearest enemy
          for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy > (360 + e.r) ** 2) continue; let da = Math.atan2(dy, dx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < .85) { hit(e, bd() * 3.4, P.x, P.y, 300, true); heal(P.mhp * .004); } }
          addShock(P.x, P.y, 10, 520, .7, .35); V.shake = Math.max(V.shake, .3); } }
      Q.et -= dt; if (Q.et <= 0) { Q.et = 2.2; const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 560 * 560).sort(() => Math.random() - .5).slice(0, 6); for (const e of tg) Q.ex.push({ x: e.x, y: e.y, t: 0, done: false, s: Math.random() * 9 }); }   // impaling spikes
    }
    wings(P.x, P.y, env * 1.2, T, pal);
    fx.gnd(P.x, P.y, 190, pal.mid, .32 * env, 0, 0, 0, 0, .7); fx.gnd(P.x, P.y, 150, pal.core, .5 * env, 1, .2, 0, 0, 1.2); sigil(P.x, P.y, 140, pal, .45 * env, 7, T * .5); fx.lit(P.x, P.y, 320, pal.core, .5 * env);
    { const halo: number[] = []; for (let j = 0; j <= 28; j++) { const an = j / 28 * TAU + T * 1.4; halo.push(P.x + Math.cos(an) * 34, 98, P.y + Math.sin(an) * 34 * .9); } fx.rib(halo, 16, 16, pal.mid, .5 * env, 0, 0); fx.rib(halo, 4, 4, pal.hot, env, 8, 0); }   // crown of light
    for (let k = 0; k < 6; k++) { const an = T * 3.2 + k / 6 * TAU; lance(P.x + Math.cos(an) * 112, P.y + Math.sin(an) * 112, an + Math.PI / 2, 84, pal, env); }   // six orbiting blood blades
    for (let k = 0; k < 2; k++) fx.p(P.x + rnd(-440, 440), 330, P.y + rnd(-320, 320), rnd(-15, 15), -300, rnd(-15, 15), 1.1, 7, pal.core, 2, .3, -220, env);   // blood rain
    for (let i = Q.sw.length - 1; i >= 0; i--) { const w = Q.sw[i]; if (play) w.t += dt; const k = Math.min(1, w.t / .18); crescent(P.x, P.y, w.a, 360 * (.6 + .4 * k), 1.7, k, pal, 36, 1 - Math.max(0, (w.t - .18) / .22)); if (w.t >= .4) Q.sw.splice(i, 1); }
    for (let i = Q.ex.length - 1; i >= 0; i--) { const x = Q.ex[i]; if (play) x.t += dt;
      if (x.t < .4) { fx.gnd(x.x, x.y, 70 - 30 * (x.t / .4), pal.core, .9, 1, x.t, 0, 0, 1.3); fx.gnd(x.x, x.y, 50, [0, 0, 0], .5, 3, x.t, x.s, 0, .7); }
      else { if (play && !x.done) { x.done = true; for (const e of E) { if (e.dead) continue; if ((e.x - x.x) ** 2 + (e.y - x.y) ** 2 < (95 + e.r) ** 2) hit(e, bd() * 7, x.x, x.y, 260, true); } NV.push({ x: x.x, y: x.y, R: 120, t: 0, dur: .45, s: 1 }); addShock(x.x, x.y, 8, 380, .7, .4); gush(x.x, x.y, pal, 18, 320); V.shake = Math.max(V.shake, .3); heal(P.mhp * .006); }
        spikes(x.x, x.y, 70, 8, Math.min(1, (x.t - .4) / .18), pal, x.s, 190, false, 1 - Math.max(0, (x.t - .55) / .5)); }
      if (x.t >= 1.1) Q.ex.splice(i, 1); }
    if (G.qn <= 0) { G.qn = 0; Q.sw.length = Q.ex.length = 0; if (play) queenNova(640, 14); }   // the reign ends in a collapse
  }
  if (C.on) {
    if (!G.aim) G.aim = { x: P.x, y: P.y };
    let aim = G.tgt || G.aim;
    if (G.mouse && play) { fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4); }
    const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const pr = (n: number) => (G.cast as number[]).includes(n);
    if (play) {
      for (let i = 1; i < 10; i++) C.cd[i] -= dt;
      if ((G.fire1 || pr(1) || G.auto) && rdy(1) && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 650)) lanceCast(ang); }
      hold('claws', dt, pal, ang, bd(), AP);
    if ((G.spReq || pr(2)) && rdy(2)) burst();
      { const m = Math.max(C.cd[1], C.cd[2]); C.cd[1] = C.cd[2] = m; }
      if (pr(3) && rdy(3)) rend(ang);
      if (pr(4) && rdy(4)) lightning();
      if (pr(5) && rdy(5)) shield();
      if (pr(6) && rdy(6)) thirst();
      if ((pr(7) || G.dashReq) && rdy(7) && C.dash <= 0) dash();
      if (pr(8) && rdy(8)) prison();
      if (pr(9) && rdy(9)) curse();
      if (C.shT > 0) { C.shT -= dt; if (C.shT <= 0) { C.sh = 0; } }
      if (C.refl > 12) { C.refl = 0; const n = nearest(P.x, P.y, 150); if (n) { zapLine(P.x, P.y, n.x, n.y); hit(n, bd() * .9, P.x, P.y, 200); } }
    }
    if (C.shT > 0 && C.sh > 0) dome(P.x, P.y, 54, .35 + .65 * C.sh / shMax(), pal);
  }
  if (play) for (const e of E) { if (e.dead) continue;
    if (e.bleed > 0) { e.bleed -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = .5; hurt(e, 3 + P.lv * .6, e.x, e.y, 0); fx.p(e.x, e.r, e.y, rnd(-20, 20), 30, rnd(-20, 20), .5, 7, pal.core, 0, 1, -200); } }
    if (e.curse > 0) e.curse -= dt; }
  // lances
  for (let i = LN.length - 1; i >= 0; i--) { const l = LN[i]; if (play) { l.x += l.vx * dt; l.y += l.vy * dt; l.life -= dt;
      for (const e of E) { if (e.dead || l.hit.has(e.id)) continue; const dx = e.x - l.x, dy = e.y - l.y, rr = e.r + l.w; if (dx * dx + dy * dy < rr * rr) { l.hit.add(e.id); hit(e, l.d, l.x - l.vx, l.y - l.vy, 90); pop(e.x, e.y, 34, pal, .3); if (Math.random() < .5) splat(e.x, e.y, e.r * 1.5, pal); snd.hit(); } } }
    lance(l.x, l.y, l.a, l.len, pal, Math.min(1, l.life * 6)); if (l.life <= 0) { fx.burst(l.x, 18, l.y, 10, 200, .4, 9, pal.core, 2, .5); LN.splice(i, 1); } }
  // rend slashes
  for (let i = SL.length - 1; i >= 0; i--) { const s = SL[i]; if (play) s.t += dt; const p = s.t / s.dur;
    if (play && p >= .3 && !s.done) { s.done = true; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > s.R + e.r) continue; let da = Math.atan2(dy, dx) - s.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < s.arc / 2 + .15) hit(e, s.d, P.x, P.y, 150, true); }
      V.shake = Math.max(V.shake, .25); snd.hit(); }
    crescent(P.x, P.y, s.a, s.R * (.85 + .15 * Math.min(1, p)), s.arc, p, pal, 28); if (p >= 1) SL.splice(i, 1); }
  // thirst beams
  for (let i = DR.length - 1; i >= 0; i--) { const q = DR[i]; if (play) { q.t += dt; q.tk -= dt; }
    const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 400 * 400).sort((a, b) => ((a.x - P.x) ** 2 + (a.y - P.y) ** 2) - ((b.x - P.x) ** 2 + (b.y - P.y) ** 2)).slice(0, 3);
    const tick = play && q.tk <= 0; if (tick) q.tk = .15;
    for (const e of tg) { beam(P.x, P.y, e.x, e.y, pal, e.id + Math.floor(T * 8), .9, 7); mark(e.x, e.y, e.r * 1.6, pal, T * 2, e.id); if (tick) { hit(e, bd() * .3, P.x, P.y, 0); heal(.9 + P.lv * .04); } }
    if (q.t >= q.dur) DR.splice(i, 1); }
  // novas
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur);
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); spikes(n.x, n.y, n.R * .85, 16, Math.min(1, p * 2.5), pal, n.s, 90, true, 1 - p * .8); if (p >= 1) NV.splice(i, 1); }
  // prisons
  for (let i = PR.length - 1; i >= 0; i--) { const q = PR[i]; if (play) q.t += dt; const g = Math.min(1, q.t / .35);
    sigil(q.x, q.y, q.R * .98, pal, .85, q.s, q.t * .8); fx.gnd(q.x, q.y, q.R, pal.mid, .35, 0, 0, 0, 0, 1.1);
    spikes(q.x, q.y, q.R, 18, g, pal, q.s, 120, true); spikes(q.x, q.y, q.R * .8, 7, g, pal, q.s + 3, 70);
    if (play) { q.tk -= dt; const tick = q.tk <= 0; if (tick) q.tk = .5;
      for (const e of E) { if (e.dead) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy < (q.R + e.r * .3) ** 2) { if (e.type < 4) e.hold = Math.max(e.hold || 0, .3); else e.sil = Math.max(e.sil, .5); if (tick) hit(e, bd() * .3, q.x, q.y, 0); } }
      if (q.t >= q.dur) { const R = q.R * 1.3; for (const e of E) { if (e.dead) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, q.d, q.x, q.y, 300, true); }
        NV.push({ x: q.x, y: q.y, R, t: 0, dur: .6, s: q.s }); addShock(q.x, q.y, 10, 700, 1.1, .6); V.shake = Math.max(V.shake, .7); gush(q.x, q.y, pal, 40, 400); splat(q.x, q.y, R * .8, pal); snd.boom(); impact(q.x, q.y, .07, pal); sigImpact(q.x, q.y, R, pal, true); animStop(.08); animZoom(.08); animKick(Math.atan2(q.y - P.y, q.x - P.x), 10); PR.splice(i, 1); } } }
  // dash
  if (C.dash > 0) { if (play) { C.dash -= dt; P.x += C.dx * 1050 * dt; P.y += C.dy * 1050 * dt; P.inv = Math.max(P.inv, .15); DP.push(P.x, 20, P.y); if (DP.length > 45) DP.splice(0, 3); DT.push({ x: P.x, y: P.y, t: 0 }); if (DT.length > 70) DT.shift();
      for (const e of E) { if (e.dead || C.dhit.has(e.id)) continue; const dx = e.x - P.x, dy = e.y - P.y, rr = e.r + 36; if (dx * dx + dy * dy < rr * rr) { C.dhit.add(e.id); hit(e, bd() * 1.5, P.x - C.dx * 50, P.y - C.dy * 50, 200, true); } } }
    if (DP.length >= 6) trail(DP, 28, pal, 1); } else if (DP.length) DP.length = 0;
  for (let i = DT.length - 1; i >= 0; i--) { const t = DT[i]; if (play) t.t += dt; const k = t.t / 1.3; if (k >= 1) { DT.splice(i, 1); continue; }
    fx.gnd(t.x, t.y, 34, pal.mid, .5 * (1 - k), 0, 0, 0, 0, .55); fx.gnd(t.x, t.y, 28, [0, 0, 0], .8 * (1 - k), 3, k, i, 0, .65);
    if (play && Math.floor(t.t * 3.3) !== Math.floor((t.t - dt) * 3.3)) for (const e of E) { if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy < (e.r + 34) ** 2) hit(e, bd() * .3, t.x, t.y, 0); } }
  // lightning flashes
  for (let i = BZ.length - 1; i >= 0; i--) { const b = BZ[i]; if (play) b.t -= dt; beam(b.x1, b.y1, b.x2, b.y2, pal, b.seed, Math.min(1, b.t * 8), b.w); if (b.t <= 0) BZ.splice(i, 1); }
  // curse marks
  let mk = 0; for (const e of E) { if (!e.dead && e.curse > 0 && mk++ < 30) mark(e.x, e.y, e.r * 1.7, pal, T * 1.5, e.id); }
}

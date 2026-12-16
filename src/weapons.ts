import { E, P, G, V, ctx, hex, rnd, TAU, hurt, nearest, Enemy, vibe, cdMul } from './core';
import { addShock } from './scene';
import { tickFuse, resetFuse } from './fuse';
import { snd } from './audio';

/** infusions fire where you aim: the point the main power is aiming at (auto-aim target or cursor) */
const tgtPt = () => (G.tgt || { x: P.x + Math.cos(P.face) * 200, y: P.y + Math.sin(P.face) * 200 });
const GHOST: any = { x: 0, y: 0, r: 10, hp: 1, mhp: 1, dead: false, id: -99, type: 0, ghost: true, vx: 0, vy: 0, hold: 0, sil: 0, fl: 0 };
function aimTg(_range: number): any { const t = tgtPt(); let best: any = null, bd = 260 * 260; for (const e of E) { if (e.dead) continue; const d = (e.x - t.x) ** 2 + (e.y - t.y) ** 2; if (d < bd) { bd = d; best = e; } } if (best) return best; GHOST.x = t.x; GHOST.y = t.y; return GHOST; }
function nearAim(rng: number, skip: (e: any) => boolean): any { const t = tgtPt(); let best: any = null, bd = 1e12; for (const e of E) { if (e.dead || skip(e) || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > rng * rng) continue; const d = (e.x - t.x) ** 2 + (e.y - t.y) ** 2; if (d < bd) { bd = d; best = e; } } return best; }
export const WD = [
  { id: 'bolt', n: 'Magic Bolt', c: 0x35e8ff, d: 'Auto-fires piercing energy bolts at the nearest enemy.' },
  { id: 'orbit', n: 'Orbit Blades', c: 0xffd23a, d: 'Crescent blades spin around you and shred what touches them.' },
  { id: 'shock', n: 'Shockwave', c: 0x57a6ff, d: 'Pulses a distortion ring that blasts enemies away.' },
  { id: 'chain', n: 'Chain Lightning', c: 0xc98bff, d: 'Lightning arcs between enemies.' },
  { id: 'axe', n: 'Boomerang Axe', c: 0xff8a2a, d: 'Throws a spinning axe that returns to you.' },
  { id: 'mine', n: 'Glyph Mines', c: 0x6bff9a, d: 'Drops rune mines that detonate in pixel storms.' },
  { id: 'pillar', n: 'Light Pillar', c: 0xe9e1ff, d: 'Calls spiral-wrapped pillars of light with lightning.' },
  { id: 'spear', n: 'Spectral Spears', c: 0xfff0d8, d: 'Volley of piercing spears trailing orange sparks.' },
  { id: 'serp', n: 'Storm Serpent', c: 0xd7c8ff, d: 'A serpentine lightning beam lashes out.' },
  { id: 'dome', n: 'Aegis Dome', c: 0x9fe0ff, d: 'Lightning-veined dome: cuts damage taken & zaps enemies.' },
  { id: 'sig', n: 'Signal Drop', c: 0xd13bff, d: 'Glitch pulse that damages and silences enemies.' },
  { id: 'meteor', n: 'Meteor Storm', c: 0xff9a3a, d: 'Flaming meteors crash down on enemies, exploding on impact.' },
  { id: 'frost', n: 'Frost Aura', c: 0x6fd8ff, d: 'A freezing field around you chills and damages everything inside.' },
  { id: 'seek', n: 'Seeker Orbs', c: 0xff5fe0, d: 'Homing plasma orbs hunt down enemies and burst on contact.' },
  { id: 'well', n: 'Gravity Well', c: 0xa05bff, d: 'Drops a singularity that drags enemies in, crushes them, then implodes.' },
  { id: 'drain', n: 'Frequency Drain', c: 0xff3d8b, d: 'Locks a beam on enemies and steals their life.' },
];
export const W: Record<string, any> = {};
const fxx = () => ctx.fx;
const cool = (w: any, base: number, per: number, min: number) => Math.max(min, base - per * (w.lv - 1)) * cdMul();
const WHITE = [2, 2, 2];
const shakeAdd = (v: number) => { V.shake = Math.min(1.2, V.shake + v); };

/* ---------- Magic Bolt ---------- */
const BO: any[] = [];
function fBolt(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const L = w.lv; const tg = aimTg(560); if (!tg) return; w.t = cool(w, .85, .045, .2);
  const n = 1 + Math.floor((L - 1) / 2), base = Math.atan2(tg.y - P.y, tg.x - P.x);
  for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .17; BO.push({ x: P.x, y: P.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, d: 10 + 4 * L, p: Math.floor(L / 4), life: 1.2, hit: [], tr: [] }); }
}
function tBolt(dt: number) {
  const fx = fxx();
  for (let i = BO.length - 1; i >= 0; i--) {
    const b = BO[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.tr.push(b.x, 14, b.y); if (b.tr.length > 33) b.tr.splice(0, 3);
    for (const e of E) { if (e.dead || b.hit.includes(e.id)) continue; const dx = e.x - b.x, dy = e.y - b.y, rr = e.r + 9; if (dx * dx + dy * dy < rr * rr) { hurt(e, b.d, b.x - b.vx, b.y - b.vy, 40); b.hit.push(e.id); fx.burst(b.x, 14, b.y, 6, 200, .3, 8, [.5, 1.6, 2], 2, .5); snd.hit(); if (b.p-- <= 0) { b.life = 0; break; } } }
    fx.rib(b.tr, 3, 16, [.1, .8, 1.6], 1, 2, 0); fx.p(b.x, 14, b.y, 0, 0, 0, .1, 34, [.5, 1.5, 2.2], 0, 0);
    if (Math.random() < .5) fx.p(b.x, 14, b.y, rnd(-30, 30), rnd(0, 30), rnd(-30, 30), .35, 8, [.4, 1.4, 2], 2);
    if (b.life <= 0) { BO[i] = BO[BO.length - 1]; BO.pop(); }
  }
}

/* ---------- Orbit Blades ---------- */
function tOrbit(dt: number) {
  const w = W.orbit; if (!w) return; const fx = fxx(); const L = w.lv; const n = Math.min(8, 2 + Math.floor(L / 2)), R = 80 + 3 * L, d = 7 + 3 * L;
  w.a = (w.a || 0) + dt * (3.4 + L * .08);
  fx.gnd(P.x, P.y, R * 1.15, [1, .75, .15], .22, 1, .6, 0, 0, 1.5);
  for (let i = 0; i < n; i++) {
    const a = w.a + (i / n) * TAU, bx = P.x + Math.cos(a) * R, by = P.y + Math.sin(a) * R;
    const arc: number[] = [], tr: number[] = [];
    for (let k = 0; k <= 10; k++) { const aa = a - .3 + (k / 10) * .6, rr = R + Math.sin(k / 10 * Math.PI) * 14; arc.push(P.x + Math.cos(aa) * rr, 16, P.y + Math.sin(aa) * rr); }
    for (let k = 0; k <= 14; k++) { const aa = a - .9 + (k / 14) * .9; tr.push(P.x + Math.cos(aa) * R, 15, P.y + Math.sin(aa) * R); }
    fx.rib(tr, 2, 22, [1.2, .7, .1], .8, 2, 0); fx.rib(arc, 16, 16, [1.6, 1.1, .3], 1, 5, 1);
    if (Math.random() < .3) fx.p(bx, 16, by, rnd(-40, 40), rnd(0, 40), rnd(-40, 40), .35, 7, [2, 1.4, .3], 2);
    for (const e of E) { if (e.dead || e.oc > 0) continue; const dx = e.x - bx, dy = e.y - by, rr = e.r + 20; if (dx * dx + dy * dy < rr * rr) { hurt(e, d, P.x, P.y, 70); e.oc = .28; fx.burst(bx, 16, by, 5, 160, .3, 7, [2, 1.4, .3], 2); snd.hit(); } }
  }
}

/* ---------- Shockwave ---------- */
const SW: any[] = []; let swId = 1;
function fShock(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; if (!aimTg(300)) { w.t = .2; return; } const L = w.lv; w.t = cool(w, 3.2, .15, 1.3);
  SW.push({ x: P.x, y: P.y, r: 10, max: 140 + 14 * L, d: 14 + 5 * L, id: swId++ }); addShock(P.x, P.y, 10, 520, 1.1, .55); snd.boom(); shakeAdd(.25); vibe(15);
  fxx().burst(P.x, 6, P.y, 24, 260, .6, 12, [.5, .8, 2.2], 0, .1);
}
function tShock(dt: number) {
  const fx = fxx();
  for (let i = SW.length - 1; i >= 0; i--) {
    const s = SW[i]; s.r += 520 * dt; const t = s.r / s.max;
    fx.gnd(s.x, s.y, s.r * 1.12, [.45, .75, 2], 1 - t * .5, 1, t, 0, 0, 1.3); fx.gnd(s.x, s.y, s.r * .8, [.3, .5, 1.5], (1 - t) * .5, 1, t * 1.2, 0, 0, 1.2);
    for (const e of E) { if (e.dead || e.sw === s.id) continue; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.r + e.r) * (s.r + e.r)) { e.sw = s.id; hurt(e, s.d, s.x, s.y, 220); snd.hit(); } }
    for (let k = 0; k < 2; k++) { const a = Math.random() * TAU; fx.p(s.x + Math.cos(a) * s.r, 8, s.y + Math.sin(a) * s.r, Math.cos(a) * 60, rnd(10, 70), Math.sin(a) * 60, .5, 9, [.5, .9, 2.2], 0); }
    if (s.r >= s.max) { SW[i] = SW[SW.length - 1]; SW.pop(); }
  }
}

/* ---------- Chain Lightning ---------- */
const CH: any[] = [];
function fChain(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const first = aimTg(430); if (!first) return; const L = w.lv; w.t = cool(w, 1.5, .07, .6);
  const pts = [[P.x, P.y]]; const hit = new Set<Enemy>(); let cur: Enemy | null = first; const jumps = 3 + Math.floor(L / 2);
  for (let j = 0; j < jumps && cur; j++) { hit.add(cur); pts.push([cur.x, cur.y]); hurt(cur, 18 + 6 * L, pts[pts.length - 2][0], pts[pts.length - 2][1], 30); const c: Enemy = cur; cur = nearest(c.x, c.y, 210 + 5 * L, (e) => hit.has(e)); }
  CH.push({ pts, t: .3 }); snd.zap(); vibe(8);
}
function tChain(dt: number) {
  const fx = fxx();
  for (let i = CH.length - 1; i >= 0; i--) { const c = CH[i]; c.t -= dt; const a = Math.min(1, c.t * 5);
    for (let k = 0; k < c.pts.length - 1; k++) { const p = c.pts[k], q = c.pts[k + 1]; fx.bolt(p[0], 18, p[1], q[0], 18, q[1], 7, [.7, .35, 2], a, 18, 12); fx.bolt(p[0], 18, p[1], q[0], 18, q[1], 3.5, [1.4, 1.4, 2.2], a, 12, 10, false); }
    for (let k = 1; k < c.pts.length; k++) { const p = c.pts[k]; fx.p(p[0], 18, p[1], rnd(-80, 80), rnd(0, 80), rnd(-80, 80), .3, 12, [1, .6, 2], 2); if (c.t > .25) fx.gnd(p[0], p[1], 34, [.7, .4, 2], a, 1, 1 - c.t * 3, 0, 0, 1.3); }
    if (c.t <= 0) { CH[i] = CH[CH.length - 1]; CH.pop(); } }
}

/* ---------- Boomerang Axe ---------- */
const AX: any[] = [];
function fAxe(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const tg = aimTg(520); if (!tg) return; const L = w.lv; w.t = cool(w, 2.4, .1, 1.1);
  const n = 1 + Math.floor(L / 4), base = Math.atan2(tg.y - P.y, tg.x - P.x);
  for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .5; AX.push({ x: P.x, y: P.y, a, dist: 0, max: 260 + 10 * L, back: false, d: 16 + 6 * L, rot: 0, tr: [] }); } snd.whoosh();
}
function tAxe(dt: number) {
  const fx = fxx();
  for (let i = AX.length - 1; i >= 0; i--) {
    const a = AX[i]; a.rot += dt * 16;
    if (!a.back) { const s = 560 * dt; a.x += Math.cos(a.a) * s; a.y += Math.sin(a.a) * s; a.dist += s; if (a.dist >= a.max) a.back = true; }
    else { const dx = P.x - a.x, dy = P.y - a.y, l = Math.hypot(dx, dy) || 1; a.x += dx / l * 680 * dt; a.y += dy / l * 680 * dt; if (l < 24) { AX[i] = AX[AX.length - 1]; AX.pop(); continue; } }
    a.tr.push(a.x, 14, a.y); if (a.tr.length > 36) a.tr.splice(0, 3);
    fx.rib(a.tr, 2, 18, [1.6, .6, .1], .7, 2, 0);
    for (let k = 0; k < 3; k++) { const ang = a.rot + k * TAU / 3; const blade: number[] = []; for (let j = 0; j <= 6; j++) { const rr = 6 + j * 5, aa = ang + j * .1; blade.push(a.x + Math.cos(aa) * rr, 16, a.y + Math.sin(aa) * rr); } fx.rib(blade, 12, 4, [2, 1, .3], 1, 5, 0); }
    fx.p(a.x, 16, a.y, 0, 0, 0, .08, 36, [1.8, .8, .2], 0, 0);
    if (Math.random() < .6) fx.p(a.x, 16, a.y, rnd(-50, 50), rnd(0, 40), rnd(-50, 50), .4, 8, [2, .9, .2], 2);
    for (const e of E) { if (e.dead || e.ac > 0) continue; const dx = e.x - a.x, dy = e.y - a.y, rr = e.r + 24; if (dx * dx + dy * dy < rr * rr) { hurt(e, a.d, a.x, a.y, 60); e.ac = .25; fx.burst(a.x, 16, a.y, 5, 200, .3, 8, [2, 1, .3], 2); snd.hit(); } }
  }
}

/* ---------- Glyph Mines ---------- */
const MI: any[] = []; const MC = [.3, 2, .6];
function fMine(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const L = w.lv; if (MI.length >= 3 + Math.floor(L / 2)) { w.t = .3; return; } w.t = cool(w, 2.2, .1, .8);
  const a = Math.random() * TAU, r = rnd(20, 120), tp = tgtPt(); MI.push({ x: tp.x + Math.cos(a) * r, y: tp.y + Math.sin(a) * r, arm: .6, life: 9, rot: Math.random() * 6 });
}
function tMine(dt: number) {
  const fx = fxx(); const w = W.mine; const L = w ? w.lv : 1;
  for (let i = MI.length - 1; i >= 0; i--) {
    const m = MI[i]; m.arm -= dt; m.life -= dt; m.rot += dt * (m.arm > 0 ? 6 : 1.4);
    fx.gnd(m.x, m.y, 30, MC, m.arm > 0 ? .5 : .8 + .2 * Math.sin(m.life * 9), 2, 0, i, m.rot, 1.4);
    let boom = m.life <= 0; if (m.arm <= 0) for (const e of E) { if (e.dead) continue; const dx = e.x - m.x, dy = e.y - m.y, rr = e.r + 34; if (dx * dx + dy * dy < rr * rr) { boom = true; break; } }
    if (boom) {
      const R = 90 + 4 * L; for (const e of E) { if (e.dead) continue; const dx = e.x - m.x, dy = e.y - m.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) hurt(e, 40 + 14 * L, m.x, m.y, 150); }
      fx.gnd(m.x, m.y, R * 1.2, MC, 1, 1, 0, 0, 0, 1.3); fx.gnd(m.x, m.y, R, [.2, 1, .4], .9, 6, 0, i, 0, 1.2); fx.gnd(m.x, m.y, R * .9, [0, 0, 0], 1, 3, 0, i + 3, 0, .9);
      fx.burst(m.x, 12, m.y, 40, 340, .8, 11, [.5, 2.4, .8], 1, 1.2); fx.burst(m.x, 12, m.y, 14, 300, .5, 16, [1.5, 2.2, 1.5], 0, .8);
      addShock(m.x, m.y, 10, 460, 1, .5); snd.boom(); shakeAdd(.3); vibe(20); MI[i] = MI[MI.length - 1]; MI.pop();
    }
  }
}

/* ---------- Light Pillar ---------- */
const PT: any[] = [], PS: any[] = []; const LAV = [1.4, 1.2, 2.2];
export function strikePillar(x: number, y: number, rad: number, dmg: number, col = LAV, big = false, follow = false) {
  const pillar = { x, y, rad, d: dmg, t: 0, col, big, follow, hit: false };
  PS.push(pillar);
  return pillar;
}
function fPillar(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const L = w.lv; const cand = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 460 * 460); if (!cand.length) return; w.t = cool(w, 2.6, .12, 1);
  const n = Math.min(6, 1 + Math.floor(L / 2)); for (let i = 0; i < n; i++) { const e = cand[(Math.random() * cand.length) | 0]; PT.push({ x: e.x + rnd(-20, 20), y: e.y + rnd(-20, 20), t: .55 + i * .08, rad: 52 + 3 * L, d: 40 + 12 * L }); }
}
function tPillar(dt: number) {
  const fx = fxx();
  for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.t -= dt; const k = 1 - Math.max(0, p.t) / .6;
    fx.gnd(p.x, p.y, p.rad * 1.15, [.8, .7, 1.2], .8, 4, k, i, k * 3, 1.3);
    if (p.t <= 0) { strikePillar(p.x, p.y, p.rad, p.d); PT[i] = PT[PT.length - 1]; PT.pop(); } }
  for (let i = PS.length - 1; i >= 0; i--) {
    const s = PS[i]; if (s.follow) { s.x = P.x; s.y = P.y; } s.t += dt; const dur = s.big ? .8 : .55; const k = s.t / dur;
    if (!s.hit && s.t > .05) { s.hit = true; for (const e of E) { if (e.dead) continue; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.rad + e.r) * (s.rad + e.r)) hurt(e, s.d, s.x, s.y, 120); }
      fx.gnd(s.x, s.y, s.rad * 1.9, [.7, .6, 1.4], 1, 1, 0, 0, 0, 1.3); fx.gnd(s.x, s.y, s.rad * 1.6, [0, 0, 0], 1, 3, 0, s.x, 0, .8);
      fx.burst(s.x, 10, s.y, s.big ? 50 : 26, 300, .9, 12, [1.8, 1.5, 2.4], 2, 1.6); fx.burst(s.x, 10, s.y, 20, 200, .8, 9, [2.2, 1.2, .5], 2, 1.2);
      addShock(s.x, s.y, 8, 400, .8, .45); shakeAdd(s.big ? .35 : .22); snd.boom(); vibe(12); }
    const env = k < .12 ? k / .12 : 1 - Math.pow((k - .12) / .88, 1.4); const rad = s.rad * (.45 + .55 * Math.min(1, k * 6)) * (1 - k * .35);
    const bf = s.big ? .55 : 1; fx.pil(s.x, s.y, Math.min(rad, 75), 800, s.col, Math.max(0, env) * bf, k, i * 3.7 + s.x * .01);
    fx.pil(s.x, s.y, Math.min(rad, 75) * .3, 800, [1.2, 1.1, 1.4], Math.max(0, env) * .4 * bf, k, i + 11);
    fx.gnd(s.x, s.y, s.rad * 2.2, s.col, env * .3 * bf, 0, 0, 0, 0, 1.2);
    for (let j = 0; j < 2; j++) { const h = rnd(40, 700), a = Math.random() * TAU, o = rad * rnd(.2, 1.4); fx.bolt(s.x + Math.cos(a) * o * .3, h, s.y + Math.sin(a) * o * .3, s.x + Math.cos(a) * o * 1.6, h - rnd(60, 180), s.y + Math.sin(a) * o * 1.6, 5, [1.2, 1.1, 2.4], env, 18, 8, false); }
    if (Math.random() < .8) fx.p(s.x + rnd(-rad, rad), rnd(5, 40), s.y + rnd(-rad, rad), rnd(-20, 20), rnd(120, 320), rnd(-20, 20), .8, 8, [2, 1.6, 2.4], 2);
    if (s.t >= dur) { PS[i] = PS[PS.length - 1]; PS.pop(); } }
}

/* ---------- Spectral Spears ---------- */
const SP: any[] = [];
function fSpear(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const tg = aimTg(600); if (!tg) return; const L = w.lv; w.t = cool(w, 2, .08, .9);
  const n = Math.min(12, 3 + Math.floor(L / 2)), base = Math.atan2(tg.y - P.y, tg.x - P.x);
  for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (.5 / Math.max(1, n - 1)) * 2 + rnd(-.03, .03); SP.push({ x: P.x, y: P.y, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, a, d: 14 + 5 * L, p: 3 + Math.floor(L / 3), life: 1.15, hit: [], delay: i * .03, tr: [] }); } snd.whoosh();
}
function tSpear(dt: number) {
  const fx = fxx();
  for (let i = SP.length - 1; i >= 0; i--) {
    const s = SP[i]; if (s.delay > 0) { s.delay -= dt; s.x = P.x; s.y = P.y; continue; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; const ca = Math.cos(s.a), sa = Math.sin(s.a);
    s.tr.push(s.x, 16, s.y); if (s.tr.length > 24) s.tr.splice(0, 3);
    fx.rib(s.tr, 1, 8, [1, .8, .5], .55, 2, 0);
    fx.rib([s.x - ca * 56, 16, s.y - sa * 56, s.x, 16, s.y, s.x + ca * 22, 16, s.y + sa * 22], 10, 10, [1.5, 1.4, 1.8], 1, 5, 1.2);
    fx.p(s.x + ca * 20, 16, s.y + sa * 20, 0, 0, 0, .07, 30, [2, 1.9, 2.4], 0, 0);
    for (let k = 0; k < 2; k++) fx.p(s.x - ca * rnd(0, 50), 16 + rnd(-4, 4), s.y - sa * rnd(0, 50), rnd(-60, 60) - s.vx * .05, rnd(10, 80), rnd(-60, 60) - s.vy * .05, .5, 8, [2.4, 1.1, .25], 2, 2.5);
    for (const e of E) { if (e.dead || s.hit.includes(e.id)) continue; const dx = e.x - s.x, dy = e.y - s.y, rr = e.r + 10; if (dx * dx + dy * dy < rr * rr) { hurt(e, s.d, s.x - s.vx, s.y - s.vy, 60); s.hit.push(e.id); fx.burst(s.x, 16, s.y, 7, 220, .4, 8, [2.4, 1.1, .3], 2, .6); snd.hit(); if (s.p-- <= 0) { s.life = 0; break; } } }
    if (s.life <= 0) { SP[i] = SP[SP.length - 1]; SP.pop(); }
  }
}

/* ---------- Storm Serpent ---------- */
const SE: any[] = [];
function fSerp(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const tg = aimTg(480); if (!tg) return; const L = w.lv; w.t = cool(w, 3, .12, 1.4);
  SE.push({ a: Math.atan2(tg.y - P.y, tg.x - P.x), t: 0, dur: .6, len: 300 + 14 * L, d: 9 + 3.5 * L, tick: 0, ph: Math.random() * 6 }); snd.zap(); vibe(10);
}
function tSerp(dt: number) {
  const fx = fxx();
  for (let i = SE.length - 1; i >= 0; i--) {
    const s = SE[i]; s.t += dt; s.tick -= dt; const k = s.t / s.dur; const env = Math.min(1, s.t * 10) * (1 - Math.max(0, (k - .7) / .3));
    const grow = Math.min(1, s.t / .18); const ca = Math.cos(s.a), sa = Math.sin(s.a), nx = -sa, ny = ca; const path: number[] = [], strands: number[][] = [[], [], []]; const N = 28; const pts2: number[][] = [];
    for (let j = 0; j <= N; j++) { const u = j / N * grow; const off = Math.sin(u * 9 - s.t * 22 + s.ph) * 38 * Math.min(1, u * 3); const x = P.x + ca * u * s.len + nx * off, y = P.y + sa * u * s.len + ny * off; pts2.push([x, y]); path.push(x, 18, y);
      for (let q = 0; q < 3; q++) { const o2 = Math.sin(u * 14 - s.t * 30 + q * 2.1) * 9 * u; strands[q].push(x + nx * o2, 18 + q * 3, y + ny * o2); } }
    fx.rib(path, 26, 26, [.6, .45, 2], .35 * env, 0, 1); fx.rib(path, 11, 11, [1.2, 1, 2.4], env, 1, 1); for (let q = 0; q < 3; q++) fx.rib(strands[q], 4, 4, [2, 2, 2.6], env * .9, 1, 1);
    const head = pts2[N]; fx.p(head[0], 18, head[1], 0, 0, 0, .08, 60, [1.4, 1.2, 2.4], 0, 0);
    if (Math.random() < .7) fx.bolt(head[0], 18, head[1], head[0] + ca * 60 + rnd(-40, 40), 18, head[1] + sa * 60 + rnd(-40, 40), 5, [1.4, 1.2, 2.4], env, 14, 8, false);
    if (s.tick <= 0) { s.tick = .1; for (const e of E) { if (e.dead) continue; for (let j = 0; j <= N; j += 2) { const p = pts2[j]; const dx = e.x - p[0], dy = e.y - p[1], rr = e.r + 24; if (dx * dx + dy * dy < rr * rr) { hurt(e, s.d, P.x, P.y, 30); fx.burst(e.x, 18, e.y, 4, 160, .3, 8, [1.4, 1.2, 2.4], 2, .5); break; } } } }
    if (s.t >= s.dur) { SE[i] = SE[SE.length - 1]; SE.pop(); }
  }
}

/* ---------- Aegis Dome ---------- */
function fDome(w: any, dt: number) {
  const L = w.lv; if (w.on === undefined) { w.on = 0; w.t = 1; }
  if (w.on > 0) { w.on -= dt; if (w.on <= 0) w.t = cool(w, 9, .3, 5); } else { w.t -= dt; if (w.t <= 0) { w.on = 4 + .3 * L; w.z = 0; snd.boom(); } }
}
function tDome(dt: number) {
  const w = W.dome; if (!w) return; const fx = fxx(); const L = w.lv; const on = w.on > 0;
  w.z = Math.max(0, Math.min(1, (w.z || 0) + (on && w.on > .35 ? dt * 3.5 : -dt * 3.5)));
  G.dome = w.z > .6 ? 1 : 0; if (w.z <= 0) return; const R = (92 + 3 * L) * (1 - Math.pow(1 - w.z, 3));
  fx.orb(P.x, 8, P.y, R, [.4, .85, 2.2], .6 * w.z, 0, 0, 3); fx.gnd(P.x, P.y, R * 1.05, [.4, .9, 2.2], .5 * w.z, 1, .5, 0, 0, 1.3);
  w.zt = (w.zt || 0) - dt;
  if (dt > 0 && w.zt <= 0 && w.z > .6) { w.zt = .35; let c = 0; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d < R + 70 + e.r && c < 1 + Math.floor(L / 2)) { c++; hurt(e, 12 + 5 * L, P.x, P.y, 110); const a = Math.atan2(dy, dx); fx.bolt(P.x + Math.cos(a) * R * .95, 24, P.y + Math.sin(a) * R * .95, e.x, e.r, e.y, 6, [.6, 1.4, 2.4], 1, 16, 10); fx.burst(e.x, e.r, e.y, 6, 180, .35, 8, [.7, 1.6, 2.4], 2, .5); snd.zap(); } } }
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) { e.kx += dx / d * 220 * dt * 6; e.ky += dy / d * 220 * dt * 6; } }
}

/* ---------- Signal Drop ---------- */
const SG: any[] = [];
function fSig(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; let best: Enemy | null = null, bs = 0; const L = w.lv;
  for (let k = 0; k < 8; k++) { const e = E[(Math.random() * E.length) | 0]; if (!e || e.dead || (e.x - tgtPt().x) ** 2 + (e.y - tgtPt().y) ** 2 > 320 * 320) continue; let s = 0; for (const o of E) if (!o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 120 * 120) s++; if (s > bs) { bs = s; best = e; } }
  if (!best) { const tp = tgtPt(); best = { x: tp.x, y: tp.y } as any; } w.t = cool(w, 3.2, .14, 1.4);
  SG.push({ x: best.x, y: best.y, t: 0, chg: .75, rad: 95 + 5 * L, d: 16 + 6 * L, sil: 2.5 + .15 * L, fired: false, rot: 0 }); snd.tick();
}
const MAG = [2.2, .3, 2.6];
function tSig(dt: number) {
  const fx = fxx();
  for (let i = SG.length - 1; i >= 0; i--) {
    const s = SG[i]; s.t += dt; s.rot += dt * 2;
    if (s.t < s.chg) { const k = s.t / s.chg; fx.gnd(s.x, s.y, s.rad * (.4 + .6 * k), MAG, .4 + .6 * k, 2, k, i, s.rot, 1.4); fx.gnd(s.x, s.y, s.rad, MAG, .4 * k, 6, k, i + 2, 0, 1.3); }
    else {
      if (!s.fired) { s.fired = true; V.gl = Math.max(V.gl, .55); V.ab = .006;
        for (const e of E) { if (e.dead) continue; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.rad + e.r) ** 2) { hurt(e, s.d, s.x, s.y, 50); e.sil = Math.max(e.sil, s.sil); } }
        fx.burst(s.x, 10, s.y, 34, 280, .8, 10, [2.2, .4, 2.6], 1, .8); addShock(s.x, s.y, 8, 380, .9, .5); snd.zap(); snd.boom(); vibe(14); shakeAdd(.15); }
      const k = (s.t - s.chg) / .6; if (k >= 1) { SG[i] = SG[SG.length - 1]; SG.pop(); continue; }
      fx.gnd(s.x, s.y, s.rad * (.6 + .5 * k), MAG, 1 - k, 1, k, 0, 0, 1.3); fx.gnd(s.x, s.y, s.rad, MAG, (1 - k) * .8, 2, k, i, s.rot, 1.4);
      for (let q = 0; q < 3; q++) { const a = Math.random() * TAU, r0 = s.rad * rnd(.3, 1); fx.rib([s.x + Math.cos(a) * r0, 12 + q * 4, s.y + Math.sin(a) * r0, s.x + Math.cos(a) * (r0 + rnd(30, 90)), 12 + q * 4, s.y + Math.sin(a) * (r0 + rnd(30, 90))], 10, 10, [2, .4, 2.4], 1 - k, 3, 0); }
    }
  }
}

/* ---------- Frequency Drain ---------- */
function tDrain(dt: number) {
  const w = W.drain; if (!w) return; const fx = fxx(); const L = w.lv; const n = 1 + Math.floor(L / 4); const rng = 210 + 8 * L;
  w.tick = (w.tick || 0) - dt; const taken = new Set<Enemy>(); let tickNow = false; if (w.tick <= 0 && dt > 0) { w.tick = .12; tickNow = true; }
  for (let b = 0; b < n; b++) {
    const e = nearAim(rng, (x) => taken.has(x)); if (!e) break; taken.add(e);
    const pts: number[] = [], N = 20; const dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; const T = performance.now() * .001;
    for (let j = 0; j <= N; j++) { const u = j / N; const o = Math.sin(u * 14 - T * 24 + b) * 9 * Math.sin(u * Math.PI); pts.push(P.x + dx * u + nx * o, 18 + Math.sin(u * Math.PI) * 8, P.y + dy * u + ny * o); }
    fx.rib(pts, 16, 16, [2, .2, .8], .4, 0, 0); fx.rib(pts, 6, 6, [2.4, .6, 1.4], 1, 0, 0);
    fx.gnd(e.x, e.y, e.r * 2.3, [2, .3, 1], .9, 4, 0, b, T * 1.5, 1.4);
    if (Math.random() < .8) { const u = Math.random(); fx.p(e.x - dx * u, 18, e.y - dy * u, -dx * .9 + rnd(-20, 20), rnd(0, 30), -dy * .9 + rnd(-20, 20), .5, 9, [2.4, .5, 1.2], 0, 0); }
    if (tickNow) { const d = 3 + 1.4 * L; hurt(e, d, P.x, P.y, 5); P.hp = Math.min(P.mhp, P.hp + d * P.pow * .35); }
  }
}

/* ---------- Meteor Storm ---------- */
const MT: any[] = [];
function fMeteor(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const L = w.lv; if (!aimTg(600)) { w.t = .2; return; } w.t = cool(w, 2.6, .12, .9);
  const n = 1 + Math.floor(L / 3);
  for (let i = 0; i < n; i++) { const e = tgtPt();
    MT.push({ x: e.x + rnd(-50, 50), y: e.y + rnd(-50, 50), t: -i * .15, R: 74 + 4 * L, d: 34 + 11 * L }); }
}
function tMeteor(dt: number) {
  const fx = fxx();
  for (let i = MT.length - 1; i >= 0; i--) {
    const m = MT[i]; m.t += dt; const u = Math.max(0, m.t) / .75; if (m.t < 0) continue;
    fx.gnd(m.x, m.y, m.R * (.6 + .4 * u), [2.2, .6, .1], .5 + .4 * u, 1, u, 3, 0, 1.2);
    const h = (1 - u) * 520; fx.orb(m.x + (1 - u) * 90, 18 + h, m.y, 15 + 8 * u, [2.4, 1, .25], 1, 0, 0, 5);
    fx.p(m.x + (1 - u) * 90, 18 + h, m.y, rnd(-20, 20), rnd(40, 90), rnd(-20, 20), .4, 14, [2.2, .8, .2], 2, 1);
    if (u >= 1) {
      for (const e of E) { if (e.dead) continue; const dx = e.x - m.x, dy = e.y - m.y; if (dx * dx + dy * dy < (m.R + e.r) * (m.R + e.r)) hurt(e, m.d, m.x, m.y, 160); }
      fx.burst(m.x, 10, m.y, 40, 340, .8, 16, [2.4, 1, .25], 0, .8); fx.burst(m.x, 10, m.y, 16, 220, .6, 10, [2.4, 2, 1], 1, .6);
      fx.gnd(m.x, m.y, m.R * 1.4, [2.4, .8, .2], 1, 1, .1, 0, 0, 1.3); addShock(m.x, m.y, 10, 420, .9, .5); snd.boom(); shakeAdd(.3);
      MT[i] = MT[MT.length - 1]; MT.pop();
    }
  }
}

/* ---------- Frost Aura ---------- */
function tFrost(dt: number) {
  const w = W.frost; if (!w) return; const fx = fxx(); const L = w.lv; const R = 105 + 6 * L; const T = performance.now() * .001;
  fx.gnd(P.x, P.y, R * 1.08, [.35, 1.2, 2.4], .45, 1, .5, 2, T * .6, 1.2); fx.gnd(P.x, P.y, R * .55, [.5, 1.4, 2.4], .22, 0, 0, 0, 0, 1.1);
  if (Math.random() < .6) { const a = Math.random() * TAU; fx.p(P.x + Math.cos(a) * R, 6, P.y + Math.sin(a) * R, rnd(-15, 15), rnd(15, 50), rnd(-15, 15), .7, 8, [.5, 1.6, 2.4], 2, 1); }
  w.tick = (w.tick || 0) - dt; if (dt <= 0 || w.tick > 0) return; w.tick = .3;
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) { e.sil = Math.max(e.sil, .6); hurt(e, 4 + 2 * L, P.x, P.y, 0); } }
}

/* ---------- Seeker Orbs ---------- */
const SK: any[] = [];
function fSeek(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; if (!aimTg(600)) { w.t = .2; return; } const L = w.lv; w.t = cool(w, 1.7, .08, .6);
  const n = 2 + Math.floor(L / 2);
  for (let i = 0; i < n; i++) { const a = rnd(TAU); SK.push({ x: P.x, y: P.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, d: 11 + 4 * L, life: 2.6, tr: [] }); }
}
function tSeek(dt: number) {
  const fx = fxx();
  for (let i = SK.length - 1; i >= 0; i--) {
    const s = SK[i]; s.life -= dt; const tg = aimTg(700);
    if (tg) { const dx = tg.x - s.x, dy = tg.y - s.y, d = Math.hypot(dx, dy) || 1; s.vx += dx / d * 1500 * dt; s.vy += dy / d * 1500 * dt; }
    const sp = Math.hypot(s.vx, s.vy), mx = 520; if (sp > mx) { s.vx *= mx / sp; s.vy *= mx / sp; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.tr.push(s.x, 14, s.y); if (s.tr.length > 30) s.tr.splice(0, 3);
    fx.rib(s.tr, 2, 14, [1.8, .3, 1.4], 1, 2, 0); fx.p(s.x, 14, s.y, 0, 0, 0, .1, 26, [2.2, .6, 1.8], 0, 0);
    let hit = false;
    for (const e of E) { if (e.dead) continue; const dx = e.x - s.x, dy = e.y - s.y, rr = e.r + 9; if (dx * dx + dy * dy < rr * rr) { hit = true; break; } }
    if (hit) { for (const e of E) { if (e.dead) continue; const dx = e.x - s.x, dy = e.y - s.y, rr = e.r + 42; if (dx * dx + dy * dy < rr * rr) hurt(e, s.d, s.x - s.vx, s.y - s.vy, 50); }
      fx.burst(s.x, 14, s.y, 12, 220, .4, 9, [2.2, .6, 1.8], 2, .5); snd.hit(); }
    if (hit || s.life <= 0) { SK[i] = SK[SK.length - 1]; SK.pop(); }
  }
}

/* ---------- Gravity Well ---------- */
const GW: any[] = [];
function fWell(w: any, dt: number) {
  w.t -= dt; if (w.t > 0) return; const L = w.lv; const tg = aimTg(480); if (!tg) { w.t = .3; return; } w.t = cool(w, 8, .35, 4);
  GW.push({ x: tg.x, y: tg.y, life: 3 + .25 * L, max: 3 + .25 * L, R: 150 + 7 * L, d: 5 + 2.4 * L, end: 30 + 10 * L, tk: 0 }); snd.boom();
}
function tWell(dt: number) {
  const fx = fxx();
  for (let i = GW.length - 1; i >= 0; i--) {
    const g = GW[i]; g.life -= dt; const T = performance.now() * .001; const f = Math.min(1, (g.max - g.life) * 4, g.life * 4 + .01);
    fx.orb(g.x, 20, g.y, 22 * f, [.1, 0, .25], 1, 0, 0, 7); fx.gnd(g.x, g.y, g.R * f, [1.2, .3, 2.2], .55, 1, .5, 1, -T * 2, 1.2); fx.gnd(g.x, g.y, g.R * .45 * f, [1.8, .5, 2.4], .5, 4, 0, 2, T * 3, 1.3);
    if (Math.random() < .7) { const a = Math.random() * TAU, r = g.R * rnd(.5, 1); fx.p(g.x + Math.cos(a) * r, 10, g.y + Math.sin(a) * r, -Math.cos(a) * r * 1.4, 0, -Math.sin(a) * r * 1.4, .7, 8, [1.6, .5, 2.4], 2, 0); }
    g.tk -= dt; const tick = dt > 0 && g.tk <= 0; if (tick) g.tk = .3;
    for (const e of E) { if (e.dead) continue; const dx = g.x - e.x, dy = g.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d < g.R + e.r) { const s = (e.type === 4 ? 40 : 190) * dt; e.x += dx / d * s; e.y += dy / d * s; if (tick && d < g.R * .55) hurt(e, g.d, g.x, g.y, 0); } }
    if (g.life <= 0) {
      for (const e of E) { if (e.dead) continue; const dx = e.x - g.x, dy = e.y - g.y; if (dx * dx + dy * dy < (g.R * .7 + e.r) ** 2) hurt(e, g.end, g.x, g.y, 200); }
      fx.burst(g.x, 14, g.y, 36, 320, .7, 14, [1.6, .5, 2.4], 0, .6); fx.gnd(g.x, g.y, g.R * 1.1, [1.6, .5, 2.4], 1, 1, .1, 0, 0, 1.3); addShock(g.x, g.y, 10, 460, 1, .5); shakeAdd(.3);
      GW[i] = GW[GW.length - 1]; GW.pop();
    }
  }
}

/* ---------- registry ---------- */
const FIRE: Record<string, (w: any, dt: number) => void> = { bolt: fBolt, shock: fShock, chain: fChain, axe: fAxe, mine: fMine, pillar: fPillar, spear: fSpear, serp: fSerp, dome: fDome, sig: fSig, meteor: fMeteor, seek: fSeek, well: fWell };
export function updateWeapons(dt: number) {
  tickFuse(dt);
  ctx.fx.tint = G.tint || null;
  const play = G.state === 'play' && dt > 0;
  const hidden: Record<string, any> = {};
  for (const id in W) { const w = W[id]; if (play && w.act > 0) w.act -= dt; if (!(w.act > 0)) { hidden[id] = w; delete W[id]; } }
  for (const id in W) { const f = FIRE[id]; if (f && dt > 0) f(W[id], dt); }
  tBolt(dt); tOrbit(dt); tShock(dt); tChain(dt); tAxe(dt); tMine(dt); tPillar(dt); tSpear(dt); tSerp(dt); tDome(dt); tSig(dt); tDrain(dt); tMeteor(dt); tFrost(dt); tSeek(dt); tWell(dt);
  for (const id in hidden) W[id] = hidden[id];
  ctx.fx.tint = null;
}
export function resetWeapons() { resetFuse(); for (const k in W) delete W[k]; BO.length = AX.length = MI.length = PT.length = PS.length = SP.length = SE.length = SG.length = CH.length = SW.length = 0; MT.length = SK.length = GW.length = 0; G.dome = 0; }

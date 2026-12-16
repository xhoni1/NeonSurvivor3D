// Hold-LMB abilities, one per main power, sharing a rechargeable "focus" pool: holding drains it, damage drops as it empties,
// it refills when you let go. Capacity and refill speed grow with level.
import { sigHoldGround, sigGash } from './sig';
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { fuseHold } from './fuse';
import { spawnGd, dropGd } from './gdfx';
import { sword, trail, blackHole, pop, gush, plasma, runeRing, portal, lens, slash, constellation, clockFace, soulWisp, glint, starRay } from './vfx';

export const H: any = { en: 1, delay: 0, on: 0, act: false, mult: 1, tk: 0, vol: [] as any[], vt: 0, sing: null as any };
export function resetHold() { H.gd = null; H.nb = []; H.pf = [0, 0, 0, 0, 0]; H.en = 1; H.delay = 0; H.on = 0; H.act = false; H.tk = 0; H.vt = 0; H.vol.length = 0; H.sing = null; }
const capSec = () => 3 + .25 * P.lv, regen = () => .25 + .02 * P.lv;

function state(dt: number) {
  const want = G.mdown && G.c1 > .25 && !G.auto && G.state === 'play';
  if (want) { H.en = Math.max(0, H.en - dt / capSec()); H.delay = .5; H.on += dt; } else { H.on = 0; H.delay -= dt; if (H.delay <= 0) H.en = Math.min(1, H.en + dt * regen()); }
  if (want && H.on <= dt + .001) { V.shake = Math.max(V.shake, .12); ctx.fx.gnd(P.x, P.y, 60, [2.4, 2.4, 2.4], .8, 1, .15, 0, 0, 1.4); }
  else if (want && H.act === false) { /* spin-up handled above */ }
  if (want) V.shake = Math.max(V.shake, .04 * H.mult);
  H.act = want; H.mult = .25 + .75 * H.en;
}
/** layered energy beam between two points */
function beamFx(x1: number, y1: number, x2: number, y2: number, pal: any, w: number, a: number, hgt = 22) {
  const fx = ctx.fx;
  fx.rib([x1, hgt, y1, x2, hgt, y2], w * 2.6, w * 2.6, pal.mid, .55 * a, 6, 0);
  fx.rib([x1, hgt, y1, x2, hgt, y2], w * 1.15, w * 1.15, pal.core, a, 6, 0);
  fx.rib([x1, hgt, y1, x2, hgt, y2], w * .38, w * .38, pal.hot, a, 0, 0);
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  for (let i = 0; i < 4; i++) { const u = Math.random(); fx.p(x1 + dx * u, hgt, y1 + dy * u, dx / l * 900 + rnd(-60, 60), rnd(-30, 60), dy / l * 900 + rnd(-60, 60), .3, 9, pal.hot, 2, .4, 0, a); }
  for (let i = 0; i < 2; i++) { const u = Math.random(); fx.p(x1 + dx * u, hgt, y1 + dy * u, rnd(-120, 120), rnd(40, 160), rnd(-120, 120), .5, 7, pal.core, 2, 2, 0, a); }
}
function wisp(pts: number[], pal: any, w: number, a: number) { const fx = ctx.fx; fx.rib(pts, w * 2.4, w * 2.4, pal.mid, .5 * a, 6, 0); fx.rib(pts, w, w, pal.core, a, 7, 0); fx.rib(pts, w * .3, w * .3, pal.hot, a, 0, 0); }

export function hold(kind: string, dt: number, pal: any, ang: number, base: number, aim: any) { try { holdIn(kind, dt, pal, ang, base, aim); holdGround(kind, ang, aim); } finally { ctx.fx.am = 1; } }
/** channels scar the floor where they work; a power is added to this list when its rework includes it */
const GROUNDED = ['claws', 'sword', 'shrine', 'dust'];
function holdGround(kind: string, ang: number, aim: any) {
  if (!H.act || G.state !== 'play' || !GROUNDED.includes(kind)) return; const c = Math.cos(ang), s = Math.sin(ang);
  const at = (x: number, y: number) => { const d = Math.hypot(x - P.x, y - P.y); return d > 620 ? { x: P.x + (x - P.x) / d * 620, y: P.y + (y - P.y) / d * 620 } : { x, y }; };
  let q: { x: number; y: number } | null = null, R = 80;
  if (kind === 'claws') { const e = nearest(P.x, P.y, 340); if (e) q = { x: e.x, y: e.y }; }
  else if (kind === 'void') q = H.sing ? { x: H.sing.x, y: H.sing.y } : null;
  else if (kind === 'space') q = { x: P.x + c * 300, y: P.y + s * 300 };
  else if (kind === 'reaper') { q = { x: P.x + c * 130, y: P.y + s * 130 }; R = 110; }
  else if (kind === 'paragon') q = { x: P.x + c * 150, y: P.y + s * 150 };
  else if (kind === 'dust') { let best = 580; for (const e of E) { if (e.dead) continue; const ex = e.x - P.x, ey = e.y - P.y, pr = ex * c + ey * s; if (pr > 0 && pr < best && Math.abs(-ex * s + ey * c) < e.r + 14) best = pr; } if (best < 580) q = { x: P.x + c * best, y: P.y + s * best }; R = 60; }
  else if (kind === 'sword' || kind === 'shrine' || kind === 'mia' || kind === 'aethora' || kind === 'nullstar') q = at(aim.x + rnd(-90, 90), aim.y + rnd(-90, 90));
  if (q) sigHoldGround(q.x, q.y, R);
}
function holdIn(kind: string, dt: number, pal: any, ang: number, base: number, aim: any) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; if (!play) return;
  state(dt); if (!H.act && H.gd) { dropGd(H.gd); H.gd = null; } const m = H.mult; fx.am = H.act ? Math.sqrt(m) : 1; /* every hold fades as the focus bar empties */ if (H.act) base *= fuseHold(dt, ang, aim, m); const T = performance.now() * .001, c = Math.cos(ang), s = Math.sin(ang);
  H.tk -= dt; const tick = H.tk <= 0;
  if (kind === 'claws' && H.act) { // blood siphon: tendrils drain the nearest enemies
    if (tick) H.tk = .15;
    const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 340 * 340).sort((a, b) => ((a.x - P.x) ** 2 + (a.y - P.y) ** 2) - ((b.x - P.x) ** 2 + (b.y - P.y) ** 2)).slice(0, 5);
    { const beat = Math.pow(Math.max(0, Math.sin(T * 7)), 6), tt = fx.tint; fx.tint = null; const RED = [2.3, .12, .18], DK = [.9, .02, .06];
      fx.gnd(P.x, P.y, 70 + 26 * beat, RED, (.35 + .4 * beat) * m, 1, .3, 0, 0, 1.2);                       // heartbeat ring
      for (let v = 0; v < 12; v++) { const an = v / 12 * TAU + T * .35, L0 = 90 + 60 * Math.sin(T * 2 + v * 1.9), pts2: number[] = []; for (let j = 0; j <= 8; j++) { const u = j / 8, o = Math.sin(u * 9 + v + T * 3) * 9 * u; pts2.push(P.x + Math.cos(an) * L0 * u - Math.sin(an) * o, 20, P.y + Math.sin(an) * L0 * u + Math.cos(an) * o); } fx.rib(pts2, 3.2, .8, v % 3 ? RED : DK, .7 * m, 0, 1); }  // blood veins
      fx.tint = tt; }
    let i = 0; for (const e of tg) { i++; const pts: number[] = []; const dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, nz = dx / l;
      for (let j = 0; j <= 14; j++) { const u = j / 14, o = Math.sin(u * Math.PI) * 20 * Math.sin(T * 7 + u * 9 + i * 2); pts.push(P.x + dx * u + nx * o, 22 + Math.sin(u * Math.PI) * 14, P.y + dy * u + nz * o); }
      wisp(pts, pal, 6 * (.6 + .4 * m), m); fx.rib(pts, 15 * (.6 + .4 * m), 3, pal.core, .9 * m, 8, 1);
      { const tt = fx.tint; fx.tint = null; for (let st = 0; st < 4; st++) { const q2: number[] = []; for (let j = 0; j < pts.length; j += 3) { const u = j / (pts.length - 3), ph = Math.sin(u * Math.PI) * 15 * Math.sin(T * (9 + st * 2) + u * (14 + st * 4) + st * 1.7); q2.push(pts[j] + nx * ph, pts[j + 1] + Math.sin(u * 20 + st) * 4, pts[j + 2] + nz * ph); } fx.rib(q2, 2.6, 1, st % 2 ? [2.4, .15, .2] : [1.2, .03, .08], .85 * m, st % 2 ? 0 : 8, 1); } fx.tint = tt; }  // braided red strands lens(e.x, e.y, e.r * 4.5, .35 * m);
      for (let q = 0; q < 2; q++) { const u2 = Math.random(); fx.p(e.x - dx * u2, 22 + rnd(0, 18), e.y - dy * u2, -dx / l * 220, 20, -dy / l * 220, .55, 11, pal.hot, 5 + Math.random() * .95, .3, 0, m); }
      const u = Math.random(); fx.p(e.x - dx * u, 22, e.y - dy * u, -dx / l * 160, 0, -dy / l * 160, .5, 9, pal.hot, 2, 0, 0, m);
      fx.gnd(e.x, e.y, e.r * 1.5, pal.mid, .7 * m, 4, 0, i, T * 2, 1.2);
      if (tick) { hurt(e, base * .45 * m, P.x, P.y, 0); e.bleed = Math.max(e.bleed || 0, 1.5); P.hp = Math.min(P.mhp, P.hp + (.5 + P.lv * .03) * m); fx.burst(e.x, e.r, e.y, 3, 140, .3, 7, pal.core, 2, .5); } }
    if (tg.length) fx.gnd(P.x, P.y, 46, pal.core, .5 * m, 1, .3, 0, 0, 1.2);
  } else if (kind === 'sword') { // rising sword volley
    if (H.act) { H.vt -= dt; if (H.vt <= 0) { H.vt = .11; const a = ang + Math.PI + rnd(-1, 1), r = rnd(55, 120); H.vol.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, a: 0, t: 0, form: .16, life: .6, d: base * .85 * m, z: .8 + .4 * m, hit: new Set<number>(), fired: false, br: Math.max(.12, (m - .25) / .75) * .85 + .15 * m }); snd.zap(); } }
    for (let i = H.vol.length - 1; i >= 0; i--) { const v = H.vol[i]; v.t += dt; fx.am = v.br; /* each sword keeps the brightness of the focus level it was made at */
      if (v.t < v.form) { const ta = Math.atan2(aim.y - v.y, aim.x - v.x); sword(v.x, v.y, ta, 110 * v.z * (v.t / v.form), pal, v.t / v.form, T); fx.p(v.x, 28, v.y, rnd(-20, 20), 40, rnd(-20, 20), .4, 8, pal.hot, 2, 1.5); continue; }
      if (!v.fired) { v.fired = true; v.a = Math.atan2(aim.y - v.y, aim.x - v.x); v.vx = Math.cos(v.a) * 1000; v.vy = Math.sin(v.a) * 1000; }
      v.x += v.vx * dt; v.y += v.vy * dt; v.life -= dt; const cc = Math.cos(v.a), ss = Math.sin(v.a);
      for (const e of E) { if (e.dead || v.hit.has(e.id)) continue; const dx = e.x - v.x, dy = e.y - v.y, rr = e.r + 16; if (dx * dx + dy * dy < rr * rr) { v.hit.add(e.id); hurt(e, v.d, v.x - v.vx, v.y - v.vy, 100); pop(e.x, e.y, 26, pal, .22); fx.burst(e.x, e.r, e.y, 5, 200, .3, 8, pal.hot, 2, .5); snd.hit(); } }
      trail([v.x - cc * 150, 22, v.y - ss * 150, v.x - cc * 70, 22, v.y - ss * 70, v.x, 22, v.y], 20 * v.z, pal, Math.min(1, v.life * 5)); sword(v.x, v.y, v.a, 118 * v.z, pal, Math.min(1, v.life * 5), T);
      if (v.life <= 0) H.vol.splice(i, 1); }
    fx.am = 1;
  } else if (kind === 'void') { // a singularity that follows your cursor
    if (H.act) { if (!H.sing) H.sing = { x: P.x, y: P.y, t: 0 }; const q = H.sing; q.t += dt; const k = Math.min(1, dt * 5); q.x += (aim.x - q.x) * k; q.y += (aim.y - q.y) * k;
      const R = 125 * (.7 + .3 * m) * Math.min(1, q.t / .3 + .2); blackHole(q.x, q.y, R, pal, T); fx.gnd(q.x, q.y, R * 1.6, pal.mid, .18 * m, 0, 0, 0, 0, .6);
      for (let k = 0; k < 4; k++) { const an = T * 2.2 + k * 1.57, rr = R * (1.15 + .12 * k); fx.p(q.x + Math.cos(an) * rr, 14 + k * 6, q.y + Math.sin(an) * rr, 0, 0, 0, .12, 16, pal.hot, 5.2 + k * .2, 0, 0, m); }
      if (Math.random() < .5) { const an = Math.random() * TAU; plasma(q.x + Math.cos(an) * R, 14, q.y + Math.sin(an) * R, q.x + Math.cos(an + .6) * R * 1.5, 22, q.y + Math.sin(an + .6) * R * 1.5, 6, pal, m, 18, 1); }
      if (tick) H.tk = .25;
      for (const e of E) { if (e.dead) continue; const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > R * 1.7 + e.r) continue; const f = (e.type === 4 ? 40 : 250) * dt * m; e.x += dx / d * f; e.y += dy / d * f; if (tick && d < R + e.r) hurt(e, base * .6 * m, q.x, q.y, 0); }
    } else if (H.sing) { const q = H.sing; H.sing = null; if (q.t > .5) { for (const e of E) { if (e.dead) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy < (170 + e.r) ** 2) hurt(e, base * 2.2 * m, q.x, q.y, 220); } addShock(q.x, q.y, 10, 520, .8, .4); gush(q.x, q.y, pal, 24, 320); fx.gnd(q.x, q.y, 190, pal.core, .9, 1, .2, 0, 0, 1.3); snd.boom(); } }
  } else if (kind === 'space' && H.act) { // Spatial Tear: a gash in space toward your cursor; it shreds what it crosses, drags enemies along it into a collapse point at the far end
    const Lt = Math.max(220, Math.min(560, Math.hypot(aim.x - P.x, aim.y - P.y) - 40)), W = 70 * (.7 + .3 * m), nx = -s, nz = c, ex = P.x + c * (40 + Lt), ey = P.y + s * (40 + Lt), NR = 105 * (.75 + .25 * m);
    if (tick) H.tk = .2;
    const arc = (k: number, j = 0) => { const pts: number[] = []; for (let i = 0; i <= 18; i++) { const u = i / 18, w = W * k * Math.pow(Math.sin(Math.PI * u), .8) + (Math.random() - .5) * j; pts.push(P.x + c * (40 + Lt * u) + nx * w, 20, P.y + s * (40 + Lt * u) + nz * w); } return pts; };
    if (fx.rv + 1500 < fx.RMAX) fx.rib(arc(0, 6), W * 1.5, W * 1.5, [0, 0, 0], .8 * m, 4, 1.3);   // the dark gash (only when the glow layers on top of it will also fit, never a bare black box)
    for (const k of [1, -1]) { fx.rib(arc(k, 10), 11, 3, pal.core, m, 8, 1); fx.rib(arc(k * .55, 8), 5, 2, pal.mid, .8 * m, 8, 1); }  // crackling plasma edges
    fx.rib(arc(0), 5, 5, pal.hot, .85 * m, 0, 1.2);
    { const tt = fx.tint; fx.tint = null; [[2.6, .25, .2], [.35, 2.2, .45], [.3, .55, 2.7]].forEach((col, i) => fx.rib(arc(1.07 + i * .02), 2, 2, col, .6 * m, 7, 0)); fx.tint = tt; } // chromatic fringe
    fx.gnd(P.x + c * 60, P.y + s * 60, 40, pal.core, .6 * m, 1, .3, 0, 0, 1.2);
    runeRing(ex, ey, NR, .9 * m, pal, T, 6, 3); portal(ex, ey, NR * .45, pal, m, T);      // collapse point with rune cards
    if (Math.random() < .22) { const u = .15 + Math.random() * .7, w = W * Math.sin(Math.PI * u) * (Math.random() < .5 ? 1 : -1); plasma(P.x + c * (40 + Lt * u) + nx * w, 20, P.y + s * (40 + Lt * u) + nz * w, P.x + c * (40 + Lt * u) + nx * w * 1.9, 30, P.y + s * (40 + Lt * u) + nz * w * 1.9, 4, pal, .6 * m, 22, 0); }
    { const u = Math.random(); fx.p(P.x + c * (40 + Lt * u), 20 + rnd(0, 40), P.y + s * (40 + Lt * u), c * 240, 10, s * 240, .9, 12 + rnd(0, 10), pal.hot, 5 + Math.random() * .95, .4, 0, m); }
    { const u = Math.random(), w = W * Math.sin(Math.PI * u) * rnd(-1, 1); fx.p(P.x + c * (40 + Lt * u) + nx * w, 24, P.y + s * (40 + Lt * u) + nz * w, 0, 25, 0, .7, 14 + rnd(0, 12), pal.hot, 4, 0, 0, m); }
    for (const e of E) { if (e.dead) continue; const ex2 = e.x - P.x, ey2 = e.y - P.y, al = ex2 * c + ey2 * s - 40, lat = ex2 * nx + ey2 * nz;
      const dn = Math.hypot(e.x - ex, e.y - ey);
      if (dn < NR + e.r) { const f = (e.type === 4 ? 50 : 240) * dt, d2 = dn || 1; e.x -= (e.x - ex) / d2 * f; e.y -= (e.y - ey) / d2 * f; if (tick) { hurt(e, base * .9 * m, ex, ey, 0); fx.burst(e.x, e.r, e.y, 2, 120, .3, 7, pal.core, 2, .5); } continue; }
      if (al < 0 || al > Lt) continue; const lim = W * Math.pow(Math.sin(Math.PI * al / Lt), .8) + e.r; if (Math.abs(lat) > lim) continue;
      const f = (e.type === 4 ? 40 : 190) * dt; e.x += c * f; e.y += s * f; e.x -= nx * lat * dt * 2; e.y -= nz * lat * dt * 2;
      if (tick) { hurt(e, base * .55 * m, P.x, P.y, 20); fx.burst(e.x, e.r, e.y, 2, 120, .3, 7, pal.core, 2, .5); } }
  } else if (kind === 'shrine' && H.act) { // Dismantle: a judgement circle at the cursor; each enemy inside is locked, then cut into an X
    if (tick) H.tk = .09; const Rr = 240 * (.75 + .25 * m), ring: number[] = [];
    for (let j = 0; j <= 32; j++) { const an = j / 32 * TAU; ring.push(aim.x + Math.cos(an) * Rr, 3, aim.y + Math.sin(an) * Rr); }
    fx.rib(ring, 12, 12, pal.mid, .3 * m, 0, 0); fx.rib(ring, 3, 3, [0, 0, 0], .9, 4, 0); fx.rib(ring, 1.6, 1.6, pal.core, .8 * m, 0, 0);
    for (let k = 0; k < 8; k++) { const an = k / 8 * TAU + T * .6, r0 = Rr - 14, r1 = Rr + 14; fx.rib([aim.x + Math.cos(an) * r0, 3, aim.y + Math.sin(an) * r0, aim.x + Math.cos(an) * r1, 3, aim.y + Math.sin(an) * r1], 3, 3, pal.core, .85, 0, 0); }
    fx.gnd(aim.x, aim.y, Rr, [0, 0, 0], .18 * m, 3, T * .1, 2, 0, .5);
    const tg: any[] = []; for (const e of E) { if (e.dead) continue; const dx = e.x - aim.x, dy = e.y - aim.y, d = dx * dx + dy * dy; if (d > Rr * Rr || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > 660 * 660) continue; e._d = d; tg.push(e); }
    tg.sort((a: any, b: any) => a._d - b._d); tg.length = Math.min(tg.length, 4);
    for (const e of tg) { const rr = e.r + 14 + 3 * Math.sin(T * 14); fx.gnd(e.x, e.y, rr, pal.core, .6, 1, .3, 0, T * 2, 1.2);      // lock-on ring
      if (tick) { const a0 = Math.random() * Math.PI, L = 150 + e.r * 2.6; slash(e.x, e.y, a0, L, .9); slash(e.x, e.y, a0 + 1.15, L * .8, .8); hurt(e, base * .4 * m, P.x, P.y, 10); fx.burst(e.x, e.r, e.y, 4, 190, .32, 7, pal.hot, 2, .5); } }
    if (!tg.length && tick && Math.random() < .6) { const q = Math.random() * TAU, rd = Math.random() * Rr * .8; slash(aim.x + Math.cos(q) * rd, aim.y + Math.sin(q) * rd, Math.random() * Math.PI, 130, .7); }
  } else if (kind === 'mia' && H.act) { // Telekinesis: five dark orbs circle the cursor, joined into a gold pentagram; whatever is inside is dragged in and ground down
    if (tick) H.tk = .12; const R0 = 92, op: number[] = [];
    fx.gnd(aim.x, aim.y, R0 * 1.9, pal.mid, .2 * m, 0, 0, 0, 0, .7); fx.gnd(aim.x, aim.y, R0 * .7, [0, 0, 0], .55 * m, 3, T * .1, 2, 0, .6); fx.gnd(aim.x, aim.y, R0 * 1.1, pal.core, .5 * m, 1, .3, 0, 0, 1.2);
    for (let k = 0; k < 5; k++) { const an = T * 2.7 + k / 5 * TAU, px = aim.x + Math.cos(an) * R0, pz = aim.y + Math.sin(an) * R0;
      fx.gnd(px, pz, 17, [0, 0, 0], .98, 3, 0, k, 0, 24); fx.gnd(px, pz, 27, pal.core, .65 * m, 1, .3, 0, 0, 1.3); fx.p(px + rnd(-6, 6), 24, pz + rnd(-6, 6), rnd(-20, 20), rnd(10, 50), rnd(-20, 20), .4, 6, pal.hot, 0, 1.4, 0, m); op.push(px, 24, pz); }
    constellation([op[0], op[1], op[2], op[6], op[7], op[8], op[12], op[13], op[14], op[3], op[4], op[5], op[9], op[10], op[11]], pal, m, T, true);   // pentagram order
    for (const e of E) { if (e.dead) continue; const dx = aim.x - e.x, dy = aim.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R0 * 2.6 + e.r) ** 2 || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > 700 * 700) continue; const d = Math.sqrt(d2) || 1;
      if (e.type < 4) { e.x += dx / d * 180 * m * dt; e.y += dy / d * 180 * m * dt; } fx.rib([aim.x, 22, aim.y, (aim.x + e.x) / 2, 28, (aim.y + e.y) / 2, e.x, 20, e.y], 1.6, 1.6, pal.hot, .55 * m, 0, 0);
      if (tick && d < R0 * 1.7 + e.r) { hurt(e, base * .34 * m, aim.x, aim.y, 0); fx.burst(e.x, e.r, e.y, 3, 170, .3, 7, pal.hot, 2, .5); } }
  } else if (kind === 'aethora' && H.act) { // Soul clock: a gold clock opens at the cursor; its minute hand sweeps and rips souls from everything it passes
    if (tick) H.tk = .12; const R0 = 150, hand = T * 2.4;
    clockFace(aim.x, aim.y, R0, pal, m, T, hand);
    const ha = hand - Math.PI / 2, hs: number[] = [aim.x, 9, aim.y, aim.x + Math.cos(ha) * R0 * .82, 9, aim.y + Math.sin(ha) * R0 * .82]; fx.rib(hs, 30, 4, pal.mid, .5 * m, 0, 0);
    for (let q = 0; q < 2; q++) { const u = Math.random(), an = ha - Math.random() * .5; fx.p(aim.x + Math.cos(an) * R0 * u, 12, aim.y + Math.sin(an) * R0 * u, 0, rnd(20, 70), 0, .5, 6, pal.hot, 0, 1.2, 0, m); }
    for (const e of E) { if (e.dead) continue; const dx = e.x - aim.x, dy = e.y - aim.y, d2 = dx * dx + dy * dy; if (d2 > (R0 + e.r) ** 2 || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > 700 * 700) continue;
      const da0 = Math.atan2(dy, dx) - ha, da = Math.atan2(Math.sin(da0), Math.cos(da0)); const swept = da < .05 && da > -.5;   // behind the minute hand
      if (tick) { hurt(e, base * (swept ? .7 : .3) * m, aim.x, aim.y, 0); if (swept && Math.random() < .5) soulWisp(e.x, e.y, .0015); fx.burst(e.x, e.r, e.y, 2, 150, .3, 7, pal.hot, 2, .5); } }
  } else if (kind === 'reaper' && H.act) { // Whirling Saw: a spinning serrated ring in front of you that sprays crystal shards and shreds what it touches
    if (tick) H.tk = .1; const rg = (G as any).rvGain, R0 = 125, cx = P.x + c * 130, cy = P.y + s * 130;
    // the ring is a small Devourer: a dark floor sigil with a void at its heart, light falls into it
    for (let d = 0; d < 3; d++) fx.gnd(cx, cy, R0 * 1.05, [0, 0, 0], .9 * m, 3, 0, 5 + d, 0, 6);
    { const vr = 16 + 8 * Math.sin(T * 6); for (let d = 0; d < 3; d++) fx.gnd(cx, cy, vr, [0, 0, 0], .99 * m, 3, T, 2 + d, 0, 34); fx.gnd(cx, cy, vr * 1.6, pal.hot, .2 * m, 1, .2, 0, T, 1.3); const ba = Math.random() * TAU, br = R0 * .9; fx.p(cx + Math.cos(ba) * br, 26, cy + Math.sin(ba) * br, -Math.cos(ba) * br * 2.2, 0, -Math.sin(ba) * br * 2.2, .4, 4, Math.random() < .3 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, .9 * m); }
    for (let r = 0; r < 3; r++) { const R = R0 * (1 - r * .27), teeth = 18 - r * 3, rot = T * (13 + r * 5) * (r % 2 ? -1 : 1), tooth = 24 - r * 5, z: number[] = [], stp = TAU / teeth, h = 26 + r * 4;
      for (let i = 0; i <= teeth; i++) { const b = rot + i * stp; z.push(cx + Math.cos(b) * R, h, cy + Math.sin(b) * R, cx + Math.cos(b + stp * .12) * (R + tooth), h, cy + Math.sin(b + stp * .12) * (R + tooth)); }
      const ring: number[] = []; for (let i = 0; i <= 36; i++) { const b = i / 36 * TAU; ring.push(cx + Math.cos(b) * R * .96, h, cy + Math.sin(b) * R * .96); }
      fx.rib(ring, 34, 34, [0, 0, 0], .2 * m, 4, 0); fx.rib(ring, 22, 22, [0, 0, 0], .45 * m, 4, 0); for (let d = 0; d < 3; d++) fx.rib(ring, 12, 12, [0, 0, 0], .98 * m, 4, 0); fx.rib(z, 14, 14, [0, 0, 0], .3 * m, 4, 0); for (let d = 0; d < 2; d++) fx.rib(z, 6.5, 6.5, [0, 0, 0], .98 * m, 4, 0); fx.rib(z, 6, 6, pal.hot, .1 * m, 0, 0); fx.rib(z, 1.4, 1.4, pal.hot, .75 * m, 0, 0); fx.rib(ring, 7, 7, [2.4, 2.6, 3], .1 * m, 0, 0); fx.rib(ring, 1.5, 1.5, [2.4, 2.6, 3], .65 * m, 0, 0);
      for (let t = 0; t < 2; t++) { const b = rot * 1.7 + t * 3.1 + r, rr = R + tooth; fx.p(cx + Math.cos(b) * rr, h, cy + Math.sin(b) * rr, Math.cos(b + 1.5) * 260, rnd(10, 90), Math.sin(b + 1.5) * 260, rnd(.25, .5), rnd(3, 6), [2.4, 2.4, 2.7], 1, 1, 0, m); } }
    lens(cx, cy, R0 * 1.8, .3 * m, true);
    { const ax = [P.x + c * 20, 28, P.y + s * 20, cx - c * R0 * .7, 28, cy - s * R0 * .7]; fx.rib(ax, 28, 28, [0, 0, 0], .25 * m, 4, 0); for (let d = 0; d < 2; d++) fx.rib(ax, 12, 12, [0, 0, 0], .98 * m, 4, 0); fx.rib(ax, 7, 7, pal.hot, .08 * m, 0, 0); fx.rib(ax, 1.8, 1.8, pal.hot, .6 * m, 0, 0); }
    // the library slashes ride the saw: one effect for the whole hold, glued to the ring centre, turning with it, white like the saw lines, and stopped the moment you let go
    if (!H.gd || (H.gd.fx && H.gd.fx.finished)) H.gd = spawnGd('thousand-slashes', cx, cy, { r: 190, speed: 1, color: '#d4d8e2', opts: { duration: 4, detail: 1 }, rot: 0, max: 1 });
    if (H.gd.fx) { H.gd.fx.group.position.set(cx, 0, cy); H.gd.fx.group.rotation.y = -T * 2.6; }
    for (let q = 0; q < 5; q++) { const a2 = Math.random() * TAU, v = rnd(160, 460); fx.p(cx + Math.cos(a2) * R0, 30, cy + Math.sin(a2) * R0, Math.cos(a2 + .9) * v, rnd(30, 200), Math.sin(a2 + .9) * v, rnd(.5, .9), rnd(3, 7), q % 3 === 0 ? [2.4, 2.4, 2.7] : pal.hot, 2, 1.2, 0, m); }
    for (const e of E) { if (e.dead) continue; const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy) || 1; if (d > R0 + 40 + e.r) continue; if (e.type < 4) { e.x += dx / d * 120 * m * dt; e.y += dy / d * 120 * m * dt; } e.sil = Math.max(e.sil, .4 * m);
      { const th = [e.x, 14, e.y, (e.x + cx) / 2 + dy * .12, 20, (e.y + cy) / 2 - dx * .12, cx, 14, cy]; fx.rib(th, 6, 3, [0, 0, 0], .5 * m, 4, 0); fx.rib(th, 1.1, .5, pal.hot, .45 * m, 0, 0); }   // each enemy is tied to the void and dragged in
      if (tick) { hurt(e, base * .5 * m, cx, cy, 60); if (rg) rg(1.2); sigGash(e.x - 36, e.y - 20, e.x + 36, e.y + 20, pal, 5); fx.burst(e.x, e.r, e.y, 4, 200, .35, 5, [2.4, 2.4, 2.7], 2, .5); } }
  } else if (kind === 'paragon' && H.act) { // Null Barrage: a blur of ink fists; every impact folds the space around it
    if (tick) H.tk = .09; const pm = (G as any).pgMark;
    // five black fists take turns punching along the cone: black arm, thin white speed lines, a knuckled black fist, and an ink burst with hairline cracks where each one lands
    const NB: any[] = H.nb || (H.nb = []), PF: number[] = H.pf || (H.pf = [0, 0, 0, 0, 0]);
    for (let k = 0; k < 5; k++) { const ph = (T * 5.2 + k * .2) % 1, ext = ph < .3 ? Math.pow(ph / .3, .5) : ph < .5 ? 1 : 1 - (ph - .5) / .5, reach = 40 + 230 * ext, cyc = Math.floor(T * 5.2 + k * .2);
      const aa = ang + (k - 2) * .2 + Math.sin(cyc * 12.9 + k * 4.1) * .08, ca2 = Math.cos(aa), sa2 = Math.sin(aa), hx = P.x + ca2 * reach, hy = P.y + sa2 * reach, nx = -sa2, ny = ca2;
      const arm = [P.x + ca2 * 14, 32, P.y + sa2 * 14, (P.x + hx) / 2, 38, (P.y + hy) / 2, hx, 34, hy];
      for (let d = 0; d < 2; d++) fx.rib(arm, 14, 26, [0, 0, 0], .98 * m, 4, 0); fx.rib(arm, 1.5, 1.5, pal.hot, .7 * m, 0, 0);
      if (ph < .3) for (let l = -1; l <= 1; l++) fx.rib([hx - ca2 * 90 + nx * l * 14, 34, hy - sa2 * 90 + ny * l * 14, hx + nx * l * 14, 34, hy + ny * l * 14], 1.2, .3, pal.hot, .7 * m, 0, 1);   // speed lines
      for (let d = 0; d < 2; d++) fx.gnd(hx + ca2 * 8, hy + sa2 * 8, 25, [0, 0, 0], .99, 3, 0, k + 1, 0, 34);
      for (let kn = -1; kn <= 1; kn++) { const kx = hx + ca2 * 26 + nx * kn * 13, ky = hy + sa2 * 26 + ny * kn * 13; fx.rib([hx + ca2 * 12 + nx * kn * 9, 34, hy + sa2 * 12 + ny * kn * 9, kx, 34, ky], 9, 3, [0, 0, 0], .98 * m, 4, 0); fx.rib([hx + ca2 * 14 + nx * kn * 9, 34, hy + sa2 * 14 + ny * kn * 9, kx, 34, ky], 1, .6, pal.hot, .8 * m, 0, 0); }
      if (PF[k] < .3 && ph >= .3) NB.push({ x: hx + ca2 * 30, y: hy + sa2 * 30, a: aa, t: 0, s: Math.random() * 9 }); PF[k] = ph; }
    for (let i = NB.length - 1; i >= 0; i--) { const n = NB[i]; n.t += dt; const u = n.t / .4; if (u >= 1) { NB.splice(i, 1); continue; } const al = (1 - u) * m;
      for (let d = 0; d < 2; d++) fx.gnd(n.x, n.y, 18 + 60 * u, [0, 0, 0], .95 * (1 - u), 3, u, n.s, 0, 1.3); fx.gnd(n.x, n.y, 22 + 70 * u, pal.mid, .3 * al, 1, .1, 0, 0, 1.4);
      for (let q = 0; q < 5; q++) { const an = n.a + (q - 2) * .55 + Math.sin(n.s + q * 3) * .2, L = (50 + 80 * Math.sin(q * 2.7 + n.s) ** 2 + 40) * Math.min(1, u * 5), cr = [n.x, 20, n.y, n.x + Math.cos(an) * L * .5 + Math.sin(an) * 8, 20, n.y + Math.sin(an) * L * .5 - Math.cos(an) * 8, n.x + Math.cos(an) * L, 20, n.y + Math.sin(an) * L]; fx.rib(cr, 5 * (1 - u), 1, [0, 0, 0], .97 * (1 - u), 4, 0); fx.rib(cr, 1.2, .4, pal.hot, .85 * al, 0, 0); }
      if (u < .15) { glint(n.x, 26, n.y, 34 * (1 - u * 5), m, pal); for (let q = 0; q < 3; q++) { const an = Math.random() * TAU, v = rnd(120, 360); fx.p(n.x, 24, n.y, Math.cos(an) * v, rnd(20, 120), Math.sin(an) * v, rnd(.3, .6), rnd(3, 6), Math.random() < .3 ? [2.4, 2.4, 2.7] : pal.hot, 1, 1, 0, m); } }
      if (u < .2) lens(n.x, n.y, 80, .35 * m, true); }
    if (tick) { const qa = ang + rnd(-.45, .45), qd = rnd(120, 280), qx = P.x + Math.cos(qa) * qd, qy = P.y + Math.sin(qa) * qd; slash(qx, qy, qa + rnd(-1.2, 1.2), rnd(110, 200), 1, pal); V.shake = Math.max(V.shake, .12); snd.hit(); }
    for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 310 + e.r) continue; const da = Math.atan2(dy, dx) - ang; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > .65 && d > e.r + 70) continue;
      if (tick) { hurt(e, base * .4 * m * (1 + .2 * ((e as any).nm || 0)), P.x, P.y, 60); if (pm && Math.random() < .4) pm(e, 1); fx.burst(e.x, e.r, e.y, 3, 170, .3, 7, pal.hot, 2, .5); } }
  } else if (kind === 'nullstar' && H.act) { // Starfall Barrage: tiny black stars and hairline streaks rain at the cursor, each landing with a glint
    if (tick) H.tk = .1; const cx = aim.x, cy = aim.y, RR = 150; const dd = Math.hypot(cx - P.x, cy - P.y); const lx = dd > 620 ? P.x + (cx - P.x) / dd * 620 : cx, ly = dd > 620 ? P.y + (cy - P.y) / dd * 620 : cy;
    fx.gnd(lx, ly, RR, [0,0,0], .52 * m, 3, 0, 3, 0, .5);
    // Five staggered comets. Each keeps its landing point for an entire descent.
    for (let j = 0; j < 5; j++) {
      const phase = H.on * 2 + j / 5, cycle = Math.floor(phase), u = phase - cycle;
      const angle = (cycle * 5 + j) * 2.39996, radius = RR * Math.sqrt(((cycle * 3 + j * 7) % 17 + .5) / 17);
      const x = lx + Math.cos(angle) * radius, y = ly + Math.sin(angle) * radius;
      const fall = Math.min(1, u / .78), d = 1 - fall * fall, fade = Math.min(1, u * 9, (1 - u) * 5) * m;
      const hx = x + d * 116, hy = y - d * 44, h = 14 + d * 230;
      starRay([hx, h, hy, hx + 32, h + 61, hy - 13, hx + 68, h + 132, hy - 26], 13, .5, fade);
      glint(hx, h, hy, 19, fade, pal);
      if (fall === 1) {
        starRay([x - 24, 12, y, x + 24, 12, y], 7, 1, fade);
        starRay([x, 12, y - 24, x, 12, y + 24], 7, 1, fade);
        fx.gnd(x, y, 14 + (u - .78) * 130, pal.hot, .42 * fade, 1, .18, 0, 0, 1);
      }
    }

    if (tick) { for (const e of E) { if (e.dead) continue; if (Math.hypot(e.x - lx, e.y - ly) < RR + e.r) { hurt(e, base * .45 * m, lx, ly, 40); glint(e.x, 26, e.y, 16, m, pal); } } const qa = Math.random() * TAU, qr = Math.random() * RR; slash(lx + Math.cos(qa) * qr, ly + Math.sin(qa) * qr, rnd(0, TAU), 70, .8, pal); }
  } else if (kind === 'dust' && H.act) { // Jinton: thin, precise golden laser that erases whatever it crosses
    const L = 580, w = 8 * (.6 + .4 * m); if (tick) H.tk = .08;
    beamFx(P.x + c * 24, P.y + s * 24, P.x + c * L, P.y + s * L, pal, w, m);
    { const b = V.beam; b.x1 = P.x + c * 24; b.z1 = P.y + s * 24; b.x2 = P.x + c * L; b.z2 = P.y + s * L; b.s = .55 * m; } // heat-haze shimmer along the whole beam
    fx.p(P.x + c * 30, 22, P.y + s * 30, 0, 0, 0, .1, 48, pal.hot, 2, 0, 0, m); fx.p(P.x + c * L, 22, P.y + s * L, 0, 0, 0, .1, 40, pal.core, 2, 0, 0, .8 * m); fx.gnd(P.x + c * L, P.y + s * L, 34, pal.core, .6 * m, 1, .3, 0, 0, 1);
    for (let j = 0; j < 3; j++) { const u = Math.random() * L; fx.p(P.x + c * u + rnd(-8, 8), rnd(10, 40), P.y + s * u + rnd(-8, 8), rnd(-30, 30), rnd(40, 110), rnd(-30, 30), .7, 8, pal.hot, 2, 1, 0, m); }
    for (const dir of [-1, 1]) { const hx: number[] = []; for (let k = 0; k <= 22; k++) { const u = k / 22, d = 30 + u * (L - 30), a = T * 9 * dir + u * 26, r = 12 + 6 * Math.sin(u * 9 + T * 4); hx.push(P.x + c * d - s * Math.cos(a) * r, 22 + Math.sin(a) * r, P.y + s * d + c * Math.cos(a) * r); } fx.rib(hx, 4, 1, pal.core, .7 * m, 0, 0); }
    for (const e of E) { if (e.dead) continue; const ex = e.x - P.x, ey = e.y - P.y, pr = ex * c + ey * s; if (pr < 0 || pr > L + e.r) continue; if (Math.abs(-ex * s + ey * c) < e.r + w) { if (tick) { hurt(e, base * .26 * m, P.x, P.y, 15); fx.burst(e.x, e.r, e.y, 3, 160, .35, 7, pal.hot, 2, .5); } fx.p(e.x, e.r, e.y, rnd(-40, 40), rnd(50, 120), rnd(-40, 40), .5, 9, pal.hot, 2, 1, 0, m); } }
  }
}

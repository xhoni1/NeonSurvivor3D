// Charged RMB (hold RMB, release): every older power gets its OWN special attack instead of "the same RMB, bigger".
//   Claws of Anguish  -> Crimson Coronation   (rings of giant blood thorns erupt around you, healing you)
//   Esperanza         -> Dawn Rain            (a storm of spectral swords, then one colossal sword)
//   Void Sovereign    -> Abyssal Maw          (a pit opens, iron chains drag everything in, the abyss erupts)
//   Space Law         -> Dimensional Fold     (four reality cuts gape open, space folds shut on the middle)
//   Dust Release      -> Cube Storm           (a tornado of dust cubes grinds, then collapses inward)
//   Cursed Blood Shrine -> Dismantle Storm    (a hail of invisible cuts, then one giant cross-cut)
// A power's RMB cast calls bigRmb(power, damage); when the RMB was charged it starts the special and returns true.
import { E, P, G, V, ctx, rnd, TAU, hurt } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { sigShards, sigGash, sigPlane, sigImpact, drawSpiral } from './sig';
import { spawnGd } from './gdfx';
import { animStop, animZoom } from './anim';
import { PAL, ringBurst, gush, sigil, pop, lens, lensPulse, runeRing, slash, cube, blackHole } from './vfx';

const PW: any = { claws: PAL.blood, sword: PAL.dawn, abyss: PAL.abyss, space: PAL.space, dust: PAL.dust, shrine: PAL.shrine };
const DUR: any = { claws: 1.9, sword: 2.3, abyss: 2.6, space: 1.9, dust: 2.8, shrine: 1.8 };
const ST: any[] = [], NV: any[] = [];
/** a jagged tear in space centred on (x,y) along angle a, half-length L, `w` wide: dark core, bent bright edges, glow, and sparks off the edges */
function tear(x: number, y: number, a: number, L: number, w: number, pal: any, al: number, seed: number, T: number) {
  const fx = ctx.fx, c = Math.cos(a), s = Math.sin(a), nx = -s, nz = c, mid: number[] = [], e1: number[] = [], e2: number[] = [];
  for (let k = 0; k <= 16; k++) { const u = k / 16 * 2 - 1, env = Math.pow(1 - Math.abs(u), .6), j = (Math.sin(seed * 7 + k * 2.3) * .6 + Math.sin(k * 5.1 + seed) * .4) * 14 + Math.sin(T * 14 + k * 1.9) * 3, wv = w * env, bx = x + c * L * u + nx * j, bz = y + s * L * u + nz * j;
    mid.push(bx, 12, bz); e1.push(bx + nx * wv * .6, 12, bz + nz * wv * .6); e2.push(bx - nx * wv * .6, 12, bz - nz * wv * .6); }
  fx.rib(mid, w * 2.4, 1, pal.mid, .45 * al, 0, 1); fx.rib(mid, w * 1.15, 1, [0, 0, 0], .97 * al, 4, 1); fx.rib(e1, 3, .5, pal.hot, .95 * al, 0, 1); fx.rib(e2, 3, .5, pal.hot, .95 * al, 0, 1);
  if (al > .3 && Math.random() < .7) { const u = Math.random() * 2 - 1, k = ((u + 1) / 2 * 16) | 0, sd = Math.random() < .5 ? 1 : -1; fx.p(mid[k * 3], 12, mid[k * 3 + 2], nx * sd * rnd(40, 160), rnd(20, 120), nz * sd * rnd(40, 160), rnd(.4, .9), rnd(4, 9), pal.hot, 5.2 + Math.random() * .8, .6, -200, al); }
}
export function clearRmbx() { ST.length = 0; NV.length = 0; }
const hit = (e: any, d: number, ox: number, oy: number, kb: number) => { if (!e.dead) hurt(e, d, ox, oy, kb); };
function qpt(max = 520) { const a = G.tgt || G.aim || { x: P.x, y: P.y }; let tx = a.x, ty = a.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
const near = (x: number, y: number, R: number, f: (e: any) => void) => { for (const e of E) { if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (R + e.r) ** 2) f(e); } };
function blast(pw: string, x: number, y: number, R: number, d: number, big = true) {
  const pal = PW[pw]; near(x, y, R, e => hit(e, d, x, y, 260)); NV.push({ x, y, R, t: 0, dur: .55, s: Math.random() * 9, pw }); addShock(x, y, 10, R * 3, .9, .45); V.shake = Math.max(V.shake, big ? .7 : .3); gush(x, y, pal, big ? 40 : 16, big ? 420 : 260); lensPulse(x, y, R * 1.6, 1, .6, true); snd.boom();
}

/** called from a power's RMB cast. returns true when the RMB was charged and the special has started (skip the normal RMB). */
export function bigRmb(pw: string, dmg: number): boolean {
  if (!(G.spReq && G.cm2 > 1.15) || !PW[pw]) return false;
  const q = pw === 'claws' ? { x: P.x, y: P.y } : qpt(), m = Math.min(2.6, G.cm2), s: any = { pw, x: q.x, y: q.y, t: 0, d: dmg * (.7 + .5 * m), m, seed: Math.random() * 9, dur: DUR[pw], done: 0 };
  if (pw === 'claws') { s.th = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const an = k / 8 * TAU + r * .4, rr = 130 + r * 125; s.th.push({ x: P.x + Math.cos(an) * rr, y: P.y + Math.sin(an) * rr, t0: .12 + r * .3 + k * .03, h: 120 + r * 30, hit: false }); } }
  if (pw === 'sword') { s.sw = []; const R = 230 * Math.sqrt(m / 2); for (let k = 0; k < 34; k++) { const an = Math.random() * TAU, rr = Math.sqrt(Math.random()) * R; s.sw.push({ x: q.x + Math.cos(an) * rr, y: q.y + Math.sin(an) * rr, t0: .15 + Math.random() * 1.35, hit: false, tilt: rnd(-.25, .25) }); } }
  if (pw === 'dust') { s.cb = []; for (let k = 0; k < 40; k++) s.cb.push({ r: 50 + Math.random() * 180, a: Math.random() * TAU, sp: (Math.random() < .5 ? -1 : 1) * (1.6 + Math.random() * 2), h: 15 + Math.random() * 150, s: 10 + Math.random() * 16 }); s.tk = 0; }
  if (pw === 'abyss') { s.ch = []; for (let k = 0; k < 7; k++) s.ch.push({ a: k / 7 * TAU + Math.random() * .4 }); s.tk = 0; }
  if (pw === 'space') { s.a0 = Math.random() * 3.14; s.tk = 0; }
  if (pw === 'shrine') s.sl = 0;
  ST.push(s); snd.boom(); V.shake = Math.max(V.shake, .4); lensPulse(q.x, q.y, 300, .9, .8, true); return true;
}

/** called every frame from game.ts. cur = the current main power key, used to draw the charge-up while RMB is held. */
export function tickRmbx(dt: number, cur: string) {
  const fx = ctx.fx, play = G.state === 'play' && dt > 0, T = performance.now() * .001;
  // ---- charge-up visuals (RMB held): each power gathers its special differently ----
  if (cur && PW[cur] && G.rdown && G.c2 > .25 && !G.auto) { const pal = PW[cur], k = Math.min(1, G.c2 / 1.1), q = cur === 'claws' ? { x: P.x, y: P.y } : qpt();
    if (cur === 'claws') { fx.gnd(P.x, P.y, 50 + 150 * k, pal.mid, .45, 0, 0, 0, 0, .7); fx.gnd(P.x, P.y, 40 + 110 * k, [0, 0, 0], .6, 3, T * .1, 2, 0, .8); const beat = Math.pow(Math.max(0, Math.sin(T * (6 + 6 * k))), 6); fx.gnd(P.x, P.y, 60 + 90 * k + 20 * beat, pal.core, .45, 1, .3, 0, 0, 1.2);
      for (let v = 0; v < 8; v++) { const an = v / 8 * TAU + T * .3, L = 40 + 280 * k, pts: number[] = []; for (let j = 0; j <= 8; j++) { const u = j / 8, o = Math.sin(u * 9 + v + T * 3) * 10 * u; pts.push(P.x + Math.cos(an) * L * u - Math.sin(an) * o, 4, P.y + Math.sin(an) * L * u + Math.cos(an) * o); } fx.rib(pts, 9, 1, pal.core, .8, 0, 1); } }
    else if (cur === 'sword') { sigil(q.x, q.y, 120 + 120 * k, pal, .6, 5, T * .5); const n = 4 + Math.floor(8 * k); for (let i = 0; i < n; i++) { const an = T * 1.2 + i / n * TAU, sx = q.x + Math.cos(an) * 150, sz = q.y + Math.sin(an) * 150; fx.rib([sx, 150 + 20 * Math.sin(T * 3 + i), sz, sx, 80, sz], 9, 1, pal.core, .9, 5, 0); fx.p(sx, 82, sz, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, 1); } }
    else if (cur === 'abyss') { fx.gnd(q.x, q.y, 40 + 140 * k, [0, 0, 0], .9, 3, T * .2, 1, 0, 1.2); fx.gnd(q.x, q.y, 60 + 160 * k, pal.mid, .16, 0, 0, 0, 0, .7); runeRing(q.x, q.y, 70 + 150 * k, .6, pal, T, 12, 6); for (let i = 0; i < 4; i++) { const an = Math.random() * TAU, rr = 80 + 170 * k; fx.p(q.x + Math.cos(an) * rr, 14, q.y + Math.sin(an) * rr, -Math.cos(an) * 220, 20, -Math.sin(an) * 220, .5, 8, pal.hot, 2, 1.2, 0, 1); } }
    else if (cur === 'space') { const L = 60 + 160 * k, a0 = T * .8; for (let c = 0; c < 4; c++) { const a = a0 + c * 1.5708, bx = q.x + Math.cos(a) * L, by = q.y + Math.sin(a) * L; tear(bx, by, a + 1.5708, 30 + 50 * k, 3 + 8 * k, pal, .9, c * 3.1, T); tear(q.x, q.y, a * .5 + c * .785, 40 + 160 * k, 2 + 5 * k, pal, .5 + .4 * k, c + 7, T); }
      fx.gnd(q.x, q.y, L * 1.2, pal.mid, .25, 0, 0, 0, 0, .7); sigil(q.x, q.y, L, pal, .5, 3, a0); lens(q.x, q.y, L * 2, .25 * k); }
    else if (cur === 'dust') { drawSpiral(q.x, q.y, 40 + 90 * k, 40 + 140 * k, pal, .25 + .25 * k, T, 3); const n = 4 + Math.floor(12 * k); for (let i = 0; i < n; i++) { const an = T * 2.5 + i / n * TAU, rr = 40 + 150 * (1 - k * .5); cube(q.x + Math.cos(an) * rr, q.y + Math.sin(an) * rr, 10 + 6 * k, pal, .55, T + i); } fx.gnd(q.x, q.y, 80 + 100 * k, pal.mid, .16, 0, 0, 0, 0, .7); }
    else if (cur === 'shrine') { const R = 90 + 190 * k; fx.gnd(q.x, q.y, R, [0, 0, 0], .35, 3, T * .1, 3, 0, .7); sigil(q.x, q.y, R, pal, .6, 7, T * .4); if (Math.random() < .35 + .5 * k) { const an = Math.random() * TAU, rr = Math.random() * R * .8; slash(q.x + Math.cos(an) * rr, q.y + Math.sin(an) * rr, Math.random() * 3.14, 120 + Math.random() * 120, .7); } }
  }
  for (let i = ST.length - 1; i >= 0; i--) { const s = ST[i], pal = PW[s.pw]; if (play) s.t += dt; const u = s.t / s.dur, al = Math.min(1, s.t * 5, (s.dur - s.t) * 4 + .3);
    if (s.pw === 'claws') { // Crimson Coronation: three rings of giant blood thorns erupt outward from you, in sequence
      fx.gnd(s.x, s.y, 330, pal.mid, .25 * al, 0, 0, 0, 0, .6);
      for (const th of s.th) { const k = s.t - th.t0; if (k < 0) { fx.gnd(th.x, th.y, 40, pal.core, .5 * Math.min(1, (th.t0 - s.t) * 4 + .3), 1, s.t, 0, 0, 1.1); continue; } const g = Math.min(1, k / .16), ret = Math.max(0, 1 - Math.max(0, k - .55) / .35); if (ret <= 0) continue; const h = th.h * g * ret, pts: number[] = []; for (let j = 0; j <= 7; j++) { const w = j / 7; pts.push(th.x + Math.sin(w * 5 + th.t0) * 8 * w, 4 + h * w, th.y + Math.cos(w * 4) * 8 * w); }
        fx.rib(pts, 44, 2, pal.mid, .5 * ret, 0, 1); fx.rib(pts, 30, 1, [0, 0, 0], .98 * ret, 4, 1); fx.rib(pts, 7, 1, pal.core, .9 * ret, 0, 1); fx.p(th.x, h + 6, th.y, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, ret); fx.gnd(th.x, th.y, 44 * g, [0, 0, 0], .7 * ret, 3, 0, th.t0, 0, 1);
        if (play && !th.hit && k >= .06) { th.hit = true; near(th.x, th.y, 78, e => { hit(e, s.d * .55, th.x, th.y, 200); P.hp = Math.min(P.mhp, P.hp + P.mhp * .012); }); gush(th.x, th.y, pal, 8, 240); } } }
    else if (s.pw === 'sword') { // Dawn Rain: spectral swords fall one by one, then one colossal sword
      sigil(s.x, s.y, 250, pal, .45 * al, 5, T * .4); fx.gnd(s.x, s.y, 260, pal.mid, .2 * al, 0, 0, 0, 0, .6);
      for (const w of s.sw) { const k = s.t - w.t0; if (k < -.4) continue; if (k < 0) { fx.gnd(w.x, w.y, 28, pal.core, .7, 1, s.t, 0, 0, 1.1); continue; }
        const f = Math.min(1, k / .13), top = 700 * (1 - f), a = k < .13 ? 1 : Math.max(0, 1 - (k - .13) / .5), bl = [w.x - w.tilt * top, top + 100, w.y, w.x, 6 + (1 - f) * 20, w.y]; if (a > 0) { fx.rib(bl, 8, 1.6, pal.mid, .5 * a, 0, 0); fx.rib(bl, 7, 1.4, pal.core, a, 5, 0); fx.rib(bl, 2, .6, pal.hot, a, 0, 0); }
        if (play && !w.hit && k >= .13) { w.hit = true; near(w.x, w.y, 85, e => hit(e, s.d * .32, w.x, w.y, 150)); fx.burst(w.x, 14, w.y, 6, 200, .35, 7, pal.hot, 2, .5); ringBurst(w.x, w.y, 70, .3, pal); } }
      if (s.t > 1.55) { const k = Math.min(1, (s.t - 1.55) / .3), top = 1100 * (1 - k), bl = [s.x, top + 160, s.y, s.x, 8, s.y]; if (!s.done) { fx.rib(bl, 70, 6, pal.mid, .55, 0, 0); fx.rib(bl, 46, 4, pal.core, .95, 5, 0); fx.rib(bl, 14, 2, pal.hot, 1, 0, 0); fx.gnd(s.x, s.y, 120 + 120 * k, pal.hot, .6 * k, 1, s.t, 0, 0, 1.3); }
        if (play && !s.done && k >= 1) { s.done = 1; blast('sword', s.x, s.y, 260, s.d * 3.2); V.flash = Math.max(V.flash, .5); } } }
    else if (s.pw === 'abyss') { // Abyssal Maw: pit opens, iron chains drag everything in, the abyss erupts
      const g = Math.min(1, s.t / .45), R = 230 * g; { const a0 = fx.am; fx.am = a0 * .6; blackHole(s.x, s.y, R * .85, pal, T); fx.am = a0; } fx.gnd(s.x, s.y, R * 1.25, pal.mid, .14 * al, 0, 0, 0, 0, .7); fx.gnd(s.x, s.y, R * .8, [0, 0, 0], .96 * al, 3, T * .1, s.seed, 0, 1.2); runeRing(s.x, s.y, R * 1.05, .5 * al, pal, T, 12, 6); lens(s.x, s.y, R * 2.2, .4 * al * (.4 + u));
      for (const c of s.ch) { const an = c.a + T * .5, rr = 380 * (1 - .55 * u), pts: number[] = []; for (let j = 0; j <= 10; j++) { const w = j / 10; pts.push(s.x + Math.cos(an) * (rr * (1 - w) + 20 * w), 20 + Math.sin(w * 3.14) * 150 + (1 - w) * 40, s.y + Math.sin(an) * (rr * (1 - w) + 20 * w)); } fx.rib(pts, 16, 5, [0, 0, 0], .96 * al, 4, 0); fx.rib(pts, 3.5, 2, pal.core, .6 * al, 7, 0); for (let l = 1; l < 10; l += 2) { const w = l / 10; fx.p(s.x + Math.cos(an) * (rr * (1 - w) + 20 * w), 20 + Math.sin(w * 3.14) * 150 + (1 - w) * 40, s.y + Math.sin(an) * (rr * (1 - w) + 20 * w), 0, 0, 0, .1, 9, pal.hot, 1, 0, 0, .55 * al); } }
      if (play) { s.tk -= dt; const tick = s.tk <= 0; if (tick) s.tk = .25; for (const e of E) { if (e.dead) continue; const dx = s.x - e.x, dy = s.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R * 1.7 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; const pull = (e.type >= 4 ? 70 : 340) * (.4 + u); e.x += dx / d * pull * dt; e.y += dy / d * pull * dt; if (tick && d < R + e.r) hit(e, s.d * .22, s.x, s.y, 0); }
        if (!s.done && s.t >= 2.0) { s.done = 1; const bm = [s.x, 0, s.y, s.x, 1000, s.y]; s.erupt = .6; blast('abyss', s.x, s.y, 300, s.d * 3.6); V.flash = Math.max(V.flash, .4); } }
      if (s.erupt > 0) { s.erupt -= dt; const k = s.erupt / .6, bm = [s.x, 0, s.y, s.x, 1100, s.y]; fx.rib(bm, 120 * k, 120 * k, pal.mid, .3 * k, 0, 0); fx.rib(bm, 64 * k, 64 * k, [0, 0, 0], .95 * k, 4, 0); fx.rib(bm, 12 * k, 12 * k, pal.core, .6 * k, 0, 0); } }
    else if (s.pw === 'space') { // Dimensional Fold: four reality cuts gape open, then space folds shut on the middle
      const cutT = .55, L = 380, open = Math.min(1, Math.max(0, (s.t - cutT) / .5)), shut = Math.max(0, (s.t - 1.45) / .3), line = (a: number, w: number, c: number[], aa: number, kind = 0) => fx.rib([s.x - Math.cos(a) * L, 12, s.y - Math.sin(a) * L, s.x, 12, s.y, s.x + Math.cos(a) * L, 12, s.y + Math.sin(a) * L], w, w, c, aa, kind, 0);
      for (let c = 0; c < 4; c++) { const a = s.a0 + c * .7854; if (s.t < cutT) tear(s.x, s.y, a, L * (s.t / cutT), 3 + 5 * (s.t / cutT), pal, .8 * (s.t / cutT), c * 2.7, T); else tear(s.x, s.y, a, L, (10 + 46 * open) * (1 - shut), pal, 1 - shut, c * 2.7, T); }
      fx.gnd(s.x, s.y, 120 + 200 * open, pal.mid, .25, 0, 0, 0, 0, .7); if (s.t > cutT) lens(s.x, s.y, 260 + 100 * open, .45);
      if (play) { if (!s.done && s.t >= cutT) { s.done = 1; sigShards(s.x, s.y, 230, 24, pal, 1.5, false, 2.6); for (let c = 0; c < 4; c++) { const a = s.a0 + c * .7854; sigGash(s.x - Math.cos(a) * L * .9, s.y - Math.sin(a) * L * .9, s.x + Math.cos(a) * L * .9, s.y + Math.sin(a) * L * .9, pal, 16); } for (let c = 0; c < 4; c++) { const a = s.a0 + c * .7854, ca = Math.cos(a), sa = Math.sin(a); for (const e of E) { if (e.dead) continue; const ex = e.x - s.x, ey = e.y - s.y, al2 = ex * ca + ey * sa; if (Math.abs(al2) < L && Math.abs(-ex * sa + ey * ca) < e.r + 36) hit(e, s.d * .9, s.x, s.y, 60); } } addShock(s.x, s.y, 10, 700, .9, .4); V.shake = Math.max(V.shake, .5); snd.zap(); }
        if (s.t > cutT) for (const e of E) { if (e.dead || (e.x - s.x) ** 2 + (e.y - s.y) ** 2 > 420 * 420) continue; const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy) || 1, pull = (e.type >= 4 ? 80 : 330) * Math.min(1, (s.t - cutT) / .6); e.x += dx / d * pull * dt; e.y += dy / d * pull * dt; }
        if (s.t >= 1.45 && !s.pn) { s.pn = 1; for (let c = 0; c < 4; c++) { const a = c * 1.5708 + s.a0; sigPlane(s.x + Math.cos(a) * 190, s.y + Math.sin(a) * 190, a, 120, 130, pal, .7); } }
        if (s.done === 1 && s.t >= 1.75) { s.done = 2; blast('space', s.x, s.y, 300, s.d * 3.4); sigImpact(s.x, s.y, 300, pal, false); animStop(.1); animZoom(.08); } } }
    else if (s.pw === 'dust') { // Cube Storm: a tornado of dust cubes grinds the middle, then collapses inward
      const col = Math.max(0, (s.t - 2.35) / .4), R = 240; fx.gnd(s.x, s.y, R * 1.2, pal.mid, .14 * al, 0, 0, 0, 0, .7); fx.gnd(s.x, s.y, R * .5, [0, 0, 0], .5 * al, 3, T * .1, 4, 0, .7);
      for (let j = 0; j < s.cb.length; j++) { const c = s.cb[j], rr = c.r * (1 - col) * (1 + .2 * Math.sin(T * 2 + j)), an = c.a + T * c.sp, cx = s.x + Math.cos(an) * rr, cy = s.y + Math.sin(an) * rr, hh = c.h * (1 - col); const sz = c.s; fx.rib([cx - sz, hh, cy, cx + sz, hh, cy], sz * 1.4, sz * 1.4, pal.core, .5 * al, 0, 0); fx.p(cx, hh + 4, cy, 0, 0, 0, .1, sz * 1.6, pal.hot, 1, 0, 0, .45 * al); if (j % 8 === 0) cube(cx, cy, sz * 1.1, pal, .5 * al, T + j); }
      lens(s.x, s.y, 300, .3 * al); drawSpiral(s.x, s.y, 200 * (1 - col), 150 + 90 * (1 - col), pal, .3 * al, T, 3);
      if (!s.tn && s.t > .3) { s.tn = 1; spawnGd('lightning-fire-tornado', s.x, s.y, { r: 190, color: '#c9a24a', speed: 1, max: 2, life: 2.4 }); }
      if (play) { s.tk -= dt; const tick = s.tk <= 0; if (tick) s.tk = .2; for (const e of E) { if (e.dead) continue; const dx = s.x - e.x, dy = s.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4) { e.x += dx / d * 150 * dt; e.y += dy / d * 150 * dt; } if (tick) { hit(e, s.d * .2, s.x, s.y, 0); fx.burst(e.x, e.r, e.y, 3, 160, .3, 7, pal.hot, 2, .5); } }
        if (!s.done && s.t >= 2.75) { s.done = 1; blast('dust', s.x, s.y, R, s.d * 3.4); sigImpact(s.x, s.y, R, pal, true); animStop(.1); animZoom(.08); } } }
    else if (s.pw === 'shrine') { // Dismantle Storm: a hail of invisible cuts across the circle, ending in one giant cross-cut
      const R = 290; fx.gnd(s.x, s.y, R * 1.1, [0, 0, 0], .3 * al, 3, T * .1, 3, 0, .7); sigil(s.x, s.y, R, pal, .65 * al, 7, T * .4); runeRing(s.x, s.y, R * 1.05, .4 * al, pal, T, 14, 6);
      if (play && s.t < 1.4) { s.sl -= dt; while (s.sl <= 0) { s.sl += .06; const an = Math.random() * TAU, rr = Math.sqrt(Math.random()) * R * .9, cx = s.x + Math.cos(an) * rr, cy = s.y + Math.sin(an) * rr, a2 = Math.random() * 3.14; slash(cx, cy, a2, 220 + Math.random() * 160, 1); near(cx, cy, 120, e => { hit(e, s.d * .2, cx, cy, 10); if (Math.random() < .4) fx.burst(e.x, e.r, e.y, 3, 170, .3, 7, pal.hot, 2, .5); }); } }
      if (play && !s.done && s.t >= 1.5) { s.done = 1; slash(s.x, s.y, .785, 760, 1.5); slash(s.x, s.y, -.785, 760, 1.5); blast('shrine', s.x, s.y, 330, s.d * 3.6); V.flash = Math.max(V.flash, .35); } }
    if (s.t >= s.dur + .1) ST.splice(i, 1); }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur), pal = PW[n.pw]; ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
  void pop;
}

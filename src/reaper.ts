import { fuseCast as infuse } from './fuse';

// Void Reaper — a mana devourer whose weapons are serrated blades of devoured light: saw-toothed crescents, crystal shards, spinning discs.
// The DEVOURED meter (kills, drains, absorbed hits) boosts damage and is spent by Mana Disc, Final Saw and the ultimate.
// Silver on feathered black, with violet in the shadows. Dash and block start unlocked.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz, killHooks } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd, clearGd, dropGd } from './gdfx';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { sigGash, sigScar } from './sig';
import { PAL, ringBurst, gush, pop, lens, lensPulse, shellFx, ghost, slash, impact } from './vfx';

let AP: any = { x: 0, y: 0 }; let errT = 0;
const pal = PAL.reaper; const ACC = [1.85, 1.85, 2.05];
export const REAPER = { id: 'reaper', n: 'Void Reaper', c: 0x6a8cff,
  d: 'A devourer of mana whose weapons are serrated blades of light. TAP: Saw Arc, a toothed crescent sweep. HOLD: Whirling Saw, a spinning serrated ring that sprays shards. RMB: Ripsaw Line, blades erupt in a growing row; hold RMB for the Sawstorm. Every level unlocks the next technique.' };
export const RSTAGES = [ // index = slot-1
  { n: 'Saw Arc', s: 'Arc', d: '[1] LMB. A curved, saw-toothed blade sweeps in front of you, shedding crystal shards. Hold LMB for the Whirling Saw: a spinning serrated ring that sprays shards and shreds what it touches.' },
  { n: 'Ripsaw Line', s: 'Ripsaw', d: '[2] RMB. Serrated blades erupt along your aim in a row, each one bigger than the last. Hold RMB and release for the Sawstorm: a column of spinning blades that drags enemies in, then bursts.' },
  { n: 'Mana Disc', s: 'Disc', d: 'Throw a spinning serrated disc trailing saw-toothed beams. It pierces everything, then shatters into crystal. Spends most of the DEVOURED meter for more damage.' },
  { n: 'Saw Ward', s: 'Ward', d: 'Spinning serrated rings orbit you for 5s and soak damage; when they end they fly outward as a saw shockwave. Press E. Unlocked from the start.' },
  { n: 'Saw Rush', s: 'Rush', d: 'Dash along your aim through everything in the way, leaving curved saw afterimages. SHIFT too. Unlocked from the start.' },
  { n: 'Shard Blink', s: 'Blink', d: 'Blink through up to three enemies in a row; each one is cut crossways and bursts into crystal triangles.' },
  { n: 'Tooth Spiral', s: 'Spiral', d: 'Saw blades orbit you and spiral outward, shredding everything in a widening ring.' },
  { n: 'Crystal Field', s: 'Field', d: 'Crystal blades erupt from the floor in three rings around you; enemies are thrown out and cut while the field lasts.' },
  { n: 'Final Saw', s: 'Final', d: 'Spend the whole DEVOURED meter on a colossal ring saw that rolls across the arena, grinding a gash through everything.' },
];
const KCD = [0, .5, .6, 5, 8, 3, 9, 11, 11, 15];
const FREE = [4, 5];   // block and dash are unlocked from the start
export const RV: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: [0, .5, .6, 5, 8, 3, 9, 11, 11, 15], ult: 0, mana: 0, sh: 0, shT: 0, abs: 0 };
const SA: any[] = [], RL: any[] = [], SS: any[] = [], DK: any[] = [], HOP: any[] = [], TS: any[] = [], CF: any[] = [], FSW: any[] = [], AF: any[] = [], NV: any[] = [], UL: any[] = [];
const clearAll = () => { clearGd(); SA.length = RL.length = SS.length = DK.length = HOP.length = TS.length = CF.length = FSW.length = AF.length = NV.length = UL.length = 0; };

function soft() { RV.cd = RV.sp = RV.ult = RV.sh = RV.shT = RV.abs = 0; RV.mana = 0; for (let i = 0; i < 10; i++) RV.k[i] = 0; clearAll(); }
export function resetReaper() { RV.on = false; RV.st = 0; RV.mast = 0; soft(); }
export function keepReaper() { if (RV.on) soft(); }
export function takeReaper() { preloadGd(['thousand-slashes']); RV.on = true; RV.st = 2; soft(); while (FREE.includes(RV.st + 1)) RV.st++; G.blockSlot = 4; }
export function evolveReaper() { if (RV.st < RSTAGES.length) { RV.st++; while (FREE.includes(RV.st + 1)) RV.st++; } else RV.mast++; }

const cdm = () => cdMul() * Math.pow(.96, RV.mast);
const gain = (n: number) => { RV.mana = Math.min(100, RV.mana + n); };
const md = () => (22 + 3.7 * P.lv) * (1 + .15 * RV.mast) * (1 + RV.mana * .006);
export const reaperSlots = () => RSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? RV.cd : i === 1 ? RV.sp : RV.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .6 : RV.mx[i + 1] || 1, on: RV.st >= i + 1 || FREE.includes(i + 1) }));
const rdy = (n: number) => (RV.st >= n || FREE.includes(n)) && RV.k[n] <= 0;
const use = (n: number) => { infuse(n); castMotion(n, Math.atan2(AP.y - P.y, AP.x - P.x)); RV.mx[n] = KCD[n] * cdm(); RV.k[n] = RV.mx[n]; };
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
const dist2 = (a: any, b: any) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function hit(e: any, d: number, ox: number, oy: number, kb: number) { if (!e.dead) hurt(e, d, ox, oy, kb); }
function blast(x: number, y: number, R: number, d: number, big = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 260); }
  NV.push({ saw: 1, x, y, R, t: 0, dur: .55, s: 1 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .3); shards(x, y, big ? 26 : 12, big ? 420 : 280); snd.boom();
}
killHooks.push(() => { if (RV.on) gain(5); });   // every kill feeds the meter
(G as any).rvGain = (n: number) => { if (RV.on) gain(n); };   /* the Whirling Saw hold lives in holds.ts and feeds the meter through this */
/** Saw Ward soaks damage and returns it as a saw shockwave */
export function rAbsorb(dmg: number) {
  if (!RV.on || RV.shT <= 0 || RV.sh <= 0 || dmg <= 0) return dmg;
  const a = Math.min(RV.sh, dmg); RV.sh -= a; RV.abs += a; gain(a * .15); pop(P.x, P.y, 70, pal, .22); if (RV.sh <= 0) { RV.shT = 0; wardBurst(); } return dmg - a;
}
function wardBurst() { const d = md() * 2 + RV.abs * 1.6; RV.abs = 0; RV.sh = 0; blast(P.x, P.y, 260, d, true); lensPulse(P.x, P.y, 360, .9, .6, true); }

// ---------------- vocabulary: serrated light ----------------
/** triangular crystal shards flying out */
function shards(x: number, y: number, n: number, spd: number, al = 1, h = 20) {
  const fx = ctx.fx; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = spd * (.35 + Math.random() * .8); fx.p(x, h + rnd(0, 24), y, Math.cos(a) * v, rnd(40, 300), Math.sin(a) * v, rnd(.55, 1.1), rnd(9, 20), i % 5 === 0 ? ACC : (i % 2 ? pal.hot : pal.core), 5.2 + Math.random() * .8, 1.3, 0, al); }
}
/** points along an arc around (cx,cy) */
function arcPts(cx: number, cy: number, a0: number, a1: number, R: number, n: number, h0 = 26, h1 = 26) { const o: number[] = []; for (let j = 0; j <= n; j++) { const u = j / n, a = a0 + (a1 - a0) * u; o.push(cx + Math.cos(a) * R, h0 + (h1 - h0) * u, cy + Math.sin(a) * R); } return o; }
/** Feathered ink spine, silver edges and hooked teeth. */
function sawBlade(pts: number[], w: number, tooth: number, T: number, al: number, teeth = 12, side = 1) {
  const fx = ctx.fx, n = pts.length / 3 | 0; if (n < 2) return;
  fx.rib(pts, w * 1.9, w * 1.9, pal.mid, .12 * al, 0, 1); fx.rib(pts, w * 2.6, w * 2, [0, 0, 0], .22 * al, 4, 1); fx.rib(pts, w * 2, w * 1.5, [0, 0, 0], .4 * al, 4, 1); for (let d = 0; d < 3; d++) fx.rib(pts, w * 1.2, w * .9, [0, 0, 0], .98 * al, 4, 1);   // solid black body, feathered edge
  for (const sd of [-1, 1]) { const ed: number[] = []; for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), tx = pts[i1 * 3] - pts[i0 * 3], tz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2], l = Math.hypot(tx, tz) || 1; ed.push(pts[i * 3] - tz / l * w * .5 * sd, pts[i * 3 + 1], pts[i * 3 + 2] + tx / l * w * .5 * sd); } fx.rib(ed, w * .5, w * .3, pal.hot, .13 * al, 0, 1); fx.rib(ed, w * .22, w * .1, pal.hot, .35 * al, 0, 1); fx.rib(ed, w * .08, w * .04, pal.hot, .6 * al, 0, 1); }
  fx.rib(pts, w * .7, w * .35, [2.4, 2.6, 3], .12 * al, 0, 1); fx.rib(pts, w * .3, w * .15, [2.4, 2.6, 3], .3 * al, 0, 1); fx.rib(pts, w * .1, w * .05, [2.4, 2.6, 3], .75 * al, 0, 1);   // white centre line with a soft falloff
  const zig: number[] = [], acc: number[] = [];
  for (let k = 0; k <= teeth; k++) { const u = k / teeth, f = u * (n - 1), i0 = Math.min(n - 2, f | 0), fr = f - i0, ax = pts[i0 * 3] + (pts[i0 * 3 + 3] - pts[i0 * 3]) * fr, ay = pts[i0 * 3 + 1] + (pts[i0 * 3 + 4] - pts[i0 * 3 + 1]) * fr, az = pts[i0 * 3 + 2] + (pts[i0 * 3 + 5] - pts[i0 * 3 + 2]) * fr;
    const tx = pts[i0 * 3 + 3] - pts[i0 * 3], tz = pts[i0 * 3 + 5] - pts[i0 * 3 + 2], l = Math.hypot(tx, tz) || 1, nx = -tz / l * side, nz = tx / l * side, env = Math.pow(Math.sin(Math.PI * Math.min(.98, Math.max(.02, u))), .6), off = w * .62 * env;
    zig.push(ax + nx * off, ay, az + nz * off, ax + nx * (off + tooth * env) - tx / l * tooth * .5 * env, ay + tooth * .2 * env, az + nz * (off + tooth * env) - tz / l * tooth * .5 * env); if (k % 3 === 1) acc.push(ax + nx * (off + tooth * env), ay + tooth * .2 * env, az + nz * (off + tooth * env)); }
  fx.rib(zig, 9, 9, [0, 0, 0], .3 * al, 4, 0); for (let d = 0; d < 2; d++) fx.rib(zig, 4.6, 4.6, [0, 0, 0], .98 * al, 4, 0); fx.rib(zig, 4, 4, pal.hot, .12 * al, 0, 0); fx.rib(zig, 1.3, 1.3, pal.hot, .7 * al, 0, 0);   // black teeth with a hairline
  for (let i = 0; i < acc.length; i += 3) fx.p(acc[i], acc[i + 1], acc[i + 2], 0, 0, 0, .1, 7, [2.4, 2.4, 2.7], 4, 0, 0, .8 * al);   // white glint on every third tooth
  if (Math.random() < .5 * al) { const m = (n >> 1) * 3; fx.p(pts[m] + rnd(-8, 8), pts[m + 1] + 6, pts[m + 2] + rnd(-8, 8), rnd(-60, 60), rnd(30, 120), rnd(-60, 60), .6, rnd(8, 15), pal.hot, 5.2 + Math.random() * .8, 1.2, 0, al); }
}
/** a flat ring with saw teeth (sawtooth profile), spinning */
function sawRing(x: number, y: number, R: number, teeth: number, rot: number, tooth: number, al: number, h = 24, w = 3.4) {
  const fx = ctx.fx, z: number[] = [], step = TAU / teeth; for (let i = 0; i <= teeth; i++) { const b = rot + i * step; z.push(x + Math.cos(b) * R, h, y + Math.sin(b) * R, x + Math.cos(b + step * .12) * (R + tooth), h, y + Math.sin(b + step * .12) * (R + tooth)); }
  const ring: number[] = []; for (let i = 0; i <= 36; i++) { const b = i / 36 * TAU; ring.push(x + Math.cos(b) * R * .96, h, y + Math.sin(b) * R * .96); } fx.rib(ring, w * 6, w * 6, pal.mid, .1 * al, 0, 0);
  fx.rib(ring, w * 6, w * 6, [0, 0, 0], .2 * al, 4, 0); fx.rib(ring, w * 4.2, w * 4.2, [0, 0, 0], .45 * al, 4, 0); for (let d = 0; d < 3; d++) fx.rib(ring, w * 2.6, w * 2.6, [0, 0, 0], .98 * al, 4, 0); fx.rib(z, w * 3, w * 3, [0, 0, 0], .3 * al, 4, 0); for (let d = 0; d < 2; d++) fx.rib(z, w * 1.5, w * 1.5, [0, 0, 0], .98 * al, 4, 0);
  fx.rib(z, w * 1.4, w * 1.4, pal.hot, .12 * al, 0, 0); fx.rib(z, w * .35, w * .35, pal.hot, .75 * al, 0, 0); fx.rib(ring, w * 1.6, w * 1.6, [2.4, 2.6, 3], .1 * al, 0, 0); fx.rib(ring, w * .4, w * .4, [2.4, 2.6, 3], .6 * al, 0, 0);
}
/** a solid black disc made of stacked ink rings (white hairline on the rim) */
function blackDisc(x: number, y: number, R: number, h: number, al: number) {
  const fx = ctx.fx; if (!(R > 1) || !(al > 0)) return;   // kind 3 is a filled dark blob with a soft noisy edge (a gradient, not a hard line)
  for (let d = 0; d < 3; d++) fx.gnd(x, y, R * 1.08, [0, 0, 0], al, 3, 0, 5 + d, 0, Math.min(h, 40));
  const out: number[] = []; for (let j = 0; j <= 28; j++) { const b = j / 28 * TAU; out.push(x + Math.cos(b) * R * 1.12, h, y + Math.sin(b) * R * 1.12); } fx.rib(out, R * .35, R * .35, [0, 0, 0], .28 * al, 4, 0);
  const rim: number[] = []; for (let j = 0; j <= 40; j++) { const b = j / 40 * TAU; rim.push(x + Math.cos(b) * R, h, y + Math.sin(b) * R); } fx.rib(rim, 9, 9, [2.4, 2.6, 3], .1 * al, 0, 0); fx.rib(rim, 3, 3, [2.4, 2.6, 3], .3 * al, 0, 0); fx.rib(rim, 1.4, 1.4, [2.4, 2.6, 3], .7 * al, 0, 0);
}
/** a small void: black sphere with a thin white ring and a faint glow; light and dust fall into it */
function voidOrb(x: number, y: number, r0: number, al: number, T: number, pull = true) {
  const fx = ctx.fx; if (!(r0 > 1) || !(al > 0)) return; for (let d = 0; d < 3; d++) fx.gnd(x, y, r0, [0, 0, 0], .99 * al, 3, T, 2 + d, 0, 34); fx.gnd(x, y, r0 * 1.5, pal.hot, .22 * al, 1, .2, 0, T, 1.3); lens(x, y, r0 * 4, .15 * al, true);
  if (pull) { const ba = Math.random() * TAU, br = r0 * 3.4; fx.p(x + Math.cos(ba) * br, 26, y + Math.sin(ba) * br, -Math.cos(ba) * br * 1.5, 0, -Math.sin(ba) * br * 1.5, .6, 4, Math.random() < .3 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, .9 * al); }
}
/** thin rotating diamond frame */
function diamond(x: number, y: number, R: number, rot: number, al: number, h = 14) { const o: number[] = []; for (let i = 0; i <= 4; i++) { const a = rot + i * TAU / 4; o.push(x + Math.cos(a) * R, h, y + Math.sin(a) * R); } ctx.fx.rib(o, 10, 10, [0, 0, 0], .25 * al, 4, 0); ctx.fx.rib(o, 5, 5, [0, 0, 0], .95 * al, 4, 0); ctx.fx.rib(o, 5, 5, pal.hot, .1 * al, 0, 0); ctx.fx.rib(o, 1.4, 1.4, pal.hot, .7 * al, 0, 0); }
/** a light crystal spike */
function spike(x: number, y: number, a: number, h: number, w: number, al: number, T: number) {
  const fx = ctx.fx, c = Math.cos(a), s = Math.sin(a), pts = [x, 4, y, x + c * h * .12, h * .55, y + s * h * .12, x + c * h * .3, h, y + s * h * .3];
  fx.rib(pts, w * 1.6, 1, pal.mid, .1 * al, 0, 0); fx.rib(pts, w * 2, 1, [0, 0, 0], .25 * al, 4, 0); for (let d = 0; d < 2; d++) fx.rib(pts, w * 1.1, 1, [0, 0, 0], .98 * al, 4, 0); fx.rib(pts, w * .6, .5, pal.hot, .12 * al, 0, 0); fx.rib(pts, w * .16, .4, pal.hot, .8 * al, 0, 0);
  const z = [x - s * w * .4, h * .15, y + c * w * .4, x - s * w * 1.2, h * .3, y + c * w * 1.2, x - s * w * .3, h * .38, y + c * w * .3, x - s * w * .9, h * .55, y + c * w * .9, x - s * w * .2, h * .62, y + c * w * .2]; fx.rib(z, 3.4, 3.4, [0, 0, 0], .95 * al, 4, 0); fx.rib(z, .9, .9, pal.hot, .75 * al, 0, 0);
  if (Math.random() < .3 * al) fx.p(x + c * h * .2, h * .8, y + s * h * .2, rnd(-40, 40), rnd(20, 90), rnd(-40, 40), .5, 5, [2.4, 2.4, 2.7], 4, 1, 0, al);
}

const poses = ['', 'slash', 'lance', 'rend', 'brace', 'dash', 'shiver', 'pulse', 'stomp', 'burst'];
function castMotion(n: number, angle: number) {
  animPose(poses[n], angle);
  animKick(angle, [0, 2, 5, 6, 1, 8, 2, 3, 4, 9][n]);
  animZoom([0, .012, .024, .036, .018, .04, .024, .022, .032, .052][n]);
}

// Lightweight tapered facets for trails and repeated parts of a wheel.
function facet(path: number[], width: number, alpha: number) {
  const fx = ctx.fx;
  if (alpha <= 0) return;
  fx.rib(path, width * 1.9, 1, [0,0,0], .32 * alpha, 4, 0);
  for (let i = 0; i < 3; i++) fx.rib(path, width, .6, [0,0,0], .95 * alpha, 4, 0);
  fx.rib(path, 6, .8, pal.hot, .12 * alpha, 0, 0);
  fx.rib(path, 1.35, .3, ACC, .72 * alpha, 0, 0);
}

// The stored meter is captured before spending it. Blades fill the hub, never the hit radius.
function rotor(x: number, y: number, radius: number, phase: number, charge: number, alpha: number) {
  blackDisc(x, y, radius * .29, 18, alpha);
  const count = 3 + Math.round(5 * charge);
  for (let j = 0; j < count; j++) {
    const a = phase + TAU * j / count, path: number[] = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, b = a - .78 * u * u, r = radius * (.26 + .66 * u);
      path.push(x + Math.cos(b) * r, 20 + u * 6, y + Math.sin(b) * r);
    }
    facet(path, radius * .21, alpha);
  }
}

function step() {   // Saw Rush
  use(5); const q = aimPt(450), x0 = P.x, y0 = P.y, a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
  for (const e of E) { if (!e.dead && segDist(e.x, e.y, x0 + Math.cos(a) * L / 2, y0 + Math.sin(a) * L / 2, a, L / 2) < e.r + 60) { hit(e, md() * 2.4, x0, y0, 150); gain(2); shards(e.x, e.y, 6, 240); slash(e.x, e.y, a + Math.PI / 2 + rnd(-.3, .3), 190, 1.1, pal); } }
  for (let i = 0; i < 5; i++) AF.push({ x: x0 + (q.x - x0) * i / 4, y: y0 + (q.y - y0) * i / 4, a, t: 0, dur: .5 + i * .06, off: i * .04 });
  if (L > 10) for (const side of [-1, 1]) {
    const dx = -Math.sin(a) * side, dy = Math.cos(a) * side;
    sigGash(x0 + dx * 28, y0 + dy * 28, q.x + dx * 8, q.y + dy * 8, pal, 8);
  }
  lensPulse(x0, y0, 200, .8, .4, true);
  P.x = q.x; P.y = q.y; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .4); NV.push({ saw: 1, x: q.x, y: q.y, R: 130, t: 0, dur: .45, s: 6 }); lensPulse(q.x, q.y, 230, .9, .4, true); shards(q.x, q.y, 10, 300); V.shake = Math.max(V.shake, .25); snd.whoosh();
}
function discBoom(o: any) { sigScar(o.x, o.y, o.R * 2, pal); animStop(.035); blast(o.x, o.y, o.R * 3.2, o.d * .5, true); lensPulse(o.x, o.y, o.R * 7, 1, .8, true); impact(o.x, o.y, .06, pal); shards(o.x, o.y, 30, 480, 1, 24); }
function sawStormBoom(w: any) { blast(w.x, w.y, w.R * 1.1, md() * 5 * w.m, true); for (let q = 0; q < 3; q++) NV.push({ saw: 1, x: w.x, y: w.y, R: w.R * (.9 + q * .35), t: -q * .1, dur: .8, s: q }); lensPulse(w.x, w.y, w.R * 2.4, 1.1, .9, true); impact(w.x, w.y, .07, pal); shards(w.x, w.y, 44, 520, 1, 30); heal(.04); sigScar(w.x, w.y, w.R, pal, true); for (let q = 0; q < 5; q++) { const an = q / 5 * TAU + .4; sigGash(w.x, w.y, w.x + Math.cos(an) * w.R * 1.3, w.y + Math.sin(an) * w.R * 1.3, pal, 12); } animStop(.07); animZoom(.06); }

export function startReaperUlt() {
  const live=E.filter(e=>!e.dead && dist2(e,P)<1200**2).sort((a,b)=>dist2(a,P)-dist2(b,P)).slice(0,24);
  UL.push({t:0,dur:6.4,q:live,qi:0,tk:0,bl:[],grind:false,hitG:new Set<number>(),boom:false,gd:false,gh:null});
  RV.ult=6.4; animPose('rise'); animZoom(.08); V.flash=Math.max(V.flash,.2);
  lensPulse(P.x,P.y,600,1,1,true); addShock(P.x,P.y,10,900,1,.6);
  snd.boom(); snd.tone(52,230,1.55,.09,'triangle');
}

const sawUnit = (v:number) => Math.min(1,Math.max(0,v));

// Each curved plate swings shut around the hub, then tears free at the same angle.
function cataclysmPlates(phase:number, radius:number, close:number, alpha:number, age=0) {
  const f=ctx.fx;
  for(let i=0;i<16;i++){
    const p=sawUnit(age/(1.14+.18*(i%4)));
    if(p>=1) continue;
    const drift=1-(1-p)**2, fade=alpha*(1-p*p);
    const angle=phase+i*TAU/16+drift*(.48+.15*(i%3));
    const c=Math.cos(angle), s=Math.sin(angle);
    const distance=radius+drift*(680+130*(i%3));
    const spin=angle+drift*(i%2?5:-4), h=32+4*p*(1-p)*(95+38*(i%4));
    const x=P.x+c*distance, y=P.y+s*distance;
    const blade:number[]=[], edge:number[]=[];
    for(let k=0;k<=8;k++){
      const q=k/8, reach=q*(125+radius*.56+close*70);
      const a=spin+.76*(1-q)-close*.65;
      const px=x-Math.cos(a)*reach, py=y-Math.sin(a)*reach;
      const height=h+Math.sin(q*Math.PI)*27+q*45*Math.sin(p*TAU+i)*drift;
      const bevel=(1-q)*(k%2?48:28);
      blade.push(px,height,py);
      edge.push(px-Math.sin(a)*bevel,height+3,py+Math.cos(a)*bevel);
    }
    f.rib(blade,92,1,pal.mid,.48*fade,0,0);
    f.rib(blade,70,1,[0,0,0],.99*fade,4,0);
    f.rib(blade,4,1,pal.core,.86*fade,0,0);
    f.rib(edge,10,1,pal.core,.42*fade,0,0);
    f.rib(edge,3,1,ACC,fade,0,0);
    if(age>0){
      const tail=[x,h,y,x-c*drift*270+s*90*drift,18,y-s*drift*270-c*90*drift];
      f.rib(tail,28,1,pal.mid,fade,0,0);
      f.rib(tail,6,1,pal.hot,fade,0,0);
    }
  }
}

function splitRotor() {
  const x=P.x, y=P.y;
  NV.push({ cataclysm:true,t:0,dur:1.72,echo:false });
  shards(x,y,155,1020,1,30);
  lensPulse(x,y,1000,.9,1.2,true); impact(x,y,.06,pal);
  addShock(x,y,14,1800,1.5,.9);
  V.shake=Math.max(V.shake,1.48);
  sigScar(x,y,320,pal,true);
  for(let i=0;i<8;i++){
    const a=i*TAU/8+.3;
    sigGash(x,y,x+Math.cos(a)*780,y+Math.sin(a)*780,pal,18);
  }
  animPose('burst'); animStop(.1); animSlow(.6,.25); animZoom(.1);
  snd.boom(); snd.tone(105,23,1.2,.22); snd.noise(.56,.13,5100,180);
}

function rotorDebris(n:any,play:boolean) {
  const f=ctx.fx, t=n.t, x=P.x, y=P.y;
  cataclysmPlates(0,106,1,1,t);
  const core=(1-sawUnit(t/.62))**2;
  if(core>0){
    f.orb(x,28,y,45+510*(1-core),pal.core,.84*core,2,t,2);
    f.pil(x,y,74,1160,ACC,.71*core,t,1);
  }
  if(play && t>=.29 && !n.echo){
    n.echo=true;
    shards(x,y,76,740); addShock(x,y,20,1480,.95,.55);
    snd.boom(); V.shake=Math.max(V.shake,.72);
  }
  // Alternate rotation. Bound the tooth count even when the wave fills the arena.
  for(let i=0;i<3;i++){
    const p=(t-i*.145)/1.16;
    if(p<=0 || p>=1) continue;
    const r=(520+i*300)*(1-(1-p)**3);
    sawRing(x,y,r,32+i*6,(i===1?-1:1)*t*4+i,52*(1-p),1-p,20+i*5,5-i);
    ringBurst(x,y,520+i*300,p,pal);
  }
}

export function tickReaper(dt: number) { try { tickIn(dt); } catch (err) { clearAll(); const n = performance.now(); if (n - errT > 1000) { errT = n; console.error('[Reaper]', err); } } }
function tickIn(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (RV.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && RV.on) {
    RV.cd -= dt; RV.sp -= dt;
    // 1 — Saw Arc
    if ((G.fire1 || pr(1) || G.auto) && RV.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 420)) { RV.cd = .5 * cdm(); infuse(1); castMotion(1, ang); const m = cm1(); SA.push({ a: ang, t: 0, d: md() * 1.5 * m, hit: new Set<number>(), R: 230 }); snd.zap(); } }
    hold('reaper', dt, pal, ang, md(), AP);
    // 2 — Ripsaw Line / Sawstorm
    if (G.rdown && G.c2 > .25 && !G.auto) { const k = Math.min(1, G.c2 / 1.1), q = aimPt(540), R = 70 + 210 * k;   // charging the Sawstorm: a small void opens at the cursor inside a saw sigil that grows with the charge
      blackDisc(q.x, q.y, R * 1.05, 6, .8); sawRing(q.x, q.y, R, 30, T * 3, 10 + 14 * k, .5 + .5 * k, 8, 3); sawRing(q.x, q.y, R * .62, 20, -T * 5, 8 + 8 * k, .45 + .45 * k, 9, 2.4);
      for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + T * 1.6, ln = [q.x, 12, q.y, q.x + Math.cos(an) * R, 12, q.y + Math.sin(an) * R]; fx.rib(ln, 5, 2, pal.hot, .07 * k, 0, 0); fx.rib(ln, 1.4, .6, pal.hot, .4 + .3 * k, 0, 0); }
      voidOrb(q.x, q.y, 14 + 34 * k, .6 + .4 * k, T); for (let c3 = 0; c3 < 3; c3++) { const an = Math.random() * TAU; fx.p(q.x + Math.cos(an) * R, 14, q.y + Math.sin(an) * R, -Math.cos(an) * R * 2, rnd(20, 80), -Math.sin(an) * R * 2, .5, 5, Math.random() < .4 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, .9); }
      { const th = [P.x, 14, P.y, (P.x + q.x) / 2 + (q.y - P.y) * .08, 20, (P.y + q.y) / 2 - (q.x - P.x) * .08, q.x, 14, q.y]; fx.rib(th, 6, 3, [0, 0, 0], .5 * k, 4, 0); fx.rib(th, 1.1, .5, pal.hot, .4 * k, 0, 0); } }
    if ((G.spReq || pr(2)) && RV.sp <= 0) { const big = G.spReq && G.cm2 > 1.15; RV.sp = (big ? 1.5 : .6) * cdm(); infuse(2); if (!big) castMotion(2, ang); const m = cm2(), q = aimPt(540);
      if (big) SS.push({ x: q.x, y: q.y, t: 0, dur: 2.8, R: 300 * sz(m), tk: 0, m, boom: false }); else RL.push({ x: P.x, y: P.y, a: ang, t: 0, dur: 1.4, d: md() * 2.6 * m, done: [] as number[] });
      lensPulse(P.x + c * 150, P.y + s * 150, 240, .6, .6); snd.boom(); }
    { const m = Math.max(RV.cd, RV.sp); RV.cd = RV.sp = m; }
    for (let i = 3; i < 10; i++) RV.k[i] -= dt;
    if (RV.shT > 0) { RV.shT -= dt; if (RV.shT <= 0 && RV.abs > 0) wardBurst(); }
    // 3 — Mana Disc
    if (pr(3) && rdy(3)) { use(3); const sp0 = RV.mana, R = 36 + sp0 * .35; RV.mana *= .4; DK.push({ charge: sp0 / 100, x: P.x + c * 40, y: P.y + s * 40, a: ang, t: 0, R, d: md() * (3 + sp0 / 28), tr: [] as number[], hit: new Set<number>(), dist: 0 }); snd.zap(); }
    // 4 — Saw Ward (E)
    if (pr(4) && rdy(4)) { use(4); RV.sh = 60 + 9 * P.lv; RV.shT = 5; RV.abs = 0; shellFx(P.x, P.y, 90, pal, 1.2, 4); snd.boom(); }
    // 5 — Saw Rush (SHIFT)
    if ((pr(5) || G.dashReq) && rdy(5)) step();
    // 6 — Shard Blink
    if (pr(6) && rdy(6)) { use(6); const es = E.filter(e => !e.dead && dist2(e, P) < 650 ** 2).sort((a, b) => dist2(a, P) - dist2(b, P)).slice(0, 3); if (es.length) HOP.push({ es, i: 0, t: 0 }); }
    // 7 — Tooth Spiral
    if (pr(7) && rdy(7)) { use(7); TS.push({ t: 0, dur: 2.6, tk: 0, a0: ang, d: md() * .9 }); lensPulse(P.x, P.y, 260, .7, .5, true); snd.boom(); }
    // 8 — Crystal Field
    if (pr(8) && rdy(8)) { use(8); CF.push({ x: P.x, y: P.y, t: 0, dur: 4.2, tk: 0, d: md() * 1.7, rings: [false, false, false], a0: Math.random() * TAU }); lensPulse(P.x, P.y, 360, .9, .6, true); snd.boom(); }
    // 9 — Final Saw
    if (pr(9) && rdy(9)) { use(9); const m0 = RV.mana; RV.mana = 0; FSW.push({ charge: m0 / 100, x: P.x, y: P.y, x0: P.x, y0: P.y, a: ang, t: 0, dur: 1.3, R: 250, d: (22 + 3.7 * P.lv) * (1 + .15 * RV.mast) * (7 + m0 / 10), hit: new Set<number>(), gt: 0 }); P.inv = Math.max(P.inv, .5); snd.boom(); }
  }

  // ---- Saw Arc: a curved saw-tooth blade sweeps, shedding crystal ----
  for (let i = SA.length - 1; i >= 0; i--) { const o = SA[i]; if (play) o.t += dt; const p = Math.min(1, o.t / .3), e3 = 1 - Math.pow(1 - p, 3), lead = o.a - 1.15 + 2.3 * e3, tail = Math.max(o.a - 1.15, lead - 1.6), al = o.t < .3 ? 1 : Math.max(0, 1 - (o.t - .3) / .25), R = o.R * (.8 + .2 * e3);
    sawBlade(arcPts(P.x, P.y, tail, lead, R, 14, 30, 34), 22, 28, T, al, 16, -1);
    // A hooked edge folds back into the hand as the crescent finishes.
    for (let k = 0; k < 3; k++) {
      const path: number[] = [];
      for (let j = 0; j <= 9; j++) {
        const u = j / 9, b = lead - u * (lead - tail) * (.58 + k * .2);
        const r = R * (1 - u * (.76 - k * .22));
        path.push(P.x + Math.cos(b) * r, 26 - u * 14, P.y + Math.sin(b) * r);
      }
      facet(path, 16 - k * 3, al * (.88 - k * .16));
    }
    if (play && o.t < .32) { shards(P.x + Math.cos(lead) * R, P.y + Math.sin(lead) * R, 3, 260, al); lens(P.x + Math.cos(lead) * R, P.y + Math.sin(lead) * R, 90, .4 * al, true); }
    if (play && o.t < .32) for (const e of E) { if (e.dead || o.hit.has(e.id)) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > R + e.r || d < 30) continue; const da = wrap(Math.atan2(dy, dx) - o.a); if (da <= lead - o.a + .12 && da >= -1.3) { o.hit.add(e.id); hit(e, o.d, P.x, P.y, 160); gain(3); heal(.004); shards(e.x, e.y, 8, 280); pop(e.x, e.y, 46, pal, .25); snd.hit(); } }
    if (o.t >= .6) SA.splice(i, 1); }

  // ---- Ripsaw Line: serrated blades erupt forward in a row, each bigger than the last ----
  for (let i = RL.length - 1; i >= 0; i--) { const o = RL[i]; if (play) o.t += dt; const oc = Math.cos(o.a), os = Math.sin(o.a), onx = -os, ony = oc, fade = o.t > .95 ? Math.max(0, 1 - (o.t - .95) / .45) : 1;
    for (let b = 0; b < 7; b++) { const tb = b * .075, g = Math.min(1, (o.t - tb) / .12); if (g <= 0) continue; const size = 1 + b * .32, bx0 = o.x + oc * (100 + b * 92), by0 = o.y + os * (100 + b * 92);
      // Paired jaws hinge inward along the cut, then sink back into it.
      const bite = Math.min(1, Math.max(0, (o.t - tb - .12) / .16));
      for (const lane of [-1, 1]) {
        const pts: number[] = [];
        for (let j = 0; j <= 8; j++) {
          const u = j / 8, along = size * g * (100 * u - 55 * u * u);
          const cross = lane * (46 + b * 7) * (1 + g * (.65 * Math.sin(u * Math.PI) - bite * u * u));
          pts.push(bx0 + oc * along + onx * cross, 5 + 34 * g * u * fade, by0 + os * along + ony * cross);
        }
        sawBlade(pts, 12 * size * g, 12 * size * g, T, fade, 6, -lane); }
      if (play && !o.done[b] && o.t >= tb) { o.done[b] = 1; for (const e of E) { if (e.dead) continue; if (dist2(e, { x: bx0, y: by0 }) < (110 * size + e.r) ** 2) { hit(e, o.d * (1 + b * .1), bx0, by0, 200); gain(2); shards(e.x, e.y, 6, 260); } } shards(bx0, by0, 8, 300); sigGash(bx0 - oc * 60, by0 - os * 60, bx0 + oc * 60, by0 + os * 60, pal, 6 * size);
        if (b === 6) { animStop(.035); sigScar(bx0, by0, 105, pal); } V.shake = Math.max(V.shake, .12 + b * .03); } }
    if (o.t >= o.dur) RL.splice(i, 1); }

  // ---- Sawstorm: a column of spinning blades drags everything in, then bursts ----
  for (let i = SS.length - 1; i >= 0; i--) { const w = SS[i]; if (play) w.t += dt; const g = 1 - Math.pow(1 - Math.min(1, w.t / .5), 3), al = Math.min(1, w.t * 4, (w.dur - w.t) * 2.5 + .2), R = w.R * g;
    blackDisc(w.x, w.y, R * 1.05, 6, al); sawRing(w.x, w.y, R, 36, T * 4, 12 + R * .05, al, 8, 3.2); sawRing(w.x, w.y, R * .6, 24, -T * 6, 8 + R * .03, al * .85, 9, 2.6); voidOrb(w.x, w.y, 20 + R * .16, al, T);
    for (let b = 0; b < 12; b++) { const layer = b % 3, rr = R * (.4 + .6 * (b % 4) / 3) * (1 - layer * .05), an = T * (4.5 - layer * .7) + b * TAU / 12, h = 22 + layer * 18; sawBlade(arcPts(w.x, w.y, an - .3, an + .3, rr, 6, h, h + 8), 11, 16, T, al, 8); }
    for (let q = 0; q < 3; q++) { const an = Math.random() * TAU, rr = R * (.4 + Math.random() * .7); fx.p(w.x + Math.cos(an) * rr, 14, w.y + Math.sin(an) * rr, -Math.cos(an) * 160, rnd(20, 90), -Math.sin(an) * 160, .6, rnd(3, 6), Math.random() < .4 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, al); }
    if (play) { w.tk -= dt; const tick = w.tk <= 0; if (tick) w.tk = .25;
      for (const e of E) { if (e.dead) continue; const dx = w.x - e.x, dy = w.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (R * 1.3 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4) { const f = 280 * dt; e.x += dx / d * Math.min(d, f); e.y += dy / d * Math.min(d, f); }
        { const th = [e.x, 14, e.y, (e.x + w.x) / 2 + dy * .1, 20, (e.y + w.y) / 2 - dx * .1, w.x, 14, w.y]; fx.rib(th, 6, 3, [0, 0, 0], .5 * al, 4, 0); fx.rib(th, 1.1, .5, pal.hot, .4 * al, 0, 0); }   // each enemy is tied to the void and dragged in
        if (tick && d < R + e.r) { hit(e, md() * 1.2 * w.m, w.x, w.y, 0); gain(1.5); sigGash(e.x - 40, e.y - 22, e.x + 40, e.y + 22, pal, 6); fx.burst(e.x, e.r, e.y, 3, 160, .4, 5, [2.4, 2.4, 2.7], 2, .5); } }
      if (!w.boom && w.t >= w.dur - .02) { w.boom = true; sawStormBoom(w); SS.splice(i, 1); } } }

  // ---- Mana Disc: a spinning saw disc trailing serrated beams ----
  for (let i = DK.length - 1; i >= 0; i--) { const o = DK[i], oc = Math.cos(o.a), os = Math.sin(o.a); let boom = false;
    if (play) { const st = 900 * dt; o.x += oc * st; o.y += os * st; o.dist += st; o.t += dt; o.tr.push(o.x, o.y); if (o.tr.length > 24) o.tr.splice(0, 2); if (o.dist > 760) boom = true;
      for (const e of E) { if (e.dead || o.hit.has(e.id)) continue; if (dist2(e, o) < (o.R + e.r) ** 2) { o.hit.add(e.id); hit(e, o.d, o.x - oc * 30, o.y - os * 30, 80); gain(2); shards(e.x, e.y, 10, 300); pop(e.x, e.y, 50, pal, .25); snd.hit(); } } }
    rotor(o.x, o.y, o.R, o.t * 14, o.charge, 1);
    sawRing(o.x, o.y, o.R, 14, o.t * 20, o.R * .42, 1, 28, 4);
    lens(o.x, o.y, o.R * 2.6, .45, true);
    if (o.tr.length >= 8) for (const sd of [-1, 1]) { const tp: number[] = []; for (let j = 0; j < o.tr.length; j += 2) tp.push(o.tr[j] - os * sd * o.R * .55, 28, o.tr[j + 1] + oc * sd * o.R * .55); sawBlade(tp, 7, 11, T, .85, 10, sd); }
    if (boom) { discBoom(o); DK.splice(i, 1); } }

  // ---- Saw Ward rings ----
  if (RV.shT > 0 && RV.on) {
    const k = Math.min(1, RV.shT * 3), load = RV.abs / (60 + 9 * P.lv);
    // Four overlapping guards draw tight as the shield absorbs damage.
    for (let j = 0; j < 4; j++) {
      const a = T * (1.4 + load * 2) + j * TAU / 4, r = 90 - load * 20;
      sawBlade(arcPts(P.x, P.y, a - .77, a + .77, r, 9, 14, 36), 13, 12, T, .82 * k, 7, -1);
      facet(arcPts(P.x, P.y, a + .55, a - .55, r - 16, 7, 24, 12), 8, k * (.35 + .6 * load));
    }
  }

  // ---- Shard Blink: blink through enemies; each bursts into triangles ----
  for (let i = HOP.length - 1; i >= 0; i--) { const h = HOP[i]; if (!play) continue; h.t -= dt;
    if (h.t <= 0) { const e = h.es[h.i]; if (!e) { P.inv = Math.max(P.inv, .3); HOP.splice(i, 1); continue; }
      h.i++; h.t = .14; if (e.dead) continue; const a0 = Math.atan2(P.y - e.y, P.x - e.x); animPose('dash', a0 + Math.PI);
      NV.push({ blink: true, x: P.x, y: P.y, x2: e.x, y2: e.y, t: 0, dur: .32 });
      AF.push({ x: P.x, y: P.y, a: a0 + Math.PI, t: 0, dur: .5, off: 0 }); P.x = e.x + Math.cos(a0) * (e.r + 44); P.y = e.y + Math.sin(a0) * (e.r + 44); P.vx = P.vy = 0; P.inv = Math.max(P.inv, .4);
      for (let k = 0; k < 3; k++) slash(e.x, e.y, a0 + k * 1.05 + rnd(-.2, .2), 230, 1.2, pal); hit(e, md() * 2.4, P.x, P.y, 160); gain(4); shards(e.x, e.y, 18, 380); if (h.i === h.es.length) animStop(.045); lensPulse(e.x, e.y, 200, .8, .35, true); V.shake = Math.max(V.shake, .3); snd.hit(); } }

  // ---- Tooth Spiral: blades orbit and spiral outward ----
  for (let i = TS.length - 1; i >= 0; i--) { const o = TS[i]; if (play) o.t += dt; const u = Math.min(1, o.t / o.dur), al = Math.min(1, o.t * 5, (o.dur - o.t) * 3 + .2), rr = 60 + 300 * u * u * (3 - 2 * u) * (.5 + .5 * u), N = 5; if (play) o.tk -= dt; const tick = play && o.tk <= 0; if (tick) o.tk = .12;
    for (let b = 0; b < N; b++) { const an = o.a0 + T * 5.5 + b * TAU / N; sawBlade(arcPts(P.x, P.y, an - .32, an + .32, rr, 6, 30, 34), 16, 22, T, al, 9);
      const trail: number[] = [];
      for (let j = 0; j <= 10; j++) {
        const v = j / 10, r = rr * (1 - .48 * v), b0 = an - .32 - v * 1.65;
        trail.push(P.x + Math.cos(b0) * r, 28 - 20 * v, P.y + Math.sin(b0) * r);
      }
      facet(trail, 14, al * .8);
      if (tick) { const bx = P.x + Math.cos(an) * rr, by = P.y + Math.sin(an) * rr; for (const e of E) { if (!e.dead && dist2(e, { x: bx, y: by }) < (70 + e.r) ** 2) { hit(e, o.d, bx, by, 90); gain(.6); } } } }
    lens(P.x, P.y, rr * 1.4, .3 * al, true);
    if (o.t >= o.dur) { blast(P.x, P.y, rr * .9, md() * 1.4); TS.splice(i, 1); } }

  // ---- Crystal Field: three rings of crystal blades erupt from the floor ----
  for (let i = CF.length - 1; i >= 0; i--) { const f = CF[i]; if (play) f.t += dt; const al = Math.min(1, (f.dur - f.t) * 1.5 + .1);
    const spec = [[130, 8, 0], [230, 11, .18], [330, 14, .36]];
    for (let r = 0; r < 3; r++) { const [R0, n, t0] = spec[r]; const g = Math.min(1, Math.max(0, (f.t - t0) / .2)); if (g <= 0) continue;
      for (let k = 0; k < n; k++) { const an = f.a0 + k / n * TAU + r * .2; const x = f.x + Math.cos(an) * R0, y = f.y + Math.sin(an) * R0;
        const lean = an + (k % 2 ? .35 : -.35);
        facet([x, 5, y, x + Math.cos(lean) * 48 * g, 28, y + Math.sin(lean) * 48 * g,
          x + Math.cos(an) * 86 * g, 38, y + Math.sin(an) * 86 * g], 24 + r * 6, al * g);
        if (play && !f.rings[r] && k % 3 === 0) sigGash(x, y, x + Math.cos(lean) * 60, y + Math.sin(lean) * 60, pal, 7);
        spike(f.x + Math.cos(an) * R0, f.y + Math.sin(an) * R0, an + (k % 2 ? .35 : -.35), (65 + r * 14) * g * (.8 + .2 * Math.sin(k * 2.7)), 14 + r * 3, al, T); }
      if (play && !f.rings[r] && f.t >= t0) { f.rings[r] = true; for (const e of E) { if (e.dead) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (Math.abs(d - R0) < 80 + e.r) { hit(e, f.d, f.x, f.y, 300); gain(2); shards(e.x, e.y, 8, 300); } } if (r === 2) animStop(.04); V.shake = Math.max(V.shake, .3); lensPulse(f.x, f.y, R0 * 2, .6, .4, true); } }
    fx.gnd(f.x, f.y, 340, pal.mid, .12 * al, 0, 0, 0, 0, .6);
    if (play) { f.tk -= dt; const tick = f.tk <= 0; if (tick) f.tk = .5; for (const e of E) { if (e.dead || dist2(e, f) > (350 + e.r) ** 2) continue; e.sil = Math.max(e.sil, .4); if (e.type < 4) { const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * 110 * dt; e.y += dy / d * 110 * dt; } if (tick) { hit(e, md() * .5, f.x, f.y, 0); gain(.6); } } }
    if (f.t >= f.dur) CF.splice(i, 1); }

  // ---- Final Saw: a colossal ring saw rolls across the arena ----
  for (let i = FSW.length - 1; i >= 0; i--) { const o = FSW[i]; if (play) o.t += dt; const u = Math.min(1, o.t / .95), oc = Math.cos(o.a), os = Math.sin(o.a), al = o.t < .1 ? o.t / .1 : (o.t > o.dur - .3 ? Math.max(0, (o.dur - o.t) / .3) : 1);
    if (u < 1) { const e2 = u * u * (3 - 2 * u); o.x = o.x0 + oc * 850 * e2; o.y = o.y0 + os * 850 * e2; }
    const close = Math.min(1, Math.max(0, (o.t - .95) / .3)), radius = o.R * (1 - .92 * close * close);
    rotor(o.x, o.y, radius, -o.t * 9, o.charge, al);
    sawRing(o.x, o.y, radius, 40, o.t * 12, radius * .15, al, 30, 5);
    sawRing(o.x, o.y, radius * .7, 26, -o.t * 16, radius * .09, al * .65, 30, 3);
    lens(o.x, o.y, radius * 1.7, .65 * al, true);
    fx.gnd(o.x, o.y, o.R * 1.2, pal.mid, .25 * al, 0, 0, 0, 0, .7); if (play && u < 1) { shards(o.x + oc * o.R, o.y + os * o.R, 3, 360, al); V.shake = Math.max(V.shake, .35); }
    if (play) { for (const e of E) { if (e.dead || o.hit.has(e.id)) continue; if (dist2(e, o) < (o.R + e.r) ** 2) { o.hit.add(e.id); hit(e, o.d, o.x, o.y, 300); shards(e.x, e.y, 12, 400); pop(e.x, e.y, 60, pal, .3); snd.hit(); } }
      // Score a continuous trench behind the moving hub.
      if (u - o.gt >= .1 || (u === 1 && o.gt < 1)) {
        const prev = 850 * o.gt * o.gt * (3 - 2 * o.gt);
        sigGash(o.x0 + oc * prev, o.y0 + os * prev, o.x, o.y, pal, 22);
        o.gt = u;
      }
      if (!o.end && o.t >= .95) { o.end = true; animStop(.075); animZoom(.065); sigScar(o.x, o.y, 240, pal, true); blast(o.x, o.y, 300, md() * 3, true); lensPulse(o.x, o.y, 700, 1.2, .9, true); impact(o.x, o.y, .08, pal); shards(o.x, o.y, 50, 560, 1, 30); } }
    if (o.t >= o.dur) FSW.splice(i, 1); }

  // ---- saw afterimages, shock rings, blink trails ----
  for (let i = AF.length - 1; i >= 0; i--) { const a = AF[i]; if (play) a.t += dt; const u = (a.t - a.off) / (a.dur - a.off); if (u < 0) continue; if (u >= 1) { AF.splice(i, 1); continue; }
    sawBlade(arcPts(a.x, a.y, a.a - 1.1, a.a + 1.1, 64, 8, 26, 26), 10, 14, T, (1 - u) * .8, 8); ghost(a.x, a.y, pal, (1 - u) * .5, T); }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = n.t / n.dur; if (p >= 1) { NV.splice(i, 1); continue; } if (p < 0) continue;
    // Several target hits overlap the main rotor. Keep their small rims to two passes.
    if (n.cutRing) {
      const radius=n.R*(1-(1-p)**3), teeth:number[]=[];
      for(let j=0;j<=24;j++){
        const a=n.s+n.t*6+j*TAU/24, r=radius*(j%2?1.16:1);
        teeth.push(n.x+Math.cos(a)*r,20,n.y+Math.sin(a)*r);
      }
      fx.rib(teeth,10,10,[0,0,0],.98*(1-p),4,0);
      fx.rib(teeth,2,2,pal.hot,.88*(1-p),0,0);
      ringBurst(n.x,n.y,n.R,p*.9,pal);
      continue;
    }
    if (n.cataclysm) { rotorDebris(n,play); continue; }
    if (n.blink) {
      const dx = n.x2 - n.x, dy = n.y2 - n.y;
      for (const side of [-1, 1]) facet([n.x, 12, n.y, n.x + dx * .54 - dy * side * .07, 26,
        n.y + dy * .54 + dx * side * .07, n.x2, 14, n.y2], 13, (1 - p) ** 2);
    } else if (n.saw) { const R = n.R * (1 - Math.pow(1 - p, 3)); sawRing(n.x, n.y, R, Math.max(12, (R / 6) | 0), n.s + T * 6, 16 * (1 - p * .5), 1 - p, 20, 3); ringBurst(n.x, n.y, n.R, p * .9, pal); } else ringBurst(n.x, n.y, n.R, p, pal); }

  // ---- Serrated Cataclysm (ultimate): ONE place, the player. 1) a void opens at your feet and ties every enemy to it, 2) black blades erupt from it and cut each enemy, 3) the colossal saw rises around you, shreds, and everything collapses into the void ----
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) { u.t += dt; P.inv = Math.max(P.inv, .3); } const t = u.t, T = t, ox = P.x, oy = P.y, dk = t < 1 ? t : (t > 5.6 ? Math.max(0, 1 - (t - 5.6) / .8) : 1);
    blackDisc(ox, oy, 1150, 2, .5 * dk); lens(ox, oy, 700, .2 * dk, true);   // the arena goes dark so the white lines carry the scene
    const live = E.filter(e => !e.dead && dist2(e, P) < 1300 ** 2);
    if (play && t < 4.4) for (const e of live) { e.hold = Math.max(e.hold || 0, .25); e.sil = Math.max(e.sil, .6); }
    const vA = Math.min(1, t * 1.5) * dk, sm = (x: number) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
    const sr = t < 4.2 ? 60 + 200 * sm(t / 1.6) : 260 + 190 * sm((t - 4.2) / 1);   // radius of the saw sigil under you: grows, then the colossal saw
    const vr = 24 + 30 * sm(t / 1.6) + (t > 4.2 ? 26 * sm((t - 4.2) / 1.2) : 0);   // the void sphere at the centre
    // --- the void + the saw sigil, always centred on you ---
    const close=sm((t-5.13)/.37);
    const visualR=sr*(1-.77*close), hub=vr*(1-.86*close);
    if(t<5.5){
      blackDisc(ox, oy, visualR * 1.05, 6, vA); sawRing(ox, oy, visualR + 6, 40, T * 3, 14 + visualR * .08, vA, 8, 3.4); sawRing(ox, oy, visualR * .66, 28, -T * 5, 10 + visualR * .05, vA * .85, 9, 2.8); sawRing(ox, oy, visualR * .34, 16, T * 9, 8 + visualR * .03, vA * .7, 10, 2.2);
      for (let k = 0; k < 10; k++) { const an = k / 10 * TAU + T * 1.6, ln = [ox, 12, oy, ox + Math.cos(an) * visualR, 12, oy + Math.sin(an) * visualR]; fx.rib(ln, 6, 2, pal.hot, .08 * vA, 0, 0); fx.rib(ln, 1.5, .6, pal.hot, .5 * vA, 0, 0); }
      for (let d = 0; d < 3; d++) fx.gnd(ox, oy, hub, [0, 0, 0], .99 * vA, 3, T, 2 + d, 0, 34); fx.gnd(ox, oy, hub * 1.5, pal.hot, .22 * vA, 1, .2, 0, T, 1.3); fx.gnd(ox, oy, hub * 2.3, pal.mid, .1 * vA, 0, 0, 0, 0, .8); lens(ox, oy, hub * 4, .4 * vA, true);
      { const ba = Math.random() * TAU, br = hub * 3.4; fx.p(ox + Math.cos(ba) * br, 26, oy + Math.sin(ba) * br, -Math.cos(ba) * br * 1.5, 0, -Math.sin(ba) * br * 1.5, .6, 4, Math.random() < .3 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, .9 * vA); }
      if(t>=4.2){
        const phase=(t-5.5)*5+close*1.8-1.8;
        cataclysmPlates(phase,visualR+2.5*close,close,sm((t-4.2)/.38));
        lens(ox,oy,620-500*close,.88*close,true);
      }
    }
    // --- every enemy is tied to the void by a thread; light runs along it, and a diamond frame locks on ---
    if (t > .3 && t < 4.6) { const lk = Math.min(1, t / .8) * (t > 4.2 ? Math.max(0, 1 - (t - 4.2) / .4) : 1);
      for (const e of u.q) { if (e.dead) continue; const mx = (ox + e.x) / 2 + (e.y - oy) * .12, my = (oy + e.y) / 2 - (e.x - ox) * .12, th = [ox, 14, oy, mx, 22, my, e.x, 14, e.y];
        fx.rib(th, 9, 4, [0, 0, 0], .25 * lk, 4, 0); fx.rib(th, 4, 1.5, [0, 0, 0], .9 * lk, 4, 0); fx.rib(th, 5, 2, pal.hot, .1 * lk, 0, 0); fx.rib(th, 1.3, .6, pal.hot, .5 * lk, 0, 0);
        const fu = (T * .8 + (e.id | 0) * .21) % 1; fx.p(e.x + (mx - e.x) * 2 * fu * (1 - fu) + (ox - e.x) * fu * fu, 22, e.y + (my - e.y) * 2 * fu * (1 - fu) + (oy - e.y) * fu * fu, 0, 0, 0, .12, 6, [2.4, 2.4, 2.7], 0, 0, 0, .8 * lk);
        for (let k = 0; k < 3; k++) diamond(e.x, e.y, (e.r + 20) * (1 + 2.2 * (1 - Math.min(1, t / .8))) * (1 + k * .45), T * (k % 2 ? -1.5 : 1.5), .8 * lk, 16); } }
    // --- 2) the cut: black blades erupt from the void, one enemy after another ---
    if (play && t >= 1.6 && t < 4.2) { u.tk -= dt; if (u.tk <= 0) { u.tk = .09; const tg = u.q[u.qi++ % Math.max(1, u.q.length)]; if (tg && !tg.dead) u.bl.push({ e: tg, x0: ox + rnd(-30, 30), y0: oy + rnd(-30, 30), t: 0, dur: .26, done: false }); } }
    for (let b = u.bl.length - 1; b >= 0; b--) { const k = u.bl[b]; if (play) k.t += dt; const p = Math.min(1, k.t / k.dur), tx = k.e.x, ty = k.e.y, hx = k.x0 + (tx - k.x0) * p, hy = k.y0 + (ty - k.y0) * p, ba = Math.atan2(ty - k.y0, tx - k.x0), len = 190 * Math.min(1, p * 3), pts: number[] = [];
      for (let j = 0; j <= 6; j++) { const w = j / 6; pts.push(hx - Math.cos(ba) * len * w + Math.sin(T * 40 + j) * 4, 34 + Math.sin(w * 3.14) * 16, hy - Math.sin(ba) * len * w); }
      sawBlade(pts, 14, 18, T, 1, 9); fx.p(hx, 36, hy, 0, 0, 0, .1, 14, [2.4, 2.4, 2.7], 0, 0, 0, .9);
      if (play && !k.done && k.t >= k.dur) { k.done = true; if (!k.e.dead) { hit(k.e, md() * 6, tx, ty, 200); gain(2); } shards(tx, ty, 14, 380); sigGash(tx - 80, ty - 46, tx + 80, ty + 46, pal, 9); sigGash(tx - 80, ty + 46, tx + 80, ty - 46, pal, 9); animStop(.025); animKick(Math.atan2(ty - P.y, tx - P.x), 10); NV.push({ cutRing: true, x: tx, y: ty, R: 110, t: 0, dur: .4, s: b }); lensPulse(tx, ty, 220, .5, .3, true); V.shake = Math.max(V.shake, .2); snd.hit(); }
      if (k.t >= k.dur + .05) u.bl.splice(b, 1); }
    // --- 3) the saw: the sigil under you becomes the colossal saw; it shreds everything around you, then all of it collapses into the void ---
    if (t >= 4.2) { const al = t > 6.0 ? Math.max(0, 1 - (t - 6.0) / .4) : 1;
      if (u.gh && u.gh.fx) u.gh.fx.group.position.set(ox, 0, oy);
      if (play && t >= 4.4 && !u.gd) { u.gd = true; u.gh = spawnGd('thousand-slashes', ox, oy, { r: 330, speed: 1.1, color: '#9aa0b0', opts: { duration: 2, detail: 2 }, rot: 0, max: 2 }); }
      if (play && t >= 4.6 && t < 5.4) { if (!u.grind) { u.grind = true; V.flash = Math.max(V.flash, .35); snd.boom(); snd.tone(120,980,.85,.085,"triangle"); snd.noise(.78,.085,420,3900); animStop(.06); } V.shake = Math.max(V.shake, .8);
        const ga = T * 9; sigGash(ox + Math.cos(ga) * sr, oy + Math.sin(ga) * sr, ox - Math.cos(ga) * sr, oy - Math.sin(ga) * sr, pal, 14);
        for (let q = 0; q < 6; q++) { const an = Math.random() * TAU; fx.p(ox + Math.cos(an) * sr, 26, oy + Math.sin(an) * sr, Math.cos(an) * rnd(150, 520), rnd(60, 320), Math.sin(an) * rnd(150, 520), rnd(.3, .7), rnd(3, 7), Math.random() < .4 ? [2.4, 2.4, 2.7] : pal.hot, 2, 1.2, 0, al); }
        for (const e of E) { if (e.dead || u.hitG.has(e.id) || dist2(e, P) > (sr + e.r) ** 2) continue; u.hitG.add(e.id); hit(e, md() * 9, ox, oy, 400); shards(e.x, e.y, 12, 420); } } }
    if (play && !u.boom && t >= 5.5) { u.boom = true; for (const e of E) { if (e.dead || dist2(e, P) > 1300 ** 2) continue; hit(e, md() * 8, ox, oy, 380); }   // collapse: everything falls into the void
      splitRotor(); heal(.15); gain(100);
    }
    if (t >= u.dur) { dropGd(u.gh); UL.splice(i, 1); RV.ult = 0; } else RV.ult = u.dur - t; }
}

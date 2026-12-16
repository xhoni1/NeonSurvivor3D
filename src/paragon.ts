import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { sigImpact, sigGash, sigScar, sigBlink } from './sig';
// Shadow Paragon — domain: null substrate. A living-ink assassin: black tendrils, a null halo, hairline white cracks.
// Core mechanic: NULL MARKS. Fists, beams and grips stack marks on enemies (up to 3); every Paragon hit does +20% per mark and
// Silent Collapse, Null Crush and the ultimate cash them in. Dash (5) and block (4) are unlocked from the start.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz, killHooks } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { PAL, ringBurst, gush, pop, lens, lensPulse, shellFx, runeRing, rift, slash, impact, eclipse } from './vfx';

let AP: any = { x: 0, y: 0 }; let errT = 0;
const pal = PAL.paragon;
export const PARAGON = { id: 'paragon', n: 'Shadow Paragon', c: 0x8ea0c8,
  d: 'Living ink and null energy. TAP: Null Fist, a void punch that collapses space. HOLD: Null Barrage, a flurry of warping fists. RMB: Oblivion Burst, a beam that erases; hold RMB for the Event Horizon sweep. Hits stack NULL MARKS that make every later hit stronger. Every level unlocks the next technique.' };
export const PSTAGES = [ // index = slot-1
  { n: 'Null Fist', s: 'Fist', d: '[1] LMB. A black ink arm punches; the impact distorts and collapses space in a cone, twice. Marks enemies. Hold LMB for Null Barrage, a flurry of warping fists.' },
  { n: 'Oblivion Burst', s: 'Burst', d: '[2] RMB. Compressed null energy fires as a beam that erases everything in a line and scars the ground. Hold RMB and release for the Event Horizon: the beam sweeps a huge arc.' },
  { n: 'Umbra Grip', s: 'Grip', d: 'Shadow hands erupt from the floor under up to five enemies, bind them in place and stack two marks.' },
  { n: 'Black Halo Core', s: 'Halo', d: 'A null halo rises behind you for 5s: it soaks damage and boosts your damage by 30%. When it ends it marks everything near you. Press E. Unlocked from the start.' },
  { n: 'Void Step', s: 'Step', d: 'Disappear into nothing and reappear beyond, leaving a trail of ink and cuts that mark what you cross. SHIFT too. Unlocked from the start.' },
  { n: 'Shadow Swarm', s: 'Swarm', d: 'Eight shadow clones ring the target and slash through it from every angle, one after another, then melt into ink.' },
  { n: 'Silent Collapse', s: 'Collapse', d: 'Mark the nearest enemy for erasure. The sound cuts out, space folds inward silently, and it collapses with no trace. Marks make it far deadlier.' },
  { n: 'Null Crush', s: 'Crush', d: 'A point of infinite pressure at your cursor drags everything in on black lightning and crushes it into nothing.' },
  { n: 'Dragon of Oblivion', s: 'Dragon', d: 'A dragon of living ink and white bone lines sweeps across the arena and breathes erasure that deletes whatever it touches.' },
];
const KCD = [0, .5, .65, 6, 8, 3, 9, 10, 11, 15];
const FREE = [4, 5];   // block and dash are unlocked from the start
export const PG: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: [0, .5, .65, 6, 8, 3, 9, 10, 11, 15], ult: 0, halo: 0, hp: 0, abs: 0 };
const FS: any[] = [], BM: any[] = [], GR: any[] = [], SW: any[] = [], CO: any[] = [], CR: any[] = [], DR: any[] = [], ST: any[] = [], NV: any[] = [], UL: any[] = [];

function soft() { V.eraseTime=0; PG.cd = PG.sp = PG.ult = PG.halo = PG.hp = PG.abs = 0; for (let i = 0; i < 10; i++) PG.k[i] = 0; FS.length = BM.length = GR.length = SW.length = CO.length = CR.length = DR.length = ST.length = NV.length = UL.length = 0; }
export function resetParagon() { PG.on = false; PG.st = 0; PG.mast = 0; soft(); }
export function keepParagon() { if (PG.on) soft(); }
export function takeParagon() { PG.on = true; PG.st = 2; soft(); while (FREE.includes(PG.st + 1)) PG.st++; G.blockSlot = 4; }
export function evolveParagon() { if (PG.st < PSTAGES.length) { PG.st++; while (FREE.includes(PG.st + 1)) PG.st++; } else PG.mast++; }

const cdm = () => cdMul() * Math.pow(.96, PG.mast);
const md = () => (22 + 3.7 * P.lv) * (1 + .15 * PG.mast) * (PG.halo > 0 ? 1.3 : 1);
export const paragonSlots = () => PSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? PG.cd : i === 1 ? PG.sp : PG.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .65 : PG.mx[i + 1] || 1, on: PG.st >= i + 1 || FREE.includes(i + 1) }));
const rdy = (n: number) => (PG.st >= n || FREE.includes(n)) && PG.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('paragon', n, AP); PG.mx[n] = KCD[n] * cdm(); PG.k[n] = PG.mx[n]; };
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
const dist2 = (a: any, b: any) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
const mark = (e: any, n = 1) => { e.nm = Math.min(3, (e.nm || 0) + n); e.nmT = 7; };
(G as any).pgMark = (e: any, n: number) => { if (PG.on) mark(e, n); };   /* the Null Barrage hold lives in holds.ts and marks through this */
/** every Paragon hit: +20% per null mark */
function hit(e: any, d: number, ox: number, oy: number, kb: number, mk = 0) { if (e.dead) return; d *= 1 + .2 * (e.nm || 0); if (mk) mark(e, mk); hurt(e, d, ox, oy, kb); }
function blast(x: number, y: number, R: number, d: number, big = false, mk = 0) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 260, mk); }
  NV.push({ x, y, R, t: 0, dur: .6, s: Math.random() * 9 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .3); gush(x, y, pal, big ? 30 : 14, big ? 360 : 240); snd.boom();
}
killHooks.push((e: any) => { if (PG.on && (e.nm || 0) > 0) heal(.01 * e.nm); });   // marked kills feed you
export function pAbsorb(dmg: number) {
  if (!PG.on || PG.halo <= 0 || PG.hp <= 0 || dmg <= 0) return dmg;
  const a = Math.min(PG.hp, dmg); PG.hp -= a; PG.abs += a; pop(P.x, P.y, 76, pal, .22); if (PG.hp <= 0) { PG.halo = 0; haloEnd(); } return dmg - a;
}
function haloEnd() { PG.hp = 0; blast(P.x, P.y, 300, md() * 1.5 + PG.abs, true, 1); PG.abs = 0; lensPulse(P.x, P.y, 420, 1, .7, true); }

const fxSlash = (x: number, y: number, a: number, L = 200, w = 1.1) => slash(x, y, a, L, w, pal);
/** a spreading pool of ink on the floor, with a hairline white ring */
const inkPool = (x: number, y: number, R: number, dur = .8) => NV.push({ ink: 1, x, y, R, t: 0, dur, s: Math.random() * 9 });
/** an ink tendril: a curling black ribbon with a hairline white edge */
function tendril(x: number, y: number, a: number, len: number, w: number, T: number, seed: number, env: number, lift = 30) {
  const fx = ctx.fx, pts: number[] = []; for (let j = 0; j <= 9; j++) { const u = j / 9, ca = a + Math.sin(u * 5 + T * 3 + seed) * .45 * u; pts.push(x + Math.cos(ca) * len * u, 14 + Math.sin(u * 3.14) * lift + u * lift * .4, y + Math.sin(ca) * len * u); }
  fx.rib(pts, w, 1, [0, 0, 0], .97 * env, 4, 0); fx.rib(pts, w * .22, .4, pal.hot, .65 * env, 0, 0);
}
/** a black shadow clone: smooth humanoid silhouette with a pale rim */
function shade(x: number, y: number, hd: number, env: number, T: number, sc = 1) {
  const fx = ctx.fx, c = Math.cos(hd), s = Math.sin(hd), body = [x, 2, y, x, 22 * sc, y, x + c * 4, 46 * sc, y + s * 4];
  fx.rib(body, 20 * sc, 9 * sc, pal.mid, .4 * env, 0, 0); fx.rib(body, 15 * sc, 7 * sc, [0, 0, 0], .98 * env, 4, 0); fx.rib(body, 2, 1, pal.hot, .55 * env, 0, 0);
  fx.p(x + c * 4, 56 * sc, y + s * 4, 0, 0, 0, .1, 22 * sc, [0, 0, 0], 0, 0, 0, .98 * env); fx.p(x + c * 8, 56 * sc, y + s * 8, 0, 0, 0, .1, 6, pal.hot, 4, 0, 0, env);
  fx.gnd(x, y, 24 * sc, [0, 0, 0], .8 * env, 3, T, 4, 0, .5);
}
/** the vertical null halo behind the head */
function halo(x: number, y: number, R: number, env: number, T: number) {
  const fx = ctx.fx, ring: number[] = []; for (let j = 0; j <= 36; j++) { const an = j / 36 * TAU; ring.push(x + Math.cos(an) * R, 120 + Math.sin(an) * R, y - 10); }
  fx.rib(ring, 16, 16, [0, 0, 0], .98 * env, 4, 0); fx.rib(ring, 22, 22, pal.mid, .3 * env, 0, 0); fx.rib(ring, 3, 3, pal.hot, .85 * env, 0, 0);
  const ob: number[] = []; for (let j = 0; j <= 36; j++) { const an = j / 36 * TAU + T * .8; ob.push(x + Math.cos(an) * R * 1.18, 120 + Math.sin(an) * R * 1.18, y - 10); }
  fx.rib(ob, 2, 2, pal.hot, .35 * env, 1, 0); for (let k = 0; k < 6; k++) { const an = T * 1.6 + k * 1.047; fx.p(x + Math.cos(an) * R, 120 + Math.sin(an) * R, y - 10, 0, 0, 0, .1, 12, pal.hot, 4, 0, 0, .8 * env); }
  lens(x, y, R * 1.4, .35 * env, true);
}

function step() {   // Void Step
  use(5); const q = aimPt(460), x0 = P.x, y0 = P.y, a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
  for (const e of E) { if (!e.dead && segDist(e.x, e.y, x0 + Math.cos(a) * L / 2, y0 + Math.sin(a) * L / 2, a, L / 2) < e.r + 58) { hit(e, md() * 2.2, x0, y0, 140, 1); fxSlash(e.x, e.y, a + rnd(-.9, .9)); } }
  ST.push({ x0, y0, x1: q.x, y1: q.y, t: 0, dur: .8, hd: a }); animPose('dash', a); animKick(a, 8); sigBlink(x0, y0, q.x, q.y, pal); sigGash(x0, y0, q.x, q.y, pal, 12); NV.push({ ink: 1, x: x0, y: y0, R: 130, t: 0, dur: .6, s: 1 }); lensPulse(x0, y0, 220, .8, .4, true);
  P.x = q.x; P.y = q.y; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .4); NV.push({ ink: 1, x: q.x, y: q.y, R: 150, t: 0, dur: .6, s: 4 }); lensPulse(q.x, q.y, 240, .9, .4, true);
  for (let k = 0; k < 4; k++) fxSlash(q.x, q.y, a + k * .8 + .3, 170, 1);
  V.shake = Math.max(V.shake, .25); snd.whoosh();
}
function fistImpact(f: any, big: boolean) {
  const ca = Math.cos(f.a), sa = Math.sin(f.a), ix = P.x + ca * 130, iy = P.y + sa * 130;
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > 290 + e.r) continue; const da = Math.atan2(dy, dx) - f.a; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > .75 && d > e.r + 60) continue; hit(e, f.d * (big ? 1.25 : 1), ix, iy, big ? 280 : 180, big ? 1 : 0); }
  NV.push({ x: ix, y: iy, R: big ? 210 : 150, t: 0, dur: .5, s: 2 }); lensPulse(ix, iy, big ? 340 : 240, big ? 1.1 : .8, .5, true); addShock(ix, iy, 10, big ? 900 : 600, big ? 1 : .7, .45); V.shake = Math.max(V.shake, big ? .55 : .3); impact(ix, iy, big ? .07 : .04, pal); sigImpact(ix, iy, big ? 190 : 120, pal, false, !big); if (big) { animStop(.05); animKick(f.a, 10); animZoom(.03); } snd.hit();
  for (let k = 0; k < (big ? 7 : 4); k++) { const an = f.a + (k - (big ? 3 : 1.5)) * .3 + rnd(-.1, .1), L = (big ? 260 : 190) * (.7 + Math.random() * .5); NV.push({ rift: 1, x: ix, y: iy, x2: ix + Math.cos(an) * L, y2: iy + Math.sin(an) * L, t: 0, dur: .7, s: Math.random() * 9 }); }
}
function crushLand(q: any) {
  const R = q.R * .55; let n = 0; for (const e of E) { if (e.dead || dist2(e, q) > (R + e.r) ** 2) continue; n++; hit(e, md() * 9 * q.m, q.x, q.y, 0); }
  NV.push({ x: q.x, y: q.y, R: q.R * 1.2, t: 0, dur: .8, s: 7 }); NV.push({ ink: 1, x: q.x, y: q.y, R: q.R, t: 0, dur: .9, s: 2 }); for (let k = 0; k < 12; k++) { const an = k / 12 * TAU, L = q.R * (.8 + Math.random() * .6); NV.push({ rift: 1, x: q.x, y: q.y, x2: q.x + Math.cos(an) * L, y2: q.y + Math.sin(an) * L, t: 0, dur: 1, s: Math.random() * 9 }); }
  lensPulse(q.x, q.y, q.R * 2.4, 1.3, .9, true); impact(q.x, q.y, .08, pal); sigImpact(q.x, q.y, q.R * 1.1, pal, true); sigScar(q.x, q.y, q.R * 1.3, pal, true);  animStop(.08); animZoom(.08); animKick(Math.atan2(q.y - P.y, q.x - P.x), 8); addShock(q.x, q.y, 12, 1000, 1.2, .6); V.shake = Math.max(V.shake, .85); gush(q.x, q.y, pal, 36, 400); snd.boom(); return n;
}

// Long torn ink strokes peel away from a single horizontal split.
function splitPage(age:number) {
  const f=ctx.fx, x=P.x, y=P.y;
  for(let i=0;i<42;i++){
    const t=Math.min(1,Math.max(0,(age-.012*(i%6))/(1.1+.17*(i%5))));
    if(t<=0 || t>=1) continue;
    const side=i%2?1:-1, spread=1-(1-t)**3;
    const offset=(Math.floor(i/2)-10)*71, lean=115*Math.sin(i*71);
    const length=410+440*(.5+.5*Math.sin(i*39));
    const pts:number[]=[];
    for(let j=0;j<=8;j++){
      const q=j/8, v=spread*(.18+.82*q);
      const dx=offset*(.42+.78*v)+lean*v+Math.sin(i*12+j*17)*18*v;
      pts.push(x+dx,10+95*Math.sin(q*Math.PI)*spread,y+side*v*length);
    }
    const a=(1-t*t), w=24+23*(i%4);
    f.rib(pts,w,1,[0,0,0],a,4,0);
    f.rib(pts,3,.4,pal.hot,.94*a,0,0);
  }
}

function eraseSweep(u:any, live:any[], play:boolean) {
  const f=ctx.fx, t=u.t;
  // Extend the line from the caster, sweep left to right, then snap back.
  const pos=t<3 ? -900*Math.min(1,(t-2.4)/.6)**2 :
    t<5 ? -900+900*(t-3) : 900*Math.max(0,1-(t-5)/.26)**2;
  const x=P.x+pos, y=P.y, span=1100*Math.min(1,(t-2.4)*4);
  const line=[x,24,y-span,x,24,y+span];
  f.rib(line,14,14,[0,0,0],1,4,0);
  f.rib(line,2,2,pal.hot,.95,0,0);
  lens(x,y,300,.6,false);
  if(!play || t<3 || t>=5.2) return;
  for(const e of live){
    if(e.x-P.x>Math.min(900,-900+900*(t-3))+20 || u.erased.has(e)) continue;
    u.erased.add(e);
    hurt(e,md()*40,x,y,0);
    NV.push({ ink:1,x:e.x,y:e.y,R:e.r+60,t:0,dur:.6,s:e.id%9 });
    for(let q=0;q<12;q++){
      f.p(e.x+rnd(-e.r,e.r),16+rnd(0,40),e.y+rnd(-e.r,e.r),rnd(-80,80),rnd(60,260),rnd(-80,80),1.1,9,[0,0,0],1,1.2,0,1);
    }
  }
}

export function startParagonUlt() { animPose('rise'); animZoom(.08); UL.push({ t: 0, dur: 7.2, erased: new Set(), fin: false }); PG.ult = 7.2; V.flash = Math.max(V.flash, .065); lensPulse(P.x, P.y, 600, 1, 1, true); snd.boom(); }

export function tickParagon(dt: number) { try { tickIn(dt); } catch (err) { V.eraseTime=0; FS.length = BM.length = GR.length = SW.length = CO.length = CR.length = DR.length = ST.length = NV.length = UL.length = 0; const n = performance.now(); if (n - errT > 1000) { errT = n; console.error('[Paragon]', err); } } }
function tickIn(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (PG.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (PG.on) for (const e of E) { const q: any = e; if (q.nm > 0 && !q.dead) { if (play) { q.nmT -= dt; if (q.nmT <= 0) q.nm = 0; } for (let k = 0; k < q.nm; k++) fx.gnd(q.x, q.y, q.r + 12 + k * 7, pal.hot, .5, 1, 0, 0, T * (1 + k), 1.1); } }
  if (play && PG.on) {
    PG.cd -= dt; PG.sp -= dt;
    // 1 — Null Fist
    if ((G.fire1 || pr(1) || G.auto) && PG.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 420)) { PG.cd = .5 * cdm(); infuse(1); techFx('paragon', 1, AP); const m = cm1(); FS.push({ t: 0, a: ang, d: md() * 1.5 * m, h1: false, h2: false }); animPose('lance', ang); animKick(ang, 5); snd.zap(); } }
    hold('paragon', dt, pal, ang, md(), AP);
    // 2 — Oblivion Burst / Event Horizon
    if (G.rdown && G.c2 > .25 && !G.auto) { const k = Math.min(1, G.c2 / 1.1); const hx = P.x + c * 40, hy = P.y + s * 40;   // charging: black petals fold inward around a sphere of null at the hand
      // Event Horizon charge: a black sphere grows at the hand while hairline streaks and chips are dragged inward; the floor shows the sweep arc it will cut
      const R0 = 120 * (1 - .35 * k) + 30, hs = (i: number) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
      for (let n = 0; n < 10; n++) { const ph = T * 1.4 + n * .37, pass = Math.floor(ph), u = ph - pass, an = n / 10 * TAU + hs(pass * 10 + n) * .6, r1 = R0 * (1.6 - 1.4 * u) + 20, r2 = r1 + 30 * (1 - u) + 8, pts = [hx + Math.cos(an) * r2, 30, hy + Math.sin(an) * r2, hx + Math.cos(an) * r1, 30, hy + Math.sin(an) * r1];
        fx.rib(pts, 8 * (1 - u * .5), 1.5, [0, 0, 0], .97, 4, 0); fx.rib(pts, 1.5, .5, pal.hot, .85 * (.3 + u * .7), 0, 0); }
      for (let q = 0; q < 3; q++) { const u = (T * 1.2 + q / 3) % 1; fx.gnd(hx, hy, R0 * (1.3 - u * 1.1) + 14, pal.mid, .16 * u * (.4 + k), 1, .1, 0, 0, 1.2); }
      fx.gnd(hx, hy, 18 + 34 * k, [0, 0, 0], .99, 3, T, 2, 0, 1.4); fx.gnd(hx, hy, 18 + 34 * k, [0, 0, 0], .99, 3, T, 5, 0, 1.5); fx.gnd(hx, hy, 24 + 36 * k, pal.mid, .45, 1, .2, 0, 0, 1.2); lens(hx, hy, 70 + 130 * k, .3 * k, true);
      for (let q = 0; q < 2; q++) { const an = Math.random() * TAU, rr = R0 * 1.5; fx.p(hx + Math.cos(an) * rr, 30 + rnd(-10, 10), hy + Math.sin(an) * rr, -Math.cos(an) * rr * 1.6, 0, -Math.sin(an) * rr * 1.6, .6, 4, Math.random() < .3 ? [2.4, 2.4, 2.7] : pal.hot, 1, 0, 0, .9); }
      if (k > .35) { const e = [-.95, .95], arc: number[] = []; for (let j = 0; j <= 24; j++) { const an = ang - .95 + 1.9 * j / 24; arc.push(P.x + Math.cos(an) * 700, 5, P.y + Math.sin(an) * 700); }
        fx.rib(arc, 9, 9, [0, 0, 0], .8 * k, 4, 0); fx.rib(arc, 1.4, 1.4, pal.hot, .6 * k, 0, 0);
        for (const sd of e) { const ln = [P.x + Math.cos(ang + sd) * 60, 5, P.y + Math.sin(ang + sd) * 60, P.x + Math.cos(ang + sd) * 700, 5, P.y + Math.sin(ang + sd) * 700]; fx.rib(ln, 8, 3, [0, 0, 0], .8 * k, 4, 0); fx.rib(ln, 1.3, .6, pal.hot, .6 * k, 0, 0); } } }
    if ((G.spReq || pr(2)) && PG.sp <= 0) { const big = G.spReq && G.cm2 > 1.15; PG.sp = (big ? 1.6 : .65) * cdm(); infuse(2); techFx('paragon', 2, AP); animPose('burst'); animZoom(big ? .07 : .04); if (!big) sigGash(P.x + c * 60, P.y + s * 60, P.x + c * 720, P.y + s * 720, pal, 16); else for (const k of [-.7, -.25, .25, .7]) sigGash(P.x + Math.cos(ang + k) * 60, P.y + Math.sin(ang + k) * 60, P.x + Math.cos(ang + k) * 700, P.y + Math.sin(ang + k) * 700, pal, 14); const m = cm2();
      BM.push({ a: ang, a0: ang, t: 0, dur: big ? 1.7 : .8, wind: big ? .4 : .25, big, d: md() * (big ? 5.5 : 4) * m, hit: new Set<number>(), seed: Math.random() * 9, sc: 0 }); snd.boom(); }
    { const m = Math.max(PG.cd, PG.sp); PG.cd = PG.sp = m; }
    for (let i = 3; i < 10; i++) PG.k[i] -= dt;
    if (PG.halo > 0) { PG.halo -= dt; if (PG.halo <= 0) haloEnd(); }
    // 3 — Umbra Grip
    if (pr(3) && rdy(3)) { use(3); const es = E.filter(e => !e.dead && dist2(e, P) < 620 ** 2).sort((a, b) => dist2(a, P) - dist2(b, P)).slice(0, 5); animPose('stomp'); for (const e of es) { mark(e, 2); GR.push({ e, t: 0, dur: 2.3, tk: 0, seed: Math.random() * 9 }); inkPool(e.x, e.y, e.r + 70, .7); sigImpact(e.x, e.y, e.r + 50, pal, false, true); } if (es.length) { lensPulse(P.x, P.y, 300, .6, .5, true); snd.boom(); } }
    // 4 — Black Halo Core (E)
    if (pr(4) && rdy(4)) { use(4); animPose('brace'); animZoom(.03); inkPool(P.x, P.y, 190, .9); sigImpact(P.x, P.y, 130, pal, false, true); PG.halo = 5; PG.hp = 70 + 10 * P.lv; PG.abs = 0; shellFx(P.x, P.y, 90, pal, 1.2, 9); snd.boom(); }
    // 5 — Void Step (SHIFT)
    if ((pr(5) || G.dashReq) && rdy(5)) step();
    // 6 — Shadow Swarm
    if (pr(6) && rdy(6)) { use(6); const tg = nearest(AP.x, AP.y, 600) || nearest(P.x, P.y, 600), q = tg ? { x: tg.x, y: tg.y } : aimPt(420); animPose('shiver'); inkPool(q.x, q.y, 230, .8); SW.push({ x: q.x, y: q.y, t: 0, dur: 2.6, n: 8, tk: 0, k: 0, a0: Math.random() * TAU, tg }); lensPulse(q.x, q.y, 260, .7, .6, true); snd.boom(); }
    // 7 — Silent Collapse
    if (pr(7) && rdy(7)) { use(7); const tg = nearest(AP.x, AP.y, 620) || nearest(P.x, P.y, 620); if (tg) { animPose('brace'); mark(tg, 1); CO.push({ e: tg, x: tg.x, y: tg.y, t: 0, dur: 1.3, done: false }); snd.boom(); } else PG.k[7] = 0; }
    // 8 — Null Crush
    if (pr(8) && rdy(8)) { use(8); const q = aimPt(540); animPose('brace'); animZoom(.04); CR.push({ x: q.x, y: q.y, t: 0, dur: 1.7, R: 210, m: 1, seed: Math.random() * 9 }); lensPulse(q.x, q.y, 320, .8, .8, true); snd.boom(); }
    // 9 — Dragon of Oblivion
    if (pr(9) && rdy(9)) { use(9); animPose('rise'); animZoom(.05); inkPool(P.x - c * 240, P.y - s * 240, 220, .9); sigGash(P.x - c * 240, P.y - s * 240, P.x + c * 910, P.y + s * 910, pal, 22); DR.push({ a: ang, ox: P.x - c * 240, oy: P.y - s * 240, t: 0, dur: 2.1, L: 1150, hist: [] as number[], hit: new Set<number>(), tk: 0, seed: Math.random() * 9 }); lensPulse(P.x, P.y, 400, .9, .8, true); snd.boom(); }
  }

  // ---- Null Fist: a gnarled ink arm punches twice; each impact folds space ----
  for (let i = FS.length - 1; i >= 0; i--) { const f = FS[i]; if (play) f.t += dt; const ca = Math.cos(f.a), sa = Math.sin(f.a), t = f.t, ex = t < .12 ? t / .12 : t < .26 ? 1 : t < .38 ? 1 - (t - .26) / .12 * .6 : 0, ext = t >= .26 && t < .5 ? Math.min(1, (t - .26) / .1) : ex;
    const reach = 40 + 150 * (t < .26 ? ex : ext), al = t < .55 ? 1 : 0, hx = P.x + ca * reach, hy = P.y + sa * reach;
    const arm = [P.x + ca * 10, 30, P.y + sa * 10, (P.x + hx) / 2, 38 + Math.sin(T * 30) * 3, (P.y + hy) / 2, hx, 34, hy]; fx.rib(arm, 36, 52, pal.mid, .35 * al, 0, 0); fx.rib(arm, 28, 44, [0, 0, 0], .98 * al, 4, 0);
    for (let k = 0; k < 6; k++) tendril(P.x + ca * 20 + sa * (k - 2.5) * 6, P.y + sa * 20 - ca * (k - 2.5) * 6, f.a + (k - 2.5) * .22, reach * .8, 7, T, k * 1.7 + i, al, 18);
    for (let k = -1; k <= 1; k++) { const kx = hx + ca * 18 - sa * k * 20, ky = hy + sa * 18 + ca * k * 20; fx.gnd(kx, ky, 20, [0, 0, 0], .99, 3, 0, k + 3, 0, 34); fx.gnd(kx, ky, 22, pal.hot, .55 * al, 1, .3, 0, 0, 1.3); }
    if (play && !f.h1 && t >= .12) { f.h1 = true; fistImpact(f, false); } if (play && !f.h2 && t >= .26) { f.h2 = true; fistImpact(f, true); }
    if (t >= .55) FS.splice(i, 1); }

  // ---- Oblivion Burst / Event Horizon: a black beam with a hairline white edge that erases and scars ----
  for (let i = BM.length - 1; i >= 0; i--) { const b = BM[i]; if (play) b.t += dt; const t = b.t, firing = t >= b.wind, u = (t - b.wind) / (b.dur - b.wind), env = firing ? Math.sin(Math.min(1, u) * 3.14) ** .5 : 0;
    if (b.big && firing) b.a = b.a0 - .95 + 1.9 * Math.min(1, u); const ca = Math.cos(b.a), sa = Math.sin(b.a), L = b.big ? 760 : 720, w = (b.big ? 50 : 60) * env;
    if (!firing) { const hx = P.x + Math.cos(b.a0) * 44, hy = P.y + Math.sin(b.a0) * 44, k = t / b.wind; fx.gnd(hx, hy, 14 + 22 * k, [0, 0, 0], .99, 3, T, 2, 0, 32); fx.gnd(hx, hy, 18 + 22 * k, pal.hot, .6, 1, .3, 0, T * 3, 1.2); lens(hx, hy, 90 * k, .6, true); }
    else { const bx = P.x + ca * 40, by = P.y + sa * 40, ex = P.x + ca * L, ey = P.y + sa * L, nx = -sa, ny = ca, jag = (o: number, ph: number) => { const pts: number[] = []; for (let j = 0; j <= 18; j++) { const q = j / 18, ofs = o + Math.sin(q * 26 + T * 40 + ph) * 3 * (1 + q); pts.push(bx + (ex - bx) * q + nx * ofs, 28, by + (ey - by) * q + ny * ofs); } return pts; };
      fx.rib([bx, 28, by, ex, 28, ey], w * 2.4, w * 2.1, pal.mid, .28 * env, 0, 0); fx.rib([bx, 28, by, ex, 28, ey], w * 1.5, w * 1.3, [0, 0, 0], .99 * env, 4, 0);
      fx.rib(jag(w * .78, 0), 3, 3, pal.hot, .85 * env, 0, 0); fx.rib(jag(-w * .78, 2), 3, 3, pal.hot, .85 * env, 0, 0); fx.rib(jag(w * .9, 5), 1.6, 1.6, pal.hot, .6 * env, 1, 0); fx.rib(jag(-w * .9, 7), 1.6, 1.6, pal.hot, .6 * env, 1, 0);
      { const bb = V.beam; bb.x1 = bx; bb.z1 = by; bb.x2 = ex; bb.z2 = ey; bb.s = .5 * env; }
      for (let q = 1; q <= 4; q++) lens(P.x + ca * L * q / 4.5, P.y + sa * L * q / 4.5, 90, .35 * env, true);
      for (let q = 0; q < 4; q++) { const uu = Math.random(); fx.p(P.x + ca * L * uu + nx * rnd(-w, w), rnd(14, 50), P.y + sa * L * uu + ny * rnd(-w, w), nx * rnd(-80, 80), rnd(30, 120), ny * rnd(-80, 80), .5, 8, pal.hot, 1, 1.2, 0, env); }
      if (play) { for (const e of E) { if (e.dead || b.hit.has(e.id)) continue; if (segDist(e.x, e.y, P.x + ca * L / 2, P.y + sa * L / 2, b.a, L / 2) < e.r + w * .7 + 10) { b.hit.add(e.id); hit(e, b.d, P.x, P.y, 160, 1); fx.burst(e.x, e.r, e.y, 6, 220, .4, 8, pal.hot, 2, .5); } }
        b.sc -= dt; if (b.sc <= 0) { b.sc = b.big ? .07 : .2; NV.push({ rift: 1, x: P.x + ca * 60, y: P.y + sa * 60, x2: ex, y2: ey, t: 0, dur: b.big ? 1.2 : 1.8, s: Math.random() * 9 }); }
        V.shake = Math.max(V.shake, .25 * env); } }
    if (t >= b.dur) BM.splice(i, 1); }

  // ---- Umbra Grip: shadow hands claw up from the ground ----
  for (let i = GR.length - 1; i >= 0; i--) { const g = GR[i], e = g.e; if (play) g.t += dt; const al = Math.min(1, g.t * 5, (g.dur - g.t) * 4 + .2);
    if (e.dead || g.t >= g.dur) { GR.splice(i, 1); continue; }
    if (play) { e.hold = Math.max(e.hold || 0, .25); e.sil = Math.max(e.sil, .5); g.tk -= dt; if (g.tk <= 0) { g.tk = .5; hit(e, md() * .5, e.x, e.y, 0); fx.burst(e.x, e.r, e.y, 3, 130, .4, 7, pal.hot, 2, .5); } }
    fx.gnd(e.x, e.y, e.r + 40, [0, 0, 0], .95 * al, 3, g.t, g.seed, 0, .8); fx.gnd(e.x, e.y, e.r + 38, pal.hot, .35 * al, 1, .2, 0, 0, 1.1);
    for (let h = 0; h < 6; h++) { const an = h / 6 * TAU + g.seed, bx = e.x + Math.cos(an) * (e.r + 44), by = e.y + Math.sin(an) * (e.r + 44), rise = Math.min(1, g.t * 4 - h * .08);
      if (rise <= 0) continue; for (let f = 0; f < 4; f++) { const pts: number[] = [], sp = (f - 1.5) * .3; for (let j = 0; j <= 6; j++) { const u = j / 6, ca = an + Math.PI + sp * u, curl = Math.sin(u * 3 + T * 2 + h) * .15; pts.push(bx + Math.cos(ca + curl) * (e.r + 40) * u * .8, 6 + Math.sin(u * 2.4) * 70 * rise, by + Math.sin(ca + curl) * (e.r + 40) * u * .8); }
        fx.rib(pts, 9, 1.6, [0, 0, 0], .96 * al, 4, 0); fx.rib(pts, 2, .5, pal.hot, .6 * al, 0, 0); } } }

  // ---- Shadow Swarm: eight black clones ring the target and take turns cutting through it ----
  for (let i = SW.length - 1; i >= 0; i--) { const w = SW[i]; if (play) w.t += dt; const al = Math.min(1, w.t * 4, (w.dur - w.t) * 3 + .2), cx = w.tg && !w.tg.dead ? w.tg.x : w.x, cy = w.tg && !w.tg.dead ? w.tg.y : w.y;
    fx.gnd(cx, cy, 200, [0, 0, 0], .5 * al, 3, T * .2, 6, 0, .6); runeRing(cx, cy, 190, .35 * al, pal, T, 10, 3);
    for (let k = 0; k < w.n; k++) { const an = w.a0 + k / w.n * TAU, sx = cx + Math.cos(an) * 180, sy = cy + Math.sin(an) * 180, me = (w.k % w.n) === k, lunge = me ? Math.min(1, (w.t % .28) / .1) : 0, lx = sx + (cx - sx) * 2 * Math.sin(lunge * 3.14 * .5) * (me ? 1 : 0), ly = sy + (cy - sy) * 2 * Math.sin(lunge * 3.14 * .5) * (me ? 1 : 0); shade(lx, ly, an + Math.PI, al, T, .95); }
    if (play) { w.tk -= dt; if (w.tk <= 0 && w.t < w.dur - .3) { w.tk = .28; const k = w.k % w.n, an = w.a0 + k / w.n * TAU, x0 = cx + Math.cos(an) * 190, y0 = cy + Math.sin(an) * 190, x1 = cx - Math.cos(an) * 190, y1 = cy - Math.sin(an) * 190; w.k++;
        for (const e of E) { if (e.dead) continue; if (segDist(e.x, e.y, (x0 + x1) / 2, (y0 + y1) / 2, an + Math.PI, 190) < e.r + 46) { hit(e, md() * 1.3, x0, y0, 120, 1); } }
        fxSlash(cx, cy, an + Math.PI, 300, 1.3); sigGash(x0, y0, x1, y1, pal, 10); animStop(.03); NV.push({ x: cx, y: cy, R: 70, t: 0, dur: .3, s: k }); snd.hit(); V.shake = Math.max(V.shake, .15); }
      if (w.t >= w.dur) { NV.push({ ink: 1, x: cx, y: cy, R: 240, t: 0, dur: .8, s: 9 }); lensPulse(cx, cy, 380, .8, .6, true); SW.splice(i, 1); } } }

  // ---- Silent Collapse: the sound cuts out, space folds in without a sound, and the target is simply gone ----
  for (let i = CO.length - 1; i >= 0; i--) { const o = CO[i]; if (play) o.t += dt; const e = o.e; if (!e.dead) { o.x = e.x; o.y = e.y; if (play) { e.hold = Math.max(e.hold || 0, .25); e.sil = Math.max(e.sil, .9); } }
    const k = Math.min(1, o.t / o.dur);
    if (!o.done) { V.vig = Math.max(V.vig, .3 + .5 * k); lens(o.x, o.y, 160 * (1 - k * .7) + 30, .9 * k, true); fx.gnd(o.x, o.y, 90 * (1 - k * .75) + 8, [0, 0, 0], .99, 3, 0, 5, 0, 40); fx.gnd(o.x, o.y, 100 * (1 - k * .75) + 10, pal.hot, .45 * k, 1, .2, 0, 0, 1.2);
      for (let n = 0; n < 8; n++) { const an = n / 8 * TAU + T * 2, rr = 200 * (1 - k) + 12, pts = [o.x + Math.cos(an) * rr * 1.6, 8, o.y + Math.sin(an) * rr * 1.6, o.x + Math.cos(an) * rr, 8, o.y + Math.sin(an) * rr]; fx.rib(pts, 1.6, 1.6, pal.hot, .7 * k, 0, 0); } }
    if (play && !o.done && o.t >= o.dur) { o.done = true; const nm = e.nm || 0; if (!e.dead) hit(e, md() * (11 + 5 * nm), o.x, o.y, 0); for (const q of E) { if (q.dead || q === e || dist2(q, o) > 300 ** 2 || !(q.nm > 0)) continue; hit(q, md() * 3.5, o.x, o.y, 160); }
      slash(o.x, o.y, .78, 360, 1.6, pal); slash(o.x, o.y, -.78, 360, 1.6, pal); sigScar(o.x, o.y, 170, pal, true); animStop(.08); animSlow(.5, .3); animZoom(.06); NV.push({ ink: 1, x: o.x, y: o.y, R: 190, t: 0, dur: .9, s: 3 }); lensPulse(o.x, o.y, 360, 1, .7, true); V.shake = Math.max(V.shake, .35);
      for (let n = 0; n < 24; n++) fx.p(o.x + rnd(-20, 20), 20 + rnd(0, 30), o.y + rnd(-20, 20), rnd(-60, 60), rnd(80, 240), rnd(-60, 60), 1, 9, pal.hot, 1, 1.5, 0, .9); }   // it comes apart into squares of nothing, and no sound plays
    if (o.t >= o.dur + .9) CO.splice(i, 1); }

  // ---- Null Crush: a point of infinite pressure; black lightning drags everything in ----
  for (let i = CR.length - 1; i >= 0; i--) { const q = CR[i]; if (play) q.t += dt; const k = Math.min(1, q.t / q.dur), R = q.R * (1 - .55 * k), al = Math.min(1, q.t * 5);
    fx.gnd(q.x, q.y, R * 1.2, pal.mid, .25 * al, 0, 0, 0, 0, .7); fx.gnd(q.x, q.y, R * .5, [0, 0, 0], .99 * al, 3, T * .3, q.seed, 0, 40); fx.gnd(q.x, q.y, R * .52, pal.hot, .6 * al, 1, .3, 0, T * 2, 1.25); lens(q.x, q.y, R * 2, .9 * al, true);
    for (let r2 = 0; r2 < 3; r2++) { const u = (T * 1.2 + r2 / 3) % 1; fx.gnd(q.x, q.y, R * (1.5 - u * 1.2), pal.hot, .45 * u * al, 1, .1, 0, 0, 1); }
    for (let b = 0; b < 5; b++) { const an = Math.random() * TAU, pts: number[] = []; for (let j = 0; j <= 7; j++) { const u = j / 7, rr = R * (1.5 - 1.1 * u); pts.push(q.x + Math.cos(an + (Math.random() - .5) * .25) * rr, 20 + (Math.random() - .5) * 10, q.y + Math.sin(an + (Math.random() - .5) * .25) * rr); } fx.rib(pts, 3, 1.5, pal.hot, .8 * al, 1, 0); }
    if (play) { for (const e of E) { if (e.dead) continue; const dx = q.x - e.x, dy = q.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (q.R * 1.7 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; if (e.type < 4) { const f = 420 * dt * (.4 + k); e.x += dx / d * Math.min(d, f); e.y += dy / d * Math.min(d, f); } e.sil = Math.max(e.sil, .5); }
      if (q.t >= q.dur) { crushLand(q); CR.splice(i, 1); } } }

  // ---- Dragon of Oblivion ----
  for (let i = DR.length - 1; i >= 0; i--) { const d = DR[i]; if (play) d.t += dt; const u = Math.min(1, d.t / d.dur), ca = Math.cos(d.a), sa = Math.sin(d.a), nx = -sa, ny = ca, al = Math.min(1, d.t * 4, (d.dur - d.t) * 3 + .1);
    const lat = Math.sin(u * 9 + d.seed) * 90, hx = d.ox + ca * d.L * u + nx * lat, hy = d.oy + sa * d.L * u + ny * lat, hh = 50 + Math.sin(u * 6) * 18;
    if (play) { d.hist.push(hx, hy, hh); if (d.hist.length > 120) d.hist.splice(0, 3); }
    const n = d.hist.length / 3 | 0, pts: number[] = [];
    for (let j = n - 1; j >= 0; j -= 2) pts.push(d.hist[j * 3], d.hist[j * 3 + 2], d.hist[j * 3 + 1]);
    if (pts.length >= 6) { fx.rib(pts, 56 * al, 4, pal.mid, .3 * al, 0, 0); fx.rib(pts, 44 * al, 3, [0, 0, 0], .98 * al, 4, 0); fx.rib(pts, 3.5, .5, pal.hot, .75 * al, 0, 0);
      for (let j = 0; j < pts.length - 3; j += 6) { const px = pts[j], py = pts[j + 1], pz = pts[j + 2], sz2 = 26 * (1 - j / pts.length); fx.rib([px, py, pz, px, py + sz2 + 10, pz], 6, 1, [0, 0, 0], .95 * al, 4, 0); fx.rib([px, py + 2, pz, px, py + sz2 + 8, pz], 1.4, .4, pal.hot, .6 * al, 0, 0); }   // spine
      const sx = pts[18] ?? pts[0], sy = pts[19] ?? pts[1], sz3 = pts[20] ?? pts[2], flap = Math.sin(T * 9 + d.seed); for (const sd of [-1, 1]) for (let f = 0; f < 4; f++) { const wp: number[] = []; for (let j = 0; j <= 6; j++) { const q = j / 6, spread = .5 + f * .3; wp.push(sx + nx * sd * (60 + 150 * q) * Math.cos(spread * .5) - ca * q * (50 + f * 40), sy + 20 + Math.sin(q * 2) * 60 + flap * 40 * q, sz3 + ny * sd * (60 + 150 * q) * Math.cos(spread * .5) - sa * q * (50 + f * 40)); } fx.rib(wp, 12, 1.5, [0, 0, 0], .95 * al, 4, 0); fx.rib(wp, 2, .4, pal.hot, .6 * al, 0, 0); } }
    const open = u > .15 && u < .92 ? 1 : .3; { const m1 = [hx, hh + 4, hy, hx + ca * 54, hh + 14 * open, hy + sa * 54], m2 = [hx, hh - 4, hy, hx + ca * 54, hh - 14 * open, hy + sa * 54]; fx.rib(m1, 26, 3, [0, 0, 0], .98 * al, 4, 0); fx.rib(m2, 22, 3, [0, 0, 0], .98 * al, 4, 0); fx.p(hx + ca * 10 + nx * 8, hh + 12, hy + sa * 10 + ny * 8, 0, 0, 0, .1, 12, pal.hot, 4, 0, 0, al); fx.p(hx + ca * 10 - nx * 8, hh + 12, hy + sa * 10 - ny * 8, 0, 0, 0, .1, 12, pal.hot, 4, 0, 0, al); }
    if (u > .15 && u < .92) { const bl = 330; for (let f = -2; f <= 2; f++) { const bp = [hx + ca * 50, hh, hy + sa * 50, hx + Math.cos(d.a + f * .13) * bl, 20, hy + Math.sin(d.a + f * .13) * bl]; fx.rib(bp, 18, 70, [0, 0, 0], .9 * al, 4, 0); fx.rib(bp, 2, 4, pal.hot, .7 * al, 1, 0); }
      for (let q = 0; q < 6; q++) { const uu = Math.random(); fx.p(hx + ca * (60 + bl * uu) + nx * rnd(-1, 1) * 80 * uu, rnd(10, 50), hy + sa * (60 + bl * uu) + ny * rnd(-1, 1) * 80 * uu, 0, rnd(0, 40), 0, .35, 9, pal.hot, 1, 1, 0, al); } fx.gnd(hx + ca * 260, hy + sa * 260, 110, [0, 0, 0], .6 * al, 3, T, d.seed, 0, .6); lens(hx + ca * 200, hy + sa * 200, 150, .5 * al, true);
      if (play) { d.tk -= dt; const tick = d.tk <= 0; if (tick) d.tk = .12; for (const e of E) { if (e.dead) continue; const ex = e.x - hx, ey = e.y - hy, al2 = ex * ca + ey * sa, lt = Math.abs(-ex * sa + ey * ca); if (al2 > 20 && al2 < bl + e.r && lt < 40 + .36 * al2 + e.r) { if (tick) hit(e, md() * 1.1, hx, hy, 40, d.hit.has(e.id) ? 0 : 1); d.hit.add(e.id); e.sil = Math.max(e.sil, .7); } } V.shake = Math.max(V.shake, .15); } }
    if (u >= 1) { sigScar(hx, hy, 260, pal, true); animStop(.06); NV.push({ ink: 1, x: hx, y: hy, R: 260, t: 0, dur: .9, s: 5 }); lensPulse(hx, hy, 380, .9, .6, true); DR.splice(i, 1); } }

  // ---- Halo, void-step trails, ink pools, shock rings, space tears ----
  if (PG.on && PG.halo > 0) { const k = Math.min(1, PG.halo, 1); halo(P.x, P.y, 70, k, T); fx.gnd(P.x, P.y, 90, [0, 0, 0], .4 * k, 3, T * .1, 3, 0, 30); }
  for (let i = ST.length - 1; i >= 0; i--) { const s2 = ST[i]; if (play) s2.t += dt; const u = s2.t / s2.dur; if (u >= 1) { ST.splice(i, 1); continue; } const al = 1 - u, dx = s2.x1 - s2.x0, dy = s2.y1 - s2.y0, pts: number[] = []; for (let j = 0; j <= 10; j++) { const q = j / 10, w = Math.sin(q * 3.14) * 16 * Math.sin(q * 20 + s2.t * 10); pts.push(s2.x0 + dx * q - dy * .01 * w, 26 + Math.sin(q * 3.14) * 30, s2.y0 + dy * q + dx * .01 * w); }
    fx.rib(pts, 60 * al, 6, [0, 0, 0], .96 * al, 4, 0); fx.rib(pts, 4, 1, pal.hot, .8 * al, 0, 0); for (const g of [0, .35, .7]) shade(s2.x0 + dx * g * .5, s2.y0 + dy * g * .5, s2.hd, Math.max(0, al - g * .6) * .8, T, 1); if (Math.random() < .8) { const q = Math.random(); fx.p(s2.x0 + dx * q, 24, s2.y0 + dy * q, rnd(-60, 60), rnd(20, 100), rnd(-60, 60), .6, 8, pal.hot, 1, 1.4, 0, al); } }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = n.t / n.dur; if (p >= 1) { NV.splice(i, 1); continue; } if (p < 0) continue;
    if (n.rift) rift(n.x, n.y, n.x2, n.y2, pal, 1 - p * p, 8, n.s, Math.min(1, p * 5)); else if (n.ink) { fx.gnd(n.x, n.y, n.R * (.4 + .6 * p), [0, 0, 0], .95 * (1 - p), 3, p, n.s, 0, .7); fx.gnd(n.x, n.y, n.R * (.5 + .6 * p), pal.hot, .4 * (1 - p), 1, 0, 0, 0, 1); } else ringBurst(n.x, n.y, n.R, p, pal); }

  // ---- Null Erase (ultimate): the world flips to silver-gray, everything is reduced to black silhouettes, cracked, and deleted in one silent sweep ----
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) { u.t += dt; P.inv = Math.max(P.inv, .3); } const t=u.t, T=t;
    V.eraseTime=t;
    const inv = t < .9 ? 0 : t < 1.3 ? (t - .9) / .4 : t < 5.9 ? 1 : Math.max(0, 1 - (t - 5.9) / 1.1), dark = t < .9 ? t / .9 : Math.max(0, 1 - (t - .9) / .3);
    fx.gnd(P.x, P.y, 950, [0, 0, 0], .6 * dark, 3, T * .05, 3, 0, .5);
    if (t < .9) { for (let q = 0; q < 12; q++) { const an = q / 12 * TAU + T * .5, L = 900 * (1 - t / .9) + 60; tendril(P.x + Math.cos(an) * L, P.y + Math.sin(an) * L, an + Math.PI, L * .7, 18, T, q, 1, 60); } }
    if (inv > 0) for (let q = 0; q < 3; q++) fx.gnd(P.x, P.y, 2400 - q * 500, [.44, .48, .55], .54 * inv, 0, 0, 0, 0, .35 + q * .02);   /* silver-gray floor: stacked soft glows (ground glows are additive; enemies stay black silhouettes on top) */
    if (play && t >= .9 && !u.f1) { u.f1 = true; V.flash = Math.max(V.flash, .075); lensPulse(P.x, P.y, 900, 1.2, .8, true); addShock(P.x, P.y, 12, 1400, 1.2, .5); }
    if (t > 1.2 && t<5.3) { halo(P.x, P.y, 120 + 30 * Math.min(1, (t - 1.2)), Math.min(1, (t - 1.2) * 2) * Math.min(1,(5.3-t)/.65), T);
      const env = Math.min(1, (t - 1.2) * 1.5) * Math.min(1,(5.3-t)/.65); for (let q = 0; q < 14; q++) { const an = Math.PI * (q / 14 * 2) + Math.sin(T * .6 + q) * .15; tendril(P.x, P.y, an, 420 + 160 * Math.sin(q * 2.3), 22, T, q * 1.3, env, 140); } }
    const live = E.filter(e => !e.dead && dist2(e, P) < 1300 ** 2);
    if (play && t < 5.4) for (const e of live) { e.hold = Math.max(e.hold || 0, .3); e.sil = Math.max(e.sil, inv); }
    if (t > 1.4 && t < 5.2) for (const e of live.slice(0,64)) { if(u.erased.has(e)) continue; const k = Math.min(1, (t - 1.4) / 2), cr = 3 + (k * 5 | 0); for (let q = 0; q < cr; q++) { const an = q / cr * TAU + e.id * .7, L = (e.r + 40) * (.4 + k * 1.1); const pts: number[] = []; for (let j = 0; j <= 5; j++) { const uu = j / 5; pts.push(e.x + Math.cos(an + Math.sin(uu * 9 + q) * .25) * L * uu, 20 + uu * 20, e.y + Math.sin(an + Math.sin(uu * 9 + q) * .25) * L * uu); } fx.rib(pts, 3, .6, [0, 0, 0], .95 * inv, 4, 0); } }
    if(t>=2.4 && t<5.3) eraseSweep(u,live,play);
    if(play && t>=4.47 && !u.pull){
      u.pull=true;
      snd.tone(340,34,.49,.12,'triangle');
    }
    if(play && !u.fin && t>=5.3){
      u.fin=true;
      animStop(.08); animZoom(.12); animPose('burst');
      for(const e of E){
        if(!e.dead && dist2(e,P)<=1300**2) hurt(e,md()*12,P.x,P.y,300);
      }
      sigGash(P.x-900,P.y,P.x+900,P.y,pal,48);
      V.shake=Math.max(V.shake,1.4);
      snd.boom(); snd.noise(.46,.16,6700,140); snd.tone(86,21,1.4,.24);
      heal(.15);
    }
    if(u.fin) splitPage(t-5.3);
    if(t>=u.dur){ UL.splice(i,1); PG.ult=0; V.eraseTime=0; }
    else PG.ult=u.dur-t;
  }
}

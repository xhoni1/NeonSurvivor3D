import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Claws of Anguish — blood power. Each numbered ability is a skill you CAST with its key (1-9). LMB = skill 1, RMB = skill 2.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigVeins, sigDrain, sigGash, sigScar } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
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

function hit(e: any, d: number, ox: number, oy: number, kb: number, bleed = false, stagger = true) {
  if (e.dead) return;
  hurt(e, d, ox, oy, kb); if (bleed) { e.bleed = 3.5; if (stagger) animStop(.045); }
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
// The tallest central thorn is the last to go dark. Each holds two seconds.
const thornOrder = [0, 2, 4, 6, 5, 3, 1];
function drawCrown(age: number, alpha: number) {
  const fold = Math.min(1, Math.max(0, 1-G.qn/.42))**2;
  const fx = ctx.fx, h = (100 + 4*Math.sin(age*3))*(1-fold) + 18*fold, y = P.y - 24*(1-fold);
  const band: number[] = [];
  for (let j = -3; j <= 3; j++) {
    const u = j/3, x = P.x + j*17*(1-fold), z = y - 9*u*u*(1-fold);
    const lit = Math.min(1, Math.max(0, (G.qn - thornOrder[j+3]*2)*4));
    const len = (j === 0 ? 48 : 26 + (Math.abs(j)%2)*9) * (.4 + .6*lit);
    const tx = x + u*10*(1-fold), ty = h + len*(1-fold);
    band.push(x,h,z);
    const tip = [x,h,z, x + u*2,h + len*.52,z-5, tx,ty,z-12];
    stroke(tip, 12, .6, pal, alpha*(.18+.76*lit), 0, 1.55);
    if (lit > 0) fx.p(tx,ty,z-12,0,0,0,.07, j===0 ? 13 : 8,pal.hot,4,0,0,alpha*lit);
  }
  stroke(band, 6, 6, pal, alpha, 0, 1.6);
}

// Pin the lash to the damage cone at cast time, even during a dash.
function wingLash(w: any) {
  const k = Math.min(1, w.t/.16), fade = Math.max(0, 1-Math.max(0,w.t-.16)/.24);
  for (let i = -3; i <= 3; i++) {
    const a = w.a + i*.26, reach = (360-9*Math.abs(i))*(1-.55*(1-k)**3);
    const path: number[] = [];
    for (let j = 0; j <= 7; j++) {
      const u = j/7, r = 62 + (reach-62)*u;
      const b = a + w.side*.35*(1-u)**2 + i*.055*(1-u);
      path.push(w.x + Math.cos(b)*r, 16+18*Math.sin(u*Math.PI), w.y + Math.sin(b)*r);
    }
    stroke(path, 21, 1, pal, fade*.84, .65, 1.6);
  }
}

// A wave of curved thorns travels out from the cast, leaving the centre clear.
function thornWave(n: any, p: number) {
  const progress = 1-(1-p)**3, radius = 62 + (n.R-62)*progress;
  const alpha = Math.min(1, p*12, (1-p)*2);
  for (let j = 0; j < 14; j++) {
    const a = TAU*j/14, side = j%2 ? 1 : -1;
    const path: number[] = [];
    for (let k = 0; k <= 6; k++) {
      const u = k/6, b = a + side*.19*(1-u)**2, r = radius*(.52+.48*u);
      path.push(n.x + Math.cos(b)*r, 8 + (n.final ? 80 : 44)*u*u, n.y + Math.sin(b)*r);
    }
    stroke(path, n.final ? 27 : 18, .8, pal, alpha*.86, .5, 1.7);
  }
}

// Draw the seven crown points down to one seed, then split the floor along the same axes.
function crownCollapse(u: number) {
  const fx = ctx.fx, radius = 36 + 360*(1-u*u), alpha = Math.min(1, u*5);
  fx.gnd(P.x, P.y, radius*.82, [0,0,0], .56*alpha, 3, 0, 4, 0, .6);
  for (let j=0; j<7; j++) {
    const a = j*TAU/7 - Math.PI/2, path: number[] = [];
    for (let k=0; k<=8; k++) {
      const v = k/8, b = a + v*v*(1-u)*.92, r = radius*(.55+.45*v);
      path.push(P.x+Math.cos(b)*r, 8+v*65*(1-u), P.y+Math.sin(b)*r);
    }
    stroke(path, 20, 1, pal, alpha, .45, 1.8);
  }
  fx.gnd(P.x,P.y,radius,pal.core,.52*alpha,1,.1,0,0,1);
}

// The folded wings tear open into two enormous fans, then molt into falling embers.
function bloodWings(t: number) {
  const f = ctx.fx, x = P.x, y = P.y;
  const core = Math.max(0,1-t/.78)**2, burst = 1-(1-Math.min(1,t/.44))**3;
  if (core>0) {
    f.orb(x,32,y,34+330*burst,pal.core,.47*core,2,t,7);
    f.pil(x,y,78+60*burst,1120,pal.mid,.75*core,t,3);
    f.pil(x,y,29,1350,pal.core,.58*core,t,4);
  }
  for (const side of [-1,1]) for (let j=0; j<13; j++) {
    const age=t-.016*j;
    if (age<=0 || age>1.26) continue;
    const v=j/12, open=1-(1-Math.min(1,age/.38))**3;
    const fade=Math.min(1,age*14,(1.26-age)*1.45);
    const reach=(795-335*v)*open, path:number[]=[];
    for(let k=0;k<=10;k++){
      const u=k/10, curl=Math.sin(u*Math.PI);
      const spread=(1-.4*v)*u+.22*curl;
      const h=20+open*(78*curl+u*u*(215-170*v))*fade;
      path.push(x+side*(46+reach*spread), h, y+reach*((v-.55)*1.3*u-.18*curl)+120*u*(1-fade));
    }
    f.rib(path,44,1,[0,0,0],.6*fade,4,.65);
    stroke(path,32,1,pal,.9*fade,.58,1.85);
    f.rib(path,3.5,.4,pal.hot,.55*fade,0,1);
  }
  // The outer pressure front fractures into seven scallops matching the crown.
  for (let j=0;j<3;j++) {
    const u=(t-j*.18)/1.13;
    if (u<=0 || u>=1) continue;
    const r=54+(1060-158*j)*(1-(1-u)**3), a=(1-u)**1.6, path:number[]=[];
    for(let i=0;i<=84;i++){
      const angle=i*TAU/84, tooth=Math.sin(7*angle+j+u*3);
      const radius=r*(1+.063*tooth);
      path.push(x+Math.cos(angle)*radius,18+26*tooth*tooth,y+Math.sin(angle)*radius);
    }
    f.rib(path,47,47,pal.mid,.45*a);
    f.rib(path,11,11,pal.core,.76*a);
    f.rib(path,2,2,pal.hot,.85*a);
  }
}

// Active waves follow the Queen. Floor cuts and ejected debris stay where they landed.
function shatteredCrown(n: any, play: boolean) {
  const fx = ctx.fx, t = n.t;
  bloodWings(t);
  if (t < .58) thornWave(n,t/.58);
  if (play && !n.molt && t>=.42) {
    n.molt=true;
    addShock(n.x,n.y,90,1500,1.18,.6);
    snd.noise(.54,.09,2900,160); snd.tone(68,27,.85,.16,'sine');
    for (const side of [-1,1]) for (let j=0;j<84;j++) {
      const d=rnd(100,620);
      fx.p(n.x+side*d,rnd(65,225),n.y+rnd(-245,205),side*rnd(40,270),
        rnd(80,330),rnd(-130,130),rnd(.72,1.45),rnd(7,18),j%4 ? pal.core : pal.hot,
        j%3 ? 5.4 : 2,.8,-680,.9);
    }
  }
  for (let wave=0; wave<2; wave++) {
    const elapsed = t - wave*.24;
    if (elapsed < 0) continue;
    if (play && !n.waves[wave]) {
      n.waves[wave] = true;
      if (wave) {
        snd.noise(.62,.13,1350,85); snd.tone(91,34,.66,.18,'triangle');
        addShock(n.x,n.y,120,1050,.8,.48); V.shake = Math.max(V.shake,.65);
      }
      for (let j=0; j<7; j++) {
        const a = (j+wave*.5)*TAU/7 - Math.PI/2, c = Math.cos(a), s = Math.sin(a);
        const r = wave ? 395 : 208, x = n.x+c*r, y = n.y+s*r;
        sigGash(n.x+c*(r-148), n.y+s*(r-148), x+c*135, y+s*135, pal, wave ? 14 : 22);
        for (let k=0; k<14; k++) {
          const b = a+rnd(-.5,.5), speed = rnd(75,310);
          fx.p(x,8,y,Math.cos(b)*speed,rnd(130,470),Math.sin(b)*speed,
            rnd(.55,1.15),rnd(7,22),k%4 ? pal.core : pal.hot,k%3 ? 5.4 : 2,.65,-740,.84);
        }
      }
    }
    const rise = 1-(1-Math.min(1,elapsed/.17))**3;
    const fade = Math.max(0,1-Math.max(0,elapsed-.27)/.83);
    if (!fade || !rise) continue;
    for (let j=0; j<7; j++) {
      const a = (j+wave*.5)*TAU/7 - Math.PI/2, c = Math.cos(a), s = Math.sin(a);
      const r = wave ? 395 : 208, x = n.x+c*r, y = n.y+s*r;
      const height = (wave ? 230 : 325)*rise*fade*(.89+.11*Math.cos(j*3));
      fx.gnd(x,y,85+65*(1-fade),[0,0,0],.85*fade,3,a,j,0,.7);
      const path: number[] = [];
      for (let k=0; k<=9; k++) {
        const u = k/9, reach = rise*(132*u-95*u**3), bend = 38*u*u*(wave ? 1 : -1);
        path.push(x+c*reach-s*bend, 4+height*u, y+s*reach+c*bend);
      }
      fx.rib(path,65,1,[0,0,0],.42*fade,4);
      stroke(path, wave ? 39 : 54, .8, pal, fade, 0, 1.5);
      fx.rib(path,5,.5,pal.hot,.62*fade,0,1);
    }
  }
}

function fxCrownBurst() {
  for (let j=0;j<154;j++) {
    const a=j*TAU/154, v=rnd(420,1320), c=Math.cos(a), s=Math.sin(a);
    ctx.fx.p(P.x+c*40,18,P.y+s*40,c*v,rnd(75,420),s*v,rnd(.55,1.28),
      rnd(7,20),j%5 ? pal.core : pal.hot,j%3 ? 2 : 5.4,.72,-630,.92);
  }
}

function queenNova(R: number, mul: number, final = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) hit(e, bd() * mul, P.x, P.y, 420, true, false); }
  NV.push({ queen: true, final, waves: [false,false], x: P.x, y: P.y, R, t: 0, dur: final ? 1.6 : .7 });
  animPose(final ? 'burst' : 'rise'); animZoom(final ? .075 : .05); animStop(final ? .085 : .045);
  sigVeins(P.x, P.y, final ? 285 : 220, pal, final ? 1.8 : 1.15);
  if (final) {
    animSlow(.45,.36); animZoom(.105);
    V.flash=Math.max(V.flash,.38);
    fxCrownBurst();
    sigScar(P.x, P.y, 300, pal, true);
    spawnGd('magma-fissure', P.x, P.y, {r: 305, color: '#a30920', speed: 1.25, life: 1.6, max: 2});
    snd.tone(78,29,.95,.23,'sine'); snd.noise(.48,.14,3300,130);
    V.shake = Math.max(V.shake,1.05);
  }
  addShock(P.x, P.y, 10, R*2, .85, .6); lensPulse(P.x, P.y, R, .65, .55, true);
  gush(P.x, P.y, pal, 38, 380); splat(P.x, P.y, 175, pal); V.shake = Math.max(V.shake, .65); snd.boom();
}
/** Coronation: a blood nova throws everything back, then for 14s you reign: wing lashes, blood blades, impaling spikes, blood rain, 2x damage, fast cooldowns, invulnerable */
export function startQueen() { G.qn = QD; Q.wt = .3; Q.et = 1; Q.at = 0; Q.sw.length = Q.ex.length = 0; Q.side = 1; Q.rain = 0; Q.closing = false; P.hp = Math.min(P.mhp, P.hp + P.mhp * .3); queenNova(560, 9); }
export const clawsSlots = () => STAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, C.cd[i + 1]), max: C.mx[i + 1] || 1, on: C.st >= i + 1 || FREE.includes(i + 1) }));

export function tickClaws(dt: number) {
  tickStains(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001;
  if (G.qn > 0) {
    const env = Math.min(1, G.qn * 2, (QD - G.qn) * 3);
    if (play) { G.qn -= dt; P.inv = Math.max(P.inv, .05); heal(P.mhp * .04 * dt);
      Q.at -= dt; if (Q.at <= 0) { Q.at = .2; for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (150 + e.r) ** 2) hit(e, bd() * .9, P.x, P.y, 140, true, false); } }   // blood blades shred whatever is close
      Q.wt -= dt; if (Q.wt <= 0) { Q.wt = .55; const tg = nearest(P.x, P.y, 420); if (tg) { const a0 = Math.atan2(tg.y - P.y, tg.x - P.x); Q.side *= -1; Q.sw.push({ x: P.x, y: P.y, side: Q.side, a: a0, t: 0 });   // wing lash toward the nearest enemy
          for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy > (360 + e.r) ** 2) continue; let da = Math.atan2(dy, dx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < .85) { hit(e, bd() * 3.4, P.x, P.y, 300, true, false); heal(P.mhp * .004); } }
          addShock(P.x, P.y, 10, 360, .35, .35); V.shake = Math.max(V.shake, .14); } }
      Q.et -= dt; if (Q.et <= 0) { Q.et = 2.2; const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 560 * 560).sort(() => Math.random() - .5).slice(0, 6); for (const e of tg) Q.ex.push({ x: e.x, y: e.y, t: 0, done: false, s: Math.random() * 9 }); }   // impaling spikes
    }
    const age = QD - G.qn, close = Math.max(0, Math.min(1, 1-G.qn/.92));
    if (play && close > 0 && !Q.closing) {
      Q.closing = true;
      const sources = Array.from({length: 7}, (_, i) => ({
        x: P.x + Math.cos(i*TAU/7)*295, y: P.y + Math.sin(i*TAU/7)*295
      }));
      sigDrain(sources, pal, .88); animPose('brace'); animZoom(.05);
      snd.tone(58,235,.85,.12,'triangle'); snd.noise(.88,.085,175,2400);
    }
    if (close > 0) crownCollapse(close);
    const lash = Q.sw.length ? Math.sin(Math.min(1,Q.sw[0].t/.4)*Math.PI) : 0;
    wings(P.x, P.y, env*(.83 + .16*lash + .16*Math.exp(-age*3))*(1-.72*close), age, pal, false);
    drawCrown(age, Math.min(1, age*5, Math.max(0,G.qn*6)));
    fx.gnd(P.x, P.y, 158, [0,0,0], .48*env, 3, 0, 3, 0, .7);
    fx.lit(P.x, P.y, 220, pal.core, .26*env);
    // Six hooked petals mark the 150-unit damage zone and fold in for the finale.
    for (let j = 0; j < 6; j++) {
      const a = age*2.65 + j*TAU/6, path: number[] = [];
      for (let b = 0; b <= 8; b++) {
        const u = b/8, angle = a + .88*u, r = (86 + 64*u + 12*Math.sin(u*Math.PI))*(1-.7*close);
        path.push(P.x + Math.cos(angle)*r, 12 + 14*u, P.y + Math.sin(angle)*r);
      }
      stroke(path, 18, .7, pal, .8*env, .55, 1.6);
    }
    if (play) Q.rain += dt*48;
    while (Q.rain >= 1) {
      Q.rain--;
      const a = rnd(TAU), r = rnd(175,420);
      fx.p(P.x + Math.cos(a)*r, 290, P.y + Math.sin(a)*r, -14, -290, 12, .88, 6, pal.core, 2, .3, -140, env*.75);
    }

    for (let i = Q.sw.length - 1; i >= 0; i--) {
      const w = Q.sw[i]; if (play) w.t += dt;
      if (w.t >= .4) Q.sw.splice(i,1); else wingLash(w);
    }
    for (let i = Q.ex.length - 1; i >= 0; i--) { const x = Q.ex[i]; if (play) x.t += dt;
      if (x.t < .4) {
        const u = x.t/.4;
        fx.gnd(x.x, x.y, 95, pal.core, .66, 1, .14, 0, 0, 1.3);
        fx.gnd(x.x, x.y, 75, [0,0,0], .65, 3, 0, x.s, 0, .7);
        for (let j = 0; j < 3; j++) {
          const a = x.s + j*TAU/3, c = Math.cos(a), s = Math.sin(a), r = 82 - 66*u;
          stroke([x.x+c*94, 8, x.y+s*94, x.x+c*r, 14, x.y+s*r], 8, 1, pal, .8);
        }
      }
      else { if (play && !x.done) { x.done = true; for (const e of E) { if (e.dead) continue; if ((e.x - x.x) ** 2 + (e.y - x.y) ** 2 < (95 + e.r) ** 2) hit(e, bd() * 7, x.x, x.y, 260, true, false); } sigGash(x.x - 48, x.y - 22, x.x + 48, x.y + 22, pal, 7); gush(x.x, x.y, pal, 18, 320); V.shake = Math.max(V.shake, .3); heal(P.mhp * .006); }
        spikes(x.x, x.y, 78, 5, Math.min(1, (x.t - .4) / .18), pal, x.s, 190, false, Math.max(0, Math.min(1, (1.05-x.t)/.5))); }
      if (x.t >= 1.1) Q.ex.splice(i, 1); }
    if (G.qn <= 0) { G.qn = 0; Q.sw.length = Q.ex.length = 0; if (play) queenNova(640, 14, true); }   // the reign ends in a collapse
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
    if (n.queen) { n.x = P.x; n.y = P.y; if (n.final) shatteredCrown(n,play); else thornWave(n, p); if (p >= 1) NV.splice(i, 1); continue; }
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

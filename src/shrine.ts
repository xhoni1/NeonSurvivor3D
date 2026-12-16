import { fuseCast as infuse } from './fuse';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigGash, sigScar } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { techFx } from './tfx';
// Cursed Blood Shrine — crimson blood + invisible cutting power. Close-range, aggressive: blood projectiles, binding, spears, a Black Flash lunge,
// a rotating blood shield, wide cleaves, tendril traps and a Shrine barrage. Every numbered ability is cast with its key (1-9). LMB = 1, RMB = 2.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { bigRmb } from './rmbx';
import { PAL, stroke, ink, lance, crescent, ringBurst, gush, sigil, pop, impact, lensPulse, lens, runeRing, slash, tickSlashes, clearSlashes } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.shrine;
export const SHRINE = { id: 'shrine', n: 'Cursed Blood Shrine', c: 0xe0143c,
  d: 'Cursed blood and an invisible Shrine. TAP: a compressed blood bullet. HOLD: Dismantle — invisible cuts appear on whatever you aim at. RMB: blood tendrils bind enemies, then crush. Every level unlocks the next technique.' };
export const SHSTAGES = [ // index = slot-1
  { n: 'Blood Projectile', s: 'Bullet', d: '[1] LMB. Fire a compressed blood bullet that pierces two enemies. Hold LMB for Dismantle: invisible cuts slice the enemies near your cursor.' },
  { n: 'Blood Binding', s: 'Bind', d: '[2] RMB. Blood tendrils grab every enemy at your cursor, hold them, then crush them. Hold RMB for a wider, longer bind.' },
  { n: 'Blood Spear', s: 'Spear', d: 'Throw a heavy blood spear that pierces its whole line and detonates at the end. Costs 2% HP.' },
  { n: 'Piercing Blood', s: 'Needles', d: 'A fast fan of nine blood needles. Costs 2% HP.' },
  { n: 'Black Flash: Crimson Dismantle', s: 'Flash', d: 'Charge your fist, lunge to your cursor (SHIFT too), and land a Black Flash with a Shrine blast. Invulnerable while lunging; heals 6%.' },
  { n: 'Blood Shield', s: 'Shield', d: 'A rotating shield of blood for 7s that absorbs damage, then bursts when broken.' },
  { n: 'Cleave', s: 'Cleave', d: 'A wide cleaving wave. Deals extra damage based on the target\'s durability (less on bosses).' },
  { n: 'Blood Tendril Trap', s: 'Trap', d: 'A web of blood at your cursor for 6s: slows everything inside and shreds it.' },
  { n: 'Shrine Barrage', s: 'Barrage', d: 'For 2s, invisible slashes rain on the area around your cursor from every angle. Costs 2% HP.' },
];
const KCD = [0, .5, .55, 3.5, 6, 9, 12, 5, 11, 14];
export const SHR: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: KCD.slice(), sh: 0, shT: 0, ult: 0 };
const BU: any[] = [], SPR: any[] = [], NE: any[] = [], BD: any[] = [], CLV: any[] = [], TR: any[] = [], BG: any[] = [], BF: any[] = [], NV: any[] = [], UL: any[] = [];
let DS: any = null;

function soft() { SHR.cd = SHR.sp = SHR.sh = SHR.shT = SHR.ult = 0; for (let i = 0; i < 10; i++) SHR.k[i] = 0; BU.length = SPR.length = NE.length = BD.length = CLV.length = TR.length = BG.length = BF.length = NV.length = UL.length = 0; DS = null; clearSlashes(); }
export function resetShrine() { SHR.on = false; SHR.st = 0; SHR.mast = 0; soft(); }
export function keepShrine() { if (SHR.on) soft(); }
export function takeShrine() { preloadGd(['hellfire-pillar']); SHR.on = true; SHR.st = 2; while (FREE.includes(SHR.st + 1)) SHR.st++; G.blockSlot = 6; soft(); }
export function evolveShrine() { if (SHR.st < SHSTAGES.length) { SHR.st++; while (FREE.includes(SHR.st + 1)) SHR.st++; } else SHR.mast++; }

const cdm = () => cdMul() * Math.pow(.96, SHR.mast);
const sd = () => (21 + 3.6 * P.lv) * (1 + .15 * SHR.mast);
const FREE = [5, 6];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (SHR.st >= n || FREE.includes(n)) && SHR.k[n] <= 0 && !DS;
const use = (n: number) => { infuse(n); techFx('shrine', n, AP); SHR.mx[n] = KCD[n] * cdm(); SHR.k[n] = SHR.mx[n]; };
const cost = (pct: number) => { P.hp = Math.max(1, P.hp - P.mhp * pct); };
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
export const shrineSlots = () => SHSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? SHR.cd : i === 1 ? SHR.sp : SHR.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .5 : SHR.mx[i + 1] || 1, on: SHR.st >= i + 1 || FREE.includes(i + 1) }));

/** blood shield: soaks damage, bursts when it breaks */
export function shAbsorb(dmg: number) {
  if (!SHR.on || SHR.shT <= 0 || SHR.sh <= 0 || dmg <= 0) return dmg;
  const a = Math.min(SHR.sh, dmg); SHR.sh -= a; pop(P.x, P.y, 60, pal, .2);
  if (SHR.sh <= 0) { SHR.sh = 0; SHR.shT = 0; gush(P.x, P.y, pal, 30, 380); addShock(P.x, P.y, 10, 420, .8, .4); NV.push({ x: P.x, y: P.y, R: 170, t: 0, dur: .5, s: 2 }); for (const e of E) { if (!e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < (170 + e.r) ** 2) hit(e, sd() * 1.6, P.x, P.y, 260); } snd.boom(); }
  return dmg - a;
}

function hit(e: any, d: number, ox: number, oy: number, kb: number) { if (e.dead) return; hurt(e, d, ox, oy, kb); ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5); }
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
/** distance from point to a segment centred at (x,y) with direction a and half-length h */
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
/** a Shrine cut: the shared razor slash (vfx.slash) plus damage to everything along its length */
function cut(x: number, y: number, a: number, len: number, d: number) {
  slash(x, y, a, len, 1);
  if (d > 0) for (const e of E) { if (e.dead) continue; if (segDist(e.x, e.y, x, y, a, len / 2) < e.r + 14) hit(e, d, x, y, 40); }
}
/** Black Flash: black lightning with a crimson edge, radiating from a point. The signature hit of the power. */
function bflash(x: number, y: number, R: number, big = false, follow = false) {
  animStop(big ? .1 : .07); animZoom(big ? .08 : .05); sigImpact(x, y, R, pal, big);
  BF.push({ x, y, R, follow, t: 0, dur: big ? .9 : .65, seed: Math.random() * 9 }); lensPulse(x, y, R * 1.6, 1, .55); addShock(x, y, 10, R * 4, 1, .45);
  V.shake = Math.max(V.shake, big ? 1 : .6); gush(x, y, pal, big ? 50 : 30, big ? 480 : 380); snd.boom();
}
function blast(x: number, y: number, R: number, d: number, big = false, follow = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 220); }
  if (big) sigImpact(x, y, R, pal);
  NV.push({ x, y, R, follow, t: 0, dur: .5, s: Math.random() * 9 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .3); gush(x, y, pal, big ? 34 : 16, big ? 380 : 260); snd.boom();
}
export function startShrineUlt() {
  UL.push({ x:P.x, y:P.y, seed:Math.random()*6, t:0, dur:8, tk:0, ft:1.2 });
  SHR.ult=8;
  animPose('rise'); bflash(P.x,P.y,300,true,true);
  V.flash=Math.max(V.flash,.39);
  snd.tone(164,55,1.3,.14,'triangle'); snd.noise(.78,.085,140,1740);
}

const shrineUnit = (v:number) => Math.max(0,Math.min(1,v));
// A gate is six rigid beams. The same pieces peel off and tumble in the blast.
function gatePiece(path:number[], w:number, alpha:number) {
  const f=ctx.fx;
  f.rib(path,w*1.65,w*1.65,pal.mid,.33*alpha);
  f.rib(path,w*1.22,w*1.22,[0,0,0],.6*alpha,4);
  f.rib(path,w,w,[0,0,0],alpha,4);
  f.rib(path,2.4,2.4,pal.core,.84*alpha);
}
function shrineGate(index:number, seed:number, rise:number, pressure:number, flight:number) {
  if(rise<=0 || flight>=1) return;
  const a=seed+index*TAU/8, c=Math.cos(a), s=Math.sin(a);
  const r=502-118*pressure, h=(index%2 ? 181 : 233)*rise, width=97;
  const alpha=rise*(1-flight)**1.4;
  for(let k=0;k<6;k++){
    const side=k%2 ? 1 : -1, post=k<2, roof=k>=4;
    const u=post ? side*width*.65 : roof ? side*width*.62 : 0;
    const v=post ? h*.49 : roof ? h : h*(k===2?.67:.88);
    const spin=flight*(4+index%3+k*.65)*side, cs=Math.cos(spin), sn=Math.sin(spin);
    const distance=r+flight*(288+48*k);
    const height=v+flight*(1-flight)*(486+90*k)-flight*v;
    const along=u+flight*side*(82+24*k);
    const path:number[]=[];
    for(let j=-1;j<=1;j++){
      const dx=post ? 0 : j*width*(roof ? .62 : .99);
      const dy=post ? j*h*.49 : roof ? (j===side?24:j===0?3:0)*rise : 0;
      const lateral=along+dx*cs-dy*sn;
      path.push(P.x+c*distance-s*lateral,5+height+dx*sn+dy*cs,P.y+s*distance+c*lateral);
    }
    gatePiece(path,roof?23:post?19:12,alpha);
  }
  if(flight===0) {
    const f=ctx.fx, x=P.x+c*r, y=P.y+s*r;
    f.gnd(x,y,124,pal.mid,.42*rise,0,0,index,0,1);
    f.p(x,h*.72,y,0,0,0,.08,27,pal.hot,4,0,0,.74*alpha);
  }
}

// Four opposing blades approach the caster. The final cut opens along these same axes.
function shrineCross(seed:number, reach:number, gap:number, width:number, alpha:number) {
  const f=ctx.fx;
  for(let j=0;j<4;j++){
    const a=seed+TAU*(j+.5)/4, c=Math.cos(a), s=Math.sin(a);
    const path=[P.x+c*gap,18,P.y+s*gap,P.x+c*reach,18,P.y+s*reach];
    f.rib(path,width*1.8,6,pal.mid,.52*alpha);
    f.rib(path,width,2,[0,0,0],.98*alpha,4);
    for(const side of [-1,1]){
      const off=side*width*.46;
      f.rib([path[0]-s*off,20,path[2]+c*off,path[3],20,path[5]],4,1,pal.core,alpha);
    }
    f.rib(path,2.4,.6,pal.hot,alpha);
  }
}

function shrineDomain(u:any, play:boolean) {
  const f=ctx.fx, t=u.t, rise=1-(1-shrineUnit(t/1.1))**3;
  const pressure=shrineUnit((t-6.85)/1.15)**2, radius=540*rise;
  f.gnd(P.x,P.y,radius,[0,0,0],.89,3,t*.12,u.seed,0,.7);
  f.gnd(P.x,P.y,radius,pal.core,.72,1,.15,0,0,1.2);
  lens(P.x,P.y,565,.17+.52*pressure,true);
  for(let j=0;j<8;j++){
    const g=shrineUnit((t-j*.12)/.48);
    shrineGate(j,u.seed,1-(1-g)**3,pressure,0);
    if(play && g>=.85 && !(u.opened & (1<<j))){
      u.opened=(u.opened||0)|(1<<j);
      const a=u.seed+j*TAU/8;
      f.burst(P.x+Math.cos(a)*502,9,P.y+Math.sin(a)*502,19,240,.52,8,pal.core,2,.73);
      snd.tone(130-j*6,49,.25,.085,'triangle');
    }
  }
  if(t>6.85){
    if(play && !u.closing) {
      u.closing=true; animPose('brace'); animZoom(.055);
      snd.noise(.98,.12,180,4200); snd.tone(79,360,1.05,.095,'triangle');
    }
    shrineCross(u.seed,850,46+540*(1-pressure),9+43*pressure,Math.min(1,(t-6.85)*3));
  }
  if(play && t>7.74 && !u.slow){ u.slow=true; animSlow(.38,.36); }
}

function shatterShrine(u:any) {
  const a=u.seed+Math.PI/4;
  for(let j=0;j<2;j++){
    const angle=a+j*Math.PI/2;
    slash(P.x,P.y,angle,1450,2.7,pal);
    const dx=Math.cos(angle)*680, dy=Math.sin(angle)*680;
    sigGash(P.x-dx,P.y-dy,P.x+dx,P.y+dy,pal,32);
  }
  blast(P.x,P.y,540*.85,sd()*7,true,true);
  sigScar(P.x,P.y,300,pal,true);
  NV.push({ ruin:true, seed:u.seed, t:0, dur:1.85, fronts:[] });
  animPose('burst'); animStop(.12); animZoom(.11);
  V.shake=Math.max(V.shake,1.46); V.flash=Math.max(V.flash,.34);
  lensPulse(P.x,P.y,960,1.26,.85,true);
  snd.tone(74,26,1.22,.25,'sine'); snd.noise(.56,.13,4650,130);
}

function shrineRuin(n:any, play:boolean) {
  const t=n.t, f=ctx.fx, x=P.x, y=P.y;
  const expansion=1-(1-shrineUnit(t/.38))**3, core=(1-shrineUnit(t/.86))**2;
  if(core>0){
    shrineCross(n.seed,560+650*expansion,15,12+118*core,Math.sqrt(core));
    f.orb(x,30,y,26+325*expansion,pal.mid,.68*core,2,t,4);
    f.pil(x,y,98,1350,pal.mid,.76*core,t,1);
    f.pil(x,y,33,1460,pal.core,.58*core,t,2);
  }
  for(let i=0;i<8;i++){
    const elapsed=Math.max(0,t-.055*(i%2));
    shrineGate(i,n.seed,1,1,shrineUnit(elapsed/1.46));
    const a=n.seed+i*TAU/8, c=Math.cos(a), s=Math.sin(a);
    const v=shrineUnit(elapsed/1.17);
    if(v>=1) continue;
    const path:number[]=[];
    for(let k=0;k<=10;k++){
      const q=k/10, r=45+q*(280+660*expansion);
      const offset=Math.sin(k*91+i*43+Math.floor(t*15))*(38+42*q)*Math.sin(q*Math.PI);
      path.push(x+c*r-s*offset,17+38*q,y+s*r+c*offset);
    }
    f.rib(path,52,2,[0,0,0],.94*(1-v),4);
    f.rib(path,15,1,pal.core,.72*(1-v),8);
    f.rib(path,2,.7,pal.hot,.93*(1-v));
  }
  for(let j=0;j<3;j++){
    const elapsed=t-j*.2;
    if(elapsed<0 || elapsed>=1.4) continue;
    const v=elapsed/1.4, fade=(1-v)**1.7, radius=36+(1080-j*181)*(1-(1-v)**3);
    const rim:number[]=[];
    for(let k=0;k<=64;k++){
      const a=n.seed+TAU*k/64, r=radius*(1+.055*Math.cos(a*8+t*7));
      rim.push(x+Math.cos(a)*r,10+26*(k%2),y+Math.sin(a)*r);
    }
    gatePiece(rim,27,fade);
    f.gnd(x,y,radius,pal.core,.47*fade,1,.12,0,0,1.2);
    if(play && !n.fronts[j]){
      n.fronts[j]=true;
      addShock(x,y,16,1840-255*j,1.48-.23*j,.68);
      if(j){ snd.noise(.62,.12,2400,90); snd.tone(117-j*16,37,.63,.16,'triangle'); }
      for(let k=0;k<120;k++){
        const a=k*TAU/120+n.seed, c=Math.cos(a), s=Math.sin(a), speed=rnd(330,1220);
        const r=j===1?384:46;
        f.p(x+c*r,16,y+s*r,c*speed,rnd(100,510),s*speed,rnd(.6,1.47),rnd(6,19),
          k%5?pal.core:pal.hot,k%3?5.4:2,.7,-710,.88);
      }
    }
  }
}

export function tickShrine(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (SHR.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && SHR.on) {
    SHR.cd -= dt; SHR.sp -= dt; for (let i = 3; i < 10; i++) SHR.k[i] -= dt; if (SHR.shT > 0) SHR.shT -= dt;
    if (!DS) {
      if ((G.fire1 || pr(1) || G.auto) && SHR.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 600)) { SHR.cd = .5 * cdm(); animPose('lance', ang); animKick(ang, 3); infuse(1); const m = cm1(); BU.push({ x: P.x + c * 24, y: P.y + s * 24, vx: c * 1250, vy: s * 1250, a: ang, life: .5, d: sd() * 1.3 * m, n: 0, tr: [], hit: new Set<number>() }); snd.zap(); } }
      hold('shrine', dt, pal, ang, sd(), AP);
      if ((G.spReq || pr(2)) && SHR.sp <= 0) { SHR.sp = .5 * cdm(); animPose('burst'); animZoom(.04); infuse(2); const q = aimPt(520); (bigRmb('shrine', sd()) ? [] : BD).push({ x: q.x, y: q.y, t: 0, dur: 1.7 + 1.2 * cm2(), R: 150 * sz(cm2()), tk: 0, m: cm2() }); lensPulse(q.x, q.y, 220, .7, .8); snd.boom(); }
      { const m = Math.max(SHR.cd, SHR.sp); SHR.cd = SHR.sp = m; }
      if (pr(3) && rdy(3)) { animPose('lance', ang); animKick(ang, 6); use(3); cost(.02); SPR.push({ x: P.x, y: P.y, vx: c * 1000, vy: s * 1000, a: ang, life: .6, d: sd() * 3.4, hit: new Set<number>() }); snd.zap(); }
      if (pr(4) && rdy(4)) { animPose('shiver'); animKick(ang, 4); use(4); cost(.02); for (let k = -4; k <= 4; k++) { const a = ang + k * .075; NE.push({ x: P.x, y: P.y, vx: Math.cos(a) * 1500, vy: Math.sin(a) * 1500, a, life: .42, d: sd() * .7, hit: new Set<number>() }); } snd.zap(); }
      if ((pr(5) || G.dashReq) && rdy(5)) { animPose('dash', ang); animKick(ang, 12); animZoom(.05); use(5); const q = aimPt(470); DS = { st: 0, t: 0, a: Math.atan2(q.y - P.y, q.x - P.x), L: Math.max(120, Math.hypot(q.x - P.x, q.y - P.y)), x0: P.x, y0: P.y, hit: new Set<number>() }; snd.whoosh(); }
      if (pr(6) && rdy(6)) { animPose('brace'); animZoom(.04); use(6); SHR.sh = 40 + 6 * P.lv; SHR.shT = 7; snd.boom(); }
      if (pr(7) && rdy(7)) { animPose('rend', ang); animKick(ang, 9); animZoom(.03); use(7); CLV.push({ x: P.x, y: P.y, a: ang, t: 0, R: 330, arc: 2.1, done: false }); snd.boom(); lensPulse(P.x + c * 150, P.y + s * 150, 230, .7, .5); }
      if (pr(8) && rdy(8)) { animPose('stomp'); animZoom(.04); use(8); const q = aimPt(480); TR.push({ x: q.x, y: q.y, t: 0, dur: 6, R: 190, tk: 0, s: Math.random() * 9 }); snd.boom(); }
      if (pr(9) && rdy(9)) { animPose('rise'); animZoom(.06); use(9); spawnGd('hellfire-pillar', P.x + c * 300, P.y + s * 300, { r: 260, speed: 1.1, max: 1 }); cost(.02); const q = aimPt(480); BG.push({ x: q.x, y: q.y, t: 0, dur: 2.1, R: 330, tk: 0 }); snd.boom(); }
    }
  }
  // ---- Black Flash lunge: charge → lunge → flash + Shrine blast ----
  if (DS) { const d = DS; if (!play || !SHR.on) { DS = null; } else {
    d.t += dt; P.inv = Math.max(P.inv, .35);
    if (d.st === 0) { const k = Math.min(1, d.t / .26); P.vx = P.vy = 0; fx.gnd(P.x, P.y, 100 - 70 * k, pal.core, .5 + .5 * k, 1, .3, 0, 0, 1.3); fx.gnd(P.x, P.y, 34 + 10 * k, pal.hot, .7, 0, 0, 0, 0, 1.2); fx.p(P.x, 22, P.y, 0, 0, 0, .1, 40 + 80 * k, pal.core, 0, 0, 0, .8); lens(P.x, P.y, 160, .35 * k, true);
      for (let q = 0; q < 3; q++) { const an = Math.random() * TAU, r = 110 * (1 - k * .5); fx.p(P.x + Math.cos(an) * r, 18, P.y + Math.sin(an) * r, -Math.cos(an) * r * 4, 0, -Math.sin(an) * r * 4, .25, 9, pal.hot, 2, 0, 0, 1); }
      if (d.t >= .26) { d.st = 1; d.t = 0; d.x0 = P.x; d.y0 = P.y; } }
    else if (d.st === 1) { const dur = .16, k = Math.min(1, d.t / dur), tx = d.x0 + Math.cos(d.a) * d.L * k, ty = d.y0 + Math.sin(d.a) * d.L * k; let stop = false;
      for (const e of E) { if (e.dead) continue; if ((e.x - tx) ** 2 + (e.y - ty) ** 2 < (e.r + 34) ** 2) { if (!d.hit.has(e.id)) { d.hit.add(e.id); hit(e, sd() * 2, P.x, P.y, 100); } if (e.type === 4 && k > .35) stop = true; } /* the lunge tears through the crowd; only a boss stops it */ }
      P.x = tx; P.y = ty; P.vx = P.vy = 0;
      stroke([d.x0, 22, d.y0, (d.x0 + P.x) / 2, 22, (d.y0 + P.y) / 2, P.x, 22, P.y], 26, 8, pal, 1 - k * .3, .8, 2.4); fx.p(P.x, 22, P.y, 0, 0, 0, .1, 90, pal.hot, 4, 0, 0, 1);
      if (k >= 1 || stop) { d.st = 2; d.t = 0; bflash(P.x, P.y, 200, false); impact(P.x, P.y, .09, pal); blast(P.x, P.y, 190, sd() * 6.5, true); for (let q = 0; q < 6; q++) cut(P.x, P.y, q / 6 * TAU + Math.random() * .5, 300, sd() * .8); heal(.06); } }
    else { DS = null; } } }
  // ---- Blood Projectile (LMB): a flying crescent blade with a fading blood trail; every enemy it passes through is slashed ----
  for (let i = BU.length - 1; i >= 0; i--) { const b = BU[i]; const dx = Math.cos(b.a), dy = Math.sin(b.a), nx = -dy, ny = dx;
    if (play) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.tr.push(b.x, b.y); if (b.tr.length > 20) b.tr.splice(0, 2);
      for (const e of E) { if (e.dead || b.hit.has(e.id)) continue; const ex = e.x - b.x, ey = e.y - b.y, rr = e.r + 30; if (ex * ex + ey * ey < rr * rr) { b.hit.add(e.id); hit(e, b.d, b.x - b.vx * dt, b.y - b.vy * dt, 110); slash(e.x, e.y, b.a + Math.PI / 2 + (Math.random() - .5) * .6, e.r * 3 + 70, .8); snd.hit(); if (++b.n >= 3) b.life = 0; } } }
    const k = Math.min(1, b.life * 5); const tp: number[] = []; for (let j = 0; j < b.tr.length; j += 2) tp.push(b.tr[j], 20, b.tr[j + 1]); tp.push(b.x, 20, b.y);
    if (tp.length >= 6) { fx.rib(tp, 2, 30, pal.mid, .45 * k, 0, 0); fx.rib(tp, 1, 10, [0, 0, 0], .9 * k, 4, 0); }                       // trail: widens toward the blade
    const bl: number[] = []; for (let j = 0; j <= 10; j++) { const th = (j / 10 * 2 - 1) * 1.15; bl.push(b.x + dx * (Math.cos(th) * 46 - 22) + nx * Math.sin(th) * 58, 22, b.y + dy * (Math.cos(th) * 46 - 22) + ny * Math.sin(th) * 58); }
    fx.rib(bl, 30, 30, pal.mid, .5 * k, 0, 1.1); fx.rib(bl, 15, 15, [0, 0, 0], .95 * k, 4, 1.2); fx.rib(bl, 6, 6, pal.core, k, 5, 1.2); fx.rib(bl, 2.4, 2.4, [3, 2.4, 2.2], k, 5, 1.4);   // halo, black body, red edge, white-hot rim
    fx.p(b.x + dx * 24, 22, b.y + dy * 24, 0, 0, 0, .1, 36, pal.core, 4, 0, 0, k);
    if (Math.random() < .8) fx.p(b.x + nx * rnd(-50, 50), 22, b.y + ny * rnd(-50, 50), -dx * 60 + rnd(-30, 30), rnd(10, 60), -dy * 60 + rnd(-30, 30), .45, 6, pal.hot, 2, 1.4, 0, k);   // blood droplets thrown off
    if (b.life <= 0) { gush(b.x, b.y, pal, 8, 200); BU.splice(i, 1); } }
  // ---- spears: pierce the line, detonate at the end ----
  for (let i = SPR.length - 1; i >= 0; i--) { const p = SPR[i]; let boom = false;
    if (play) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; for (const e of E) { if (e.dead || p.hit.has(e.id)) continue; const dx = e.x - p.x, dy = e.y - p.y, rr = e.r + 22; if (dx * dx + dy * dy < rr * rr) { p.hit.add(e.id); hit(e, p.d, p.x - p.vx * dt, p.y - p.vy * dt, 140); e.bleed = 3; snd.hit(); } } if (p.life <= 0) boom = true; }
    lance(p.x, p.y, p.a, 210, pal, Math.min(1, p.life * 6)); if (boom) { blast(p.x, p.y, 135, p.d * .7, true); SPR.splice(i, 1); } }
  // ---- needles ----
  for (let i = NE.length - 1; i >= 0; i--) { const n = NE[i];
    if (play) { n.x += n.vx * dt; n.y += n.vy * dt; n.life -= dt; for (const e of E) { if (e.dead || n.hit.has(e.id)) continue; const dx = e.x - n.x, dy = e.y - n.y, rr = e.r + 8; if (dx * dx + dy * dy < rr * rr) { n.hit.add(e.id); hit(e, n.d, n.x, n.y, 50); n.life = Math.min(n.life, .05); } } }
    const m = Math.hypot(n.vx, n.vy); fx.rib([n.x - n.vx / m * 70, 20, n.y - n.vy / m * 70, n.x, 20, n.y], 6, 1.5, pal.core, .9, 2, 0); fx.rib([n.x - n.vx / m * 36, 20, n.y - n.vy / m * 36, n.x, 20, n.y], 2.4, 1, pal.hot, 1, 0, 0);
    if (n.life <= 0) NE.splice(i, 1); }
  // ---- Blood Binding (RMB): a pool of blood spreads, tendrils erupt under every enemy and spiral up around it, then they squeeze and the enemies are cut ----
  for (let i = BD.length - 1; i >= 0; i--) { const b = BD[i]; if (play) b.t += dt; const al = Math.min(1, b.t * 5), sq = Math.max(0, (b.t - (b.dur - .4)) / .4), spread = Math.min(1, b.t / .3);
    fx.gnd(b.x, b.y, b.R * 1.1 * spread, pal.mid, .22 * al, 0, 0, 0, 0, .5); fx.gnd(b.x, b.y, b.R * spread, [0, 0, 0], .75 * al, 3, b.t * .15, 4, 0, .6); fx.gnd(b.x, b.y, b.R * spread, pal.core, .7 * al, 1, .2, 0, 0, 1.1); sigil(b.x, b.y, b.R * .75, pal, .45 * al, 5, T * .4);
    if (play) { b.tk -= dt; const tick = b.tk <= 0; if (tick) b.tk = .3; let n = 0;
      for (const e of E) { if (e.dead) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy > (b.R + e.r) ** 2) continue;
        if (e.type < 4) e.hold = Math.max(e.hold || 0, .25); else e.sil = Math.max(e.sil, .5); if (tick) hit(e, sd() * .3, b.x, b.y, 0);
        if (n++ >= 14) continue; const grow = Math.min(1, Math.max(0, (b.t - .12 - (n % 5) * .04) / .35)), H2 = e.r * 2.2 + 36, rr = (e.r + 7) * (1 - .55 * sq), sd2 = n * 1.7;
        fx.gnd(e.x, e.y, e.r + 20, [0, 0, 0], .7 * al, 3, 0, n, 0, .7); fx.gnd(e.x, e.y, e.r + 16, pal.core, .5 * al, 1, .3, 0, 0, 1);                       // blood pool under the victim
        for (let hx = 0; hx < 2; hx++) { const pts: number[] = []; const upto = Math.max(2, Math.round(grow * 16)); for (let j = 0; j <= upto; j++) { const u = j / 16, th = u * TAU * 2.1 + T * 2.2 + sd2 + hx * Math.PI; pts.push(e.x + Math.cos(th) * rr * (1 - .25 * u), 4 + u * H2, e.y + Math.sin(th) * rr * (1 - .25 * u)); }
          fx.rib(pts, 16, 6, pal.mid, .45 * al, 0, 0); fx.rib(pts, 9, 3, [0, 0, 0], .95 * al, 4, 0); fx.rib(pts, 3.2, 1.2, pal.core, al, 8, 0); }
        const rt: number[] = []; for (let j = 0; j <= 8; j++) { const u = j / 8, an = Math.atan2(dy, dx); rt.push(b.x + Math.cos(an) * b.R * .9 * (1 - u) + dx * u, 5 + Math.sin(u * Math.PI) * 22, b.y + Math.sin(an) * b.R * .9 * (1 - u) + dy * u + Math.sin(u * 7 + T * 5 + n) * 6); }
        fx.rib(rt, 6, 2, pal.core, .55 * al * grow, 8, 0); }
      if (b.t >= b.dur) { for (const e of E) { if (e.dead) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (b.R + e.r) ** 2) { slash(e.x, e.y, Math.random() * Math.PI, e.r * 3 + 90, 1); slash(e.x, e.y, Math.random() * Math.PI, e.r * 2.4 + 70, .8); } }
        blast(b.x, b.y, b.R * 1.05, sd() * 3.4 * b.m, true); lensPulse(b.x, b.y, b.R * 2, .8, .5); BD.splice(i, 1); } } }
  // ---- Cleave: a hair-thin warning line fires toward the target, then the world is split along a huge cut ----
  for (let i = CLV.length - 1; i >= 0; i--) { const w = CLV[i]; if (play) w.t += dt; const c2 = Math.cos(w.a), s2 = Math.sin(w.a);
    if (w.t < .16) { const k = w.t / .16, L = w.R * 1.5 * k; fx.rib([w.x, 20, w.y, w.x + c2 * L * .5, 20, w.y + s2 * L * .5, w.x + c2 * L, 20, w.y + s2 * L], 3, 1, [3, 2.4, 2.2], .9, 0, 1); fx.rib([w.x, 6, w.y, w.x + c2 * L, 6, w.y + s2 * L], 30 * k, 6, pal.mid, .25 * k, 0, 1); }
    if (play && !w.done && w.t >= .16) { w.done = true; const mx = w.x + c2 * w.R * .55, my = w.y + s2 * w.R * .55, pa = w.a + Math.PI / 2;
      slash(mx, my, pa, w.R * 2.2, 2); slash(mx - c2 * w.R * .22, my - s2 * w.R * .22, pa + .32, w.R * 1.3, 1.2); slash(mx + c2 * w.R * .22, my + s2 * w.R * .22, pa - .32, w.R * 1.3, 1.2);
      for (const e of E) { if (e.dead) continue; const dx = e.x - w.x, dy = e.y - w.y, d = Math.hypot(dx, dy); if (d > w.R + e.r) continue; let da = Math.atan2(dy, dx) - w.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > w.arc / 2) continue;
        hit(e, sd() * 2.3 + Math.min(sd() * 6, e.mhp * (e.type === 4 ? .02 : .12)), w.x, w.y, 260); slash(e.x, e.y, pa + (Math.random() - .5) * .8, e.r * 3 + 90, .9); }
      addShock(mx, my, 10, 620, .9, .45); lensPulse(mx, my, w.R, .8, .5); V.shake = Math.max(V.shake, .55); snd.boom(); }
    if (w.t >= .16) { const k = Math.min(1, (w.t - .16) / .26); crescent(w.x, w.y, w.a, w.R * (.55 + .45 * k), w.arc, k, pal, 26, 1 - Math.max(0, w.t - .42) / .22); }
    if (w.t >= .64) CLV.splice(i, 1); }
  // ---- tendril trap ----
  for (let i = TR.length - 1; i >= 0; i--) { const t = TR[i]; if (play) t.t += dt; const al = Math.min(1, t.t * 4, (t.dur - t.t) * 3);
    fx.gnd(t.x, t.y, t.R * 1.1, pal.mid, .3 * al, 0, 0, 0, 0, .5); fx.gnd(t.x, t.y, t.R, pal.core, .7 * al, 2, 0, t.s, T * .3, .7);
    for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; fx.rib([t.x, 5, t.y, t.x + Math.cos(an) * t.R, 5, t.y + Math.sin(an) * t.R], 3, 3, pal.core, .6 * al, 0, 0); }
    for (let r = 1; r <= 3; r++) { const pts: number[] = []; for (let j = 0; j <= 20; j++) { const an = j / 20 * TAU; pts.push(t.x + Math.cos(an) * t.R * r / 3.2, 5, t.y + Math.sin(an) * t.R * r / 3.2); } fx.rib(pts, 3, 3, pal.hot, .5 * al, 0, 0); }
    if (play) { t.tk -= dt; const tick = t.tk <= 0; if (tick) t.tk = .5; let n = 0;
      for (const e of E) { if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy < (t.R + e.r) ** 2) { (e as any).slow = Math.max((e as any).slow || 0, .3); if (tick) hit(e, sd() * .55, t.x, t.y, 0); if (n++ < 6) { const pts: number[] = []; const an = Math.atan2(dy, dx); for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(t.x + Math.cos(an) * t.R * (1 - u) + dx * u, 6 + Math.sin(u * Math.PI) * 28, t.y + Math.sin(an) * t.R * (1 - u) + dy * u + Math.sin(u * 8 + T * 6) * 8); } fx.rib(pts, 8, 2, pal.core, .85 * al, 7, .6); } } } }
    if (t.t >= t.dur) TR.splice(i, 1); }
  // ---- Shrine Barrage: a red circle marks the area, then volleys of parallel cuts rain through it from every angle ----
  for (let i = BG.length - 1; i >= 0; i--) { const g = BG[i]; if (play) g.t += dt; const al = Math.min(1, g.t * 5, (g.dur - g.t) * 4 + .2), op = Math.min(1, g.t / .3);
    fx.gnd(g.x, g.y, g.R * op, [0, 0, 0], .5 * al, 3, g.t * .2, 3, 0, .6); fx.gnd(g.x, g.y, g.R * op, pal.core, .8 * al, 1, .25, 0, 0, 1.1); runeRing(g.x, g.y, g.R * .9 * op, .45 * al, pal, T, 10, 4); lens(g.x, g.y, g.R * 1.1, .25 * al, true);
    if (play && g.t > .3) { g.tk -= dt; if (g.tk <= 0) { g.tk = .075; const base = Math.random() * Math.PI, ax = Math.random() * TAU, ar = Math.sqrt(Math.random()) * g.R * .85;
        for (let q = -1; q <= 1; q++) { const px = g.x + Math.cos(ax) * ar + Math.cos(base + Math.PI / 2) * q * 38, py = g.y + Math.sin(ax) * ar + Math.sin(base + Math.PI / 2) * q * 38; cut(px, py, base + (Math.random() - .5) * .1, 200 + Math.random() * 220, sd() * .55); } }
      if (g.t >= g.dur) { NV.push({ x: g.x, y: g.y, R: g.R, t: 0, dur: .6, s: 3 }); addShock(g.x, g.y, 10, 700, 1, .5); V.shake = Math.max(V.shake, .5); BG.splice(i, 1); } } }
  // ---- blood shield ----
  if (SHR.shT > 0 && SHR.sh > 0) { const al = Math.min(1, SHR.shT * 2), f = SHR.sh / (40 + 6 * P.lv);
    for (let k = 0; k < 6; k++) { const an = T * 2.4 + k / 6 * TAU, r = 54 + Math.sin(T * 3 + k) * 4; fx.p(P.x + Math.cos(an) * r, 22 + Math.sin(an * 2) * 6, P.y + Math.sin(an) * r, 0, 0, 0, .1, 30, pal.core, 0, 0, 0, al); fx.p(P.x + Math.cos(an) * r, 22, P.y + Math.sin(an) * r, 0, 0, 0, .1, 12, pal.hot, 0, 0, 0, al); }
    const ring: number[] = []; for (let j = 0; j <= 28; j++) { const an = j / 28 * TAU + T * 1.2; ring.push(P.x + Math.cos(an) * 54, 22, P.y + Math.sin(an) * 54); } fx.rib(ring, 5, 5, pal.core, .6 * al * (.4 + .6 * f), 8, 0);
    fx.gnd(P.x, P.y, 78, pal.mid, .35 * al * f, 0, 0, 0, 0, .8); fx.gnd(P.x, P.y, 64, pal.core, .5 * al * f, 1, .3, 0, 0, 1.1); }
  // ---- Black Flash visuals ----
  for (let i = BF.length - 1; i >= 0; i--) { const b = BF[i]; if (b.follow) { b.x=P.x; b.y=P.y; } if (play) b.t += dt; const k = b.t / b.dur; if (k >= 1) { BF.splice(i, 1); continue; } const env = 1 - k, grow = Math.min(1, b.t / .07);
    fx.gnd(b.x, b.y, b.R * (.45 + .75 * grow), pal.mid, .22 * env, 0, 0, 0, 0, .9); fx.gnd(b.x, b.y, b.R * (.4 + .6 * grow), [0, 0, 0], .95 * env, 3, k, b.seed, 0, 1.3); fx.gnd(b.x, b.y, b.R * .55 * grow, [0, 0, 0], .9 * env, 0, 0, 0, 0, 1);
    for (let q = 0; q < 9; q++) { const base = q / 9 * TAU + b.seed, fr = ((Math.sin(q * 91.7 + b.seed) * 43758.5) % 1 + 1) % 1, L = b.R * (.55 + .55 * fr) * grow, pts: number[] = [];
      for (let j = 0; j <= 8; j++) { const u = j / 8, o = (j > 0 && j < 8 ? (Math.random() - .5) * 46 * Math.sin(u * Math.PI) : 0); pts.push(b.x + Math.cos(base) * L * u - Math.sin(base) * o, 26, b.y + Math.sin(base) * L * u + Math.cos(base) * o); }
      fx.rib(pts, 34 * env, 4, pal.mid, .3 * env, 0, 1); ink(pts, 46 * env, 2, 1, 1); fx.rib(pts, 7 * env, 1.4, pal.core, .8 * env, 8, 1); fx.rib(pts, 2 * env, 1, [1.6, .5, .45], .9 * env, 1, 1); }
    fx.p(b.x, 28, b.y, 0, 0, 0, .1, 90 * env * env + 6, pal.core, 4, 0, 0, .6 * env); fx.p(b.x, 28, b.y, 0, 0, 0, .1, 26 * env + 4, pal.hot, 0, 0, 0, .7 * env);
    ringBurst(b.x, b.y, b.R * 1.2, Math.min(1, k * 1.4), pal); }
  tickSlashes(dt);
  // ---- ULTIMATE — Malevolent Shrine: a black domain spreads out, shrine pillars rise at its rim, and the whole field is cut apart without pause ----
  for(let i=UL.length-1;i>=0;i--){
    const u=UL[i]; u.x=P.x; u.y=P.y;
    if(play) u.t+=dt;
    SHR.ult=Math.max(0,u.dur-u.t);
    const R=540;
    shrineDomain(u,play);
    if (play) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .03 * dt); u.tk -= dt; u.ft -= dt;
      if (u.tk <= 0 && u.t > .5) { u.tk = .05; for (let q = 0; q < 4; q++) { const an = Math.random() * TAU, rr = Math.sqrt(Math.random()) * R * .95; cut(u.x + Math.cos(an) * rr, u.y + Math.sin(an) * rr, Math.random() * Math.PI, 150 + Math.random() * 240, sd() * .3); } }
      if (u.ft <= 0 && u.t > 1) { u.ft = 1.5; const e = nearest(P.x, P.y, 480); if (e) { bflash(e.x, e.y, 130); blast(e.x, e.y, 130, sd() * 4.5); heal(.02); } }
      if(u.t>=u.dur){ shatterShrine(u); UL.splice(i,1); SHR.ult=0; }
    }
  }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (n.follow) { n.x=P.x; n.y=P.y; } if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); if(n.ruin){
      shrineRuin(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }

}

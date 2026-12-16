import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Space Law — spatial power: rifts, pulls, barriers, locks, teleports, clones, erasure. Every numbered ability is cast with its key.
import { E, P, G, V, ctx, rnd, TAU, hurt, kill, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigGash, sigShards, sigScar } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { bigRmb } from './rmbx';
import { PAL, lens, lensPulse, shell, shellFx, runeRing, cosmicEye, galaxy, grid, portal, rift, constellation, ghost, ringBurst, gush, sigil, pop, impact, tickImpact } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.space;
export const SPACE = { id: 'space', n: 'Space Law', c: 0xb8a8ff,
  d: 'Authority over space. TAP: a rift cuts a line through space. HOLD: a spatial tear that drags enemies to a collapse point. RMB: collapse distance into a galaxy. Every level unlocks the next technique.' };
export const SPSTAGES = [ // index = slot-1
  { n: 'Spatial Manipulation', s: 'Rift', d: '[1] LMB. Tear a rift toward your cursor; it cuts everything on the line. Hold LMB for a spatial tear.' },
  { n: 'Distance Control', s: 'Collapse', d: '[2] RMB. Collapse distance at your cursor: enemies are dragged together, then crushed. Hold RMB to charge it.' },
  { n: 'Spatial Barrier', s: 'Barrier', d: 'A grid barrier around you for 6s that enemies cannot enter.' },
  { n: 'Spatial Lock', s: 'Lock', d: 'Lock space around your cursor: enemies there cannot move for 3s.' },
  { n: 'Spatial Translation', s: 'Teleport', d: 'Teleport to your cursor (SHIFT too), cutting space at both ends.' },
  { n: 'Spatial Distortion', s: 'Warp', d: 'A warp at your cursor spins enemies around and shreds them.' },
  { n: 'Spatial Duplication', s: 'Clones', d: 'Two spatial clones follow you for 7s, tearing rifts at enemies.' },
  { n: 'Spatial Erasure', s: 'Erase', d: 'Mark a region; after a moment everything inside is erased from existence.' },
  { n: 'Dimensional Collapse', s: 'Crunch', d: 'Fold every enemy on screen toward you and crush them. Passive: Absolute Positioning makes 1 in 4 teleports free.' },
];
const KCD = [0, .5, 6, 11, 9, 3, 9, 14, 16, 22];
export const SP: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: KCD.slice(), bar: 0, clone: 0, tp: 0, free: 0 };
const RF: any[] = [], GX: any[] = [], LK: any[] = [], WP: any[] = [], ER: any[] = [], CL: any[] = [], NV: any[] = [], CR: any[] = [], TP: any[] = [];

function soft() { SP.cd = SP.sp = SP.bar = SP.clone = 0; for (let i = 0; i < 10; i++) SP.k[i] = 0; RF.length = GX.length = LK.length = WP.length = ER.length = CL.length = NV.length = CR.length = TP.length = 0; }
export function resetSpace() { SP.on = false; SP.st = 0; SP.mast = 0; soft(); }
export function keepSpace() { if (SP.on) soft(); }
export function takeSpace() { preloadGd(['hyperdimensional-meteor-arrow']); SP.on = true; SP.st = 2; while (FREE.includes(SP.st + 1)) SP.st++; G.blockSlot = 3; soft(); }
export function evolveSpace() { if (SP.st < SPSTAGES.length) { SP.st++; while (FREE.includes(SP.st + 1)) SP.st++; } else SP.mast++; }

const cdm = () => cdMul() * Math.pow(.96, SP.mast);
const sd = () => (21 + 3.6 * P.lv) * (1 + .15 * SP.mast);
const FREE = [3, 5];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (SP.st >= n || FREE.includes(n)) && SP.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('space', n, AP); SP.mx[n] = KCD[n] * cdm(); SP.k[n] = SP.mx[n]; };
export const spaceSlots = () => SPSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? SP.cd : i === 1 ? SP.sp : SP.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .5 : SP.mx[i + 1] || 1, on: SP.st >= i + 1 || FREE.includes(i + 1) }));

function hit(e: any, d: number, ox: number, oy: number, kb: number) {
  if (e.dead) return; hurt(e, d, ox, oy, kb); ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5);
}
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function riftCast(x0: number, y0: number, a: number, len: number, d: number) {
  const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; const c = Math.cos(a), s = Math.sin(a);
  for (const e of E) { if (e.dead) continue; const ex = e.x - x0, ey = e.y - y0; const pr = ex * c + ey * s; if (pr < -10 || pr > len + e.r) continue; if (Math.abs(-ex * s + ey * c) < e.r + 26) hit(e, d, x0, y0, 60); }
  RF.push({ x0, y0, x1, y1, t: .45, seed: Math.random() * 99 }); sigGash(x0 + c * 40, y0 + s * 40, x1, y1, pal, 14);
}
export function startSpaceUlt() {
  CR.push({ t: 0, dur: 5, x: P.x, y: P.y, ult: true });
  animPose('rise'); animZoom(.055);
  sigShards(P.x,P.y,238,20,pal,2.8,true,.8);
  addShock(P.x,P.y,16,1200,1,.58);
  snd.boom(); snd.tone(185,740,.8,.08,'triangle');
}

const ice = [.48,1.85,2.65];
const unit = (v: number) => Math.min(1, Math.max(0,v));
function glassEdge(path: number[], alpha: number, width: number, color = pal.core) {
  const f = ctx.fx;
  f.rib(path,width*2,width*2,pal.mid,.21*alpha);
  f.rib(path,width,width,[0,0,0],.89*alpha,4);
  f.rib(path,1.75,1.75,color,alpha);
}

// Four trapezoidal sectors share diagonal seams while flat. Each outer edge
// hinges up as its inner edge moves inward with the shrinking damage field.
function foldSpace(c: any, play: boolean) {
  const f=ctx.fx, x=P.x, y=P.y, t=c.t;
  const reveal=1-(1-unit(t/.72))**3, close=unit((t-2.75)/1.95);
  const crush=unit((t-4.5)/.5)**2, scale=reveal*(1-.96*crush);
  if(scale<=0) return;
  const yaw=Math.PI/4+.17*Math.sin(t*.95)+.62*close;
  const alpha=unit(t*4)*(1-crush);
  f.gnd(x,y,620*reveal,[0,0,0],.7*alpha,3,0,4,0,.55);
  f.gnd(x,y,620*reveal,pal.mid,.56*alpha,1,.08,0,0,.9);
  cosmicEye(x,y,scale*242,.52*alpha,pal,t,1);
  for(let j=0;j<4;j++){
    const a=yaw+j*TAU/4, ca=Math.cos(a), sa=Math.sin(a);
    const v=unit(close*1.32-(j%2)*.31), angle=v*v*(3-2*v)*1.5;
    const point=(u:number,w:number)=>{
      const radial=(96+365*w*Math.cos(angle))*scale;
      const lateral=u*(96+365*w*(1-v))*scale;
      return [x+ca*radial-sa*lateral, 7+365*w*Math.sin(angle)*scale, y+sa*radial+ca*lateral];
    };
    for(let i=0;i<=8;i++){
      const u=i/4-1;
      f.rib([...point(u,0),...point(u,1)],1.35,1.35,pal.core,alpha*.43);
      if(i%2===0) f.rib([...point(-1,i/8),...point(1,i/8)],1.6,1.6,ice,alpha*.31);
    }
    glassEdge([...point(-1,0),...point(-1,1),...point(1,1),...point(1,0)],alpha,9,j%2?ice:pal.hot);
    const scan=(t*.94+j*.25)%1;
    f.rib([...point(-1,scan),...point(1,scan)],6,6,pal.core,.42*alpha,0,1);
  }

  // A rotating glass cube suspended above the open centre.
  const radius=(64+52*close)*scale, height=24+(154+22*Math.sin(t*3))*scale;
  const rings:number[][]=[];
  for(const layer of [-1,1]){
    const path:number[]=[];
    for(let j=0;j<=4;j++){
      const a=j*TAU/4-yaw-t*.52;
      path.push(x+radius*Math.cos(a),height+radius*.68*layer,y+radius*Math.sin(a));
    }
    rings.push(path); glassEdge(path,alpha,8,layer===1?ice:pal.hot);
  }
  for(let j=0;j<12;j+=3) glassEdge([...rings[0].slice(j,j+3),...rings[1].slice(j,j+3)],alpha,6);
  f.orb(x,height,y,Math.max(1,radius*.67),pal.mid,.48*alpha,2,t,2);
  lens(x,y,85+300*scale,.34+.91*close,true);
  if(play && t>=2.75 && !c.fold){
    c.fold=true; animPose('brace'); animZoom(.045);
    snd.noise(.75,.09,3000,220); snd.tone(250,62,1.4,.12,'triangle');
  }
  if(play && t>=4.34 && !c.surge){
    c.surge=true; animPose('shiver'); animZoom(.07);
    snd.noise(.65,.12,140,3800); snd.tone(390,1480,.6,.062,'sine');
  }
  if(t>4.25) for(let j=0;j<32;j++){
    const u=unit((t-4.25)/.75), a=j*2.39996;
    const r=(1-u*u)*(420+150*Math.cos(j*4))+18, ca=Math.cos(a), sa=Math.sin(a);
    f.rib([x+ca*r,16,y+sa*r,x+ca*(r+105),42,y+sa*(r+105)],3,.4,ice,u*.83);
  }
}

function breakSpace() {
  NV.push({ fracture:true, t:0, dur:1.85, waves:[] });
  animPose('burst'); animStop(.12); animZoom(.11); animSlow(.48,.32);
  sigScar(P.x,P.y,300,pal,true);
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.18, r=j%2?384:585;
    sigGash(P.x,P.y,P.x+Math.cos(a)*r,P.y+Math.sin(a)*r,pal,19);
  }
  V.shake=Math.max(V.shake,1.45); V.flash=Math.max(V.flash,.44);
  lensPulse(P.x,P.y,950,1.32,.83,true);
  snd.boom(); snd.tone(86,27,1.15,.22,'sine'); snd.noise(.52,.13,5300,185);
}

function glassBlast(n: any, play: boolean) {
  const f=ctx.fx, x=P.x, y=P.y, t=n.t;
  const core=(1-unit(t/.68))**2, open=1-(1-unit(t/.38))**3;
  if(core>0){
    f.orb(x,28,y,32+338*open,pal.core,.46*core,2,t,3);
    f.pil(x,y,95,1450,pal.mid,.65*core,t,2);
    f.pil(x,y,25,1350,ice,.74*core,t,4);
    for(let j=0;j<16;j++){
      const a=j*TAU/16+.18, r=54+open*(j%2?650:1070);
      const path=[x,22,y,x+Math.cos(a)*r,35+(j%3)*85,y+Math.sin(a)*r];
      f.rib(path,45,.6,pal.mid,.45*core); f.rib(path,6,.4,pal.hot,core);
    }
  }
  // Square shock fronts rotate against one another, then round out as they expand.
  for(let j=0;j<3;j++){
    const elapsed=t-.17*j;
    if(elapsed<0 || elapsed>=1.25) continue;
    const u=elapsed/1.25, r=32+(990-132*j)*(1-(1-u)**3), fade=(1-u)**1.7;
    const path:number[]=[];
    for(let k=0;k<=64;k++){
      const a=k*TAU/64, b=a+j*Math.PI/4+(j%2?-1:1)*u*.54;
      const d=r*(u+(1-u)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))));
      path.push(x+d*Math.cos(b),12+25*Math.sin(4*a)**2,y+d*Math.sin(b));
    }
    glassEdge(path,fade,22,j===1?ice:pal.hot);
    f.gnd(x,y,r,pal.core,.39*fade,1,.12,0,0,1.2);
    if(play && !n.waves[j]){
      n.waves[j]=true;
      addShock(x,y,15,1850-280*j,1.45-j*.23,.66);
      if(j){snd.tone(1250+j*270,370,.62,.058,'triangle');snd.noise(.46,.09,4600,240);}
      for(let k=0;k<104;k++){
        const a=k*TAU/104+.26*j, ca=Math.cos(a), sa=Math.sin(a), speed=rnd(380,1240);
        f.p(x+ca*36,16,y+sa*36,speed*ca,rnd(90,540),speed*sa,rnd(.6,1.5),rnd(7,22),
          k%3?pal.core:ice,k%4?5.45:2,.66,-730,.84);
      }
    }
  }
  // Each sector breaks into six tumbling panes with staggered flight times.
  for(let j=0;j<24;j++){
    const u=unit((t-(j%6)*.038)/1.58);
    if(u<=0 || u>=1) continue;
    const a=j*TAU/24+.18, r=44+(420+360*Math.sin(j*7)**2)*(1-(1-u)**3);
    const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r, h=18+4*u*(1-u)*(120+55*(j%5));
    const spin=a+u*(j%2?5:-6), w=(40+16*(j%4))*(1-u*.62), fade=Math.min(1,u*11,(1-u)*2.3);
    const dx=Math.cos(spin)*w, dy=-Math.sin(spin)*w;
    f.pan(px,h,py,w*2,w*1.55,spin,pal.mid,.36*fade,j);
    const triangle=[px-dx,h-w*.7,py-dy,px+dx,h+w*.7,py+dy,px+dx*.48,h-w*.7,py+dy*.48,px-dx,h-w*.7,py-dy];
    glassEdge(triangle,.86*fade,6,j%3?pal.core:ice);
  }
}

export function tickSpace(dt: number) {
  tickImpact(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  let aim = G.tgt || G.aim;
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim;
  if (SP.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && SP.on) {
    SP.cd -= dt; SP.sp -= dt; SP.bar -= dt; SP.clone -= dt; for (let i = 3; i < 10; i++) SP.k[i] -= dt;
    if ((G.fire1 || pr(1) || G.auto) && SP.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 600)) { SP.cd = .5 * cdm(); infuse(1); animPose('lance', ang); animKick(ang, 4); riftCast(P.x, P.y, ang, 430 * sz(cm1()), sd() * cm1()); snd.zap(); } }
    hold('space', dt, pal, ang, sd(), AP);
    if ((G.spReq || pr(2)) && SP.sp <= 0) { SP.sp = .5 * cdm(); infuse(2); animPose('burst'); animZoom(.05); const q = aimPt(520); (bigRmb('space', sd()) ? [] : GX).push({ x: q.x, y: q.y, t: 0, dur: 2.6, R: 230 * sz(cm2()), d: sd() * .4 * cm2(), tk: 0 }); snd.boom(); }
    { const m = Math.max(SP.cd, SP.sp); SP.cd = SP.sp = m; }
    if (pr(3) && rdy(3)) { use(3); animPose('brace'); animZoom(.03); SP.bar = 6; snd.boom(); }
    if (pr(4) && rdy(4)) { use(4); animPose('stomp'); animZoom(.04); const q = aimPt(500); LK.push({ x: q.x, y: q.y, t: 0, dur: 3, R: 260 }); snd.boom(); }
    if ((pr(5) || G.dashReq) && rdy(5)) { use(5); animPose('dash', ang); animKick(ang, 9); animZoom(.05); const q = aimPt(520); const x0 = P.x, y0 = P.y; const a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
      if (L > 30) riftCast(x0, y0, a, L, sd() * 1.2); P.x = q.x; P.y = q.y; P.inv = Math.max(P.inv, .45); TP.push({ x: x0, y: y0, t: 0 }, { x: q.x, y: q.y, t: 0 });
      for (const e of E) { if (e.dead) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy < (130 + e.r) ** 2) hit(e, sd() * 1.3, q.x, q.y, 220); }
      NV.push({ x: q.x, y: q.y, R: 130, t: 0, dur: .45, s: 1 }); shellFx(q.x, q.y, 95, pal, 1.1, 3); impact(q.x, q.y, .05, pal); sigImpact(q.x, q.y, 110, pal, false, true); snd.boom(); if (SP.st >= 9 && Math.random() < .25) SP.k[5] = 0; }
    if (pr(6) && rdy(6)) { use(6); animPose('burst'); animZoom(.04); const q = aimPt(500); WP.push({ x: q.x, y: q.y, t: 0, dur: 3.2, R: 230, d: sd() * .5, tk: 0 }); snd.boom(); }
    if (pr(7) && rdy(7)) { use(7); animPose('pulse'); SP.clone = 7; CL.length = 0; for (let k = 0; k < 2; k++) CL.push({ x: P.x, y: P.y, o: k ? 1 : -1, tk: .4 + k * .3 }); snd.boom(); }
    if (pr(8) && rdy(8)) { use(8); animPose('rise'); animZoom(.05); const q = aimPt(500); ER.push({ x: q.x, y: q.y, t: 0, fuse: 1, R: 200 }); snd.boom(); }
    if (pr(9) && rdy(9)) { use(9); animPose('stomp'); animZoom(.08); CR.push({ t: 0, dur: 1.4, x: P.x, y: P.y, ult: false }); snd.boom(); }
    // barrier pushes enemies out
    if (SP.bar > 0) for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < 190 + e.r) { e.x = P.x + dx / d * (190 + e.r); e.y = P.y + dy / d * (190 + e.r); } }
  }
  if (SP.bar > 0) { shell(P.x, P.y, 170, Math.min(1, SP.bar * 2) * .9, pal, T, 5, -1); }
  // rifts
  for (let i = RF.length - 1; i >= 0; i--) { const r = RF[i]; if (play) r.t -= dt; { const al = Math.min(1, r.t * 4); rift(r.x0, r.y0, r.x1, r.y1, pal, al, 14 * al + 3, r.seed, Math.min(1, (.45 - r.t) / .07 + .05)); } if (r.t <= 0) RF.splice(i, 1); }
  // collapse galaxies
  for (let i = GX.length - 1; i >= 0; i--) { const g = GX[i]; if (play) g.t += dt; const grow = Math.min(1, g.t / .4), R = g.R * grow; galaxy(g.x, g.y, R, pal, Math.min(1, (g.dur - g.t) * 3), T); cosmicEye(g.x, g.y, R * .8, Math.min(1, (g.dur - g.t) * 3) * .75, pal, T, 2);
    if (play) { g.tk -= dt; const tick = g.tk <= 0; if (tick) g.tk = .35;
      for (const e of E) { if (e.dead) continue; const dx = g.x - e.x, dy = g.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > R + e.r) continue; const f = (e.type === 4 ? 50 : 230) * dt; e.x += dx / d * f; e.y += dy / d * f; if (tick && d < R * .5) hit(e, g.d, g.x, g.y, 0); }
      if (g.t >= g.dur) { for (const e of E) { if (e.dead) continue; const dx = e.x - g.x, dy = e.y - g.y; if (dx * dx + dy * dy < (g.R * .6 + e.r) ** 2) hit(e, sd() * 4.5, g.x, g.y, 240); }
        NV.push({ x: g.x, y: g.y, R: g.R * .8, t: 0, dur: .5, s: 3 }); addShock(g.x, g.y, 10, 700, 1, .5); V.shake = Math.max(V.shake, .6); gush(g.x, g.y, pal, 30, 360); impact(g.x, g.y, .08, pal); sigImpact(g.x, g.y, g.R, pal, false); animStop(.07); animZoom(.05); snd.boom(); GX.splice(i, 1); } } }
  // locks
  for (let i = LK.length - 1; i >= 0; i--) { const l = LK[i]; if (play) l.t += dt; const al = Math.min(1, l.t * 4, (l.dur - l.t) * 3);
    runeRing(l.x, l.y, l.R * .75, al * .9, pal, T, 8, 2);
    const pts: number[] = []; let n = 0;
    if (play) for (const e of E) { if (e.dead) continue; const dx = e.x - l.x, dy = e.y - l.y; if (dx * dx + dy * dy < (l.R + e.r) ** 2) { if (e.type < 4) e.hold = Math.max(e.hold || 0, .25); else e.sil = Math.max(e.sil, .5); } }
    for (const e of E) { if (e.dead || n > 9) continue; const dx = e.x - l.x, dy = e.y - l.y; if (dx * dx + dy * dy < (l.R + e.r) ** 2) { pts.push(e.x, 26, e.y); n++; } }
    if (pts.length >= 6) constellation(pts, pal, al);
    if (l.t >= l.dur) LK.splice(i, 1); }
  // warps: rotate enemies around the centre and shred
  for (let i = WP.length - 1; i >= 0; i--) { const w = WP[i]; if (play) w.t += dt; const al = Math.min(1, w.t * 4, (w.dur - w.t) * 3);
    galaxy(w.x, w.y, w.R * al, pal, .8, -T * 2); sigil(w.x, w.y, w.R, pal, .7 * al, 6, T * 1.4);
    if (play) { w.tk -= dt; const tick = w.tk <= 0; if (tick) w.tk = .3;
      for (const e of E) { if (e.dead) continue; const dx = e.x - w.x, dy = e.y - w.y, d = Math.hypot(dx, dy); if (d > w.R + e.r || d < 1) continue; const a = Math.atan2(dy, dx) + 2.2 * dt * (e.type === 4 ? .3 : 1); const nd = d * (1 - .25 * dt); e.x = w.x + Math.cos(a) * nd; e.y = w.y + Math.sin(a) * nd; if (tick) hit(e, w.d, w.x, w.y, 0); }
      if (w.t >= w.dur) WP.splice(i, 1); } }
  // clones
  if (SP.clone > 0) { for (const c of CL) { const tx = P.x + c.o * 90, ty = P.y + 40; c.x += (tx - c.x) * Math.min(1, dt * 6); c.y += (ty - c.y) * Math.min(1, dt * 6); ghost(c.x, c.y, pal, Math.min(1, SP.clone * 2), T);
      if (play) { c.tk -= dt; if (c.tk <= 0) { const n = nearest(c.x, c.y, 500); if (n) { c.tk = .8; riftCast(c.x, c.y, Math.atan2(n.y - c.y, n.x - c.x), 380, sd() * .8); } else c.tk = .3; } } } }
  // erasure zones
  for (let i = ER.length - 1; i >= 0; i--) { const z = ER[i]; if (play) z.t += dt; const k = Math.min(1, z.t / z.fuse);
    runeRing(z.x, z.y, z.R * .85, .8, pal, T, 9, 6); fx.gnd(z.x, z.y, z.R * (1.05 - .05 * k), pal.mid, .3 + .4 * k, 0, 0, 0, 0, .6); fx.gnd(z.x, z.y, z.R * (1 - .7 * k), [0, 0, 0], .9 * k, 3, k, 6, 0, .9); fx.gnd(z.x, z.y, z.R, pal.core, .8, 1, .4, 0, 0, 1);
    if (play && z.t >= z.fuse) { for (const e of E) { if (e.dead) continue; const dx = e.x - z.x, dy = e.y - z.y; if (dx * dx + dy * dy < (z.R + e.r) ** 2) { if (e.type < 4) { pop(e.x, e.y, e.r * 2, pal, .3); kill(e); } else hit(e, e.mhp * .35, z.x, z.y, 0); } }
      NV.push({ x: z.x, y: z.y, R: z.R, t: 0, dur: .5, s: 5 }); addShock(z.x, z.y, 10, 600, .9, .5); V.shake = Math.max(V.shake, .5); impact(z.x, z.y, .07, pal); sigImpact(z.x, z.y, z.R, pal, false); spawnGd('hyperdimensional-meteor-arrow', z.x, z.y, { r: z.R * 1.6, speed: 1.1, max: 2 }); animStop(.09); animZoom(.07); snd.boom(); ER.splice(i, 1); } }
  // crunch / ultimate: enemies are frozen on a grid, folded toward a point, crushed
  for (let i = CR.length - 1; i >= 0; i--) { const c = CR[i]; if (play) c.t += dt; const k = c.t / c.dur; if (c.ult) { c.x = P.x; c.y = P.y; }
    const R = c.ult ? 620 : 500; if (c.ult && play) P.inv = Math.max(P.inv, .3); const env = 1 - Math.max(0, k - .8) * 5; if (c.ult) foldSpace(c,play);
    else {
      grid(c.x,c.y,R*.8*Math.min(1,c.t*3),10,pal,env*.6,T);
      cosmicEye(c.x,c.y,R*.5*Math.min(1,c.t*3),env*.8,pal,T,4);
      portal(c.x,c.y,60+80*k,pal,1,T);
    }
    if (play) { for (const e of E) { if (e.dead) continue; const dx = c.x - e.x, dy = c.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > R) continue; if (c.ult) { if (e.type < 4) e.hold = Math.max(e.hold || 0, .25); else e.sil = Math.max(e.sil, .5); if (k >= .55 && d > 150) { const f = (e.type === 4 ? 120 : 520) * dt; e.x += dx / d * Math.min(f, d - 150); e.y += dy / d * Math.min(f, d - 150); } } else { const f = (e.type === 4 ? 120 : 520) * dt; e.x += dx / d * Math.min(f, d); e.y += dy / d * Math.min(f, d); } }
      if (k >= 1) { for (const e of E) { if (e.dead) continue; const dx = e.x - c.x, dy = e.y - c.y; if (dx * dx + dy * dy < (R * (c.ult ? .45 : .5) + e.r) ** 2) { if (c.ult && e.type < 4) kill(e); else hit(e, sd() * (c.ult ? 10 : 5), c.x, c.y, 300); } }
        if(c.ult) breakSpace();
        else {
          shellFx(c.x,c.y,260,pal,1.6,2); NV.push({x:c.x,y:c.y,R:300,t:0,dur:.6,s:2});
          addShock(c.x,c.y,10,900,1,.6); V.flash=Math.max(V.flash,.5); V.shake=Math.max(V.shake,.9);
          gush(c.x,c.y,pal,40,460); impact(c.x,c.y,.1,pal); sigImpact(c.x,c.y,260,pal);
          animStop(.08); animZoom(.07); snd.boom();
        }
        CR.splice(i,1);
      }
    }
  }
  // teleport flashes
  for (let i = TP.length - 1; i >= 0; i--) { const t = TP[i]; if (play) t.t += dt; const k = t.t / .5; if (k >= 1) { TP.splice(i, 1); continue; } portal(t.x, t.y, 60 * (1 - k * .5), pal, 1 - k, T); }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); if(n.fracture) {
      glassBlast(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
}

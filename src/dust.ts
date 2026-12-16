import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Dust Release (Jinton) — golden atomic-disintegration power: cubes, lances, waves, traps, barrier, wall. Every numbered ability is cast with its key.
import { E, P, G, V, ctx, rnd, TAU, hurt, kill, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { sigImpact, sigScar, sigGash, drawSpiral } from './sig';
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
export function startDustUlt() {
  animPose('rise'); animZoom(.068);
  UL.push({ t:0, dur:4, grains:0 });
  V.shake=Math.max(V.shake,.72);
  addShock(P.x,P.y,18,1040,1,.6);
  snd.boom(); snd.noise(.74,.1,130,2100);
}

// The 26 outer cells of a 3x3x3 lattice leave a hollow centre for the player.
const cells: number[][] = [];
for(let x=-1;x<=1;x++) for(let h=-1;h<=1;h++) for(let z=-1;z<=1;z++)
  if(x || h || z) cells.push([x,h,z]);

function grainBlock(x:number,h:number,y:number,r:number,yaw:number,tilt:number,alpha:number) {
  if(r<1 || alpha<=0) return;
  const f=ctx.fx, c=Math.cos(yaw), s=Math.sin(yaw), ct=Math.cos(tilt), st=Math.sin(tilt);
  const faces:number[][]=[];
  for(const side of [-1,1]){
    const path:number[]=[];
    for(let j=0;j<=4;j++){
      const u=(j===0 || j>=3 ? -1 : 1)*r, v=(j%4<2 ? -1 : 1)*r;
      const z=v*ct+side*r*st;
      path.push(x+u*c-z*s,h+side*r*ct-v*st,y+u*s+z*c);
    }
    faces.push(path);
    f.rib(path,5,5,[0,0,0],.82*alpha,4);
    f.rib(path,1.65,1.65,side===1?pal.hot:pal.mid,.8*alpha);
  }
  for(let j=0;j<12;j+=3)
    f.rib([...faces[0].slice(j,j+3),...faces[1].slice(j,j+3)],1.6,1.6,pal.core,.58*alpha);
}

const dustUnit=(k:number)=>Math.max(0,Math.min(1,k));
function compressDust(u:any,dt:number,play:boolean) {
  const f=ctx.fx, t=u.t, x=P.x, y=P.y;
  const rise=1-(1-dustUnit(t/.7))**3, closing=dustUnit((t-2.45)/1.48);
  const squeeze=closing*closing*(3-2*closing), span=rise*(405-397*squeeze);
  const yaw=.55*t+1.4*squeeze, c=Math.cos(yaw), s=Math.sin(yaw);
  const lock=dustUnit((t-1.1)/1.3), fade=1-squeeze;
  f.gnd(x,y,535*rise,[0,0,0],.55*fade,3,t*.12,1,0,.6);
  if(span>1) cube(x,y,span,pal,.5,yaw/.6);
  for(let i=0;i<cells.length;i++){
    const [dx,dh,dz]=cells[i], arrive=dustUnit((t-i*.034)/1.15);
    if(!arrive) continue;
    const drift=(1-arrive)**2, space=span*(.67+.68*drift);
    const px=x+(dx*c-dz*s)*space, py=y+(dx*s+dz*c)*space;
    const height=16+span*(.88+.59*dh)+drift*380;
    grainBlock(px,height,py,span*(.135+.15*lock),yaw+drift*3,drift*4,.53*arrive*fade);
  }
  if(span>30) for(const dx of [-1,1]) for(const dz of [-1,1])
    drawSpiral(x+(dx*c-dz*s)*span,y+(dx*s+dz*c)*span,39,span*1.35,pal,.34*fade,t,2);
  if(play){
    // Fixed emission rate regardless of refresh rate.
    u.grains+=dt*(104+210*closing);
    while(u.grains>=1){
      u.grains--;
      const b=rnd(TAU), r=rnd(220,635), ca=Math.cos(b), sa=Math.sin(b);
      const life=.37-.24*closing;
      f.p(x+ca*r,rnd(12,110),y+sa*r,-ca*r/life,65,-sa*r/life,life,rnd(4,10),pal.core,1,0,0,.76);
    }
    if(t>=2.45 && !u.locked){
      u.locked=true; animPose('brace'); snd.tone(275,58,1.16,.115,'triangle'); snd.noise(1.2,.1,2350,130);
    }
    if(t>=3.68 && !u.sl){
      u.sl=true; animSlow(.5,.3); animZoom(.078); snd.tone(290,1560,.48,.065,'sine');
    }
  }
  if(closing>0){
    const r=24+span*.57;
    f.gnd(x,y,r,pal.core,.66*closing,1,.15,0,0,1.2);
    f.p(x,28,y,0,0,0,.08,18+42*squeeze,pal.hot,4,0,0,closing);
  }
}

function detonateDust() {
  NV.push({ genesis:true, t:0, dur:2, fronts:[] });
  animPose('burst'); animStop(.12); animZoom(.11);
  sigScar(P.x,P.y,300,pal,true);
  for(let i=0;i<12;i++){
    const a=i*TAU/12+.16, c=Math.cos(a), s=Math.sin(a), r=i%2?340:558;
    sigGash(P.x+c*48,P.y+s*48,P.x+c*r,P.y+s*r,pal,15);
  }
  lensPulse(P.x,P.y,940,1.24,.88,true);
  V.flash=Math.max(.31,V.flash); V.shake=Math.max(1.42,V.shake);
  snd.boom(); snd.tone(76,26,1.3,.23,'sine'); snd.noise(.8,.13,4300,95);
}

function sandFront(n:any,play:boolean) {
  const t=n.t, f=ctx.fx, x=P.x, y=P.y, amber=[1.7,.52,.065];
  const core=(1-dustUnit(t/.67))**2, open=1-(1-dustUnit(t/.48))**3;
  if(core>0){
    f.orb(x,28,y,34+330*open,amber,.62*core,2,t,3);
    f.pil(x,y,110,1260,amber,.55*core,t,5);
    f.pil(x,y,34,1460,pal.hot,.43*core,t,2);
    for(let i=0;i<24;i++){
      const a=i*TAU/24+.21, r=48+(i%2?580:980)*open;
      const ray=[x,18,y,x+Math.cos(a)*r,38+(i%3)*98,y+Math.sin(a)*r];
      f.rib(ray,37,1,amber,.34*core); f.rib(ray,4,.5,pal.hot,.69*core);
    }
  }
  for(let j=0;j<3;j++){
    const elapsed=t-j*.21;
    if(elapsed<0 || elapsed>=1.48) continue;
    const u=elapsed/1.48, radius=28+(1150-222*j)*(1-(1-u)**3), fade=(1-u)**1.45;
    if(play && !n.fronts[j]){
      n.fronts[j]=true;
      addShock(x,y,20,1750-250*j,1.53-.25*j,.74);
      if(j) { snd.noise(.94,.105,1250,110); snd.tone(96-j*17,32,.75,.16,'triangle'); }
      for(let i=0;i<156;i++){
        const a=rnd(TAU), c=Math.cos(a), s=Math.sin(a), speed=rnd(320,1350);
        f.p(x+c*36,12,y+s*36,c*speed,rnd(70,480),s*speed,rnd(.55,1.52),rnd(5,16),
          i%3?pal.core:amber,i%5===0?2:1,.55,-650,.83);
      }
    }
    const crest:number[]=[];
    for(let i=0;i<=72;i++){
      const a=i*TAU/72, curl=Math.sin(12*a+u*6+j), r=radius*(1+.055*curl);
      const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r, h=10+(1+curl)*57*fade;
      crest.push(px,h,py);
      if(i%3===0 && i<72){
        f.gnd(px,py,95+95*u,[0,0,0],.66*fade,3,a,i,0,.75);
        f.p(px,h,py,0,0,0,.085,118,amber,0,0,0,.14*fade);
      }
    }
    f.rib(crest,68,68,amber,.38*fade);
    f.rib(crest,15,15,pal.mid,.58*fade);
    f.rib(crest,2.5,2.5,pal.hot,.77*fade);
  }
  // The compressed cells are ejected, tumble, and shed grains along their arcs.
  for(let i=0;i<cells.length;i++){
    const u=dustUnit((t-(i%5)*.055)/1.7);
    if(u<=0 || u>=1) continue;
    const a=i*2.39996, r=40+(420+430*(i%7)/6)*(1-(1-u)**3);
    const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r, h=14+4*u*(1-u)*(125+65*(i%5));
    const fade=Math.min(1,u*12,(1-u)*2.3);
    grainBlock(px,h,py,(24+9*(i%4))*(1-.75*u),a+u*6,u*(i%2?8:-7),fade);
    if(play && i%2===0) f.p(px,h,py,0,-80,0,.33,6,pal.core,1,.4,-380,.7*fade);
  }
}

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
  for(let i=UL.length-1;i>=0;i--){
    const u=UL[i];
    if(play) u.t+=dt;
    const k=u.t/u.dur;
    compressDust(u,dt,play);
    if(play){
      let dustBudget=48;
      for(const e of E){
        if(e.dead) continue;
        if(e.type<4) e.hold=Math.max(e.hold||0,.25); else e.sil=Math.max(e.sil,.5);
        if(dustBudget>0 && Math.random()<Math.min(1,dt*22)){
          dustBudget--;
          fx.p(e.x+rnd(-e.r,e.r)*.6,8,e.y+rnd(-e.r,e.r)*.6,rnd(-20,20),rnd(65,185),rnd(-20,20),.72,7,pal.core,1,.5,0,.78);
        }
      }
      if (k >= 1) { for (const e of E) { if (e.dead) continue; if (e.type < 4) { pop(e.x, e.y, e.r * 2, pal, .3); kill(e); } else hit(e, e.mhp * .4, P.x, P.y, 0); }
        detonateDust(); UL.splice(i,1);
      }
    }
  }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); if(n.genesis){
      sandFront(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
}

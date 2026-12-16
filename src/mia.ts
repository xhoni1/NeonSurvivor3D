import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Mia, the Cosmic Enchantress — dark cosmic magic: gravity orbs, black holes, constellations, eclipses. Crimson + black with gold star accents.
// Every numbered ability is cast with its key (1-9). LMB = 1, RMB = 2. (Built in stages: this file holds the techniques implemented so far.)
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigGash } from './sig';
import { animPose, animKick, animZoom, animStop } from './anim';
import { PAL, ringBurst, gush, sigil, pop, lens, lensPulse, shellFx, runeRing, constellation, accretion } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.mia;
export const MIA = { id: 'mia', n: 'Mia, the Cosmic Enchantress', c: 0xd01a4a,
  d: 'Dark cosmic magic. TAP: a Void Orb that drags enemies in. HOLD: telekinesis, five orbs circle your cursor and shred what they catch. RMB: Black Hole Manifestation. Every level unlocks the next technique.' };
export const MSTAGES = [ // index = slot-1
  { n: 'Void Orb', s: 'Orb', d: '[1] LMB. Hurl a dark orb that drags nearby enemies toward it and collapses into a blast. Hold LMB for telekinesis: five orbs circle your cursor on gold threads and grind what they catch.' },
  { n: 'Black Hole Manifestation', s: 'Hole', d: '[2] RMB. A black hole opens at your cursor, bends the screen, pulls every enemy in on gold threads, then collapses. Hold RMB for a bigger one.' },
  { n: 'Constellation Lance', s: 'Lance', d: 'Seven stars light up along your aim, join into a gold thread, and a piercing beam strikes along the whole line.' },
  { n: 'Void Illusions', s: 'Mirage', d: 'Three shadow copies of you rush different enemies with gold eyes and explode in dark novas.' },
  { n: 'Dimensional Step', s: 'Step', d: 'Tear through space to your cursor (SHIFT too), leaving a trail of stars. Both ends blast. Unlocked from the start.' },
  { n: 'Energy Absorption', s: 'Ward', d: 'Six dark orbs form a ward on a hexagram for 6s, absorbing damage; what it absorbed is released as a nova. Press E. Unlocked from the start.' },
  { n: 'Void Dragon', s: 'Dragon', d: 'A dragon of black ribbons and gold spines sweeps along your aim, tearing through enemies and breathing dark fire.' },
  { n: 'Shadow Phoenix', s: 'Phoenix', d: 'A phoenix of black feathers rises, dives onto your cursor in a huge blast, and heals you as it soars away.' },
  { n: 'Star Devourer', s: 'Devourer', d: 'A giant maw opens at your cursor, drags enemies in, chomps three times and swallows the rest.' },
];
const KCD = [0, .55, .6, 4, 7, 3, 10, 8, 12, 15];
const FREE = [5, 6];   // dash and block are unlocked from the start
export const MI: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: [0, .55, .6, 4, 7, 3, 10, 8, 12, 15], ult: 0, sh: 0, shT: 0, abs: 0 };
const OR: any[] = [], BH: any[] = [], NV: any[] = [], UL: any[] = [], MT: any[] = [], CL: any[] = [], CLN: any[] = [], DR: any[] = [], PH: any[] = [], BURN: any[] = [], DV: any[] = [], FD: any[] = [], TR: any[] = [];

function soft() { MI.cd = MI.sp = MI.ult = MI.sh = MI.shT = MI.abs = 0; for (let i = 0; i < 10; i++) MI.k[i] = 0; OR.length = BH.length = NV.length = UL.length = MT.length = CL.length = CLN.length = DR.length = PH.length = DV.length = FD.length = TR.length = BURN.length = 0; }
export function resetMia() { MI.on = false; MI.st = 0; MI.mast = 0; soft(); }
export function keepMia() { if (MI.on) soft(); }
export function takeMia() { preloadGd(['doomsday-meteor']); MI.on = true; MI.st = 2; soft(); while (FREE.includes(MI.st + 1)) MI.st++; G.blockSlot = 6; }
export function evolveMia() { if (MI.st < MSTAGES.length) { MI.st++; while (FREE.includes(MI.st + 1)) MI.st++; } else MI.mast++; }

const cdm = () => cdMul() * Math.pow(.96, MI.mast);
const md = () => (22 + 3.7 * P.lv) * (1 + .15 * MI.mast);
export const miaSlots = () => MSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? MI.cd : i === 1 ? MI.sp : MI.k[i + 1]), max: i === 0 ? .55 : i === 1 ? .6 : MI.mx[i + 1] || 1, on: MI.st >= i + 1 || FREE.includes(i + 1) }));
const rdy = (n: number) => (MI.st >= n || FREE.includes(n)) && MI.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('mia', n, AP); MI.mx[n] = KCD[n] * cdm(); MI.k[n] = MI.mx[n]; };
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
/** Energy Absorption ward: soaks damage, then releases it as a nova */
export function mAbsorb(dmg: number) {
  if (!MI.on || MI.shT <= 0 || MI.sh <= 0 || dmg <= 0) return dmg;
  const a = Math.min(MI.sh, dmg); MI.sh -= a; MI.abs += a; pop(P.x, P.y, 64, pal, .22);
  if (MI.sh <= 0) { MI.shT = 0; wardBurst(); }
  return dmg - a;
}
function wardBurst() { const d = md() * 2 + MI.abs * 1.5; MI.abs = 0; MI.sh = 0; blast(P.x, P.y, 200, d, true); lensPulse(P.x, P.y, 320, .9, .6, true); }
function step() {
  use(5); animPose('dash', Math.atan2(aimPt(470).y - P.y, aimPt(470).x - P.x)); animKick(Math.atan2(aimPt(470).y - P.y, aimPt(470).x - P.x), 9); animZoom(.05); const q = aimPt(470), x0 = P.x, y0 = P.y, a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
  for (const e of E) { if (!e.dead && (e.x - x0) ** 2 + (e.y - y0) ** 2 < 140 ** 2) hit(e, md() * 2, x0, y0, 160); }
  const pts: number[] = []; for (let j = 0; j <= 7; j++) { const u = j / 7; pts.push(x0 + Math.cos(a) * L * u + rnd(-14, 14) * Math.sin(u * 3.14), 24 + Math.sin(u * 3.14) * 34, y0 + Math.sin(a) * L * u + rnd(-14, 14) * Math.sin(u * 3.14)); }
  FD.push({ pts, t: 0, dur: .8 }); NV.push({ x: x0, y: y0, R: 95, t: 0, dur: .45, s: 2 }); lensPulse(x0, y0, 200, .9, .5, true);
  P.x = q.x; P.y = q.y; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .45);
  for (const e of E) { if (!e.dead && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < 150 ** 2) hit(e, md() * 3, q.x, q.y, 260); }
  blast(q.x, q.y, 125, 0); lensPulse(q.x, q.y, 240, 1, .5, true); snd.whoosh();
}
/** a phoenix of black feathers with gold-tipped wings: wings flap, tail streams, eyes glow */
function phoenix(x: number, y: number, h: number, hd: number, env: number, T: number) {
  const fx = ctx.fx, fc = Math.cos(hd), fs = Math.sin(hd), pc = -fs, ps = fc, flap = Math.sin(T * 13);
  const body = [x + fc * 46, h + 6, y + fs * 46, x + fc * 18, h + 10, y + fs * 18, x - fc * 10, h + 6, y - fs * 10, x - fc * 38, h, y - fs * 38];
  fx.rib(body, 26, 6, pal.mid, .45 * env, 0, 0); fx.rib(body, 18, 4, [0, 0, 0], .96 * env, 4, .5); fx.rib(body, 4, 1.4, pal.hot, env, 0, 0);
  for (let sd = -1; sd <= 1; sd += 2) for (let i = 0; i < 8; i++) { const th = -.35 + i * .16, len = 110 + i * 15, pts: number[] = [];
    for (let j = 0; j <= 8; j++) { const q = j / 8, dx = pc * sd * Math.cos(th) - fc * Math.sin(th), dz = ps * sd * Math.cos(th) - fs * Math.sin(th); pts.push(x + fc * 14 + dx * len * q, h + 12 + Math.sin(q * 2.2) * 32 + flap * 30 * q * q, y + fs * 14 + dz * len * q); }
    fx.rib(pts, 16, 2, [0, 0, 0], .95 * env, 4, 0); fx.rib(pts, 7, 1.2, pal.core, .8 * env, 0, 0); fx.rib(pts, 3, .8, pal.hot, (.25 + i * .1) * env, 0, 0); }
  for (let t2 = -2; t2 <= 2; t2++) { const pts: number[] = []; for (let j = 0; j <= 7; j++) { const q = j / 7, sw = Math.sin(T * 5 + j * .6 + t2) * 16 * q; pts.push(x - fc * (30 + 150 * q) + pc * (t2 * 22 * q + sw), h - 4 + q * 8, y - fs * (30 + 150 * q) + ps * (t2 * 22 * q + sw)); }
    fx.rib(pts, 9, 1, [0, 0, 0], .9 * env, 4, 0); fx.rib(pts, 3.5, .6, pal.hot, .7 * env, 0, 0); }
  fx.p(x + fc * 52 + pc * 6, h + 12, y + fs * 52 + ps * 6, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, env); fx.p(x + fc * 52 - pc * 6, h + 12, y + fs * 52 - ps * 6, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, env);
  fx.p(x, h + 8, y, 0, 0, 0, .1, 120, pal.core, 0, 0, 0, .35 * env); if (Math.random() < .8) fx.p(x - fc * 40 + rnd(-30, 30), h + rnd(-6, 20), y - fs * 40 + rnd(-30, 30), -fc * 60, rnd(10, 50), -fs * 60, .8, 7, pal.hot, 2, 1.4, 0, env);
}

function hit(e: any, d: number, ox: number, oy: number, kb: number) { if (!e.dead) hurt(e, d, ox, oy, kb); }
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function blast(x: number, y: number, R: number, d: number, big = false, ground = true, follow = false) {
  if (ground && R >= 100) { sigImpact(x, y, Math.min(R, 300), pal, false, R < 140); if (big) { animStop(.07); animZoom(.05); } }
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 260); }
  NV.push({ x, y, R, follow, t: 0, dur: .55, s: Math.random() * 9 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .3); gush(x, y, pal, big ? 36 : 16, big ? 400 : 270); snd.boom();
}
export function startMiaUlt() {
  animPose('rise'); animZoom(.08);
  UL.push({ t:0, dur:10, mt:.4, dr:1.2, ph:false, closing:false });
  MI.ult = 10;
  V.flash = Math.max(V.flash,.46);
  lensPulse(P.x,P.y,520,1,.8,true); addShock(P.x,P.y,10,900,1,.5);
  snd.boom(); snd.tone(55,220,1.1,.11,'sine');
}

const miaUnit = (v:number) => Math.max(0,Math.min(1,v));

// The orbiting stars spiral inward as the eclipse drops back to the caster.
function eclipse(u:any, play:boolean) {
  const f=ctx.fx, x=P.x, y=P.y, t=u.t;
  const rise=1-(1-miaUnit(t/.85))**3, pull=miaUnit((t-8.35)/1.5);
  const scale=rise*(1-pull**3), h=24+205*scale, r=9+(91+53*pull)*scale;
  const spin=t*.74+pull**3*5;
  if(play && !u.closing && pull>0) {
    u.closing=true;
    snd.tone(110,880,1.42,.09,'triangle'); snd.noise(1.35,.07,220,4100);
    animZoom(.055);
  }
  f.gnd(x,y,370*scale+12,pal.mid,.26*scale,0,0,0,0,.8);
  runeRing(x,y,252*scale+12,.48*scale,pal,spin,12,6);
  lens(x,y,420*scale+50,.27+.61*pull,true);
  f.gnd(x,y,r,[0,0,0],.99,3,spin,4,0,h);
  const rim:number[]=[];
  for(let j=0;j<=48;j++){
    const a=j*TAU/48;
    rim.push(x+r*Math.cos(a),h,y+r*Math.sin(a));
  }
  f.rib(rim,44,44,pal.mid,.52,0,0);
  f.rib(rim,14,14,pal.core,.86,8,0);
  f.rib(rim,3,3,pal.hot,1,0,0);
  for(let i=0;i<6;i++){
    const stream:number[]=[];
    for(let j=0;j<=20;j++){
      const q=j/20, a=spin+i*TAU/6-q*2.55;
      const rad=r+q*q*scale*(225+340*pull);
      stream.push(x+Math.cos(a)*rad,h*(1-q*q)+q*18+scale*39*Math.sin(a*2)*q,y+Math.sin(a)*rad);
    }
    f.rib(stream,21,1,pal.mid,.62*scale,0,0);
    f.rib(stream,7,1,pal.core,.85*scale,0,0);
    f.rib(stream,2,.3,pal.hot,.78*scale,0,0);
    for(let k=0;k<3;k++){
      const phase=(t*.52+pull*2+k/3+i*.17)%1, pos=19*(1-phase);
      const j=Math.floor(pos)*3, frac=pos%1, star:number[]=[];
      for(let v=j;v<j+6;v++) star.push(stream[v]+(stream[v+3]-stream[v])*frac);
      f.rib(star,6,.3,pal.hot,scale*Math.min(1,phase*10),0,0);
    }
  }
  if(pull>.8){
    const v=(pull-.8)*5;
    f.rib([x-420*v,h,y,x+420*v,h,y],5,5,pal.hot,v,0,0);
    f.orb(x,h,y,25,pal.hot,v,2,t,1);
  }
}

function supernova() {
  blast(P.x,P.y,780,md()*16,true,false,true);
  sigImpact(P.x,P.y,320,pal,true);
  animPose('burst'); animStop(.12); animZoom(.11);
  V.flash=Math.max(V.flash,.55); V.shake=Math.max(V.shake,1.45);
  lensPulse(P.x,P.y,960,1.2,.8,true);
  NV.push({ nova:true, t:0, dur:2, echo:false });
  snd.tone(94,24,1.4,.24,'sine'); snd.noise(.72,.14,5600,110);
  gush(P.x,P.y,pal,128,920);
}

// Two banks of curved flight feathers unfurl, beat down and shed their tips.
function novaWings(t:number) {
  const f=ctx.fx, x=P.x, y=P.y, open=1-(1-miaUnit(t/.52))**3;
  const fade=1-miaUnit((t-.68)/1.32), beat=Math.sin(miaUnit(t/1.35)*Math.PI);
  for(const side of [-1,1]) for(let i=0;i<16;i++){
    const row=i/15, reach=open*(760-425*row), pts:number[]=[];
    for(let j=0;j<=12;j++){
      const q=j/12, bend=Math.sin(q*Math.PI);
      const dx=reach*q+80*bend*open;
      const h=30+open*(bend*145+q*(375-320*row-148*beat));
      const z=open*(q*(495*row-255)+bend*80+q*q*95*beat);
      pts.push(x+side*dx,h,y+z);
    }
    f.rib(pts,47,3,[0,0,0],.95*fade,4,0);
    f.rib(pts,24,1,pal.core,.78*fade,0,0);
    f.rib(pts,3,1,pal.hot,fade,0,0);
    const drift=miaUnit((t-.4-row*.25)/1.35);
    if(drift>0){
      const dx=side*drift*380, dh=drift*(170-390*drift), dz=drift*(row-.5)*470;
      f.rib([pts[36]+dx,pts[37]+dh,pts[38]+dz,pts[36]+dx*.7,pts[37]+dh*.7,pts[38]+dz*.7],8,1,pal.hot,fade,0,0);
    }
  }
}

function novaAfterglow(n:any, play:boolean) {
  const f=ctx.fx, x=P.x, y=P.y, t=n.t, core=(1-miaUnit(t/.8))**2;
  if(core>0){
    f.orb(x,28,y,40+480*(1-core),pal.core,.82*core,2,t,7);
    f.pil(x,y,130,1320,pal.core,.86*core,t,3);
    f.pil(x,y,42,1440,pal.hot,.78*core,t,1);
  }
  if(play && !n.echo && t>=.42){
    n.echo=true; snd.boom(); gush(x,y,pal,88,720);
    addShock(x,y,20,1600,.9,.58); V.shake=Math.max(V.shake,.77);
  }
  for(let i=0;i<2;i++){
    const v=(t-i*.42)/1.24;
    if(v>0 && v<1) ringBurst(x,y,1040-i*155,v,pal);
  }
  novaWings(t);
}

export function tickMia(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (MI.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && MI.on) {
    MI.cd -= dt; MI.sp -= dt;
    if ((G.fire1 || pr(1) || G.auto) && MI.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 640)) { MI.cd = .55 * cdm(); infuse(1); techFx('mia', 1, AP); animPose('lance', ang); animKick(ang, 3); const m = cm1(); OR.push({ x: P.x + c * 30, y: P.y + s * 30, vx: c * 640, vy: s * 640, a: ang, life: .95, t: 0, d: md() * 1.5 * m, R: 26 * sz(m), hit: new Set<number>(), seed: Math.random() * 9, tr: [] as number[] }); snd.zap(); } }
    hold('mia', dt, pal, ang, md(), AP);
    if (G.rdown && G.c2 > .25 && !G.auto) { const k = Math.min(1, G.c2 / 1.1), q = aimPt(520), R = 40 + 120 * k, pts: number[] = [];   // charging the Galactic Triad: three tiny dark suns gather and spin around the cursor
      for (let a = 0; a < 3; a++) { const an = T * (3 + 4 * k) + a / 3 * TAU, rr = 150 * (1 - .5 * k) + 20; fx.gnd(q.x + Math.cos(an) * rr, q.y + Math.sin(an) * rr * .8, 10 + 14 * k, [0, 0, 0], .95, 3, 0, a, 0, 22); fx.gnd(q.x + Math.cos(an) * rr, q.y + Math.sin(an) * rr * .8, 20 + 18 * k, pal.core, .6, 1, .3, 0, 0, 1.3); pts.push(q.x + Math.cos(an) * rr, 24, q.y + Math.sin(an) * rr * .8); }
      constellation(pts, pal, .5 + .5 * k, T, true); fx.gnd(q.x, q.y, R * 1.6, pal.mid, .25 + .2 * k, 0, 0, 0, 0, .7); lens(q.x, q.y, R * 2.2, .35 * k); }
    if ((G.spReq || pr(2)) && MI.sp <= 0) { const big = G.spReq && G.cm2 > 1.15; MI.sp = (big ? 1.4 : .6) * cdm(); infuse(2); animPose(big ? 'rise' : 'burst'); animZoom(big ? .07 : .04); const m = cm2(), q = aimPt(520); (big ? TR : BH).push({ x: q.x, y: q.y, t: 0, dur: 2.6 + .5 * m, R: 165 * sz(m), tk: 0, m, seed: Math.random() * 9 }); lensPulse(q.x, q.y, 260, .6, .8); snd.boom(); }
    { const m = Math.max(MI.cd, MI.sp); MI.cd = MI.sp = m; }
    for (let i = 3; i < 10; i++) MI.k[i] -= dt; if (MI.shT > 0) { MI.shT -= dt; if (MI.shT <= 0 && MI.abs > 0) wardBurst(); }
    if (pr(3) && rdy(3)) { use(3); animPose('lance', ang); animKick(ang, 9); CL.push({ x: P.x, y: P.y, a: ang, t: 0, L: 640, done: false }); snd.zap(); }
    if (pr(4) && rdy(4)) { use(4); animPose('pulse'); const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 620 ** 2).sort((a, b) => ((a.x - P.x) ** 2 + (a.y - P.y) ** 2) - ((b.x - P.x) ** 2 + (b.y - P.y) ** 2)).slice(0, 3);
      for (let k = 0; k < 3; k++) { const an = ang + (k - 1) * 1.2, e = tg.length ? tg[k % tg.length] : null; CLN.push({ x0: P.x + Math.cos(an) * 70, y0: P.y + Math.sin(an) * 70, e, fx_: P.x + c * 360 + Math.cos(an) * 60, fy_: P.y + s * 360 + Math.sin(an) * 60, t: 0, done: false }); } snd.whoosh(); }
    if ((pr(5) || G.dashReq) && rdy(5)) step();
    if (pr(6) && rdy(6)) { use(6); animPose('brace'); animZoom(.04); MI.sh = 55 + 8 * P.lv; MI.shT = 6; MI.abs = 0; snd.boom(); }
    if (pr(7) && rdy(7)) { use(7); animPose('rend', ang); animKick(ang, 10); animZoom(.04); DR.push({ x0: P.x, y0: P.y, a: ang, t: 0, dur: .95, L: 760, hit: new Set<number>(), seed: Math.random() * 9, end: false }); snd.whoosh(); }
    if (pr(8) && rdy(8)) { use(8); animPose('rise'); animZoom(.05); const q = aimPt(480); PH.push({ sx: P.x, sy: P.y, tx: q.x, ty: q.y, t: 0, done: false, hd: Math.atan2(q.y - P.y, q.x - P.x) }); snd.boom(); }
    if (pr(9) && rdy(9)) { use(9); animPose('stomp'); animZoom(.06); const q = aimPt(460); DV.push({ x: q.x, y: q.y, t: 0, dur: 2.9, R: 170, ch: 0, seed: Math.random() * 9 }); lensPulse(q.x, q.y, 300, .8, .8); snd.boom(); }
  }
  // ---- Void Orb: a black sphere in a slanted gold-red ring; drags small enemies in, trails stardust, implodes into a blast ----
  for (let i = OR.length - 1; i >= 0; i--) { const o = OR[i]; const dx = Math.cos(o.a), dy = Math.sin(o.a);
    if (play) { o.x += o.vx * dt; o.y += o.vy * dt; o.t += dt; o.life -= dt; o.vx *= 1 - .35 * dt; o.vy *= 1 - .35 * dt; o.tr.push(o.x, o.y); if (o.tr.length > 24) o.tr.splice(0, 2);
      for (const e of E) { if (e.dead) continue; const ex = o.x - e.x, ey = o.y - e.y, d2 = ex * ex + ey * ey; if (d2 < (170 + o.R) ** 2 && e.type < 4) { const d = Math.sqrt(d2) || 1; e.x += ex / d * 230 * dt; e.y += ey / d * 230 * dt; }
        if (!o.hit.has(e.id) && d2 < (o.R + e.r + 8) ** 2) { o.hit.add(e.id); hit(e, o.d, o.x - o.vx * dt, o.y - o.vy * dt, 60); pop(e.x, e.y, 30, pal, .22); snd.hit(); } } }
    const g = Math.min(1, o.t / .12), R = o.R * g, k = Math.min(1, o.life * 4);
    if (o.tr.length >= 6) { const tp: number[] = []; for (let j = 0; j < o.tr.length; j += 2) tp.push(o.tr[j], 22, o.tr[j + 1]); fx.rib(tp, 2, R * 1.2, pal.mid, .5 * k, 0, 0); fx.rib(tp, 1, R * .7, [0, 0, 0], .85 * k, 4, 0); }
    fx.gnd(o.x, o.y, R * 2.1, pal.mid, .3 * k, 0, 0, 0, 0, .8); fx.gnd(o.x, o.y, R, [0, 0, 0], .98 * k, 3, 0, o.seed, 0, 24);
    for (let h = 0; h < 2; h++) { const ring: number[] = []; for (let j = 0; j <= 20; j++) { const an = (h * 20 + j) / 40 * TAU + T * 5; ring.push(o.x + Math.cos(an) * R * 1.6, 24 + Math.sin(an) * R * .3, o.y + Math.sin(an) * R * 1.6 * .6); } fx.rib(ring, 7, 7, pal.hot, (h ? .35 : 1) * k, 0, .6); fx.rib(ring, 15, 15, pal.core, (h ? .15 : .5) * k, 0, .6); }
    for (let q = 0; q < 3; q++) { const an = T * 3 + q * 2.094; fx.p(o.x + Math.cos(an) * R * 2.1, 26, o.y + Math.sin(an) * R * 2.1 * .65, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, k); }
    lens(o.x, o.y, R * 3.2, .4 * k); if (Math.random() < .9) fx.p(o.x - dx * 14 + rnd(-14, 14), 22, o.y - dy * 14 + rnd(-14, 14), -o.vx * .1 + rnd(-40, 40), rnd(10, 60), -o.vy * .1 + rnd(-40, 40), .5, 6, pal.hot, 0, 1.5, 0, k);
    if (o.life <= 0) { blast(o.x, o.y, 105, md() * 1.1); OR.splice(i, 1); } }
  // ---- Black Hole Manifestation: stars converge into a constellation, the hole opens, enemies are dragged in on gold threads, then it collapses ----
  for (let i = BH.length - 1; i >= 0; i--) { const b = BH[i]; if (play) b.t += dt; const g = Math.min(1, b.t / .55), al = Math.min(1, b.t * 4, (b.dur - b.t) * 3 + .3);
    if (b.t < .7) { const pts: number[] = []; for (let q = 0; q < 7; q++) { const an = q / 7 * TAU + T * .8, rr = b.R * (2.4 - 1.3 * Math.min(1, b.t / .5)); pts.push(b.x + Math.cos(an) * rr, 20, b.y + Math.sin(an) * rr * .8); } constellation(pts, pal, 1 - b.t / .9, T, true); }
    accretion(b.x, b.y, b.R * g, pal, al, T);
    if (play) { b.tk -= dt; const tick = b.tk <= 0; if (tick) b.tk = .3; let n = 0;
      for (const e of E) { if (e.dead) continue; const dx = b.x - e.x, dy = b.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (b.R * 1.9 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1;
        const pull = (e.type >= 4 ? 70 : 300) * (1 - .35 * d / (b.R * 1.9)); e.x += dx / d * pull * dt; e.y += dy / d * pull * dt; if (tick && d < b.R + e.r) hit(e, md() * .55, b.x, b.y, 0);
        if (n++ < 9 && g > .6) { const th = [b.x, 18, b.y, (b.x + e.x) / 2 + Math.sin(T * 4 + n) * 10, 24, (b.y + e.y) / 2 + Math.cos(T * 4 + n) * 10, e.x, 18, e.y]; fx.rib(th, 6, 6, pal.mid, .3 * al, 0, 0); fx.rib(th, 1.8, 1.8, pal.hot, .75 * al, 0, 0); fx.p(e.x, 20, e.y, 0, 0, 0, .1, 22, pal.hot, 4, 0, 0, al); } }
      if (b.t >= b.dur) { blast(b.x, b.y, b.R * 1.3, md() * 5 * b.m, true); lensPulse(b.x, b.y, b.R * 2.4, 1, .6, true); for (let q = 0; q < 20; q++) { const an = Math.random() * TAU, sp = 200 + Math.random() * 360; fx.p(b.x, 14, b.y, Math.cos(an) * sp, 20 + Math.random() * 80, Math.sin(an) * sp, .6, 8, pal.hot, 2, 1.8, 0, 1); } BH.splice(i, 1); } } }
  // ---- Galactic Triad (charged RMB): three black holes orbit a common point, spiral inward and merge into one huge collapse ----
  for (let i = TR.length - 1; i >= 0; i--) { const b = TR[i]; if (play) b.t += dt; const u = Math.min(1, b.t / b.dur), g = Math.min(1, b.t / .5), al = Math.min(1, b.t * 4, (b.dur - b.t) * 3 + .3), rr = b.R * 1.15 * (1 - .92 * u * u), ra = T * 2 + u * u * 14, pts: number[] = [];
    for (let h = 0; h < 3; h++) { const an = ra + h / 3 * TAU, hx = b.x + Math.cos(an) * rr, hy = b.y + Math.sin(an) * rr * .85; accretion(hx, hy, b.R * (.55 + .25 * u) * g, pal, al, T + h); pts.push(hx, 24, hy);
      const tl: number[] = []; for (let j = 8; j >= 0; j--) { const a2 = an - j * .12, r2 = b.R * 1.15 * (1 - .92 * Math.max(0, u - j * .01) ** 2); tl.push(b.x + Math.cos(a2) * r2, 22, b.y + Math.sin(a2) * r2 * .85); } fx.rib(tl, 1, 30, pal.mid, .45 * al, 0, 0); fx.rib(tl, 1, 12, [0, 0, 0], .9 * al, 4, 0); }
    constellation(pts, pal, al, T, true); fx.gnd(b.x, b.y, b.R * 1.6, pal.mid, .2 * al, 0, 0, 0, 0, .7); lens(b.x, b.y, b.R * 2.6, (.3 + .5 * u) * al);
    if (play) { b.tk -= dt; const tick = b.tk <= 0; if (tick) b.tk = .3; for (const e of E) { if (e.dead) continue; const dx = b.x - e.x, dy = b.y - e.y, d2 = dx * dx + dy * dy; if (d2 > (b.R * 2.4 + e.r) ** 2) continue; const d = Math.sqrt(d2) || 1; const pull = (e.type >= 4 ? 90 : 380) * (.4 + .9 * u); e.x += dx / d * pull * dt; e.y += dy / d * pull * dt; if (tick && d < b.R * 1.2 + e.r) hit(e, md() * .7, b.x, b.y, 0); }
      if (b.t >= b.dur) { blast(b.x, b.y, b.R * 1.7, md() * 8 * b.m, true); lensPulse(b.x, b.y, b.R * 3.4, 1, .8, true); addShock(b.x, b.y, 10, b.R * 5, 1, .6); V.flash = Math.max(V.flash, .4); for (let q = 0; q < 34; q++) { const an = Math.random() * TAU, sp = 220 + Math.random() * 460; fx.p(b.x, 14, b.y, Math.cos(an) * sp, 20 + Math.random() * 120, Math.sin(an) * sp, .8, 9, pal.hot, 2, 1.6, 0, 1); } TR.splice(i, 1); } } }
  // ---- fading constellations (Dimensional Step trail) ----
  for (let i = FD.length - 1; i >= 0; i--) { const f = FD[i]; if (play) f.t += dt; const al = 1 - f.t / f.dur; if (al <= 0) { FD.splice(i, 1); continue; } constellation(f.pts, pal, al, T, false); }
  // ---- Constellation Lance: seven stars light up one by one, threads join them, then a beam strikes through the whole line ----
  for (let i = CL.length - 1; i >= 0; i--) { const l = CL[i]; if (play) l.t += dt; const cs = Math.cos(l.a), sn = Math.sin(l.a), show = Math.min(7, Math.floor(l.t / .045) + 1), pts: number[] = [];
    for (let k = 0; k < show; k++) { const u = (k + 1) / 7 * l.L, w = Math.sin(k * 2.1) * 26; pts.push(l.x + cs * u - sn * w, 26 + Math.sin(k * 1.3) * 10, l.y + sn * u + cs * w); }
    if (l.t < 1.05) constellation(pts, pal, l.t < .9 ? 1 : (1.05 - l.t) / .15, T, false);
    if (play && !l.done && l.t >= .42) { l.done = true; for (const e of E) { if (!e.dead && segDist(e.x, e.y, l.x + cs * l.L / 2, l.y + sn * l.L / 2, l.a, l.L / 2) < e.r + 34) hit(e, md() * 3.6, l.x, l.y, 150); }
      for (let k = 0; k < pts.length; k += 3) { gush(pts[k], pts[k + 2], pal, 6, 220); } addShock(l.x + cs * l.L * .5, l.y + sn * l.L * .5, 10, 520, .8, .4); V.shake = Math.max(V.shake, .4); snd.boom(); }
    if (l.t >= .42 && l.t < .9) { const k = 1 - (l.t - .42) / .48, bm = [l.x, 24, l.y, l.x + cs * l.L, 24, l.y + sn * l.L]; fx.rib(bm, 70 * k, 70 * k, pal.mid, .45 * k, 0, 0); fx.rib(bm, 22 * k, 22 * k, pal.core, .9 * k, 6, 0); fx.rib(bm, 6 * k, 6 * k, pal.hot, k, 0, 0); for (let q = 0; q < 3; q++) { const u = Math.random() * l.L; fx.p(l.x + cs * u, 24, l.y + sn * u, rnd(-90, 90), rnd(20, 120), rnd(-90, 90), .5, 8, pal.hot, 2, 1.6, 0, k); } }
    if (l.t >= 1.05) CL.splice(i, 1); }
  // ---- Void Illusions: three shadow copies with gold eyes dash at enemies and detonate ----
  for (let i = CLN.length - 1; i >= 0; i--) { const n = CLN[i]; if (play) n.t += dt; const u = Math.min(1, n.t / .6), ez = 1 - Math.pow(1 - u, 3), tx = n.e && !n.e.dead ? n.e.x : n.fx_, ty = n.e && !n.e.dead ? n.e.y : n.fy_;
    for (let gh = 0; gh < 4; gh++) { const uu = Math.max(0, ez - gh * .07), gx = n.x0 + (tx - n.x0) * uu, gy = n.y0 + (ty - n.y0) * uu, al = 1 - gh * .25;
      fx.gnd(gx, gy, 24, [0, 0, 0], .8 * al, 3, 0, gh, 0, 2); fx.rib([gx, 2, gy, gx, 66, gy], 28, 8, [0, 0, 0], .95 * al, 4, .6); fx.rib([gx, 2, gy, gx, 66, gy], 36, 12, pal.mid, .3 * al, 0, .6);
      if (gh === 0) { fx.p(gx - 6, 52, gy, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, 1); fx.p(gx + 6, 52, gy, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, 1); fx.p(gx, 40, gy, rnd(-20, 20), rnd(20, 60), rnd(-20, 20), .4, 6, pal.hot, 2, 1.6, 0, 1); } }
    if (play && !n.done && n.t >= .6) { n.done = true; blast(tx, ty, 105, md() * 2.4); CLN.splice(i, 1); } }
  // ---- Void Dragon: ribbon body with gold spines sweeps along a wave, jaws blazing dark fire ----
  for (let i = DR.length - 1; i >= 0; i--) { const d = DR[i]; if (play) d.t += dt; const cs = Math.cos(d.a), sn = Math.sin(d.a), px = -sn, py = cs, uh = Math.min(1, d.t / d.dur), al = 1 - Math.max(0, (d.t - d.dur) / .45);
    const at = (u: number) => { const w = Math.sin(u * 9 + d.seed) * 88 * Math.sin(Math.min(1, u * 3) * 1.57); return [d.x0 + cs * d.L * u + px * w, 46 + Math.sin(u * 7) * 26, d.y0 + sn * d.L * u + py * w]; };
    const pts: number[] = [], sp: number[][] = []; for (let j = 0; j < 30; j++) { const u = uh - j * .026; if (u < 0) break; const q = at(u); pts.push(q[0], q[1], q[2]); sp.push(q); }
    if (pts.length >= 6) { fx.rib(pts, 74, 8, pal.mid, .42 * al, 0, 0); fx.rib(pts, 52, 6, [0, 0, 0], .97 * al, 4, 0); fx.rib(pts, 9, 1.4, pal.core, .85 * al, 0, 0); fx.rib(pts, 3, .8, pal.hot, .9 * al, 0, 0);
      for (let j = 1; j < sp.length; j += 2) { const q = sp[j], sc = (1 - j / sp.length) * 38 + 8; fx.rib([q[0], q[1] + 8, q[2], q[0], q[1] + 8 + sc, q[2]], 7, 1, pal.hot, .7 * al, 0, 0); } }
    if (sp.length) { const h = sp[0], hx = h[0], hz = h[2], hv = sp[1] || h, ha = Math.atan2(hz - hv[2], hx - hv[0]), hc = Math.cos(ha), hs = Math.sin(ha);
      fx.rib([hx - hc * 26 - hs * 16, h[1] + 20, hz - hs * 26 + hc * 16, hx - hc * 70 - hs * 40, h[1] + 62, hz - hs * 70 + hc * 40], 12, 1, pal.hot, .9 * al, 0, 0); fx.rib([hx - hc * 26 + hs * 16, h[1] + 20, hz - hs * 26 - hc * 16, hx - hc * 70 + hs * 40, h[1] + 62, hz - hs * 70 - hc * 40], 12, 1, pal.hot, .9 * al, 0, 0);
      fx.p(hx + hc * 30 - hs * 9, h[1] + 12, hz + hs * 30 + hc * 9, 0, 0, 0, .1, 16, [3, 2.4, 1.2], 4, 0, 0, al); fx.p(hx + hc * 30 + hs * 9, h[1] + 12, hz + hs * 30 - hc * 9, 0, 0, 0, .1, 16, [3, 2.4, 1.2], 4, 0, 0, al);
      fx.p(hx + hc * 40, h[1] + 4, hz + hs * 40, 0, 0, 0, .1, 90, pal.core, 0, 0, 0, .6 * al); fx.p(hx + hc * 40, h[1] + 4, hz + hs * 40, 0, 0, 0, .1, 36, pal.hot, 0, 0, 0, al);
      for (let q = 0; q < 4; q++) fx.p(hx + hc * 44, h[1] + 4, hz + hs * 44, hc * 620 + rnd(-110, 110), rnd(-50, 80), hs * 620 + rnd(-110, 110), .38, 20, q % 2 ? pal.core : pal.hot, 0, 1.5, 0, .85 * al);
      if (play && d.t < d.dur + .1) { for (const e of E) { if (e.dead || d.hit.has(e.id)) continue; let near = (e.x - hx) ** 2 + (e.y - hz) ** 2 < (80 + e.r) ** 2; for (let j = 2; !near && j < sp.length; j += 3) near = (e.x - sp[j][0]) ** 2 + (e.y - sp[j][2]) ** 2 < (58 + e.r) ** 2;
          if (near) { d.hit.add(e.id); hit(e, md() * 3.4, hx - hc * 40, hz - hs * 40, 220); gush(e.x, e.y, pal, 5, 200); } } }
      if (play && !d.end && uh >= 1) { d.end = true; blast(hx, hz, 150, md() * 2.5); } }
    if (d.t >= d.dur + .45) DR.splice(i, 1); }
  // ---- Shadow Phoenix: rises, folds its wings into a dive, detonates, then soars off scattering embers ----
  for (let i = PH.length - 1; i >= 0; i--) { const p = PH[i]; if (play) p.t += dt; let x: number, y: number, h: number, env: number;
    if (p.t < .6) { const k = p.t / .6; x = p.sx; y = p.sy; h = 30 + 200 * k; env = k; }
    else if (p.t < .92) { const k = (p.t - .6) / .32, e2 = k * k; x = p.sx + (p.tx - p.sx) * e2; y = p.sy + (p.ty - p.sy) * e2; h = 230 - 205 * e2; env = 1; fx.rib([x, h + 40, y, p.sx + (p.tx - p.sx) * Math.max(0, e2 - .25), 230 - 205 * Math.max(0, e2 - .25) + 40, p.sy + (p.ty - p.sy) * Math.max(0, e2 - .25)], 40, 4, pal.core, .6, 0, 0); }
    else { const k = Math.min(1, (p.t - .92) / .7); x = p.tx; y = p.ty; h = 25 + 190 * k; env = 1 - k;
      if (play && !p.done) { p.done = true; BURN.push({ x: p.tx, y: p.ty, t: 0, k: .3 }); blast(p.tx, p.ty, 195, md() * 6, true); spawnGd('doomsday-meteor', p.tx, p.ty, { r: 230, color: '#ffc65a', speed: 1.1, max: 2 }); animStop(.1); heal(.08); lensPulse(p.tx, p.ty, 340, 1, .6, true); for (let q = 0; q < 26; q++) { const an = Math.random() * TAU, sp = 160 + Math.random() * 320; fx.p(p.tx, 16, p.ty, Math.cos(an) * sp, 60 + Math.random() * 160, Math.sin(an) * sp, 1.1, 9, pal.hot, 2, 1.2, -160, 1); } } }
    if (env > .02) phoenix(x, y, h, p.hd, env, T);
    if (p.t >= 1.62) PH.splice(i, 1); }
  // ---- Phoenix crater: the ground keeps burning after the impact, enemies standing in it keep taking damage ----
  for (let i = BURN.length - 1; i >= 0; i--) { const b = BURN[i]; if (play) { b.t += dt; b.k -= dt; } const al = Math.max(0, 1 - b.t / 3.2), fl = .6 + .4 * Math.sin(T * 14 + i);
    fx.gnd(b.x, b.y, 190, pal.hot, .22 * al * fl, 0, 0, 0, 0, .5); fx.gnd(b.x, b.y, 192, pal.core, .5 * al, 1, .1, 0, 0, .6);
    for (let q = 0; q < 2; q++) { const an = Math.random() * TAU, rr = Math.random() * 180; fx.p(b.x + Math.cos(an) * rr, 6, b.y + Math.sin(an) * rr, 0, 60 + Math.random() * 80, 0, .6, 12, pal.hot, 0, 1, -40, .5 * al); }
    if (play && b.k <= 0) { b.k = .4; for (const e of E) { if (e.dead || (e.x - b.x) ** 2 + (e.y - b.y) ** 2 > (190 + e.r) ** 2) continue; hit(e, md() * 1.4, b.x, b.y, 30); } }
    if (b.t >= 3.2) BURN.splice(i, 1); }
  // ---- Star Devourer: a maw of fangs and starlight opens, pulls enemies in, chomps three times and swallows the rest ----
  for (let i = DV.length - 1; i >= 0; i--) { const v = DV[i]; if (play) v.t += dt; const g = Math.min(1, v.t / .5), al = Math.min(1, v.t * 4, (v.dur - v.t) * 4 + .2), R = v.R * g;
    const cyc = [1.0, 1.65, 2.3], since = (t0: number) => v.t - t0, snap = cyc.reduce((m, t0) => { const d0 = since(t0); return d0 >= 0 && d0 < .25 ? Math.max(m, 1 - Math.abs(d0 - .08) / .17) : m; }, 0), open = Math.max(0, .7 - snap * .75);
    fx.gnd(v.x, v.y, R * 1.7, pal.mid, .3 * al, 0, 0, 0, 0, .7); fx.gnd(v.x, v.y, R * 1.05, [0, 0, 0], .98 * al, 3, 0, v.seed, 0, 1.2); fx.gnd(v.x, v.y, R * 1.08, pal.core, .8 * al, 1, .2, 0, 0, 1.3); lens(v.x, v.y, R * 1.8, .5 * al);
    for (let k = 0; k < 18; k++) { const an = k / 18 * TAU + v.seed, c1 = Math.cos(an), s1 = Math.sin(an), tip = R * (.18 + .7 * open), fang = [v.x + c1 * R * 1.05, 10, v.y + s1 * R * 1.05, v.x + c1 * tip, 14, v.y + s1 * tip];
      fx.rib(fang, 30, 3, [0, 0, 0], .97 * al, 4, 0); fx.rib(fang, 14, 1.5, [2.4, 1.9, 1.2], .85 * al, 0, 0); }
    for (let q = 0; q < 3; q++) { const an = Math.random() * TAU, rr = Math.random() * R * .9; fx.p(v.x + Math.cos(an) * rr, 14, v.y + Math.sin(an) * rr, -Math.sin(an) * 140, 30, Math.cos(an) * 140, .5, 12, pal.hot, 4, 1.2, 0, al); }
    if (play) { for (const e of E) { if (e.dead) continue; const dx = v.x - e.x, dy = v.y - e.y, d2 = dx * dx + dy * dy; if (d2 < (R * 2.3 + e.r) ** 2 && e.type < 4) { const d = Math.sqrt(d2) || 1; e.x += dx / d * 340 * dt; e.y += dy / d * 340 * dt; } }
      if (v.ch < 3 && v.t >= cyc[v.ch]) { v.ch++; const big = v.ch === 3; for (const e of E) { if (!e.dead && (e.x - v.x) ** 2 + (e.y - v.y) ** 2 < (v.R * 1.1 + e.r) ** 2) hit(e, md() * (big ? 6 : 3.2), v.x, v.y, 120); }
        addShock(v.x, v.y, 10, 520, big ? 1 : .6, .4); V.shake = Math.max(V.shake, big ? .7 : .4); gush(v.x, v.y, pal, big ? 40 : 18, big ? 420 : 280); snd.boom(); if (big) { heal(.04); lensPulse(v.x, v.y, 380, 1, .6, true); } }
      if (v.t >= v.dur) DV.splice(i, 1); } }
  // ---- Energy Absorption ward: six orbs on a hexagram ----
  if (MI.shT > 0 && MI.sh > 0) { const al = Math.min(1, MI.shT * 2), f = MI.sh / (55 + 8 * P.lv), hx: number[] = [];
    for (let k = 0; k < 6; k++) { const an = T * 2 + k / 6 * TAU, px = P.x + Math.cos(an) * 62, pz = P.y + Math.sin(an) * 62; fx.gnd(px, pz, 14, [0, 0, 0], .98, 3, 0, k, 0, 24); fx.gnd(px, pz, 24, pal.core, .7 * al, 1, .3, 0, 0, 1.3); hx.push(px, 24, pz); }
    constellation([hx[0], hx[1], hx[2], hx[6], hx[7], hx[8], hx[12], hx[13], hx[14], hx[3], hx[4], hx[5], hx[9], hx[10], hx[11], hx[15], hx[16], hx[17]], pal, al * (.4 + .6 * f), T, true);
    fx.gnd(P.x, P.y, 84, pal.mid, .3 * al * f, 0, 0, 0, 0, .8); }
  // ---- Beyond All (ultimate): eclipse above, a corona, falling dark meteors ----
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) u.t += dt; MI.ult = Math.max(0, u.dur - u.t);
    eclipse(u,play);
    if (play) { u.dr -= dt; if (u.dr <= 0 && u.t < u.dur - 1.2) { u.dr = 1.5; const tg = nearest(P.x, P.y, 700), a0 = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : Math.random() * TAU; DR.push({ x0: P.x, y0: P.y, a: a0, t: 0, dur: .95, L: 820, hit: new Set<number>(), seed: Math.random() * 9, end: false }); }
      if (!u.ph && u.t > 5) { u.ph = true; const tg = nearest(P.x, P.y, 700) || { x: P.x + 200, y: P.y }; PH.push({ sx: P.x, sy: P.y, tx: tg.x, ty: tg.y, t: 0, done: false, hd: Math.atan2(tg.y - P.y, tg.x - P.x) }); }
      u.mt -= dt; if (u.mt <= 0 && u.t < u.dur - .6) { u.mt = .11; const tg = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 650 * 650); const e = tg.length ? tg[(Math.random() * tg.length) | 0] : null; MT.push({ x: e ? e.x : P.x + rnd(-300, 300), y: e ? e.y : P.y + rnd(-300, 300), t: 0, done: false }); }
      P.hp = Math.min(P.mhp, P.hp + P.mhp * .04 * dt); u.bh = (u.bh ?? 1) - dt; if (u.bh <= 0 && u.t < u.dur - 2) { u.bh = 2.4; const bt = nearest(P.x, P.y, 650); if (bt) { BH.push({ x: bt.x, y: bt.y, t: 0, dur: 2.2, R: 200, tk: 0, m: 1.6, seed: Math.random() * 9 }); lensPulse(bt.x, bt.y, 300, .6, .6); } }
      if (u.t >= u.dur) { supernova(); UL.splice(i, 1); MI.ult = 0; MT.length = 0; } } }
  for (let i = MT.length - 1; i >= 0; i--) { const m = MT[i]; if (play) m.t += dt; const k = Math.min(1, m.t / .45);
    if (m.t < .45) { fx.gnd(m.x, m.y, 70 - 20 * k, pal.core, .9, 1, m.t, 0, 0, 1.3); fx.rib([m.x - 180 * (1 - k), 18 + 520 * (1 - k), m.y - 120 * (1 - k), m.x, 18, m.y], 5, 16, pal.core, .85, 0, 0); fx.rib([m.x - 180 * (1 - k), 18 + 520 * (1 - k), m.y - 120 * (1 - k), m.x, 18, m.y], 3, 6, pal.hot, 1, 0, 0); }
    else if (play && !m.done) { m.done = true; blast(m.x, m.y, 140, md() * 4.6, false, false); MT.splice(i, 1); } }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur);
    if(n.nova){
      novaAfterglow(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    if(n.follow){ n.x=P.x; n.y=P.y; }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
  void shellFx;
}

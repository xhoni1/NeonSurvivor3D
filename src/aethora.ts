import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Aethora — soul manipulation: green spectral flame + black, with gold clock accents. Ghost hands rip souls out, chains of ectoplasm bind and turn enemies
// into ghost thralls, a clock face at the cursor shreds souls with its sweeping hands. Every numbered ability is cast with its key (1-9). LMB = 1, RMB = 2.
import { E, P, G, V, ctx, rnd, TAU, hurt, nearest, killHooks, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigHands, drawHand } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { PAL, ringBurst, gush, sigil, pop, lens, lensPulse, runeRing, specter, clockFace, soulWisp, tickWisps, clearWisps } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.aethora;
export const AETH = { id: 'aethora', n: 'Aethora, Soul Manipulation', c: 0x20e070,
  d: 'Soul manipulation. TAP: a ghostly hand rips a soul out of an enemy and feeds it to you. HOLD: a clock opens at your cursor and its sweeping hands tear souls out of everything inside. RMB: Spirit Bind. Every level unlocks the next technique.' };
export const ASTAGES = [ // index = slot-1
  { n: 'Soul Grasp', s: 'Grasp', d: '[1] LMB. A ghostly hand reaches out, rips the soul from the nearest enemy and pulls it into your palm, healing you. Hold LMB: a clock opens at your cursor and its sweeping hands tear souls out of every enemy inside.' },
  { n: 'Spirit Bind', s: 'Bind', d: '[2] RMB. Chains of ectoplasm lash up to five enemies and hold them. When the chains break, the souls rise as ghost thralls that fight for you. HOLD RMB and release: Soul Harvest, a ring of giant ghost hands rises around your cursor and grabs up to 14 enemies at once.' },
  { n: 'Life Drain', s: 'Drain', d: '[3] A green beam locks onto the nearest enemies for 2.2s, withers them and pours their life back into you along streaming soul-wisps.' },
  { n: 'Soul Shield', s: 'Shield', d: '[4] / E. Five captured souls circle you as ghostly guards for 7s and absorb damage; when the guards fall they burst outward. Unlocked from the start.' },
  { n: 'Soul Walk', s: 'Walk', d: '[5] / SHIFT. You become a ghost and phase to your cursor through enemies, tearing souls on the way. Your empty body is left standing and explodes. Unlocked from the start.' },
  { n: 'Restless Legion', s: 'Legion', d: '[6] Three ranks of ghost soldiers charge along your aim, cutting through everything.' },
  { n: 'Hourglass Stasis', s: 'Stasis', d: '[7] A gold hourglass-clock opens on the ground and freezes every enemy inside in time. When it ends, the lost time hits them all at once.' },
  { n: 'Wailing Banshee', s: 'Banshee', d: '[8] Three screaming rings of ghostly faces sweep outward, stunning and shredding everything they cross.' },
  { n: 'Reaping', s: 'Reaping', d: '[9] The souls of your recent kills rise as homing spirits (more kills, more spirits) and hunt down your enemies, healing you.' },
];
const KCD = [0, .5, .6, 5, 8, 3, 10, 12, 9, 14];
const FREE = [4, 5];   // block (E) and dash (Shift) are unlocked from the start
export const AE: any = { on: false, st: 0, mast: 0, cd: 0, sp: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: [0, .5, .6, 5, 8, 3, 10, 12, 9, 14], ult: 0, sh: 0, shT: 0, abs: 0, rk: 0 };
const GR: any[] = [], BD: any[] = [], TH: any[] = [], NV: any[] = [], UL: any[] = [], LD: any[] = [], HU: any[] = [], LG: any[] = [], HG: any[] = [], BN: any[] = [], RP: any[] = [];

function soft() { AE.cd = AE.sp = AE.ult = AE.sh = AE.shT = AE.abs = 0; AE.rk = G.kills || 0; for (let i = 0; i < 10; i++) AE.k[i] = 0; GR.length = BD.length = TH.length = NV.length = UL.length = LD.length = HU.length = LG.length = HG.length = BN.length = RP.length = 0; clearWisps(); }
export function resetAeth() { AE.on = false; AE.st = 0; AE.mast = 0; soft(); }
export function keepAeth() { if (AE.on) soft(); }
export function takeAeth() { preloadGd(['soul-siphon']); AE.on = true; AE.st = 2; soft(); G.blockSlot = 4; }
export function evolveAeth() { if (AE.st < ASTAGES.length) { AE.st++; while (FREE.includes(AE.st + 1)) AE.st++; } else AE.mast++; }

const cdm = () => cdMul() * Math.pow(.96, AE.mast);
const md = () => (22 + 3.7 * P.lv) * (1 + .15 * AE.mast);
export const aethSlots = () => ASTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? AE.cd : i === 1 ? AE.sp : AE.k[i + 1]), max: i === 0 ? .5 : i === 1 ? .6 : AE.mx[i + 1] || 1, on: AE.st >= i + 1 || FREE.includes(i + 1) }));
const rdy = (n: number) => (AE.st >= n || FREE.includes(n)) && AE.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('aethora', n, AP); AE.mx[n] = KCD[n] * cdm(); AE.k[n] = AE.mx[n]; };
function aimPt(max: number) { let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > max) { tx = P.x + dx / l * max; ty = P.y + dy / l * max; } return { x: tx, y: ty }; }
function segDist(px: number, py: number, x: number, y: number, a: number, h: number) { const c = Math.cos(a), s = Math.sin(a), ex = px - x, ey = py - y, al = Math.max(-h, Math.min(h, ex * c + ey * s)); return Math.hypot(ex - c * al, ey - s * al); }
/** Soul Shield: guards soak damage, then burst */
export function aAbsorb(dmg: number) {
  if (!AE.on || AE.shT <= 0 || AE.sh <= 0 || dmg <= 0) return dmg;
  const a = Math.min(AE.sh, dmg); AE.sh -= a; AE.abs += a; pop(P.x, P.y, 60, pal, .22); heal(.002);
  if (AE.sh <= 0) { AE.shT = 0; shieldBurst(); }
  return dmg - a;
}
function shieldBurst() { const d = md() * 2 + AE.abs * 1.5; AE.abs = 0; AE.sh = 0; for (const e of E) { if (!e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 220 ** 2) soulWisp(e.x, e.y, .003); } blast(P.x, P.y, 210, d, true); lensPulse(P.x, P.y, 320, .9, .6, true); }
/** Soul Walk: leave a standing husk, phase through the enemies to the cursor, the husk explodes */
function walk() {
  use(5); animPose('dash', Math.atan2(aimPt(440).y - P.y, aimPt(440).x - P.x)); animZoom(.05); const q = aimPt(440), x0 = P.x, y0 = P.y, a = Math.atan2(q.y - y0, q.x - x0), L = Math.hypot(q.x - x0, q.y - y0);
  HU.push({ x: x0, y: y0, a, t: 0, dur: 1.1, done: false });
  for (const e of E) { if (!e.dead && segDist(e.x, e.y, x0 + Math.cos(a) * L / 2, y0 + Math.sin(a) * L / 2, a, L / 2) < e.r + 60) { hit(e, md() * 2.2, x0, y0, 120); rip(e, .004, 2); } }
  const pts: number[] = []; for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(x0 + Math.cos(a) * L * u, 30 + Math.sin(u * 3.14) * 30, y0 + Math.sin(a) * L * u); } LD.push({ trail: pts, t: 0, dur: .7, tr: true });
  P.x = q.x; P.y = q.y; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .5); lensPulse(x0, y0, 220, .8, .5, true); snd.whoosh();
}
const heal = (pct: number) => { P.hp = Math.min(P.mhp, P.hp + P.mhp * pct); };
function hit(e: any, d: number, ox: number, oy: number, kb: number) { if (!e.dead) hurt(e, d, ox, oy, kb); }
function blast(x: number, y: number, R: number, d: number, big = false, follow = false) {
  for (const e of E) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < (R + e.r) ** 2) hit(e, d, x, y, 200); }
  NV.push({ x, y, R, follow, t: 0, dur: .55, s: Math.random() * 9 }); addShock(x, y, 10, R * 3, .8, .45); V.shake = Math.max(V.shake, big ? .6 : .25); gush(x, y, pal, big ? 34 : 14, big ? 380 : 250); snd.boom();
}
/** the soul leaves the body: a ghost rises from (x,y) and a few wisps stream to the caster */
function rip(e: any, healPct: number, n = 3) { e.souled = 1; const xp = (e.xp || 1) * .6 / n; for (let i = 0; i < n; i++) soulWisp(e.x + rnd(-10, 10), e.y + rnd(-10, 10), healPct / n, xp);   /* the souls you rip give XP when they reach you */ NV.push({ x: e.x, y: e.y, R: 70, t: 0, dur: .4, s: 3 }); pop(e.x, e.y, 56, pal, .25); }
function addThrall(x: number, y: number, life: number) { if (TH.length < 14) TH.push({ x, y, a: Math.random() * TAU, life, max: life, tk: 0, seed: Math.random() * 9 }); }
export function startAethUlt() {
  animPose('rise'); animZoom(.08); sigHands(P.x,P.y,250,12,pal,3.6,true);
  UL.push({ t:0, dur:4.4, tk:0, slam:false });
  AE.ult=4.4; V.flash=Math.max(V.flash,.42);
  lensPulse(P.x,P.y,520,1,.8,true); addShock(P.x,P.y,10,900,1,.5);
  snd.boom(); toll(110);
}

function toll(hz:number) {
  snd.tone(hz,hz*.98,1.45,.13);
  snd.tone(hz*2.01,hz*2,.93,.07);
  snd.tone(hz*4.17,hz*4.14,.46,.045,'triangle');
}

const midnightUnit=(v:number)=>Math.min(1,Math.max(0,v));

// Each hour is a separate section of the clock rim, with its own hinge and flight path.
function hourRim(radius:number, rise:number, age=0) {
  const f=ctx.fx;
  for(let i=0;i<12;i++){
    const a=i*TAU/12-Math.PI/2, c=Math.cos(a), s=Math.sin(a);
    const flight=midnightUnit(age/(1.1+.24*(i%4)));
    if(flight>=1) continue;
    const fade=rise*(1-flight*flight), r=radius+(850-95*(i%3))*flight;
    const h=10+(210+70*(i%4))*4*flight*(1-flight);
    const spin=flight*(i%2?7:-9);
    const point=(along:number,up:number,depth:number)=>{
      const offset=along*Math.cos(spin)-up*Math.sin(spin);
      return [P.x+c*(r+depth)-s*offset,h+up*Math.cos(spin)+along*Math.sin(spin),P.y+s*(r+depth)+c*offset];
    };
    const arc:number[]=[];
    for(let j=-5;j<=5;j++){
      const q=j*.049;
      arc.push(...point(radius*Math.sin(q),0,radius*(Math.cos(q)-1)));
    }
    f.rib(arc,20,20,[0,0,0],.95*fade,4,0);
    f.rib(arc,9,9,pal.core,.84*fade,0,0);
    f.rib(arc,2,2,pal.hot,fade,0,0);
    const height=(i%3===0?178:105)*rise;
    const shard=[...point(0,0,0),...point(0,height*.64,8),...point(0,height,24)];
    f.rib(shard,35,1,pal.mid,.8*fade,0,0);
    f.rib(shard,23,1,[0,0,0],fade,4,0);
    f.rib(shard,5,1,pal.hot,fade,0,0);
  }
}

function midnightClock(t:number, drop:number) {
  const rise=1-(1-midnightUnit(t/.84))**3;
  const r=460*rise;
  if(!r) return;
  clockFace(P.x,P.y,r,pal,.88*rise,t,-TAU*2*(1-midnightUnit(t/4.35)));
  hourRim(r*1.04,rise);
  if(t<3.5) return;
  const f=ctx.fx, h=40+520*(1-drop);
  // Draw the captured souls down the twelve spokes into the falling core.
  for(let i=0;i<12;i++){
    const a=i*TAU/12-Math.PI/2, line:number[]=[];
    for(let j=0;j<=12;j++){
      const q=j/12, d=r*1.04*(1-q), angle=a+Math.sin(q*Math.PI)*.48*(1-drop);
      line.push(P.x+Math.cos(angle)*d,10+(h-10)*q*q,P.y+Math.sin(angle)*d);
    }
    f.rib(line,3,23,pal.core,.65*drop,0,0);
    f.rib(line,1,5,pal.hot,drop,0,0);
  }
  f.orb(P.x,h,P.y,36+116*Math.sin(drop*Math.PI),pal.core,.95,2,t,4);
  lens(P.x,P.y,570-390*drop,.85*drop,true);
}

function breakMidnight() {
  sigImpact(P.x,P.y,320,pal,true);
  animPose('burst'); animStop(.12); animZoom(.115);
  V.shake=Math.max(V.shake,1.5); V.flash=Math.max(V.flash,.63);
  lensPulse(P.x,P.y,960,1.22,.86,true);
  addShock(P.x,P.y,20,1850,1,.56);
  toll(82); snd.tone(92,23,1.25,.23); snd.noise(.76,.13,4300,125);
  gush(P.x,P.y,pal,145,880);
  NV.push({ midnight:true,t:0,dur:1.85,echo:false });
}

function brokenHours(n:any, play:boolean) {
  const f=ctx.fx, t=n.t, x=P.x, y=P.y;
  const core=(1-midnightUnit(t/.88))**2;
  hourRim(460*1.04,1,t);
  if(core>0){
    f.pil(x,y,152,1380,pal.core,.74*core,t,4);
    f.pil(x,y,49,1460,pal.hot,.86*core,t,2);
    f.orb(x,35,y,44+590*(1-core),pal.core,.86*core,2,t,3);
  }
  if(play && !n.echo && t>=.32){
    n.echo=true;
    addShock(x,y,30,1420,.95,.64); gush(x,y,pal,72,710);
    snd.boom(); V.shake=Math.max(V.shake,.7);
  }
  // Jagged fractures race outward before the banshee waves pass over them.
  const spread=1-(1-midnightUnit(t/.43))**3, fade=1-midnightUnit(t/1.46);
  if(fade<=0) return;
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12, pts:number[]=[];
    for(let j=0;j<=14;j++){
      const v=j/14, r=spread*v*(860+90*Math.cos(i*7));
      const bend=a+.13*Math.sin(j*15+i*31)*(1-v*.66);
      pts.push(x+Math.cos(bend)*r,8,y+Math.sin(bend)*r);
    }
    f.rib(pts,42,2,[0,0,0],.95*fade,4,0);
    f.rib(pts,17,1,pal.core,.84*fade,0,0);
    f.rib(pts,4,1,pal.hot,fade*fade,0,0);
  }
}

let errT = 0;
/** never let a bug in Aethora's effects freeze the game: errors are caught, logged once a second, and the effect lists are cleared */
killHooks.push((e: any) => { if (AE.on && !e.souled) rip(e, .004, 3); });   /* every kill while playing Aethora tears a soul out that grants XP, even when chains or the ult killed it */
export function tickAeth(dt: number) { try { tickAethIn(dt); } catch (err) { GR.length = BD.length = TH.length = NV.length = UL.length = 0; clearWisps(); const n = performance.now(); if (n - errT > 1000) { errT = n; console.error('[Aethora]', err); } } }
function tickAethIn(dt: number) {
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001; const pr = (n: number) => (G.cast as number[]).includes(n);
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  const aim = G.tgt || G.aim; const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim; const c = Math.cos(ang), s = Math.sin(ang);
  if (AE.on && G.mouse && play) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  if (play && AE.on) {
    AE.cd -= dt; AE.sp -= dt;
    if ((G.fire1 || pr(1) || G.auto) && AE.cd <= 0 && (G.mouse || G.auto || pr(1))) { const tg = nearest(AP.x, AP.y, 560) || nearest(P.x, P.y, 560);
      if (!G.auto || tg) { AE.cd = .5 * cdm(); infuse(1); techFx('aethora', 1, AP); animPose('lance', ang); animKick(ang, 3); const m = cm1(); GR.push({ e: tg, tx: tg ? tg.x : P.x + c * 300, ty: tg ? tg.y : P.y + s * 300, t: 0, done: false, d: md() * 1.7 * m, m });
        if (tg) { const ex = E.filter(e => !e.dead && e !== tg && (e.x - tg.x) ** 2 + (e.y - tg.y) ** 2 < 230 * 230).sort((p, q) => ((p.x - tg.x) ** 2 + (p.y - tg.y) ** 2) - ((q.x - tg.x) ** 2 + (q.y - tg.y) ** 2)).slice(0, 4); for (const e of ex) GR.push({ e, tx: e.x, ty: e.y, t: -.04 * (1 + GR.length % 3), done: false, d: md() * 1.4 * m, m: m * .8 }); }   // every enemy close to the target is grabbed too, each by its own ghost hand
        snd.zap(); } }
    hold('aethora', dt, pal, ang, md(), AP);
    if (G.rdown && G.c2 > .25 && !G.auto) { const k = Math.min(1, G.c2 / 1.1), q = aimPt(560), R = 90 + 230 * k;   // charging Soul Harvest: a ghost rises at the cursor and the hand ring grows
      sigil(q.x, q.y, R, pal, .3 + .2 * k, 5, T * .6); { const nh = 3 + Math.floor(7 * k); for (let h = 0; h < nh; h++) { const an = h / nh * TAU + T * .25, rr = R * (1 + .06 * Math.sin(T * 2 + h)); drawHand(q.x + Math.cos(an) * rr, q.y + Math.sin(an) * rr, an + Math.PI, 40 + 70 * k, .25 + .75 * k, .5 + .5 * Math.sin(T * 2.4 + h) * .4 + .4 * k, pal, .45 + .45 * k, T, h); } }
      specter(q.x, q.y, 40 + 100 * k, ang + Math.PI, .4 + .6 * k, T, pal, .7 + 1.1 * k);
      for (let a = 0; a < 3 + Math.floor(6 * k); a++) { const an = T * 1.5 + a / (3 + 6 * k) * TAU; fx.p(q.x + Math.cos(an) * R, 18, q.y + Math.sin(an) * R, 0, 40, 0, .3, 10, pal.hot, 4, 0, 0, 1); } }
    if ((G.spReq || pr(2)) && AE.sp <= 0) { const big = G.spReq && G.cm2 > 1.15; AE.sp = (big ? 1.2 : .6) * cdm(); infuse(2); techFx('aethora', 2, AP); animPose(big ? 'rise' : 'burst'); animZoom(big ? .07 : .04); const m = cm2(), q = aimPt(560), R = big ? 160 + 120 * (G.cm2 - 1) : 620, cx = big ? q.x : AP.x, cy = big ? q.y : AP.y;
      const tg = E.filter(e => !e.dead && e.type < 4 && (e.x - cx) ** 2 + (e.y - cy) ** 2 < R * R && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 760 ** 2).sort((a, b) => ((a.x - cx) ** 2 + (a.y - cy) ** 2) - ((b.x - cx) ** 2 + (b.y - cy) ** 2)).slice(0, big ? 14 : 5);
      if (tg.length || big) { for (const e of tg) { e.hold = Math.max(e.hold || 0, big ? 1.6 : 2.2); } BD.push({ es: tg, t: 0, dur: big ? 1.6 : 2.2, m, done: false, big, cx, cy, R: big ? R : 0 }); if (big) { V.shake = Math.max(V.shake, .4); lensPulse(cx, cy, R * 1.6, .9, .7, true); } snd.boom(); } else { AE.sp = .15; } }
    { const m = Math.max(AE.cd, AE.sp); AE.cd = AE.sp = m; }
    for (let i = 3; i < 10; i++) AE.k[i] -= dt; if (AE.shT > 0) { AE.shT -= dt; if (AE.shT <= 0 && AE.abs > 0) shieldBurst(); }
    if (pr(3) && rdy(3)) { use(3); animPose('pulse'); LD.push({ t: 0, dur: 2.2, tk: 0, m: cm1(), es: [] as any[] }); snd.zap(); }
    if (pr(4) && rdy(4)) { use(4); animPose('brace'); animZoom(.04); AE.sh = 55 + 8 * P.lv; AE.shT = 7; AE.abs = 0; snd.boom(); }
    if ((pr(5) || G.dashReq) && rdy(5)) walk();
    if (pr(6) && rdy(6)) { use(6); animPose('rend', ang); animKick(ang, 8); for (let rk = 0; rk < 3; rk++) for (let k = -2; k <= 2; k++) { const off = k * 62 + (rk % 2) * 31; LG.push({ x: P.x - s * off - c * (rk * 70), y: P.y + c * off - s * (rk * 70), a: ang, t: -rk * .12, hit: new Set<number>(), seed: Math.random() * 9 }); } snd.whoosh(); }
    if (pr(7) && rdy(7)) { use(7); animPose('stomp'); animZoom(.05); const q = aimPt(480); HG.push({ x: q.x, y: q.y, t: 0, dur: 4, R: 235, done: false }); lensPulse(q.x, q.y, 300, .8, .8); snd.boom(); }
    if (pr(8) && rdy(8)) { use(8); animPose('burst'); animZoom(.08); BN.push({ x: P.x, y: P.y, t: 0, hit: [new Set<number>(), new Set<number>(), new Set<number>()] }); V.shake = Math.max(V.shake, .5); snd.boom(); }
    if (pr(9) && rdy(9)) { use(9); animPose('rise'); animZoom(.05); const n = Math.max(6, Math.min(20, (G.kills || 0) - AE.rk)); AE.rk = G.kills || 0; for (let k = 0; k < n; k++) { const an = k / n * TAU; RP.push({ x: P.x + Math.cos(an) * 40, y: P.y + Math.sin(an) * 40, vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, life: 3.2, t: 0, tg: null, tr: [] as number[] }); } snd.whoosh(); }
  }
  const hl = tickWisps(play ? dt : 0, P.x, P.y); if (hl > 0 && AE.on) heal(hl);
  // ---- Soul Grasp: a ghost arm reaches out, the hand closes, a soul is torn loose and flies back ----
  for (let i = GR.length - 1; i >= 0; i--) { const g = GR[i]; if (play) g.t += dt; const e = g.e && !g.e.dead ? g.e : null, tx = e ? e.x : g.tx, ty = e ? e.y : g.ty;
    const rch = Math.min(1, Math.max(0, g.t / .16)), cl = Math.max(0, Math.min(1, (g.t - .16) / .14)), al = g.t < .5 ? 1 : Math.max(0, 1 - (g.t - .5) / .2);
    const hx = P.x + (tx - P.x) * rch, hy = P.y + (ty - P.y) * rch, L = Math.hypot(tx - P.x, ty - P.y) || 1, nx = -(ty - P.y) / L, ny = (tx - P.x) / L;
    const arm: number[] = []; for (let j = 0; j <= 9; j++) { const u = j / 9, w = Math.sin(u * 3.14) * 34 * Math.sin(T * 8 + u * 5) * .5; arm.push(P.x + (hx - P.x) * u + nx * w, 30 + Math.sin(u * 3.14) * 24, P.y + (hy - P.y) * u + ny * w); }
    fx.rib(arm, 26, 3, pal.mid, .5 * al, 0, 0); fx.rib(arm, 15, 3, [0, 0, 0], .93 * al, 4, 0); fx.rib(arm, 4, 1.5, pal.core, .85 * al, 0, 0);
    const base = Math.atan2(hy - P.y, hx - P.x), spread = (1 - cl) * .9 + .12;   // five fingers curl shut as the hand closes
    for (let f = -2; f <= 2; f++) { const fa = base + f * spread * .5, fl = 40 - Math.abs(f) * 5, fp: number[] = []; for (let j = 0; j <= 4; j++) { const u = j / 4; fp.push(hx + Math.cos(fa) * fl * u + Math.cos(fa + 1.57) * f * -6 * cl, 54 + Math.sin(u * 2) * 8 - u * 6 * cl, hy + Math.sin(fa) * fl * u + Math.sin(fa + 1.57) * f * -6 * cl); }
      fx.rib(fp, 9, 2, [0, 0, 0], .95 * al, 4, 0); fx.rib(fp, 3, 1, pal.hot, .9 * al, 0, 0); }
    fx.p(hx, 56, hy, 0, 0, 0, .1, 40 + 40 * cl, pal.core, 0, 0, 0, .7 * al);
    if (play && !g.done && g.t >= .3) { g.done = true; if (e) { hit(e, g.d, P.x, P.y, 90); rip(e, .012 * g.m); pop(e.x, e.y, 70, pal, .3); snd.hit(); } else { soulWisp(g.tx, g.ty, 0); } V.shake = Math.max(V.shake, .15); }
    if (g.t >= .7) GR.splice(i, 1); }
  // ---- Spirit Bind: chains of ectoplasm lash the enemies and hold them; when they break the souls rise as thralls ----
  for (let i = BD.length - 1; i >= 0; i--) { const b = BD[i]; if (play) b.t += dt; const lash = Math.min(1, b.t / .25), al = Math.min(1, (b.dur - b.t) * 3 + .2);
    if (b.big) { const rs = Math.min(1, b.t / .45), cl = Math.min(1, Math.max(0, (b.t - .45) / .6)), n = 10;   // Soul Harvest: giant ghost hands rise from the ground around the cursor, then close in
      fx.gnd(b.cx, b.cy, b.R * 1.15, pal.mid, .35 * al, 0, 0, 0, 0, .7); fx.gnd(b.cx, b.cy, b.R, [0, 0, 0], .55 * al, 3, T * .1, 5, 0, .8); sigil(b.cx, b.cy, b.R, pal, .6 * al, 7, T * .5);
      for (let k = 0; k < n; k++) { const an = k / n * TAU + .3, rr = b.R * (1 - .75 * cl); drawHand(b.cx + Math.cos(an) * rr, b.cy + Math.sin(an) * rr, an + Math.PI, 130 * (1 - .15 * cl), rs, 1.3 * (1 - .85 * cl), pal, al, T, k);   // palms open, then every hand closes into a fist
        if (Math.random() < .35) fx.p(b.cx + Math.cos(an) * rr, 10, b.cy + Math.sin(an) * rr, 0, rnd(60, 160), 0, .6, 8, pal.core, 0, 1.2, 0, al); }
      if (cl > .15) for (let h = 0; h < 3; h++) { const col: number[] = []; for (let j = 0; j <= 12; j++) { const u = j / 12, an = T * 3 + h * 2.09 + u * 6, r = (50 + 30 * Math.sin(u * 3)) * (1 - u * .6); col.push(b.cx + Math.cos(an) * r, 10 + u * 260 * cl, b.cy + Math.sin(an) * r); } fx.rib(col, 14, 2, pal.mid, .4 * al, 7, 1); fx.rib(col, 5, 1, pal.core, .9 * al, 7, 1); }   // the captured souls spiral up out of the closed hands
      if (play) for (const e of b.es) { if (!e.dead && e.type < 4 && cl > 0) { const dx = b.cx - e.x, dy = b.cy - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * 120 * cl * dt; e.y += dy / d * 120 * cl * dt; } } }
    for (const e of b.es) { if (e.dead) continue; const ex = P.x + (e.x - P.x) * lash, ey = P.y + (e.y - P.y) * lash, L = Math.hypot(e.x - P.x, e.y - P.y) || 1, nx = -(e.y - P.y) / L, ny = (e.x - P.x) / L, ch: number[] = [];
      for (let j = 0; j <= 12; j++) { const u = j / 12, w = Math.sin(u * 12 + T * 6) * 8 * (1 - lash * .5); ch.push(P.x + (ex - P.x) * u + nx * w, 24 + Math.sin(u * 3.14) * 18, P.y + (ey - P.y) * u + ny * w); }
      fx.rib(ch, 10, 10, pal.mid, .5 * al, 0, 0); fx.rib(ch, 3, 3, pal.hot, .85 * al, 7, 0);
      if (lash >= 1) { for (let r = 0; r < 2; r++) { const ring: number[] = []; for (let j = 0; j <= 16; j++) { const an = j / 16 * TAU + T * (2 + r) * (r ? -1 : 1); ring.push(e.x + Math.cos(an) * (e.r + 10 + r * 6), 14 + r * 10, e.y + Math.sin(an) * (e.r + 10 + r * 6)); } fx.rib(ring, 3, 3, pal.hot, .8 * al, 7, 0); }
        fx.p(e.x + rnd(-8, 8), 30, e.y + rnd(-8, 8), rnd(-20, 20), rnd(20, 70), rnd(-20, 20), .6, 7, pal.core, 0, 1.2, 0, al); if (play) e.hold = Math.max(e.hold || 0, .3); } }
    if (play && !b.done && b.t >= b.dur) { b.done = true; if (b.big) { sigImpact(b.cx, b.cy, b.R, pal, false); spawnGd('soul-siphon', b.cx, b.cy, { r: b.R * 1.3, color: '#3dffa0', speed: 1, max: 2, life: 1.3 }); animStop(.08); animZoom(.06); } for (const e of b.es) { if (e.dead) continue; hit(e, md() * (b.big ? 3.4 : 2.4) * b.m, P.x, P.y, 0); rip(e, .01, 3); addThrall(e.x, e.y, (b.big ? 8 : 5) + 1.5 * b.m); } if (b.big) { blast(b.cx, b.cy, b.R * .9, md() * 2, true); heal(.06); } snd.boom(); }
    if (b.t >= b.dur + .1) BD.splice(i, 1); }
  // ---- thralls: ghost soldiers of freed souls, hunting the nearest enemy and slashing as they pass ----
  for (let i = TH.length - 1; i >= 0; i--) { const h = TH[i]; if (play) { h.life -= dt; h.tk -= dt; const tg = nearest(h.x, h.y, 700);
      if (tg) { const dx = tg.x - h.x, dy = tg.y - h.y, d = Math.hypot(dx, dy) || 1; const da0 = Math.atan2(dy, dx) - h.a, da = Math.atan2(Math.sin(da0), Math.cos(da0)); h.a += da * Math.min(1, dt * 8); h.x += Math.cos(h.a) * 330 * dt; h.y += Math.sin(h.a) * 330 * dt;
        if (h.tk <= 0 && d < tg.r + 70) { h.tk = .35; hit(tg, md() * .9, h.x, h.y, 120); soulWisp(tg.x, tg.y, .002); gush(tg.x, tg.y, pal, 3, 180); } } else { h.x += Math.cos(h.a) * 80 * dt; h.y += Math.sin(h.a) * 80 * dt; } }
    const env = Math.min(1, h.life * 2, (h.max - h.life) * 4); if (env > .02) specter(h.x, h.y, 70, h.a, env, T + h.seed, pal, .95);
    if (h.life <= 0) { pop(h.x, h.y, 60, pal, .2); TH.splice(i, 1); } }
  // ---- Life Drain: a beam locks onto the nearest enemies, withers them, and soul-wisps pour back to you ----
  for (let i = LD.length - 1; i >= 0; i--) { const l = LD[i]; if (play) l.t += dt;
    if (l.tr) { const al = 1 - l.t / l.dur; if (al <= 0) { LD.splice(i, 1); continue; } fx.rib(l.trail, 40, 4, pal.mid, .5 * al, 0, 0); fx.rib(l.trail, 12, 2, pal.core, .9 * al, 8, 0); for (let j = 0; j < l.trail.length; j += 3) fx.p(l.trail[j], l.trail[j + 1], l.trail[j + 2], rnd(-30, 30), rnd(10, 60), rnd(-30, 30), .5, 8, pal.hot, 0, 1.2, 0, al); continue; }
    const env = Math.min(1, l.t * 6, (l.dur - l.t) * 4); if (play) { l.tk -= dt; if (l.tk <= 0 || !l.es.length) { l.es = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 470 ** 2).sort((a, b) => ((a.x - P.x) ** 2 + (a.y - P.y) ** 2) - ((b.x - P.x) ** 2 + (b.y - P.y) ** 2)).slice(0, 3); } }
    const drain = play && l.tk <= 0; if (drain) l.tk = .15;
    for (const e of l.es) { if (e.dead) continue; const L = Math.hypot(e.x - P.x, e.y - P.y) || 1, nx = -(e.y - P.y) / L, ny = (e.x - P.x) / L, ch: number[] = [];
      for (let j = 0; j <= 14; j++) { const u = j / 14, w = Math.sin(u * 9 - T * 14) * 12 * Math.sin(u * 3.14); ch.push(P.x + (e.x - P.x) * u + nx * w, 34 + Math.sin(u * 3.14) * 16, P.y + (e.y - P.y) * u + ny * w); }
      fx.rib(ch, 30, 8, pal.mid, .45 * env, 0, 0); fx.rib(ch, 11, 4, pal.core, .85 * env, 6, 0); fx.rib(ch, 3, 1.5, pal.hot, env, 0, 0);
      const fl = (T * 1.6) % 1; for (let q = 0; q < 3; q++) { const u = 1 - ((fl + q / 3) % 1); fx.p(P.x + (e.x - P.x) * u, 36 + Math.sin(u * 3.14) * 16, P.y + (e.y - P.y) * u, 0, 0, 0, .1, 15, pal.hot, 0, 0, 0, env); }   // life flows back to you
      fx.gnd(e.x, e.y, e.r * 2 + 20, [0, 0, 0], .6 * env, 3, 0, 1, 0, 1); fx.p(e.x + rnd(-8, 8), 14, e.y + rnd(-8, 8), 0, rnd(20, 60), 0, .5, 7, [.1, .6, .2], 0, 1.2, 0, env);
      if (drain) { hit(e, md() * .55 * l.m, P.x, P.y, 0); if (Math.random() < .5) soulWisp(e.x, e.y, .003); heal(.0025); } }
    fx.gnd(P.x, P.y, 56, pal.core, .5 * env, 1, .3, 0, 0, 1.1); if (l.t >= l.dur) LD.splice(i, 1); }
  // ---- Soul Walk husk: the empty body stands where you left it, then detonates ----
  for (let i = HU.length - 1; i >= 0; i--) { const h = HU[i]; if (play) h.t += dt; const k = h.t / h.dur, env = Math.min(1, (1 - k) * 2, h.t * 6);
    specter(h.x, h.y, 78 + 12 * Math.sin(h.t * 20) * k, h.a, env, T, pal, 1.05); fx.gnd(h.x, h.y, 70 + 40 * k, pal.core, .5 * k, 1, h.t, 0, 0, 1.2); lens(h.x, h.y, 120 + 120 * k, .25 * k);
    if (play && !h.done && h.t >= h.dur) { h.done = true; sigImpact(h.x, h.y, 180, pal, false); animStop(.07); blast(h.x, h.y, 180, md() * 3, true); lensPulse(h.x, h.y, 300, 1, .5, true); for (const e of E) { if (!e.dead && (e.x - h.x) ** 2 + (e.y - h.y) ** 2 < 200 ** 2) soulWisp(e.x, e.y, .003); } HU.splice(i, 1); } }
  // ---- Restless Legion: ranks of ghost soldiers charge in a line ----
  for (let i = LG.length - 1; i >= 0; i--) { const g = LG[i]; if (play) g.t += dt; if (g.t < 0) continue; const sp = 760, cs = Math.cos(g.a), sn = Math.sin(g.a); if (play) { g.x += cs * sp * dt; g.y += sn * sp * dt; }
    const env = Math.min(1, g.t * 6, (1.05 - g.t) * 5); specter(g.x, g.y, 74, g.a, env, T + g.seed, pal, .9); const tr = [g.x - cs * 160, 22, g.y - sn * 160, g.x, 22, g.y]; fx.rib(tr, 3, 24, pal.mid, .5 * env, 0, 0); fx.rib(tr, 1, 8, pal.core, .8 * env, 0, 0);
    fx.rib([g.x + cs * 20, 56, g.y + sn * 20, g.x + cs * 78, 54, g.y + sn * 78], 5, 1, pal.hot, .9 * env, 5, 0);   // each soldier carries a spectral spear
    if (play) { for (const e of E) { if (e.dead || g.hit.has(e.id)) continue; if ((e.x - g.x) ** 2 + (e.y - g.y) ** 2 < (e.r + 60) ** 2) { g.hit.add(e.id); hit(e, md() * 1.7, g.x - cs * 40, g.y - sn * 40, 180); gush(e.x, e.y, pal, 4, 200); if (Math.random() < .4) soulWisp(e.x, e.y, .0015); } } }
    if (g.t >= 1.05) LG.splice(i, 1); }
  // ---- Hourglass Stasis: a gold hourglass-clock on the ground; time stops for everyone inside, then catches up ----
  for (let i = HG.length - 1; i >= 0; i--) { const h = HG[i]; if (play) h.t += dt; const k = Math.min(1, h.t / .4), al = Math.min(1, h.t * 4, (h.dur - h.t) * 3 + .2), R = h.R * k;
    clockFace(h.x, h.y, R, pal, al, T, -h.t * 5); sigil(h.x, h.y, R * 1.2, pal, .45 * al, 4, T * .3); runeRing(h.x, h.y, R * 1.12, .4 * al, pal, T, 14, 6);
    const hs = R * .55, tp = (sd: number) => [h.x - hs * .7, 96 * k, h.y + sd * 0, h.x + hs * .7, 96 * k, h.y + sd * 0], neck = 12;   // the hourglass: two gold triangles meeting at the neck
    fx.rib([h.x - hs * .7, 14, h.y, h.x - neck, 52 * k, h.y, h.x - hs * .7, 96 * k, h.y], 6, 6, pal.hot, .95 * al, 0, 0); fx.rib([h.x + hs * .7, 14, h.y, h.x + neck, 52 * k, h.y, h.x + hs * .7, 96 * k, h.y], 6, 6, pal.hot, .95 * al, 0, 0);
    fx.rib(tp(0).slice(0, 6), 6, 6, pal.hot, .9 * al, 0, 0); fx.rib([h.x - hs * .7, 14, h.y, h.x + hs * .7, 14, h.y], 6, 6, pal.hot, .9 * al, 0, 0);
    for (let q = 0; q < 3; q++) fx.p(h.x + rnd(-6, 6), 52 * k - ((T * 120 + q * 20) % 38), h.y + rnd(-3, 3), 0, -60, 0, .4, 5, pal.hot, 0, 0, 0, al * .9);   // sand falling through the neck
    if (play) { for (const e of E) { if (e.dead || (e.x - h.x) ** 2 + (e.y - h.y) ** 2 > (R + e.r) ** 2) continue; if (e.type < 4) e.hold = Math.max(e.hold || 0, .3); else e.sil = Math.max(e.sil, .5); fx.p(e.x, e.r + 10, e.y, 0, 0, 0, .1, 22, pal.hot, 4, 0, 0, .8 * al); }
      if (!h.done && h.t >= h.dur) { h.done = true; sigImpact(h.x, h.y, h.R, pal, false); animStop(.08); animZoom(.06); for (const e of E) { if (!e.dead && (e.x - h.x) ** 2 + (e.y - h.y) ** 2 < (h.R + e.r) ** 2) { hit(e, md() * 4.2, h.x, h.y, 260); soulWisp(e.x, e.y, .003); } } blast(h.x, h.y, h.R, 0, true); lensPulse(h.x, h.y, h.R * 1.8, 1, .6, true); HG.splice(i, 1); } } }
  // ---- Wailing Banshee: three rings of screaming ghost faces sweep outward ----
  for (let i = BN.length - 1; i >= 0; i--) { const b = BN[i]; if (b.follow) { b.x=P.x; b.y=P.y; } if (play) b.t += dt;
    for (let r = 0; r < 3; r++) { const t0 = b.t - r * .28; if (t0 < 0) continue; const p = Math.min(1, t0 / 1.1), R = 40 + 480 * p, al = 1 - p, nF = 9;
      const ring: number[] = []; for (let j = 0; j <= 36; j++) { const an = j / 36 * TAU; ring.push(b.x + Math.cos(an) * R, 20, b.y + Math.sin(an) * R * .96); } fx.rib(ring, 22 * al + 4, 22 * al + 4, pal.core, .6 * al, 8, 0); fx.rib(ring, 5, 5, pal.hot, .9 * al, 0, 0);
      for (let f = 0; f < nF; f++) { const an = f / nF * TAU + r * .35 + p * .8, hx = b.x + Math.cos(an) * R, hy = b.y + Math.sin(an) * R; specter(hx, hy, 60 + 30 * Math.sin(T * 12 + f), an + Math.PI, al * .9, T + f, pal, .6); }
      if (play && p < 1) for (const e of E) { if (e.dead || b.hit[r].has(e.id)) continue; const d = Math.hypot(e.x - b.x, e.y - b.y); if (Math.abs(d - R) < e.r + 36) { b.hit[r].add(e.id); hit(e, md() * 1.6, b.x, b.y, 200); if (e.type < 4) e.hold = Math.max(e.hold || 0, .8); soulWisp(e.x, e.y, .002); } } }
    lens(b.x, b.y, 80 + 480 * Math.min(1, b.t / 1.1), .35 * (1 - Math.min(1, b.t / 1.5))); if (b.t >= 1.7) BN.splice(i, 1); }
  // ---- Reaping: the souls of recent kills rise and hunt ----
  for (let i = RP.length - 1; i >= 0; i--) { const r = RP[i]; if (play) { r.t += dt; r.life -= dt;
      if (!r.tg || r.tg.dead) r.tg = r.t > .35 ? nearest(r.x, r.y, 900) : null;
      if (r.tg) { const dx = r.tg.x - r.x, dy = r.tg.y - r.y, d = Math.hypot(dx, dy) || 1, ac = 3000; r.vx += dx / d * ac * dt; r.vy += dy / d * ac * dt; const v = Math.hypot(r.vx, r.vy); if (v > 780) { r.vx *= 780 / v; r.vy *= 780 / v; } if (d < r.tg.r + 28) { hit(r.tg, md() * 1.5, r.x, r.y, 120); soulWisp(r.tg.x, r.tg.y, .004); blast(r.x, r.y, 70, 0); RP.splice(i, 1); continue; } }
      else { r.vx *= 1 - dt; r.vy *= 1 - dt; }
      r.x += r.vx * dt; r.y += r.vy * dt; r.tr.push(r.x, r.y); if (r.tr.length > 20) r.tr.splice(0, 2); }
    if (r.tr.length >= 6) { const tp: number[] = []; for (let j = 0; j < r.tr.length; j += 2) tp.push(r.tr[j], 36 + Math.sin(T * 6 + j) * 8, r.tr[j + 1]); fx.rib(tp, 2, 22, pal.mid, .6, 0, 0); fx.rib(tp, 1, 9, pal.core, .95, 0, 0); }
    fx.p(r.x, 38, r.y, 0, 0, 0, .1, 34, pal.hot, 0, 0, 0, 1); fx.p(r.x - 5, 44, r.y, 0, 0, 0, .1, 9, [3, 3, 3], 4, 0, 0, 1); fx.p(r.x + 5, 44, r.y, 0, 0, 0, .1, 9, [3, 3, 3], 4, 0, 0, 1);   // a tiny skull-flame with two white eyes
    if (r.life <= 0) { pop(r.x, r.y, 40, pal, .2); RP.splice(i, 1); } }
  // ---- Soul Shield: five captured souls circle you as guards ----
  if (AE.shT > 0 && AE.sh > 0) { const al = Math.min(1, AE.shT * 2), f = AE.sh / (55 + 8 * P.lv);
    for (let k = 0; k < 5; k++) { const an = T * 1.8 + k / 5 * TAU, px = P.x + Math.cos(an) * 66, py = P.y + Math.sin(an) * 66; specter(px, py, 46, an + Math.PI / 2, al * (.4 + .6 * f), T + k, pal, .55); }
    fx.gnd(P.x, P.y, 86, pal.mid, .3 * al * f, 0, 0, 0, 0, .8); sigil(P.x, P.y, 76, pal, .35 * al, 8, T); }
  // ---- Midnight (ultimate): Soul Harvest Storm. Every soul on screen is ripped out at once, spirals up into a soul tornado above you, and slams down as one blast ----
  for (let i = UL.length - 1; i >= 0; i--) { const u = UL[i]; if (play) u.t += dt; AE.ult = Math.max(0, u.dur - u.t); const grow=midnightUnit(u.t/1.2);
    const slam=midnightUnit((u.t-3.5)/.85)**3, env=midnightUnit(u.t*3)*(1-slam);
    midnightClock(u.t,slam);
    fx.gnd(P.x, P.y, 900, [0, 0, 0], .45 * env, 3, T * .05, 8, 0, .5); fx.gnd(P.x, P.y, 700 * (1 - .6 * slam), pal.mid, .08 * env, 0, 0, 0, 0, .6);
    // the soul tornado: twelve helical arms of souls climb from a wide ring up to a glowing core above you
    for (let a2 = 0; a2 < 12; a2++) { const pts: number[] = []; for (let j = 0; j <= 30; j++) { const w = j / 30, an = a2 / 12 * TAU + u.t * (3 + (a2 % 3)) + w * (5 + (a2 % 4)), rr = (430 * Math.pow(1 - w, 1.4) + 30) * (.85 + .15 * (a2 % 3)) * (1 - .55 * slam) * (.35 + .65 * grow); pts.push(P.x + Math.cos(an) * rr, 40 + 520 * Math.pow(w, 1.15) * (1 - slam) * grow, P.y + Math.sin(an) * rr); }
      fx.rib(pts, 24, 2, pal.mid, .22 * env, 0, 1); fx.rib(pts, 12, 2, pal.core, .8 * env, 8, 1); fx.rib(pts, 3, 1, pal.hot, .9 * env, 0, 1); }
    const rest = play && u.t < 3.5, near = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 950 * 950);
    // the storm itself: a rotating black cloud deck, green lightning, wind streaks and flying debris
    for (let q = 0; q < 5 * grow; q++) { const an = Math.random() * TAU, rr = 80 + Math.random() * 420; fx.p(P.x + Math.cos(an) * rr, 330 + Math.random() * 120, P.y + Math.sin(an) * rr, -Math.sin(an) * 260, 0, Math.cos(an) * 260, 1.2, 120 + Math.random() * 90, [0, .05, .02], 0, .5, 0, .5 * env); }   // dark storm cloud as soft smoke, no hard-edged plates
    if (play && u.t < 3.5) { const wst = 28 * grow; for (let q = 0; q < wst; q++) { const an = Math.random() * TAU, rr = 120 + Math.random() * 520, ht = 10 + Math.random() * 420 * Math.min(1, rr / 560 + .2), sp = 780 + Math.random() * 500; fx.p(P.x + Math.cos(an) * rr, ht, P.y + Math.sin(an) * rr, -Math.sin(an) * sp, 20, Math.cos(an) * sp, .5, 7, Math.random() < .3 ? pal.hot : pal.core, 2, .4, 0, env); }
      for (let q = 0; q < 6 * grow; q++) { const an = Math.random() * TAU, rr = 150 + Math.random() * 450; fx.p(P.x + Math.cos(an) * rr, 20 + Math.random() * 200, P.y + Math.sin(an) * rr, -Math.sin(an) * 420, 120 + Math.random() * 200, Math.cos(an) * 420, 1.1, 9, pal.core, 5 + Math.random() * .9, .6, 0, env); }
      u.bl = (u.bl || 0) - dt; if (u.bl <= 0 && grow > .3) { u.bl = .06; const n2 = near.length ? near[(Math.random() * near.length) | 0] : null, tx = n2 ? n2.x : P.x + rnd(-500, 500), ty = n2 ? n2.y : P.y + rnd(-500, 500), cy = 440 * grow + 30, bp: number[] = [P.x + rnd(-40, 40), cy, P.y + rnd(-40, 40)];
        for (let j = 1; j < 9; j++) { const w = j / 9; bp.push(P.x + (tx - P.x) * w + rnd(-70, 70) * (1 - w * .3), cy * (1 - w) + rnd(-20, 20), P.y + (ty - P.y) * w + rnd(-70, 70) * (1 - w * .3)); } bp.push(tx, 10, ty);
        fx.rib(bp, 34, 8, pal.mid, .55, 0, 0); fx.rib(bp, 14, 4, pal.core, .95, 1, 0); fx.rib(bp, 4, 2, [3, 3, 3], 1, 1, 0); fx.p(tx, 18, ty, 0, 0, 0, .12, 120, pal.hot, 0, 0, 0, .8); gush(tx, ty, pal, 6, 280); if (n2 && Math.random() < .5) hit(n2, md() * 1.4, P.x, P.y, 80); if (Math.random() < .3) { V.flash = Math.max(V.flash, .12); V.shake = Math.max(V.shake, .3); } } }
    fx.p(P.x, 500 * (1 - slam) * grow + 30, P.y, 0, 0, 0, .1, 140 * grow, pal.core, 0, 0, 0, .3 * env); fx.p(P.x, 500 * (1 - slam) * grow + 30, P.y, 0, 0, 0, .1, 90 * grow, pal.hot, 0, 0, 0, env); lens(P.x, P.y, 420, .18 * env);
    let drawn = 0; for (const e of near) { if (rest && e.type < 4) e.hold = Math.max(e.hold || 0, .3); const rp = Math.min(1, u.t / 1.2);   // each enemy: its soul stands up out of it and streams to the tornado
      if (u.t < 3.5) { if (drawn++ < 36) { const hh = 20 + 140 * rp, sw = Math.sin(T * 6 + e.id) * 30, st = [e.x, 6, e.y, e.x + sw, 90 * rp, e.y - sw, P.x + (e.x - P.x) * .45, 180 + 200 * rp, P.y + (e.y - P.y) * .45, P.x, 480 * grow + 30, P.y]; fx.rib(st, 8, 2, pal.mid, .45 * env, 0, 0); fx.rib(st, 3, 1, pal.core, .9 * env, 8, 0); }
        if (Math.random() < .55) fx.p(e.x + rnd(-e.r, e.r), 20 + rnd(0, 60), e.y + rnd(-e.r, e.r), (P.x - e.x) * .4, rnd(120, 260), (P.y - e.y) * .4, 1, 9, Math.random() < .3 ? pal.hot : pal.core, 0, 1.2, 0, env); fx.p(e.x, e.r + 22 + 40 * rp, e.y, 0, 0, 0, .1, 30, pal.hot, 4, 0, 0, .8 * env); } }
    if (play) { u.tk -= dt; if (u.tk <= 0 && u.t < 3.5) { u.tk = .28; for (const e of near) { hit(e, md() * 2.2 * (.5 + u.t / 3.5), P.x, P.y, 0); if (Math.random() < .35) rip(e, .003, 1); } snd.zap(); V.shake = Math.max(V.shake, .2); }
      heal(.05 * dt);
      if (u.t >= 3.2 && !u.sm) { u.sm = 1; animSlow(.45, .3); }
      if (u.t >= 3.5 && !u.slam) {
        u.slam=true; toll(164); snd.tone(640,62,.83,.11,'triangle');
        snd.noise(.78,.07,180,3400);
      }
      if (u.slam && u.t >= u.dur - .05) { BN.push({ follow:true, x: P.x, y: P.y, t: 0, hit: [new Set<number>(), new Set<number>(), new Set<number>()] }); for (let k = 0; k < 14; k++) { const an = k / 14 * TAU; RP.push({ x: P.x + Math.cos(an) * 40, y: P.y + Math.sin(an) * 40, vx: Math.cos(an) * 320, vy: Math.sin(an) * 320, life: 3.2, t: 0, tg: null, tr: [] as number[] }); } for (const e of near) { hit(e, md() * 22, P.x, P.y, 320); rip(e, .006, 3); } blast(P.x, P.y, 700, 0, true, true); breakMidnight(); UL.splice(i, 1); AE.ult = 0; continue; } }
  }
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur);
    if(n.midnight){
      brokenHours(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    if(n.follow){ n.x=P.x; n.y=P.y; }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
  void sz;
}

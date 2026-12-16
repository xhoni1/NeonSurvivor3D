import { fuseCast as infuse } from './fuse';
import { techFx } from './tfx';
// Void Sovereign — a summoner power: spears formed in the air, black holes, chains, barriers and domains. 9 evolutions.
import { E, P, G, V, ctx, rnd, TAU, hurt, kill, nearest, cdMul, cm1, cm2, sz } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { hold } from './holds';
import { spawnGd, preloadGd } from './gdfx';
import { sigImpact, sigGash, sigScar, sigPull } from './sig';
import { animPose, animKick, animZoom, animStop, animSlow } from './anim';
import { bigRmb } from './rmbx';
import { PAL, plasma, lens, lensPulse, stroke, spearV, spikes, blackHole, eclipse, chains, swordUp, ringBurst, gush, sigil, pop, trail, impact, tickImpact, splat } from './vfx';

let AP: any = { x: 0, y: 0 };
const pal = PAL.abyss;
export const VOID = { id: 'void', n: 'Void Sovereign', c: 0x6fa8ff,
  d: 'Heir of nothingness. TAP: a fan of void spears. HOLD: drag a singularity across the field. RMB: a black hole that crushes. Every level unlocks the next technique.' };
export const VSTAGES = [ // index = slot-1
  { n: 'Void Manipulation', s: 'Spears', d: '[1] LMB. A fan of void spears that converge on your cursor. Hold LMB to drag a singularity.' },
  { n: 'Black Hole', s: 'Hole', d: '[2] RMB. A black hole at your cursor drags enemies in and crushes them. Hold RMB to charge it.' },
  { n: 'Weapon Extension', s: 'Colossus', d: 'Forge one colossal spear that pierces everything toward your cursor.' },
  { n: 'Terrain Manipulation', s: 'Spikes', d: 'Spikes erupt in a wide ring around your cursor.' },
  { n: 'Defensive Construct', s: 'Shards', d: 'Four spectral shards orbit you for 9s; each blocks a whole attack.' },
  { n: 'Binding Constructs', s: 'Chains', d: 'Chains wrap every enemy near you and hold them for 1.6s.' },
  { n: 'Abyssal Descent', s: 'Dive', d: 'Dive into the void: untouchable, then erupt (SHIFT works too).' },
  { n: 'Void Domain', s: 'Domain', d: 'A vast eclipse domain: slows everything inside to a crawl, crushing them.' },
  { n: 'Null Regeneration', s: 'Regen', d: 'Heal 25% and regenerate for 6s. Passive: Existence Erasure erases nearly-dead enemies on hit.' },
];
const KCD = [0, .65, 7, 5, 7, 12, 9, 4, 14, 20];
export const AB: any = { on: false, st: 0, mast: 0, cd: 0, vol: 0, sp: 0, spMax: .6, dc: 0, desc: 0, dx: 0, dy: 0, shards: 0, shD: 0, regen: 0, k: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mx: KCD.slice() };
const SPR: any[] = [], DM: any[] = [], RS: any[] = [], RF: any[] = [], NV: any[] = [], GE: any[] = [], DPp: number[] = [];

const maxSh = () => 4 + Math.floor(AB.mast / 2);
function soft() { AB.cd = AB.sp = AB.dc = AB.desc = 0; AB.vol = 0; AB.shD = 0; AB.regen = 0; for (let i = 0; i < 10; i++) AB.k[i] = 0; SPR.length = DM.length = RS.length = RF.length = NV.length = GE.length = DPp.length = 0; AB.shards = 0; }
export function resetVoid() { AB.on = false; AB.st = 0; AB.mast = 0; soft(); }
export function keepVoid() { if (AB.on) soft(); }
export function takeVoid() { preloadGd(['darkchain-detonation']); AB.on = true; AB.st = 2; while (FREE.includes(AB.st + 1)) AB.st++; G.blockSlot = 5; soft(); }
export function evolveVoid() { if (AB.st < VSTAGES.length) { AB.st++; while (FREE.includes(AB.st + 1)) AB.st++; } else AB.mast++; }

const cdm = () => cdMul() * Math.pow(.96, AB.mast);
const FREE = [5, 7];   // always unlocked from the start (dash / block)
const rdy = (n: number) => (AB.st >= n || FREE.includes(n)) && AB.k[n] <= 0;
const use = (n: number) => { infuse(n); techFx('void', n, AP); AB.mx[n] = KCD[n] * cdm(); AB.k[n] = AB.mx[n]; };
export const voidSlots = () => VSTAGES.map((s, i) => ({ k: String(i + 1), n: s.s, cd: Math.max(0, i === 0 ? AB.cd : i === 1 ? AB.sp : AB.k[i + 1]), max: i === 0 ? .65 : i === 1 ? AB.spMax : AB.mx[i + 1] || 1, on: AB.st >= i + 1 || FREE.includes(i + 1) }));
const sd = () => (21 + 3.6 * P.lv) * (1 + .15 * AB.mast);
const heal = (v: number) => { P.hp = Math.min(P.mhp, P.hp + v); };

function hit(e: any, d: number, ox: number, oy: number, kb: number, chain = false) {
  if (e.dead) return;
  const killed = hurt(e, d, ox, oy, kb); ctx.fx.burst(e.x, e.r, e.y, 4, 150, .35, 8, pal.core, 2, .5);
  if (killed) { if (AB.st >= 9) heal(2 + P.lv * .04); return; }
  if (AB.st >= 9 && e.hp < e.mhp * (e.type >= 3 ? .1 : .18)) { pop(e.x, e.y, e.r * 2, pal, .35); kill(e); heal(2 + P.lv * .04); return; }
  if (chain) { e.hold = Math.max(e.hold || 0, .7); e.chain = .7; }
}
export function vAbsorb(dmg: number) {
  if (!AB.on || AB.shards <= 0 || AB.shD <= 0 || dmg <= 0) return dmg;
  AB.shards--; pop(P.x, P.y, 70, pal, .35); gush(P.x, P.y, pal, 16, 260); snd.boom(); return 0;
}
function erupt(x: number, y: number, R: number) { GE.push({ x, y, R, t: 0, done: false, s: Math.random() * 9 }); }

function colossus(a: number) { use(3); animPose('rend', a); animKick(a, 9); animZoom(.04); const c = Math.cos(a), s = Math.sin(a); SPR.push({ x: P.x + c * 80, y: P.y + s * 80, a0: a, tx: AP.x, ty: AP.y, t: 0, form: .3, spd: 720, life: .95, d: sd() * 3.6, big: true, hit: new Set<number>(), fired: false }); snd.zap(); }
function terrain() { use(4); animPose('stomp'); animZoom(.05); const tx = AP.x, ty = AP.y; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; erupt(tx + Math.cos(a) * 140, ty + Math.sin(a) * 140, 95); } erupt(tx, ty, 120); snd.boom(); }
function chainAll() { use(6); animPose('pulse'); animZoom(.04); for (const e of E) { if (e.dead) continue; if ((e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 380 * 380) { hit(e, sd() * .8, P.x, P.y, 0); if (e.type < 4) e.hold = Math.max(e.hold || 0, 1.6); e.chain = 1.6; } } snd.boom(); }
function primary(a: number) { infuse(1); animPose('lance', a); animKick(a, 3);
  AB.cd = .65 * cdm(); AB.vol++; const c = Math.cos(a), s = Math.sin(a), nx = -s, nz = c, cm = cm1(), d = sd() * cm; const tx = AP.x, ty = AP.y;
  { const n = 3 + Math.round((cm - 1) * 2);
    for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 38; SPR.push({ x: P.x + c * 58 + nx * off, y: P.y + s * 58 + nz * off, a0: a, tx, ty, t: 0, form: .18 + i * .06, spd: 900, life: .62, d, big: false, hit: new Set<number>(), fired: false }); } }
  snd.zap();
}
function special(dom = false) { if (!dom) infuse(2); animPose(dom ? 'rise' : 'burst'); animZoom(.05);
  if (dom) use(8); else AB.sp = AB.spMax * cdm(); if (!dom && bigRmb('abyss', sd())) return; let tx = AP.x, ty = AP.y; const dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy); if (l > 520) { tx = P.x + dx / l * 520; ty = P.y + dy / l * 520; }
  DM.push({ x: tx, y: ty, t: 0, dur: dom ? 5 : 3, R: (dom ? 300 : 190) * (dom ? 1 : sz(cm2())), dom, d: sd() * .35 * (dom ? 1 : cm2()), tk: 0, rt: 0, rain: false, big: false }); snd.boom();
}
export function startVoidUlt() {
  DM.push({ x: P.x, y: P.y, t: 0, dur: 6.5, R: 560, dom: true, d: sd() * .6, tk: 0, rt: 0, rain: true, big: true, follow: true });
  animPose('rise'); animZoom(.062); sigPull(P.x,P.y,295,24,pal,1.25,true);
  addShock(P.x,P.y,18,1100,1,.62); snd.boom(); snd.tone(192,39,1.35,.12,'triangle');
}
// The event horizon and the spears share the player as their origin.
// The closing iris is visual. The full domain continues doing damage until its last tick.
function eclipseIris(q: any, radius: number, play: boolean) {
  const f=ctx.fx, t=q.t, x=q.x, y=q.y;
  const closing=Math.max(0,Math.min(1,(t-q.dur+1.28)/1.28));
  const pull=closing**3, alpha=Math.min(1,t*3), r=radius*(1-.94*pull);
  const spin=t*.35+pull*1.8;
  if (r<1) return;
  V.vig=.38+.29*alpha;
  lens(x,y,Math.max(85,r*1.2),.43+.72*closing,true);
  f.gnd(x,y,r*1.04,[0,0,0],.94*alpha,3,.12,6,0,.6);
  f.gnd(x,y,r,pal.mid,.82*alpha,1,.16,0,0,1);
  // Broken crescents skim the edge, bending inward as the disc contracts.
  for(let j=0;j<12;j++){
    const path:number[]=[], a=spin+j*TAU/12;
    for(let k=0;k<=12;k++){
      const u=k/12, b=a+u*(.65+.8*closing), d=r*(1.06-(.38+.39*closing)*u*u);
      path.push(x+Math.cos(b)*d,9+22*Math.sin(u*Math.PI),y+Math.sin(b)*d);
    }
    stroke(path,31,1,pal,.76*alpha,.48,1.75);
    if(j%2===0) f.rib(path,3,1,pal.hot,.52*alpha,0,1);
  }
  // A dark sun suspended over the player with a tilted, precessing corona.
  const sun=(92+14*Math.sin(t*4))*alpha*(1-.87*pull), h=145*(1-pull)+22;
  f.gnd(x,y,sun*1.25,[0,0,0],.98,3,.1,3,0,h);
  for(let j=0;j<3;j++){
    const path:number[]=[], tilt=.4*Math.sin(t*.82+j);
    for(let k=0;k<=48;k++){
      const b=k*TAU/48, c=Math.cos(b), s=Math.sin(b), d=sun*(1+j*.29);
      path.push(x+c*d,h+s*d*(j === 0 ? .92 : .4)+c*d*tilt,y+s*d*(j === 0 ? .2 : .94));
    }
    f.rib(path,17,17,pal.mid,.28*alpha);
    f.rib(path,2,2,j===0?pal.hot:pal.core,.72*alpha);
  }
  for(let j=0;j<64;j++){
    const u=(t*(.36+(j%5)*.09)+j*.618)%1, a=j*2.4+u*u*4+spin;
    const d=(1-u)*r+sun, c=Math.cos(a), s=Math.sin(a);
    const px=x+c*d, py=y+s*d, ph=12+h*u*u, len=8+u*38;
    f.rib([px,ph,py,px+s*len+c*12,ph-5,py-c*len+s*12],2.8,.3,
      j%3 ? pal.core : pal.hot,Math.sin(u*Math.PI)*alpha*.74);
  }
  if(play && closing>0 && !q.windup){
    q.windup=true; animPose('brace'); animZoom(.04);
    snd.noise(1.15,.1,115,3200); snd.tone(55,355,1.22,.11,'triangle');
  }
}

// A black shock front expands through a broken blue shell. Its fragments fly
// outward along curved paths, leaving a hollow centre as the second front passes.
function eclipseRupture(n: any, play: boolean) {
  const f=ctx.fx, x=P.x, y=P.y, t=n.t;
  const open=1-(1-Math.min(1,t/.56))**3, core=Math.max(0,1-t/.72)**2;
  if(core>0){
    f.orb(x,24,y,32+338*open,pal.mid,.7*core,2,t,4);
    f.pil(x,y,56+42*open,1250,pal.core,.44*core,t,2);
    f.gnd(x,y,60+360*open,[0,0,0],.95*core,3,t,3,0,1);
  }
  for(let j=0;j<3;j++){
    const elapsed=t-j*.165;
    if(elapsed<0 || elapsed>1.28) continue;
    const u=elapsed/1.28, r=24+(1160-j*205)*(1-(1-u)**3), a=(1-u)**1.65;
    if(play && !n.fronts[j]){
      n.fronts[j]=true;
      if(j){
        addShock(x,y,30,1550-j*195,1,.6); snd.noise(.52,.105,2900,95);
        snd.tone(97-j*19,28,.74,.16,'sine'); V.shake=Math.max(V.shake,.85);
      }
      for(let k=0;k<94;k++){
        const angle=k*TAU/94+j*.28, c=Math.cos(angle), s=Math.sin(angle), v=rnd(340,1260);
        f.p(x+c*44,18,y+s*44,c*v,rnd(50,495),s*v,rnd(.65,1.5),rnd(6,18),
          k%4?pal.core:pal.hot,k%2?2:5.4,.68,-640,.83);
      }
    }
    const rim:number[]=[];
    for(let k=0;k<=80;k++){
      const angle=k*TAU/80, wave=Math.sin(angle*10+t*11), d=r*(1+wave*.021);
      rim.push(x+Math.cos(angle)*d,16+28*wave*wave,y+Math.sin(angle)*d);
    }
    f.rib(rim,76,76,pal.mid,.3*a);
    f.rib(rim,38,38,[0,0,0],.98*a,4);
    f.rib(rim,5,5,pal.hot,.85*a);
  }
  for(let j=0;j<24;j++){
    const u=(t-(j%3)*.055)/1.35;
    if(u<=0 || u>=1) continue;
    const angle=j*TAU/24+.28*u, c=Math.cos(angle), s=Math.sin(angle);
    const r=54+(1-(1-u)**4)*(440+340*(j%5)/4), h=10+Math.sin(u*Math.PI)*(70+50*(j%4));
    const path=[x+c*r*.42,9,y+s*r*.42,x+c*r*.78-s*68,h*.55,y+s*r*.78+c*68,x+c*r,h,y+s*r];
    const a=Math.min(1,u*16)*(1-u);
    f.rib(path,54,2,[0,0,0],a*.65,4);
    stroke(path,34,1,pal,a,.35,1.55);
    f.rib(path,3,.4,pal.hot,.68*a);
  }
}

function endEclipse() {
  NV.push({ eclipse:true, t:0, dur:1.65, fronts:[] });
  animPose('burst'); animStop(.11); animZoom(.108); animSlow(.5,.32);
  sigScar(P.x,P.y,300,pal,true);
  for(let j=0;j<9;j++){
    const a=j*TAU/9+.2, r=420+(j%3)*104;
    sigGash(P.x,P.y,P.x+Math.cos(a)*r,P.y+Math.sin(a)*r,pal,18);
  }
  V.vig=.38; V.flash=Math.max(V.flash,.36); V.shake=Math.max(V.shake,1.36);
  lensPulse(P.x,P.y,930,1.35,.89,true); addShock(P.x,P.y,12,1860,1.6,.78);
  snd.boom(); snd.tone(68,26,1.2,.23,'sine'); snd.noise(.48,.11,4200,160);
}

function descend() {
  let vx = P.vx, vy = P.vy; if (Math.hypot(vx, vy) < 30) { vx = AP.x - P.x; vy = AP.y - P.y; } const n = Math.hypot(vx, vy) || 1; AB.dx = vx / n; AB.dy = vy / n;
  AB.desc = .55; animPose('dash', Math.atan2(AB.dy, AB.dx)); animKick(Math.atan2(AB.dy, AB.dx), 10); animZoom(.05); use(7); P.inv = Math.max(P.inv, .8); DPp.length = 0; pop(P.x, P.y, 50, pal, .35); snd.boom();
}

export function tickVoid(dt: number) {
  tickImpact(dt);
  const fx = ctx.fx; const play = G.state === 'play' && dt > 0; const T = performance.now() * .001;
  if (!G.aim) G.aim = { x: P.x, y: P.y };
  let aim = G.tgt || G.aim;
  if (G.mouse && play && AB.on) fx.gnd(G.aim.x, G.aim.y, 16, pal.mid, .9, 4, 0, 1, T * 1.5, 1.4);
  const ang = Math.atan2(aim.y - P.y, aim.x - P.x); AP = aim;
  const pr = (n: number) => (G.cast as number[]).includes(n);
  if (play && AB.on) {
    AB.cd -= dt; AB.sp -= dt; for (let i = 3; i < 10; i++) AB.k[i] -= dt;
    if ((G.fire1 || pr(1) || G.auto) && AB.cd <= 0 && (G.mouse || G.auto || pr(1))) { if (!G.auto || nearest(P.x, P.y, 600)) primary(ang); }
    hold('void', dt, pal, ang, sd(), AP);
    if ((G.spReq || pr(2)) && AB.sp <= 0) special();
    { const m = Math.max(AB.cd, AB.sp); AB.cd = AB.sp = m; }
    if (pr(3) && rdy(3)) colossus(ang);
    if (pr(4) && rdy(4)) terrain();
    if (pr(5) && rdy(5)) { use(5); animPose('brace'); AB.shards = maxSh(); AB.shD = 9; snd.boom(); }
    if (pr(6) && rdy(6)) chainAll();
    if ((pr(7) || G.dashReq) && rdy(7) && AB.desc <= 0) descend();
    if (pr(8) && rdy(8)) special(true);
    if (pr(9) && rdy(9)) { use(9); animPose('pulse'); animZoom(.04); heal(P.mhp * .25); AB.regen = 6; gush(P.x, P.y, pal, 20, 260); snd.boom(); }
    if (AB.regen > 0) { AB.regen -= dt; heal(P.mhp * .04 * dt); }
    if (AB.shD > 0) { AB.shD -= dt; if (AB.shD <= 0) AB.shards = 0; }
    for (const e of E) { if (e.dead) continue; if (e.chain > 0) e.chain -= dt; }
  }
  // spears: form in the air, then converge and fly
  for (let i = SPR.length - 1; i >= 0; i--) { const s = SPR[i]; if (play) s.t += dt;
    if (s.t < s.form) { const u = s.t / s.form; spearV(s.x, s.y, s.a0, (s.big ? 210 : 90) * u, pal, u, 38 + Math.sin(T * 8 + i) * 3); if (Math.random() < .4) fx.p(s.x, 38, s.y, rnd(-30, 30), 20, rnd(-30, 30), .35, 7, pal.hot, 2, 1.5); continue; }
    if (!s.fired) { s.fired = true; s.a = Math.atan2(s.ty - s.y, s.tx - s.x); if (!isFinite(s.a)) s.a = s.a0; }
    if (play) { s.x += Math.cos(s.a) * s.spd * dt; s.y += Math.sin(s.a) * s.spd * dt; s.life -= dt;
      for (const e of E) { if (e.dead || s.hit.has(e.id)) continue; const dx = e.x - s.x, dy = e.y - s.y, rr = e.r + (s.big ? 36 : 14); if (dx * dx + dy * dy < rr * rr) { s.hit.add(e.id); hit(e, s.d, s.x - Math.cos(s.a) * 50, s.y - Math.sin(s.a) * 50, 120, true); pop(e.x, e.y, s.big ? 44 : 28, pal, .25); snd.hit(); } } }
    spearV(s.x, s.y, s.a, s.big ? 270 : 115, pal, Math.min(1, s.life * 5), 24);
    lens(s.x - Math.cos(s.a) * 40, s.y - Math.sin(s.a) * 40, s.big ? 150 : 82, .32 * Math.min(1, s.life * 5));   // the space warp rides on each spear in flight, not at the click point
    plasma(s.x - Math.cos(s.a) * 190, 24, s.y - Math.sin(s.a) * 190, s.x, 24, s.y, 7, pal, Math.min(1, s.life * 5), 10, 0); if (Math.random() < .5) fx.p(s.x, 24, s.y, rnd(-50, 50), rnd(0, 60), rnd(-50, 50), .6, 14, pal.hot, 4, 0, 0, 1);
    if (s.life <= 0) { if (play) { sigImpact(s.x, s.y, s.big ? 120 : 70, pal, false, !s.big); if (s.big) { sigGash(s.x - Math.cos(s.a) * 520, s.y - Math.sin(s.a) * 520, s.x, s.y, pal, 22); animStop(.06); } } SPR.splice(i, 1); } }
  // ground eruptions
  for (let i = GE.length - 1; i >= 0; i--) { const g = GE[i]; if (play) g.t += dt; const fade = 1 - Math.max(0, g.t - .5) / .3;
    spikes(g.x, g.y, g.R, 8, Math.min(1, g.t / .2), pal, g.s, 75, false, fade);
    if (play && !g.done && g.t > .12) { g.done = true; sigImpact(g.x, g.y, g.R * .9, pal, false, true); for (const e of E) { if (e.dead) continue; const dx = e.x - g.x, dy = e.y - g.y; if (dx * dx + dy * dy < (g.R + e.r) ** 2) hit(e, sd() * .6, g.x, g.y, 60); } }
    if (g.t >= .8) GE.splice(i, 1); }
  // barrier shards
  if (AB.shD > 0) { const mx = maxSh(); for (let k = 0; k < Math.min(AB.shards, mx); k++) { const a = T * 1.8 + k * TAU / mx; spearV(P.x + Math.cos(a) * 66, P.y + Math.sin(a) * 66, a + Math.PI / 2, 44, pal, .95, 22); } }
  // chains
  let ck = 0; for (const e of E) { if (!e.dead && e.chain > 0 && ck++ < 12) chains(e.x, e.y, e.r * 1.4, pal, T); }
  // black holes / domains
  for (let i = DM.length - 1; i >= 0; i--) { const q = DM[i]; if (play) q.t += dt; if (q.follow) { q.x = P.x; q.y = P.y; }
    const grow = 1 - Math.pow(1 - Math.min(1, q.t / .45), 3), shrink = Math.min(1, Math.max(0, (q.dur - q.t) / .5)), R = q.R * grow * (q.dom ? 1 : shrink);
    if (q.big) eclipseIris(q,R,play); else if (q.dom) eclipse(q.x, q.y, R * shrink, 1, pal, T); else { const a0 = fx.am; fx.am = a0 * .62; blackHole(q.x, q.y, R, pal, T); fx.am = a0; }   /* RMB black hole drawn dimmer: it was too bright */
    if (q.dom && Math.random() < .5) { const a = Math.random() * TAU; fx.p(q.x + Math.cos(a) * R, 8, q.y + Math.sin(a) * R, 0, rnd(30, 80), 0, .8, 8, pal.hot, 2, 1); }
    if (play) { q.tk -= dt; const tick = q.tk <= 0; if (tick) q.tk = .3;
      for (const e of E) { if (e.dead) continue; const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > R + e.r) continue;
        if (!q.big || !q.follow) { const f = (e.type === 4 ? 40 : 190) * dt * (1 - d / (R + 60) * .5); e.x += dx / d * f; e.y += dy / d * f; }
        if (q.dom) e.sil = Math.max(e.sil, .5);
        if (tick) hit(e, q.dom ? q.d : (d < R * .55 ? q.d : q.d * .3), q.x, q.y, 0); }
      if (q.rain) { q.rt -= dt; if (q.rt <= 0) { q.rt = .22; const live = E.filter(e => !e.dead && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < R * R); if (live.length) { const e = live[(Math.random() * live.length) | 0]; RS.push({ x: e.x, y: e.y, t: 0, fall: .3, d: q.d * 3.5, landed: false }); } } }
      if (q.t >= q.dur) { const cr = q.R * .75; for (const e of E) { if (e.dead) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy < (cr + e.r) ** 2) hit(e, q.d * (q.big ? 8 : 6), q.x, q.y, 260); }
        if(q.big) endEclipse();
        else {
          NV.push({ x:q.x, y:q.y, R:q.R, t:0, dur:.6, s:Math.random()*9 });
          addShock(q.x,q.y,10,800,1.1,.6); V.shake=Math.max(V.shake,.7);
          gush(q.x,q.y,pal,36,420); impact(q.x,q.y,.09,pal);
          sigImpact(q.x,q.y,q.R,pal); animStop(.07); animZoom(.05);
          if(!q.dom) spawnGd('darkchain-detonation',q.x,q.y,{r:q.R*1.5,speed:1.1,max:2});
          snd.boom();
        }
        DM.splice(i, 1); } } }
  // falling void spears (ultimate rain)
  for (let i = RS.length - 1; i >= 0; i--) { const r = RS[i]; if (play) r.t += dt;
    if (r.t < r.fall) { const u = r.t / r.fall; sigil(r.x, r.y, 70 * (.5 + .5 * u), pal, .5, i, T * 2); swordUp(r.x, r.y, 500 * Math.pow(1 - u, 2), 150, pal, .8, .5, T); }
    else { if (!r.landed && play) { r.landed = true; for (const e of E) { if (e.dead) continue; const dx = e.x - r.x, dy = e.y - r.y; if (dx * dx + dy * dy < (80 + e.r) ** 2) hit(e, r.d, r.x, r.y, 180); } pop(r.x, r.y, 80, pal, .3); gush(r.x, r.y, pal, 10, 240); lensPulse(r.x, r.y, 140, .5, .45); V.shake = Math.max(V.shake, .25); }
      swordUp(r.x, r.y, 0, 100, pal, Math.max(0, 1 - (r.t - r.fall) / .35), .5, T); if (r.t > r.fall + .35) RS.splice(i, 1); } }
  // descent: sink into the void, erupt at the end
  if (AB.desc > 0) { if (play) { AB.desc -= dt; P.x += AB.dx * 760 * dt; P.y += AB.dy * 760 * dt; P.inv = Math.max(P.inv, .15); DPp.push(P.x, 22, P.y); if (DPp.length > 45) DPp.splice(0, 3); RF.push({ x: P.x, y: P.y, t: 0 }); if (RF.length > 60) RF.shift();
      if (AB.desc <= 0) { sigImpact(P.x, P.y, 215, pal, true); animStop(.08); animZoom(.07); for (const e of E) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (215 + e.r) ** 2) hit(e, sd() * 2.4, P.x, P.y, 300, true); }
        NV.push({ x: P.x, y: P.y, R: 215, t: 0, dur: .5, s: 2 }); addShock(P.x, P.y, 10, 650, 1, .5); V.shake = Math.max(V.shake, .6); gush(P.x, P.y, pal, 30, 380); impact(P.x, P.y, .08, pal); snd.boom(); } }
    if (DPp.length >= 6) trail(DPp, 28, pal, 1); fx.gnd(P.x, P.y, 44, [0, 0, 0], .9, 3, .3, 2, 0, .7); fx.gnd(P.x, P.y, 52, pal.core, .8, 1, .4, 0, 0, 1.2); } else if (DPp.length) DPp.length = 0;
  for (let i = RF.length - 1; i >= 0; i--) { const t = RF[i]; if (play) t.t += dt; const k = t.t / 1.1; if (k >= 1) { RF.splice(i, 1); continue; }
    fx.gnd(t.x, t.y, 36, pal.mid, .5 * (1 - k), 0, 0, 0, 0, .55); fx.gnd(t.x, t.y, 30, [0, 0, 0], .8 * (1 - k), 3, k, i, 0, .65);
    if (play && Math.floor(t.t * 3.3) !== Math.floor((t.t - dt) * 3.3)) for (const e of E) { if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy < (e.r + 36) ** 2) hit(e, sd() * .3, t.x, t.y, 0); } }
  // novas
  for (let i = NV.length - 1; i >= 0; i--) { const n = NV[i]; if (play) n.t += dt; const p = Math.min(1, n.t / n.dur); if (n.eclipse) {
      eclipseRupture(n,play);
      if(p>=1) NV.splice(i,1);
      continue;
    }
    ringBurst(n.x, n.y, n.R, p, pal); sigil(n.x, n.y, n.R * .9, pal, (1 - p) * .9, n.s, p * 1.5); if (p >= 1) NV.splice(i, 1); }
}

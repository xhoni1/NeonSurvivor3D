// Infusions: elements fused into a technique. Every effect is spawned where the technique is AIMED (G.tgt) — never around you, never random.
// Attached to the LMB-hold channel they also change how the channel behaves. Two infusions on one technique create a fusion.
import { E, P, G, V, ctx, rnd, TAU, hurt } from './core';
import { addShock } from './scene';
import { snd } from './audio';
import { PAL, beam, pop, gush, ringBurst, dome, sigil, tickShells, clearShells, shellFx, plasma, lens, lensPulse, blackHole, runeRing, spikes } from './vfx';

export const WD = [
  { id: 'chain', n: 'Storm Lightning', c: 0xc98bff, d: 'TAP: lightning at your aim that chains between enemies. LMB HOLD: a live arc channel from you to your aim. RMB HOLD: calls a storm of sky bolts.' },
  { id: 'meteor', n: 'Meteor', c: 0xff9a3a, d: 'TAP: a meteor at your aim. LMB HOLD: a hail of small meteors. RMB HOLD: one colossal meteor that leaves a burning field.' },
  { id: 'frost', n: 'Frost', c: 0x6fd8ff, d: 'TAP: a frost zone that slows, then shatters. LMB HOLD: a frost cone that freezes what it touches. RMB HOLD: a freeze nova that locks enemies, then shatters.' },
  { id: 'well', n: 'Gravity', c: 0xa05bff, d: 'TAP: a gravity well that implodes. LMB HOLD: a well that follows your aim. RMB HOLD: a singularity with a huge pull and blast.' },
  { id: 'seek', n: 'Seekers', c: 0xff5fe0, d: 'TAP: homing orbs from you. LMB HOLD: a steady homing stream. RMB HOLD: a swarm bursts out of your aim point and hunts.' },
  { id: 'shock', n: 'Shockwave', c: 0x57a6ff, d: 'TAP: a shock ring at your aim that knocks back and stuns. LMB HOLD: rings that collapse inward and pull enemies to your aim. RMB HOLD: a tremor wave that sweeps forward in a wide arc.' },
  { id: 'aegis', n: 'Aegis', c: 0x9fe0ff, d: 'TAP: a shield (-55% damage, +30% your damage). LMB HOLD: keeps it up and pulses outward. RMB HOLD: a longer bastion that bursts when it ends.' },
  { id: 'bolt', n: 'Arcane Bolts', c: 0x35e8ff, d: 'TAP: a fan of piercing bolts. LMB HOLD: a rapid bolt stream. RMB HOLD: one railgun beam through everything in line.' },
  { id: 'spear', n: 'Spectral Spears', c: 0xfff0d8, d: 'TAP: spears line up beside you, then launch one by one. LMB HOLD: long lance thrusts in front of you. RMB HOLD: a spiral of spears falls inward onto your aim, ending with one big spear.' },
];
export const W: Record<string, any> = {}; // owned infusions: { lv }
export const INF: Record<string, number> = {}; // infusion id -> technique slot it is attached to
/** every infusion level adds +18% to ALL your damage (main power included), so infusions stack damage, not only effects */
export function syncInf() { let n = 0; for (const k in W) n += W[k].lv; G.infDmg = 1 + .18 * n; }
export function giveWeapon(id: string, slot?: number) { if (W[id]) W[id].lv++; else W[id] = { lv: 1 }; if (slot !== undefined) INF[id] = slot; syncInf(); }

const TH: any[] = [], TW: any[] = [], SKY: any[] = [], BM: any[] = [], ARC: any[] = [], MET: any[] = [], ZN: any[] = [], ORB: any[] = [], PRJ: any[] = [], RG: any[] = [], HT: Record<string, number> = {};
export function resetFuse() { for (const k in W) delete W[k]; for (const k in INF) delete INF[k]; G.infDmg = 1; ARC.length = MET.length = ZN.length = ORB.length = PRJ.length = RG.length = SKY.length = BM.length = TH.length = TW.length = 0; G.abT = 0; clearShells(); for (const k in HT) delete HT[k]; G.aegis = 0; G.over = 0; }
const pal = () => G.pal || PAL.blood;
const tgt = () => G.tgt || { x: P.x + Math.cos(P.face) * 220, y: P.y + Math.sin(P.face) * 220 };
const dm = () => (20 + 3.5 * P.lv) * .7;
/** slot 12 = attached to both LMB (1) and RMB (2) */
const idsAt = (slot: number) => Object.keys(INF).filter(id => W[id] && (INF[id] === slot || (INF[id] === 12 && (slot === 1 || slot === 2))));
export const FUS: Record<string, string> = {
  'chain+meteor': 'Thunderfall', 'chain+frost': 'Cryoshock', 'chain+well': 'StormCore', 'chain+seek': 'ArcOrbs', 'chain+shock': 'Tempest', 'aegis+chain': 'Faraday', 'bolt+chain': 'PlasmaArc', 'chain+spear': 'Lightlance',
  'frost+meteor': 'Glacier', 'meteor+well': 'Collapse', 'meteor+seek': 'Starfall', 'meteor+shock': 'Cataclysm', 'aegis+meteor': 'BulwarkFall', 'bolt+meteor': 'CometVolley', 'meteor+spear': 'Skypiercer',
  'frost+well': 'ColdSingularity', 'frost+seek': 'SnowSeekers', 'frost+shock': 'Shatterwave', 'aegis+frost': 'IceAegis', 'bolt+frost': 'IcicleVolley', 'frost+spear': 'Frostlance',
  'seek+well': 'EventHorizon', 'shock+well': 'GravityWave', 'aegis+well': 'Anchor', 'bolt+well': 'BentBolts', 'spear+well': 'TetherLance',
  'seek+shock': 'PulseOrbs', 'aegis+seek': 'GuardianOrbs', 'bolt+seek': 'SwarmVolley', 'seek+spear': 'HunterLances',
  'aegis+shock': 'Repulsor', 'bolt+shock': 'RippleBolts', 'shock+spear': 'QuakeLance', 'aegis+bolt': 'OverchargeVolley', 'aegis+spear': 'ValorLance', 'bolt+spear': 'Barrage',
};
const fusName = (ids: string[]) => FUS[ids.slice().sort().join('+')];
export function infMap() { const m: Record<string, string> = {}; for (let s = 1; s <= 9; s++) { const ids = idsAt(s); if (!ids.length) continue; m[String(s)] = fusName(ids) || ids.map(id => WD.find(x => x.id === id)!.n.split(' ')[0]).join('+'); } return m; }

function chainFrom(x: number, y: number, d: number, jumps: number, pl: string[] = [], fx0 = P.x, fy0 = P.y) {
  const hit = new Set<any>(); let px = fx0, py = fy0, cx = x, cy = y;
  for (let j = 0; j < jumps; j++) {
    let best: any = null, bd = (j ? 230 : 280) ** 2; for (const e of E) { if (e.dead || hit.has(e)) continue; const dd = (e.x - cx) ** 2 + (e.y - cy) ** 2; if (dd < bd) { bd = dd; best = e; } }
    if (!best) { if (!j) { ARC.push({ x1: px, y1: py, x2: cx, y2: cy, t: .3, seed: Math.random() * 99 }); ctx.fx.gnd(cx, cy, 50, pal().core, .8, 1, .2, 0, 0, 1.2); ctx.fx.burst(cx, 10, cy, 8, 220, .4, 8, pal().hot, 2, .6); } break; }
    hit.add(best); ARC.push({ x1: px, y1: py, x2: best.x, y2: best.y, t: .3, seed: Math.random() * 99 });
    hurt(best, d * Math.pow(.88, j), px, py, 40); ctx.fx.burst(best.x, best.r, best.y, 6, 240, .35, 8, pal().hot, 2, .6); pop(best.x, best.y, 26, pal(), .2); if (j === 0 || j === jumps - 1) payload(best.x, best.y, pl, d);
    px = best.x; py = best.y; cx = best.x; cy = best.y;
  }
}
/** frost overlay on an enemy: ice ring, snowflake mark and crystal shards around it (k = how frozen, 0..1) */
function iceFx(e: any, k: number) { const f = ctx.fx, p = pal(); f.gnd(e.x, e.y, e.r * 1.35, p.hot, .35 * k, 1, .3, 0, 0, 1.1); f.gnd(e.x, e.y, e.r * 1.8, p.mid, .3 * k, 2, 0, e.id, 0, 1); for (let i = 0; i < 3; i++) { const a = i * 2.1 + e.id; f.p(e.x + Math.cos(a) * e.r * .9, e.r * .6, e.y + Math.sin(a) * e.r * .9, 0, 0, 0, .09, 10 + e.r * .3, p.hot, 5 + ((e.id * 7 + i) % 10) / 10, 0, 0, .8 * k); } }
function iceShards(x: number, y: number, n: number, sp: number) { const f = ctx.fx, p = pal(); for (let q = 0; q < n; q++) { const a = Math.random() * TAU, v = sp * (.4 + Math.random() * .8); f.p(x, 12, y, Math.cos(a) * v, 80 + Math.random() * 220, Math.sin(a) * v, 1.1, 10 + Math.random() * 12, p.hot, 5 + Math.random() * .95, .6, -300, 1); } }
const room = () => ARC.length < 30 && MET.length < 14 && ZN.length < 10 && ORB.length < 40 && PRJ.length < 80 && RG.length < 14 && SKY.length < 24;
function addMeteor(x: number, y: number, R: number, d: number, pl: string[], big = false) { if (room()) MET.push({ x, y, t: 0, fall: big ? .95 : .5, R, d, pl, landed: false, big }); }
function addZone(k: string, x: number, y: number, R: number, dur: number, d: number, pl: string[], big = false) { if (room()) { ZN.push({ k, x, y, R, t: 0, dur, d, tk: 0, pl, storm: pl.includes('chain'), big }); if (k === 'freeze') for (const e of E) { if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (R + e.r) ** 2) { e.slow = 1; if (e.type < 4) e.hold = Math.max(e.hold || 0, .6); } } } }
function addProj(kind: string, x: number, y: number, a: number, sp: number, life: number, d: number, w: number, pl: string[]) { if (!room()) return null; const o: any = { kind, x, y, a, sp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, d, w, pl, hit: new Set<number>(), wait: 0 }; PRJ.push(o); return o; }
function addOrb(x: number, y: number, a: number, d: number, pl: string[], sp = 420) { if (room()) ORB.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 2.4, d, pl, hist: [] as number[] }); }
function addRing(x: number, y: number, max: number, d: number, pl: string[], start = 0) { if (!room()) return null; const o: any = { x, y, r: start, max, d, pl, hit: new Set<number>() }; RG.push(o); return o; }
function addSky(k: string, x: number, y: number, delay: number, d: number, pl: string[]) { if (room()) SKY.push({ k, x, y, delay, t: 0, d, pl, done: false }); }
/** one infusion fired from (ox,oy) toward (tx,ty); `pl` = the other infusions on the same technique; ch>1 = RMB-charged version */
function fire(id: string, L: number, d: number, ox: number, oy: number, tx: number, ty: number, ang: number, pl: string[], ch = 1) {
  const big = ch > 1, k = Math.min(1, (ch - 1) / 1.6);
  if (id === 'chain') { if (!big) chainFrom(tx, ty, d, 3 + L, pl, ox, oy); else { const n = 3 + Math.round(k * 4); for (let i = 0; i < n; i++) addSky('bolt', tx + (i ? rnd(-140, 140) : 0), ty + (i ? rnd(-140, 140) : 0), i * .11, d * 1.4, pl); } }
  else if (id === 'meteor') { if (!big) { const n = 1 + Math.floor(L / 3); for (let i = 0; i < n; i++) addMeteor(tx + (i ? rnd(-60, 60) : 0), ty + (i ? rnd(-60, 60) : 0), 78 + 5 * L, d * 3.4, pl); } else addMeteor(tx, ty, 140 + 70 * k + 5 * L, d * (6 + 3 * k), pl, true); }
  else if (id === 'frost') { if (!big) addZone('frost', tx, ty, 115 + 6 * L, 2.4 + .2 * L, d * .3, pl); else addZone('freeze', tx, ty, 190 + 70 * k + 6 * L, 1.7, d * 3, pl, true); }
  else if (id === 'well') { if (!big) addZone('well', tx, ty, 140 + 7 * L, 1.8 + .15 * L, d * 1.6, pl); else addZone('well', tx, ty, 230 + 70 * k + 7 * L, 2.6, d * 4.5, pl, true); }
  else if (id === 'seek') { if (!big) { const n = 2 + L; for (let i = 0; i < n; i++) addOrb(ox, oy, ang + (i - (n - 1) / 2) * .35, d * 1.1, pl); } else { const n = 6 + Math.round(k * 6) + Math.floor(L / 2); for (let i = 0; i < n; i++) { const a = i / n * TAU; addOrb(tx + Math.cos(a) * 40, ty + Math.sin(a) * 40, a, d * 1.2, pl, 520); } } }
  else if (id === 'shock') { if (!big) { const g = addRing(tx, ty, 170 + 8 * L, d * 1.2, pl); if (g) g.stun = true; }
    else if (TW.length < 6) { const dist = 560 + 120 * k; TW.push({ x: ox, y: oy, a: ang, r: 40, max: dist, spread: 1.0 + .5 * k, d: d * 1.8, pl, hit: new Set<number>(), done: false }); } }
  else if (id === 'aegis') { const dur = big ? 3 + .5 * L + 1.2 * k : 1.5 + .3 * L; G.aegis = Math.max(G.aegis, dur); G.over = Math.max(G.over, dur); gush(P.x, P.y, pal(), 14, 220); if (big) { G.abT = Math.max(G.abT || 0, dur); G.abD = d * 3.5; } }
  else if (id === 'bolt') { if (!big) { const n = 3 + Math.floor(L / 2); for (let i = 0; i < n; i++) addProj('bolt', ox, oy, ang + (i - (n - 1) / 2) * .12, 1000, .55, d * .7, 12, pl); }
    else { const c = Math.cos(ang), s = Math.sin(ang), Ln = 900, w = 26 + 14 * k; BM.push({ x1: ox, y1: oy, x2: ox + c * Ln, y2: oy + s * Ln, t: 0, w }); lensPulse(ox + c * 300, oy + s * 300, 240, .3, .4); V.shake = Math.max(V.shake, .4);
      for (const e of E) { if (e.dead) continue; const ex = e.x - ox, ey = e.y - oy, al = ex * c + ey * s; if (al < 0 || al > Ln + e.r) continue; if (Math.abs(-ex * s + ey * c) < e.r + w) { hurt(e, d * (3 + 2 * k), ox, oy, 200); ctx.fx.burst(e.x, e.r, e.y, 8, 300, .4, 8, pal().hot, 2, .6); payload(e.x, e.y, pl, d); } } } }  // railgun: one beam through everything in line
  else if (id === 'spear') { if (!big) { const n = 3 + Math.floor(L / 2), nx = -Math.sin(ang), nz = Math.cos(ang);   // spears line up beside you, hover, then launch one after another at your aim
      for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 34, o = addProj('spear', ox + nx * off - Math.cos(ang) * 24, oy + nz * off - Math.sin(ang) * 24, ang, 1050, .75, d * .9, 16, pl); if (o) o.wait = .1 + i * .06; } }
    else { const n = 7 + Math.round(k * 5), R0 = 170 + 40 * k;   // spiral rain closing inward, finished by one big spear in the centre
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = R0 * (1 - i / n); addSky('spear', tx + Math.cos(a) * r, ty + Math.sin(a) * r, i * .07, d * 1.4, pl); } addSky('spear', tx, ty, n * .07 + .1, d * 3.2, pl); SKY[SKY.length - 1] && (SKY[SKY.length - 1].big = true); } }
}
let DEPTH = 0;
/** fusion: every impact of an infusion also triggers the technique's other infusions there (small, never recursive) */
function payload(x: number, y: number, pl: string[] | undefined, d: number) {
  if (!pl || !pl.length || DEPTH > 0 || !room()) return; DEPTH++;
  for (const id of pl) { if (!W[id]) continue; const L = Math.max(1, W[id].lv - 1); if (id === 'aegis') { G.aegis = Math.max(G.aegis, .6); G.over = Math.max(G.over, .6); continue; } const a = Math.random() * TAU; fire(id, L, d * .45, x, y, x + Math.cos(a) * 60, y + Math.sin(a) * 60, a, []); }
  DEPTH--;
}

/** a technique was just used in `slot`: fire every infusion attached to it at the aim point. Slot 2 released after a RMB hold = charged version */
export function fuseCast(slot: number) {
  const ids = idsAt(slot); if (!ids.length) return; const T = tgt(), ang = Math.atan2(T.y - P.y, T.x - P.x), ch = slot === 2 && G.spReq && G.cm2 > 1 ? G.cm2 : 1;
  const amp = ids.includes('aegis') && ids.length > 1 ? 1.35 : 1;
  for (const id of ids) { const L = W[id].lv; fire(id, L, dm() * (1 + .25 * (L - 1)) * amp, P.x, P.y, T.x, T.y, ang, ids.filter(k => k !== id), ch); }
}
/** every frame the LMB channel is held: each infusion becomes a sustained stream. returns a damage multiplier for the channel itself */
/** the more infusions you carry the dimmer each one draws, so mixing never blows the screen out */
const infAm = () => { let n = 0; for (const k in W) n++; return Math.max(.5, 1 / (1 + .16 * Math.max(0, n - 1))); };
export function fuseHold(dt: number, ang: number, aim: { x: number; y: number }, m: number): number { const f = ctx.fx, a0 = f.am; f.am = a0 * infAm(); try { return fuseHoldIn(dt, ang, aim, m); } finally { f.am = a0; } }
function fuseHoldIn(dt: number, ang: number, aim: { x: number; y: number }, m: number): number {
  const ids = idsAt(1); if (!ids.length) return 1; let fm = 1; const fx = ctx.fx, p = pal(), T = performance.now() * .001;
  const c = Math.cos(ang), s = Math.sin(ang), tick = (k: string, every: number) => { HT[k] = (HT[k] || 0) - dt; if (HT[k] > 0) return false; HT[k] = every; return true; };
  for (const id of ids) { const L = W[id].lv, d = dm() * (1 + .25 * (L - 1)) * m * (ids.includes('aegis') && ids.length > 1 ? 1.35 : 1), pl = ids.filter(k => k !== id);
    if (id === 'chain') { const Ln = Math.min(560, Math.hypot(aim.x - P.x, aim.y - P.y) + 60), ex = P.x + c * Ln, ey = P.y + s * Ln; plasma(P.x + c * 30, 22, P.y + s * 30, ex, 22, ey, 7 * m, p, .9 * m, 26, 1); fx.p(ex, 22, ey, 0, 0, 0, .1, 22 * m, p.hot, 0, 0, 0, .7 * m);
      if (tick(id, .14)) { const c2 = E.filter(e => { if (e.dead) return false; const ex2 = e.x - P.x, ey2 = e.y - P.y, al = ex2 * c + ey2 * s; return al > 30 && al < Ln && Math.abs(-ex2 * s + ey2 * c) < e.r + 70; }).slice(0, 2); for (const e of c2) { hurt(e, d * .5, P.x, P.y, 20); chainFrom(e.x, e.y, d * .4, 2, pl, e.x, e.y); } } }
    else if (id === 'meteor') { if (tick(id, .16)) addMeteor(aim.x + rnd(-90, 90), aim.y + rnd(-90, 90), 40 + 2 * L, d * 1.1, pl); fx.gnd(aim.x, aim.y, 100, p.mid, .25, 0, 0, 0, 0, .6); }
    else if (id === 'frost') { const reach = 520, wd = .38; for (const e of E) { if (e.dead) continue; const ex = e.x - P.x, ey = e.y - P.y, al = ex * c + ey * s; if (al > 20 && al < reach && Math.abs(-ex * s + ey * c) < al * wd + e.r) { e.slow = .85; e.frz = (e.frz || 0) + dt; iceFx(e, Math.min(1, e.frz / 1.1)); fx.gnd(e.x, e.y, e.r * (2.1 - .8 * Math.min(1, e.frz / 1.1)), p.hot, .3 * Math.min(1, e.frz / 1.1), 1, .3, 0, 0, 1.1); if (Math.random() < .3) fx.p(e.x, e.r, e.y, rnd(-30, 30), 60, rnd(-30, 30), .6, 12, p.hot, 5 + Math.random() * .95, .5, -60, 1);
          if (e.frz > 1.1) { e.frz = 0; if (e.type < 4) e.hold = Math.max(e.hold || 0, .7); hurt(e, d * 1.6, P.x, P.y, 60); iceShards(e.x, e.y, 14, 320); pop(e.x, e.y, 36, p, .3); payload(e.x, e.y, pl, d); } } }
      for (const sd of [-1, 1]) fx.rib([P.x + c * 30, 20, P.y + s * 30, P.x + c * reach - s * sd * reach * wd, 20, P.y + s * reach + c * sd * reach * wd], 5, 1, p.core, .6 * m, 0, 1);
      for (let i = 0; i < 4; i++) { const al = Math.random() * reach, lat = (Math.random() - .5) * 2 * al * wd; fx.p(P.x + c * al - s * lat, 20, P.y + s * al + c * lat, c * 160, 20, s * 160, .6, 10, p.hot, 4, 1, 0, m); }
      for (let i = 0; i < 3; i++) { const al = Math.random() * reach, lat = (Math.random() - .5) * 2 * al * wd; fx.p(P.x + c * al - s * lat, 16, P.y + s * al + c * lat, c * 150, 15, s * 150, .8, 44 + al * .08, p.mid, 0, 1.2, 0, .22 * m); }   // frost mist
      for (let i = 0; i < 2; i++) { const al = 40 + Math.random() * reach * .9, lat = (Math.random() - .5) * 2 * al * wd * .8; fx.p(P.x + c * al - s * lat, 18, P.y + s * al + c * lat, c * 260, 10, s * 260, .5, 12, p.hot, 5 + Math.random() * .95, .5, 0, m); }   // ice crystals flying with the spray
      fx.gnd(P.x + c * 20, P.y + s * 20, 48, p.core, .3 * m, 1, .3, 0, 0, 1.1); }
    else if (id === 'well') { for (const e of E) { if (e.dead) continue; const dx = aim.x - e.x, dy = aim.y - e.y, dd = Math.hypot(dx, dy) || 1; if (dd < 170 + e.r) { const f = (e.type === 4 ? 40 : 210) * dt; e.x += dx / dd * f; e.y += dy / dd * f; } }
      blackHole(aim.x, aim.y, 38, p, T); lens(aim.x, aim.y, 130, .22 * m); fx.gnd(aim.x, aim.y, 80, p.core, .7, 5, .5, 0, 0, 1.2); if (tick(id + 'd', .3)) { for (const e of E) { if (!e.dead && (e.x - aim.x) ** 2 + (e.y - aim.y) ** 2 < (110 + e.r) ** 2) hurt(e, d * .3, aim.x, aim.y, 0); } if (pl.length) payload(aim.x, aim.y, pl, d); } }
    else if (id === 'seek') { if (tick(id, .32)) addOrb(P.x, P.y, ang + rnd(-.25, .25), d * .9, pl); }
    else if (id === 'shock') { if (tick(id, .4)) { const g = addRing(aim.x, aim.y, 120 + 4 * L, d * .7, pl); if (g) { g.inv = true; g.r = g.max; } } }
    else if (id === 'aegis') { G.aegis = Math.max(G.aegis, .4); G.over = Math.max(G.over, .4); fm *= 1.35; if (tick(id, .6)) { addRing(P.x, P.y, 160, d * .8, []); } }
    else if (id === 'bolt') { if (tick(id, .1)) addProj('bolt', P.x, P.y, ang + rnd(-.07, .07), 1100, .5, d * .55, 12, pl); }
    else if (id === 'spear') { if (tick(id, .34) && TH.length < 6) TH.push({ x: P.x, y: P.y, a: ang, t: 0, L: 420 + 40 * L, off: (HT.sp = -(HT.sp || 1)) * 16, d: d * 1.7, pl, done: false }); }
  }
  return fm * (ids.length >= 2 ? 1.1 : 1);
}

export function tickFuse(dt: number) { const f = ctx.fx, a0 = f.am; f.am = a0 * infAm(); try { tickFuseIn(dt); } finally { f.am = a0; } }
function tickFuseIn(dt: number) {
  tickShells(dt);
  const fx = ctx.fx, p = pal(), play = G.state === 'play' && dt > 0, T = performance.now() * .001;
  if (play) { if (G.aegis > 0) G.aegis -= dt; if (G.over > 0) G.over -= dt; }
  if (G.aegis > 0) { const ea = Math.min(1, G.aegis * 2); fx.gnd(P.x, P.y, 70, p.core, .25 * ea, 1, .3, 0, 0, 1.1); dome(P.x, P.y, 60, ea, p); if (play) { HT.az = (HT.az || 0) - dt; if (HT.az <= 0) { HT.az = .5; for (const e of E) { if (!e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < (120 + e.r) ** 2) hurt(e, dm() * .3, P.x, P.y, 90); } } } }
  if (play && G.abT > 0) { G.abT -= dt; if (G.abT <= 0) { RG.push({ x: P.x, y: P.y, r: 0, max: 280, d: G.abD || 0, pl: [], hit: new Set<number>() }); lensPulse(P.x, P.y, 380, .4, .6, true); V.shake = Math.max(V.shake, .6); snd.boom(); } }
  if (G.rdown && G.c2 > .25 && play) { const f = Math.min(1, G.c2 / 1.1), t2 = tgt(), pa = Math.atan2(t2.y - P.y, t2.x - P.x), pc = Math.cos(pa), ps = Math.sin(pa);
    for (const id of idsAt(2)) { const a = .12 + .22 * f;   // thin, quiet, element-specific telegraphs
      if (id === 'chain') { fx.gnd(t2.x, t2.y, 40 + 60 * f, p.core, a, 1, .3, 0, 0, 1.1); for (let q = 0; q < 3; q++) { const an = T * 3 + q * 2.1; fx.p(t2.x + Math.cos(an) * (30 + 50 * f), 18, t2.y + Math.sin(an) * (30 + 50 * f), 0, 0, 0, .08, 12, p.hot, 2, 0, 0, a * 2); } }
      else if (id === 'meteor') { fx.gnd(t2.x, t2.y, 70 + 80 * f, p.core, a, 1, .3, 0, 0, 1.1); fx.gnd(t2.x, t2.y, (70 + 80 * f) * (1 - .5 * f), p.hot, a * .8, 1, .3, 0, 0, 1.1); }
      else if (id === 'frost') { fx.gnd(t2.x, t2.y, 90 + 90 * f, p.mid, a * .8, 0, 0, 0, 0, .8); if (Math.random() < .5) { const an = Math.random() * TAU, r = Math.random() * (90 + 90 * f); fx.p(t2.x + Math.cos(an) * r, 60, t2.y + Math.sin(an) * r, 0, -50, 0, .7, 6, p.hot, 2, .3, 0, .6); } }
      else if (id === 'well') { fx.gnd(t2.x, t2.y, 100 + 100 * f, p.mid, a * .8, 0, 0, 0, 0, .8); const an = Math.random() * TAU, r = 100 + 100 * f; fx.p(t2.x + Math.cos(an) * r, 8, t2.y + Math.sin(an) * r, -Math.cos(an) * r * 1.6, 0, -Math.sin(an) * r * 1.6, .6, 6, p.hot, 2, 0, 0, .6); }
      else if (id === 'seek') { const n = 6 + Math.round(f * 6); for (let q = 0; q < n; q++) { const an = q / n * TAU + T; fx.p(t2.x + Math.cos(an) * 36, 14, t2.y + Math.sin(an) * 36, 0, 0, 0, .08, 9, p.hot, 0, 0, 0, a * 3); } }
      else if (id === 'shock') { const sp = 1 + .5 * f, R2 = 300 + 280 * f; for (const sg of [-.5, .5]) fx.rib([P.x + pc * 40, 6, P.y + ps * 40, P.x + Math.cos(pa + sg * sp) * R2, 6, P.y + Math.sin(pa + sg * sp) * R2], 2, 1, p.core, a * 1.2, 0, 1); const arc: number[] = []; for (let q = 0; q <= 10; q++) { const an = pa + (q / 10 - .5) * sp; arc.push(P.x + Math.cos(an) * R2, 6, P.y + Math.sin(an) * R2); } fx.rib(arc, 3, 3, p.core, a * 1.2, 0, 0); }
      else if (id === 'aegis') { fx.gnd(P.x, P.y, 55 + 25 * f, p.core, a, 1, .3, 0, 0, 1.1); }
      else if (id === 'bolt') { const bx = P.x + pc * 50, bz = P.y + ps * 50; fx.rib([bx, 20, bz, P.x + pc * (300 + 500 * f), 20, P.y + ps * (300 + 500 * f)], 2, 1, p.core, a, 0, 1); fx.p(bx, 20, bz, 0, 0, 0, .08, 10 + 22 * f, p.hot, 0, 0, 0, .5 + .4 * f); for (let q = 0; q < 2; q++) { const an = T * 6 + q * 3.14, r = 22 * (1 - f * .5); fx.p(bx + Math.cos(an) * r, 20, bz + Math.sin(an) * r, 0, 0, 0, .06, 6, p.hot, 2, 0, 0, .8); } }
      else if (id === 'spear') { const n = 7 + Math.round(f * 5), R0 = 170 + 40 * f; for (let q = 0; q < n; q++) { const an = q * 2.4, r = R0 * (1 - q / n); fx.gnd(t2.x + Math.cos(an) * r, t2.y + Math.sin(an) * r, 26, p.core, a * 1.3, 1, .3, 0, 0, 1.1); } fx.gnd(t2.x, t2.y, 50 + 40 * f, p.hot, a * 1.4, 1, .3, 0, 0, 1.1); fx.gnd(t2.x, t2.y, R0 + 20, p.mid, a * .6, 0, 0, 0, 0, .7); } } }
  // sky strikes (storm bolts / falling spears) and railgun beams
  for (let i = SKY.length - 1; i >= 0; i--) { const q = SKY[i]; if (play) q.t += dt; const t = q.t - q.delay; if (t < 0) { fx.gnd(q.x, q.y, 34, p.core, .5, 1, .3, 0, 0, 1.1); continue; } const u = Math.min(1, t / .14);
    if (u < 1) { if (q.k === 'bolt') plasma(q.x, 900 * (1 - u), q.y, q.x, 0, q.y, 12, p, 1, 40, 1); else { const h = 900 * (1 - u), wd = q.big ? 26 : 15;   // a real falling spear: thick glowing shaft, bright head, ground mark growing underneath
      fx.rib([q.x, h + 330, q.y, q.x, h + 20, q.y], wd * 1.8, wd * 1.8, p.mid, .3, 6, 0); fx.rib([q.x, h + 300, q.y, q.x, h + 30, q.y], wd, wd, p.core, .85, 6, 0);
      fx.p(q.x, h, q.y, 0, 0, 0, .1, wd * 2.6, p.hot, 4, 0, 0, 1); fx.p(q.x, h, q.y, 0, 0, 0, .1, wd * 3.2, p.mid, 0, 0, 0, .5); fx.gnd(q.x, q.y, 14 + (q.big ? 70 : 40) * u, p.core, .5 * u, 1, .3, 0, 0, 1.1); } }
    else { if (!q.done) { q.done = true; if (q.k === 'bolt') chainFrom(q.x, q.y, q.d, 2, q.pl, q.x, q.y); else { for (const e of E) { if (!e.dead && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < ((q.big ? 105 : 60) + e.r) ** 2) hurt(e, q.d, q.x, q.y, q.big ? 260 : 140); } payload(q.x, q.y, q.pl, q.d); } lensPulse(q.x, q.y, 120, .2, .35); fx.burst(q.x, 10, q.y, 12, 320, .5, 8, p.hot, 2, .7); snd.hit(); }
      const fa = 1 - Math.min(1, (t - .14) / .45); if (q.k === 'spear') { const H2 = q.big ? 240 : 160, wd = q.big ? 20 : 12; fx.rib([q.x, 0, q.y, q.x, H2, q.y], wd * 1.6, wd * 1.6, p.mid, .3 * fa, 6, 0); fx.rib([q.x, 0, q.y, q.x, H2, q.y], wd, wd, p.core, .9 * fa, 6, 0); fx.p(q.x, H2, q.y, 0, 0, 0, .1, wd * 2.4, p.hot, 4, 0, 0, fa); } fx.gnd(q.x, q.y, 50 * (2 - fa), p.core, .6 * fa, 1, .3, 0, 0, 1.1); if (t > .6) SKY.splice(i, 1); } }
  for (let i = BM.length - 1; i >= 0; i--) { const b = BM[i]; if (play) b.t += dt; const u = b.t / .45, fa = 1 - u; if (fa <= 0) { BM.splice(i, 1); continue; } const sh = .35 + .65 * fa, pts = [b.x1, 22, b.y1, (b.x1 + b.x2) / 2, 22, (b.y1 + b.y2) / 2, b.x2, 22, b.y2], dx = b.x2 - b.x1, dz = b.y2 - b.y1;
    fx.rib(pts, b.w * 2.2 * sh, b.w * 2.2 * sh, p.mid, .3 * fa, 6, 0);                      // soft outer glow
    fx.rib(pts, b.w * 1.1 * sh, b.w * 1.1 * sh, p.core, .8 * fa, 6, 0);                     // body
    fx.rib(pts, b.w * .35 * sh, b.w * .35 * sh, p.hot, fa, 0, 0);                            // hot core
    plasma(b.x1, 22, b.y1, b.x2, 22, b.y2, b.w * .22, p, .6 * fa, 8, 0);                    // thin crackle along the body
    if (play) for (let q = 0; q < 4; q++) { const t = Math.random(); fx.p(b.x1 + dx * t, 22, b.y1 + dz * t, rnd(-70, 70), rnd(20, 90), rnd(-70, 70), .5, 8, p.hot, 2, 1.5, 0, fa); }
    fx.p(b.x1, 22, b.y1, 0, 0, 0, .1, 34 * fa, p.hot, 0, 0, 0, .8 * fa); lens((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, 260, .12 * fa); }
  // lightning flashes
  for (let i = ARC.length - 1; i >= 0; i--) { const a = ARC[i]; if (play) a.t -= dt; const al = Math.min(1, a.t * 6); beam(a.x1, a.y1, a.x2, a.y2, p, a.seed + Math.floor(T * 20), al, 9);
    fx.rib([a.x1, 22, a.y1, a.x2, 22, a.y2], 3, 3, p.hot, al, 1, 0); fx.p(a.x2, 22, a.y2, 0, 0, 0, .1, 40, p.hot, 2, 0, 0, al); if (a.t <= 0) ARC.splice(i, 1); }
  // meteors
  for (let i = MET.length - 1; i >= 0; i--) { const m = MET[i]; if (play) m.t += dt; const u = Math.min(1, m.t / m.fall);
    if (u < 1) { const h = 560 * Math.pow(1 - u, 2); fx.gnd(m.x, m.y, m.R * (.4 + .6 * u), p.core, .5 * u + .2, 1, u, 0, 0, 1.2); fx.gnd(m.x, m.y, m.R, p.mid, .25, 0, 0, 0, 0, .8);
      fx.rib([m.x - 60 * (1 - u), h + 220 * (1 - u), m.y - 30 * (1 - u), m.x, h, m.y], 34, 8, p.mid, .7, 2, 0); fx.p(m.x, h, m.y, 0, 0, 0, .1, 90, p.mid, 0, 0, 0, .8); fx.p(m.x, h, m.y, 0, 0, 0, .1, 46, p.hot, 0, 0, 0, 1); }
    else if (!m.landed) { m.landed = true; for (const e of E) { if (e.dead) continue; if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 < (m.R + e.r) ** 2) hurt(e, m.d, m.x, m.y, 240); }
      fx.burst(m.x, 14, m.y, 40, 520, .8, 12, p.core, 2, .8); fx.burst(m.x, 14, m.y, 20, 760, .5, 7, p.hot, 2, .9); addShock(m.x, m.y, 10, m.R * 5, .9, .5); V.shake = Math.max(V.shake, .35); snd.boom(); payload(m.x, m.y, m.pl, m.d / 3);
      lensPulse(m.x, m.y, m.R * 2, .35, .5); if (m.big) { V.shake = Math.max(V.shake, .6); addZone('burn', m.x, m.y, m.R * .9, 3.2, m.d * .05, []); for (let q = 0; q < 30; q++) { const a = Math.random() * TAU, sp = 200 + Math.random() * 520; fx.p(m.x, 14, m.y, Math.cos(a) * sp, 100 + Math.random() * 300, Math.sin(a) * sp, 1.3, 14 + Math.random() * 14, p.hot, 5 + Math.random() * .95, .6, -260, 1); } } }
    if (m.landed) { const k = (m.t - m.fall) / .5; ringBurst(m.x, m.y, m.R * 1.2, Math.min(1, k), p); if (k >= 1) MET.splice(i, 1); } }
  // zones: frost / freeze nova / gravity well / singularity / burning ground
  for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; if (play) z.t += dt; const al = Math.min(1, z.t * 5, (z.dur - z.t) * 3 + .3), K = z.k;
    if (K === 'frost' || K === 'freeze') { spikes(z.x, z.y, z.R * .95, K === 'freeze' ? 22 : 12, Math.min(1, z.t * 3), p, 3, K === 'freeze' ? 95 : 55, true, .7 * al); fx.gnd(z.x, z.y, z.R * .9, p.mid, .3 * al, 8, T * .3, 2, 0, .5);
      for (let q = 0; q < 3; q++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * z.R; fx.p(z.x + Math.cos(a) * r, 100 + Math.random() * 60, z.y + Math.sin(a) * r, rnd(-10, 10), -45, rnd(-10, 10), 1.8, 5 + Math.random() * 4, p.hot, 0, 0, 0, .55 * al); }   // slow snow
      fx.gnd(z.x, z.y, z.R * 1.1, p.mid, .25 * al, 0, 0, 0, 0, .6); fx.gnd(z.x, z.y, z.R, p.core, .8 * al, 1, .3, 0, 0, .9); sigil(z.x, z.y, z.R * .85, p, .6 * al, 3, T * .5); if (Math.random() < .7) { const a = Math.random() * TAU, r = Math.random() * z.R; fx.p(z.x + Math.cos(a) * r, 90, z.y + Math.sin(a) * r, rnd(-10, 10), -90, rnd(-10, 10), .9, 7, p.hot, 2, .3); }
      if (K === 'freeze') { lens(z.x, z.y, z.R, .15 * al, true); for (let q = 0; q < 2; q++) { const a = Math.random() * TAU, r = Math.random() * z.R; fx.p(z.x + Math.cos(a) * r, 2, z.y + Math.sin(a) * r, 0, 150 + Math.random() * 120, 0, .8, 16 + Math.random() * 12, p.hot, 5 + Math.random() * .95, .4, -200, al); } } }
    else if (K === 'well') { fx.gnd(z.x, z.y, z.R * 1.2, p.mid, .25 * al, 0, 0, 0, 0, .6); fx.gnd(z.x, z.y, z.R * .8, p.core, al, 5, z.t * .5, 0, 0, .9); fx.gnd(z.x, z.y, z.R, p.hot, .5 * al, 1, .3, 0, 0, 1); const a = Math.random() * TAU, r = z.R * (.6 + .4 * Math.random()); fx.p(z.x + Math.cos(a) * r, 10, z.y + Math.sin(a) * r, -Math.cos(a) * r * 2 - Math.sin(a) * 120, 0, -Math.sin(a) * r * 2 + Math.cos(a) * 120, .5, 7, p.hot, 2, 0);
      if (z.big) { blackHole(z.x, z.y, z.R * .42, p, T); } lens(z.x, z.y, z.R * (z.big ? 1.2 : .9), (z.big ? .4 : .2) * al); }
    else { fx.gnd(z.x, z.y, z.R, p.core, .5 * al, 0, 0, 0, 0, .8); fx.gnd(z.x, z.y, z.R * .9, p.hot, .35 * al, 1, .3, 0, 0, .9); for (let q = 0; q < 3; q++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * z.R; fx.p(z.x + Math.cos(a) * r, 4, z.y + Math.sin(a) * r, rnd(-20, 20), 130 + Math.random() * 160, rnd(-20, 20), .9, 22 + Math.random() * 16, p.mid, 0, .6, 0, .7 * al); fx.p(z.x + Math.cos(a) * r, 6, z.y + Math.sin(a) * r, 0, 200, 0, .7, 8, p.hot, 2, 1, 0, al); } lens(z.x, z.y, z.R, .25 * al, true); }
    if (play) { z.tk -= dt; const tick = z.tk <= 0; if (tick) z.tk = z.storm ? .25 : .4; let first = true;
      for (const e of E) { if (e.dead) continue; const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > z.R + e.r) continue;
        if (K === 'frost') { e.slow = .5; iceFx(e, Math.min(1, z.t / 1.2) * .7); if (tick) hurt(e, z.d, z.x, z.y, 0); }
        else if (K === 'freeze') { e.slow = 1; iceFx(e, 1); if (e.type < 4) e.hold = Math.max(e.hold || 0, .25); if (tick) hurt(e, z.d * .15, z.x, z.y, 0); }
        else if (K === 'burn') { e.slow = Math.max(e.slow || 0, .3); if (tick) { hurt(e, z.d, z.x, z.y, 0); e.bleed = Math.max(e.bleed || 0, 1); } }
        else { const f = (e.type === 4 ? 40 : 230) * (z.big ? 1.8 : 1) * dt; e.x += dx / d * f; e.y += dy / d * f; if (z.storm && tick && first) { first = false; ARC.push({ x1: z.x, y1: z.y, x2: e.x, y2: e.y, t: .25, seed: Math.random() * 99 }); hurt(e, z.d * .35, z.x, z.y, 0); } } }
      if (z.t >= z.dur) { if (K === 'burn') { ZN.splice(i, 1); continue; } const R = z.R * (K === 'well' ? 1.15 : 1.1); for (const e of E) { if (e.dead) continue; if ((e.x - z.x) ** 2 + (e.y - z.y) ** 2 < (R + e.r) ** 2) hurt(e, K === 'frost' ? dm() * 1.2 : z.d, z.x, z.y, K === 'well' ? 260 : 120); }
        fx.burst(z.x, 12, z.y, 36, 420, .7, 10, p.core, 2, .8); fx.burst(z.x, 12, z.y, 18, 640, .4, 6, p.hot, 2, .9); if (K === 'frost' || K === 'freeze') { iceShards(z.x, z.y, K === 'freeze' ? 34 : 16, R * 2.2); for (const e of E) { if (!e.dead && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 < (R + e.r) ** 2) iceShards(e.x, e.y, 5, 260); } }
        addShock(z.x, z.y, 10, R * 4, .8, .5); V.shake = Math.max(V.shake, z.big ? .6 : .3); snd.boom(); if (z.big) lensPulse(z.x, z.y, R * 1.4, .4, .6);
        RG.push({ x: z.x, y: z.y, r: R * .9, max: R * 1.01, d: 0, pl: [], hit: new Set<number>() }); payload(z.x, z.y, z.pl, z.d); ZN.splice(i, 1); } } }
  // shock rings (outward, or collapsing inward when g.inv) and tremor waves
  for (let i = RG.length - 1; i >= 0; i--) { const g = RG[i]; if (play) g.r += (g.inv ? -520 : 760) * dt; if (g.r < 0 && !g.inv) continue; const rp = Math.max(0, g.r) / g.max, fa = g.inv ? .25 + .55 * (1 - rp) : (1 - rp) * .9; ringBurst(g.x, g.y, g.max, g.inv ? 1 - rp * .9 : rp, p); fx.gnd(g.x, g.y, Math.max(2, g.r), p.core, fa, 1, .3, 0, 0, 1.1); if (g.stun) fx.gnd(g.x, g.y, Math.max(2, g.r - 34), p.mid, fa * .5, 1, .3, 0, 0, 1.1);
    if (g.inv) { const r0 = Math.max(4, g.r);
      for (let e2 = 1; e2 <= 2; e2++) fx.gnd(g.x, g.y, r0 + 38 * e2, p.mid, fa * .35 / e2, 1, .3, 0, 0, 1.1);                    // echo rings trailing behind the front
      fx.gnd(g.x, g.y, g.max * .22, p.core, .25 + .3 * (1 - rp), 5, T * .6, 0, 0, 1);                                              // swirling core on the ground
      for (let q2 = 0; q2 < 8; q2++) { const an = q2 / 8 * TAU + T * .9; fx.rib([g.x + Math.cos(an) * r0 * 1.0, 5, g.y + Math.sin(an) * r0 * 1.0, g.x + Math.cos(an + .28) * r0 * .62, 5, g.y + Math.sin(an + .28) * r0 * .62], 5, 1, p.core, .4 * fa, 0, 1); }   // spiral spokes
      if (play) for (let q2 = 0; q2 < 4; q2++) { const an = Math.random() * TAU, rr = r0 * (.9 + Math.random() * .5); fx.p(g.x + Math.cos(an) * rr, 8, g.y + Math.sin(an) * rr, -Math.cos(an) * 520, 0, -Math.sin(an) * 520, .35, 10, p.hot, 2, 0, 0, .8); }   // dust streaming inward
      lens(g.x, g.y, r0 * 1.1 + 30, .16 * fa, true); }
    if (play && g.d > 0) for (const e of E) { if (e.dead || g.hit.has(e.id)) continue; const dd = Math.hypot(e.x - g.x, e.y - g.y); if (Math.abs(dd - g.r) < e.r + 30) { g.hit.add(e.id); hurt(e, g.d, g.inv ? e.x * 2 - g.x : g.x, g.inv ? e.y * 2 - g.y : g.y, g.inv ? 170 : 300); if (g.stun && e.type < 4) e.hold = Math.max(e.hold || 0, .35); fx.burst(e.x, e.r, e.y, 6, 260, .35, 8, p.hot, 2, .6); } }
    if (g.inv ? g.r <= 0 : g.r >= g.max) { if (g.d > 0) payload(g.x, g.y, g.pl, g.d); if (g.inv) { fx.gnd(g.x, g.y, g.max * .35, p.hot, .7, 1, .3, 0, 0, 1.2); lensPulse(g.x, g.y, g.max * .8, .25, .4); fx.burst(g.x, 10, g.y, 14, 260, .5, 8, p.hot, 2, .6); } RG.splice(i, 1); } }
  for (let i = TW.length - 1; i >= 0; i--) { const w = TW[i]; if (play) w.r += 880 * dt; const rp = Math.min(1, w.r / w.max), fa = 1 - rp * .8, a0 = w.a - w.spread / 2, pts: number[] = [];
    for (let k = 0; k <= 16; k++) { const an = a0 + w.spread * k / 16, rr = w.r * (1 + .05 * Math.sin(k * 1.7 + T * 8)); pts.push(w.x + Math.cos(an) * rr, 14, w.y + Math.sin(an) * rr); }
    fx.rib(pts, 26, 26, p.mid, .22 * fa, 0, 1); fx.rib(pts, 8, 2, p.core, .55 * fa, 0, 1);
    for (let q2 = 0; q2 < 6; q2++) { const an = w.a + (q2 / 5 - .5) * w.spread * .9, r0 = Math.max(20, w.r - 260); fx.rib([w.x + Math.cos(an) * r0, 4, w.y + Math.sin(an) * r0, w.x + Math.cos(an) * w.r, 4, w.y + Math.sin(an) * w.r], 3, 1, p.core, .35 * fa, 0, 1); }
    { const fa2 = fa; fx.gnd(w.x, w.y, 60 + 30 * (1 - rp), p.core, .45 * fa2, 1, .3, 0, 0, 1.1);                                                        // origin ring
      const e1: number[] = [], e2: number[] = []; for (let k = 0; k <= 16; k++) { const an = a0 + w.spread * k / 16; e1.push(w.x + Math.cos(an) * (w.r - 70), 8, w.y + Math.sin(an) * (w.r - 70)); e2.push(w.x + Math.cos(an) * (w.r - 140), 8, w.y + Math.sin(an) * (w.r - 140)); }
      if (w.r > 150) { fx.rib(e1, 10, 10, p.mid, .3 * fa2, 6, 0); fx.rib(e2, 6, 6, p.mid, .18 * fa2, 6, 0); }                                          // echo fronts
      for (let k = 0; k < 4; k++) { const an = a0 + w.spread * (k + .5) / 4 + Math.sin(k * 5.1) * .08, wob: number[] = []; for (let q3 = 0; q3 <= 6; q3++) { const rr = Math.max(20, w.r - 320) + (w.r - Math.max(20, w.r - 320)) * q3 / 6; wob.push(w.x + Math.cos(an + Math.sin(q3 * 2 + k) * .02) * rr, 4, w.y + Math.sin(an + Math.sin(q3 * 2 + k) * .02) * rr); } fx.rib(wob, 9, 3, p.core, .4 * fa2, 6, 1); }   // fissures glowing behind the front
      lens(w.x + Math.cos(w.a) * w.r, w.y + Math.sin(w.a) * w.r, 150, .16 * fa2, true); }
    if (play && Math.random() < .9) { const an = a0 + Math.random() * w.spread; fx.p(w.x + Math.cos(an) * w.r, 10, w.y + Math.sin(an) * w.r, Math.cos(an) * 120, 150 + Math.random() * 120, Math.sin(an) * 120, .8, 14 + Math.random() * 10, p.mid, 5 + Math.random() * .95, .5, -300, .8 * fa); }   // debris kicked up
    if (play && Math.random() < .8) { const an = a0 + Math.random() * w.spread; fx.p(w.x + Math.cos(an) * w.r, 6, w.y + Math.sin(an) * w.r, Math.cos(an) * 90, 60, Math.sin(an) * 90, .6, 12, p.mid, 0, 1, -80, .5 * fa); }
    if (play) for (const e of E) { if (e.dead || w.hit.has(e.id)) continue; const dx = e.x - w.x, dy = e.y - w.y, dd = Math.hypot(dx, dy); let da = Math.atan2(dy, dx) - w.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < w.spread / 2 + .08 && Math.abs(dd - w.r) < e.r + 36) { w.hit.add(e.id); hurt(e, w.d, w.x, w.y, 380); if (e.type < 4) e.hold = Math.max(e.hold || 0, .3); fx.burst(e.x, e.r, e.y, 6, 260, .35, 8, p.hot, 2, .6); } }
    if (w.r >= w.max) { if (!w.done) { w.done = true; fx.gnd(w.x + Math.cos(w.a) * w.max, w.y + Math.sin(w.a) * w.max, 120, p.core, .5, 1, .3, 0, 0, 1.1); lensPulse(w.x + Math.cos(w.a) * w.max, w.y + Math.sin(w.a) * w.max, 200, .2, .4); payload(w.x + Math.cos(w.a) * w.max * .8, w.y + Math.sin(w.a) * w.max * .8, w.pl, w.d); } TW.splice(i, 1); } }
  // spear thrusts (LMB hold)
  for (let i = TH.length - 1; i >= 0; i--) { const h = TH[i]; if (play) { h.t += dt; h.x = P.x; h.y = P.y; } const u = h.t / .3, ext = u < .35 ? u / .35 : 1 - (u - .35) / .65, c = Math.cos(h.a), s = Math.sin(h.a), nx = -s * h.off, nz = c * h.off, tip = h.L * Math.max(0, ext);
    if (u >= 1) { TH.splice(i, 1); continue; } const bx = h.x + c * 30 + nx, bz = h.y + s * 30 + nz, tx2 = h.x + c * (30 + tip) + nx, tz2 = h.y + s * (30 + tip) + nz;
    if (tip > 24) { const hx = c * 34, hz = s * 34, nxh = -s * 13, nzh = c * 13;
      fx.rib([bx, 22, bz, tx2 - hx, 22, tz2 - hz], 15, 12, p.mid, .35, 0, 0);                        // soft shaft glow
      fx.rib([bx, 22, bz, tx2 - hx, 22, tz2 - hz], 7, 5, p.core, .85, 0, 0);                         // shaft
      fx.rib([tx2 - hx + nxh, 22, tz2 - hz + nzh, tx2, 22, tz2, tx2 - hx - nxh, 22, tz2 - hz - nzh], 7, 7, p.hot, .95, 6, 0);   // spear head (V outline)
      fx.p(tx2, 22, tz2, 0, 0, 0, .08, 28, p.hot, 4, 0, 0, .8); fx.gnd(h.x, h.y, 40 + 14 * ext, p.core, .25 * ext, 1, .3, 0, 0, 1.1);
      }   // motes rush forward along the shaft (no gravity)
    if (play && !h.done && u >= .12) { h.done = true; let first = true; for (const e of E) { if (e.dead) continue; const ex = e.x - h.x, ey = e.y - h.y, al = ex * c + ey * s; if (al < 20 || al > h.L + 30 + e.r) continue; if (Math.abs(-ex * s + ey * c - h.off) < e.r + 26) { hurt(e, h.d, h.x, h.y, 170); fx.p(e.x, e.r, e.y, 0, 0, 0, .1, 40, p.hot, 4, 0, 0, .9); pop(e.x, e.y, 26, p, .2); if (first) { first = false; payload(e.x, e.y, h.pl, h.d); } } } } }
  // projectiles (bolts / spears)
  for (let i = PRJ.length - 1; i >= 0; i--) { const q = PRJ[i]; if (play && q.wait > 0) { q.wait -= dt; if (q.wait <= 0) { const T2 = tgt(); q.a = Math.atan2(T2.y - q.y, T2.x - q.x); q.vx = Math.cos(q.a) * q.sp; q.vy = Math.sin(q.a) * q.sp; } } else if (play) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
      for (const e of E) { if (e.dead || q.hit.has(e.id)) continue; const dx = e.x - q.x, dy = e.y - q.y, rr = e.r + q.w; if (dx * dx + dy * dy < rr * rr) { q.hit.add(e.id); hurt(e, q.d, q.x - q.vx, q.y - q.vy, 90); fx.burst(e.x, e.r, e.y, 6, 240, .35, 8, p.hot, 2, .6); pop(e.x, e.y, 24, p, .2); snd.hit(); payload(e.x, e.y, q.pl, q.d);
        if (q.split && !q.child) for (const sg of [-1, 1]) { const o2 = addProj('bolt', e.x, e.y, q.a + sg * .5, 1100, .4, q.d * .35, 10, []); if (o2) { o2.child = true; o2.hit.add(e.id); } } } } }
    const c = Math.cos(q.a), s = Math.sin(q.a), L = q.kind === 'spear' ? 130 : 80, al = Math.min(1, q.life * 6) * (q.wait > 0 ? .5 : 1);
    fx.rib([q.x - c * L, 22, q.y - s * L, q.x, 22, q.y], q.w * 1.8, q.w * .4, p.mid, .7 * al, 6, 0); fx.rib([q.x - c * L * .6, 22, q.y - s * L * .6, q.x, 22, q.y], q.w * .7, q.w * .3, p.hot, al, 0, 0); fx.p(q.x, 22, q.y, 0, 0, 0, .1, q.w * 3, p.hot, 2, 0, 0, al);
    if (Math.random() < .6) fx.p(q.x, 22, q.y, rnd(-60, 60) - q.vx * .2, rnd(-30, 60), rnd(-60, 60) - q.vy * .2, .35, 7, p.core, 2, 2, 0, al);
    if (q.life <= 0) PRJ.splice(i, 1); }
  // seeker orbs: launch toward the aim, then hunt the nearest enemy to themselves
  for (let i = ORB.length - 1; i >= 0; i--) { const o = ORB[i]; if (play) { o.life -= dt; let best: any = null, bd = 480 ** 2; for (const e of E) { if (e.dead) continue; const dd = (e.x - o.x) ** 2 + (e.y - o.y) ** 2; if (dd < bd) { bd = dd; best = e; } }
      const t = best || tgt(); const dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy) || 1; o.vx += dx / d * 1700 * dt; o.vy += dy / d * 1700 * dt; const sp = Math.hypot(o.vx, o.vy); if (sp > 680) { o.vx *= 680 / sp; o.vy *= 680 / sp; }
      o.x += o.vx * dt; o.y += o.vy * dt; let boom = false; for (const e of E) { if (e.dead) continue; if ((e.x - o.x) ** 2 + (e.y - o.y) ** 2 < (e.r + 16) ** 2) { boom = true; break; } }
      if (boom || o.life <= 0) { if (boom) { for (const e of E) { if (!e.dead && (e.x - o.x) ** 2 + (e.y - o.y) ** 2 < (80 + e.r) ** 2) hurt(e, o.d, o.x, o.y, 160); } fx.burst(o.x, 20, o.y, 18, 380, .5, 9, p.core, 2, .7); pop(o.x, o.y, 44, p, .3); snd.hit(); payload(o.x, o.y, o.pl, o.d); } ORB.splice(i, 1); continue; }
      o.hist.push(o.x, 20, o.y); if (o.hist.length > 24) o.hist.splice(0, 3); }
    if (o.hist.length >= 6) fx.rib(o.hist, 14, 2, p.mid, .8, 2, 0); fx.p(o.x, 20, o.y, 0, 0, 0, .1, 44, p.mid, 2, 0, 0, 1); fx.p(o.x, 20, o.y, 0, 0, 0, .1, 20, p.hot, 0, 0, 0, 1); }
}

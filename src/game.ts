import { E, GEMS, P, G, V, ctx, hex, rnd, TAU, clamp, needFor, rbReq, rbMul, nearest, vibe, Enemy } from './core';
import { tickTfx, clearTfx } from './tfx';
import { updateWeapons, resetWeapons } from './weapons';
import { W, WD, INF, giveWeapon, syncInf, fuseCast, fuseHold } from './fuse';
import { clawsSlots } from './claws';
import { swordSlots } from './sword';
import { voidSlots } from './abyss';
import { spaceSlots } from './space';
import { dustSlots } from './dust';
import { tickRmbx, clearRmbx } from './rmbx';
import { RV, REAPER, RSTAGES, takeReaper, evolveReaper, resetReaper, keepReaper, tickReaper, reaperSlots, rAbsorb } from './reaper';
import { tickGd } from './gdfx';
import { animTimeScale, clearAnim } from './anim';
import { NS, NULLSTAR, NSTAGES, takeNullstar, evolveNullstar, resetNullstar, keepNullstar, tickNullstar, nullstarSlots, nsAbsorb } from './nullstar';
import { PG, PARAGON, PSTAGES, takeParagon, evolveParagon, resetParagon, keepParagon, tickParagon, paragonSlots, pAbsorb } from './paragon';
import { aAbsorb, AE, AETH, ASTAGES, takeAeth, evolveAeth, resetAeth, keepAeth, tickAeth, aethSlots } from './aethora';
import { mAbsorb, MI, MIA, MSTAGES, takeMia, evolveMia, resetMia, keepMia, tickMia, miaSlots } from './mia';
import { shrineSlots, SHR, SHRINE, SHSTAGES, takeShrine, evolveShrine, resetShrine, keepShrine, tickShrine, shAbsorb } from './shrine';
import { UD, beginUlt, seqTick, tickUlts, clearUlts } from './ults';
import { snd } from './audio';
import { ui } from './ui';
import { PAL, palFromHex, makeTint } from './vfx';
import { tickEfxGallery } from './efx';
import { AB, VOID, VSTAGES, takeVoid, evolveVoid, resetVoid, keepVoid, tickVoid, vAbsorb } from './abyss';
import { S, SWORD, SSTAGES, takeSword, evolveSword, resetSword, keepSword, tickSword, trySave } from './sword';
import { D, DUST, DSTAGES, takeDust, evolveDust, resetDust, keepDust, tickDust, dAbsorb } from './dust';
import { resetHold, H } from './holds';
import { SP, SPACE, SPSTAGES, takeSpace, evolveSpace, resetSpace, keepSpace, tickSpace } from './space';
import { C, CLAW, STAGES, takeClaws, evolveClaws, resetClaws, keepClaws, tickClaws, absorb } from './claws';

export const PD = [
  { id: 'hp', n: 'Max HP', c: 0xff5577, d: '+25 max HP' }, { id: 'reg', n: 'Regeneration', c: 0x55ff99, d: '+0.6 HP per second' },
  { id: 'spd', n: 'Swiftness', c: 0x55ddff, d: '+7% move speed' }, { id: 'mag', n: 'Magnet', c: 0xffdd55, d: '+25% pickup range' },
  { id: 'xp', n: 'XP Boost', c: 0x66ffcc, d: '+15% XP gain' }, { id: 'pow', n: 'Power', c: 0xff9944, d: '+12% damage' }, { id: 'crit', n: 'Critical', c: 0xffee66, d: '+4% crit chance' },
  { id: 'haste', n: 'Haste', c: 0x9affff, d: '-8% weapon cooldowns' }, { id: 'vamp', n: 'Vampirism', c: 0xff4466, d: 'Heal 0.35 HP per kill' }, { id: 'arm', n: 'Armor', c: 0xb0b8ff, d: '-10% damage taken' },
];
const SLOW = .62; // global enemy speed scale
export const inp = { x: 0, y: 0 };
const TY = [ // r, hp, speed, dps, xp, colour
  { r: 13, hp: 12, sp: 62, dm: 14, xp: 1, c: [2.2, .25, 1.1] }, { r: 10, hp: 7, sp: 118, dm: 10, xp: 1.5, c: [2.4, 1.3, .15] }, { r: 22, hp: 75, sp: 40, dm: 24, xp: 4, c: [.9, .6, 2.4] },
  { r: 30, hp: 270, sp: 56, dm: 34, xp: 14, c: [2.4, .5, .3] }, { r: 62, hp: 3800, sp: 46, dm: 55, xp: 90, c: [2.4, 2, 1] }];

export function recalc() {
  const pl = P.pl; const g = (k: string) => pl[k] || 0; const oldM = P.mhp;
  P.mhp = 100 + 25 * g('hp'); P.hp += P.mhp - oldM; P.reg = .6 * g('reg'); P.sp = 175 * (1 + .07 * g('spd')); P.mag = 85 * (1 + .25 * g('mag'));
  P.xpm = 1 + .15 * g('xp'); P.pow = 1 + .12 * g('pow'); P.crit = Math.min(.75, .05 + .04 * g('crit'));
  P.cd = 1.6 * Math.pow(.92, g('haste')); P.vamp = .35 * g('vamp'); P.arm = Math.pow(.9, g('arm'));
}
function fullReset(keepTime: boolean) { clearTfx(); clearAnim();
  E.length = 0; GEMS.length = 0; if (!keepTime) { G.rbRun = 0; resetWeapons(); resetHold(); resetClaws(); resetSword(); resetVoid(); resetSpace(); resetDust(); resetShrine(); resetMia(); resetAeth(); resetReaper(); resetParagon(); resetNullstar(); clearRmbx(); G.legacy = false; G.tint = null; G.mainCol = 0; } else { keepClaws(); keepSword(); keepVoid(); keepSpace(); keepDust(); keepShrine(); keepMia(); keepAeth(); keepReaper(); keepParagon(); keepNullstar(); } clearUlts(); P.pl = {}; P.lv = 0; P.xp = 0; P.need = needFor(0); P.mhp = 100; P.hp = 100; recalc(); P.hp = P.mhp; P.x = P.y = 0; P.inv = 0;
  if (!keepTime) G.ult = -1; G.ultAsked = true; G.charge = 0; G.pend = 0; G.spawnT = 0; G.eliteT = 25; G.bossT = 120; if (!keepTime) { G.time = 0; G.kills = 0; }
}
export function newRun() { G.sandbox = false; { const sb = document.getElementById('sb'); if (sb) sb.style.display = 'none'; } fullReset(false); G.state = 'play'; G.pend = 0; startPick(1); }
export function rebirth() { G.rb++; G.rbRun = (G.rbRun || 0) + 1; G.rbBest = Math.max(G.rbBest, G.rb); try { localStorage.setItem('ns3d_rb', String(G.rb)); } catch (e) {} fullReset(true); V.flash = 1; borrowPick(); snd.ult(); }
const borrowCap = () => 99; // no slot unlocking: every rebirth simply grants one infusion (see borrowPick)
function setMain(col: number, pal: any) { G.pal = pal; G.mainCol = col; G.tint = makeTint(pal); }
function startPick(n = 1) {
  const opts: any[] = [];
  if (!C.on && !S.on && !AB.on && !SP.on && !D.on && !SHR.on && !MI.on && !AE.on && !RV.on && !PG.on && !NS.on) { opts.push({ t: NULLSTAR.n, s: 'MAIN POWER', d: NULLSTAR.d, c: NULLSTAR.c, f: () => { takeNullstar(); setMain(NULLSTAR.c, PAL.nullstar); ultPick(); } });
    opts.push({ t: PARAGON.n, s: 'MAIN POWER', d: PARAGON.d, c: PARAGON.c, f: () => { takeParagon(); setMain(PARAGON.c, PAL.paragon); ultPick(); } });
    opts.push({ t: REAPER.n, s: 'MAIN POWER', d: REAPER.d, c: REAPER.c, f: () => { takeReaper(); setMain(REAPER.c, PAL.reaper); ultPick(); } });
    opts.push({ t: AETH.n, s: 'MAIN POWER', d: AETH.d, c: AETH.c, f: () => { takeAeth(); setMain(AETH.c, PAL.aethora); ultPick(); } });
     opts.push({ t: MIA.n, s: 'MAIN POWER', d: MIA.d, c: MIA.c, f: () => { takeMia(); setMain(MIA.c, PAL.mia); ultPick(); } });
    opts.push({ t: SHRINE.n, s: 'MAIN POWER', d: SHRINE.d, c: SHRINE.c, f: () => { takeShrine(); setMain(SHRINE.c, PAL.shrine); ultPick(); } });
    opts.push({ t: DUST.n, s: 'MAIN POWER', d: DUST.d, c: DUST.c, f: () => { takeDust(); setMain(DUST.c, PAL.dust); ultPick(); } });
    opts.push({ t: SPACE.n, s: 'MAIN POWER', d: SPACE.d, c: SPACE.c, f: () => { takeSpace(); setMain(SPACE.c, PAL.space); ultPick(); } });
    opts.push({ t: VOID.n, s: 'MAIN POWER', d: VOID.d, c: VOID.c, f: () => { takeVoid(); setMain(VOID.c, PAL.abyss); ultPick(); } });
    opts.push({ t: CLAW.n, s: 'MAIN POWER', d: CLAW.d, c: CLAW.c, f: () => { takeClaws(); setMain(CLAW.c, PAL.blood); ultPick(); } });
    opts.push({ t: SWORD.n, s: 'MAIN POWER', d: SWORD.d, c: SWORD.c, f: () => { takeSword(); setMain(SWORD.c, PAL.dawn); ultPick(); } }); }
  G.startPick = true; G.state = 'pick'; ui.cards('Choose your power', opts);
}
function ultPick() {
  const rid = C.on ? 5 : S.on ? 6 : AB.on ? 7 : SP.on ? 8 : D.on ? 9 : SHR.on ? 10 : MI.on ? 11 : AE.on ? 12 : RV.on ? 13 : PG.on ? 14 : NS.on ? 15 : -1;
  const list = UD.slice().sort((a, b) => (b.id === rid ? 1 : 0) - (a.id === rid ? 1 : 0));
  G.startPick = true; G.state = 'pick'; ui.cards('Choose your ULTIMATE (SPACE when charged)', list.map(u => ({ t: u.n, s: u.id === rid ? 'RECOMMENDED · MATCHES YOUR POWER' : 'ULTIMATE', d: u.d, c: u.c, rec: u.id === rid, f: () => { G.ult = u.id; closePick(); } })));
}
function closePick() { G.startPick = false; G.state = 'play'; ui.hide(); }
const mainSlots = (): any[] => (C.on ? clawsSlots() : S.on ? swordSlots() : AB.on ? voidSlots() : SP.on ? spaceSlots() : D.on ? dustSlots() : SHR.on ? shrineSlots() : MI.on ? miaSlots() : AE.on ? aethSlots() : RV.on ? reaperSlots() : PG.on ? paragonSlots() : NS.on ? nullstarSlots() : []).filter((s: any) => s.on);
/** a new infusion always mixes into BOTH the LMB and RMB techniques (slot 12) — no choice to make */
function attachAuto(w: any) { giveWeapon(w.id, 12); }
function attachPick(w: any, done: () => void) { giveWeapon(w.id, 12); done(); }
function borrowPick() { // rebirth: infuse your main power with a new element
  if (Object.keys(W).length >= borrowCap()) { closePick(); return; }
  const opts = WD.filter(x => !W[x.id]).sort(() => Math.random() - .5).slice(0, 3).map(w => ({ t: w.n, s: 'NEW INFUSION', d: w.d, c: G.mainCol || w.c, f: () => attachPick(w, closePick) }));
  if (!opts.length) { const own = Object.keys(W); if (own.length) giveWeapon(own[(Math.random() * own.length) | 0]); closePick(); return; }
  G.startPick = true; G.state = 'pick'; ui.cards('REBIRTH — infuse your power', opts);
}
function levelCards() {
  const o: any[] = []; const mc = G.mainCol;
  const heldN = Object.keys(W).length;
  for (const w of WD) { if (W[w.id]) o.push({ t: w.n + ' infusion', s: 'LV ' + W[w.id].lv + ' → ' + (W[w.id].lv + 1), d: 'Stronger and longer-lasting. ' + w.d, c: mc || w.c, lv: W[w.id].lv, f: () => giveWeapon(w.id) }); }
  for (const p of PD) o.push({ t: p.n, s: 'LV ' + (P.pl[p.id] || 0) + ' → ' + ((P.pl[p.id] || 0) + 1), d: p.d, c: p.c, lv: P.pl[p.id] || 0, f: () => { P.pl[p.id] = (P.pl[p.id] || 0) + 1; recalc(); } });
  let ev: any = null;
  if (D.on) { const nx = DSTAGES[D.st];
    ev = nx ? { t: DUST.n + ' — ' + nx.n, s: 'UNLOCK [' + (D.st + 1) + ']', d: nx.d, c: DUST.c, lv: D.st, f: () => evolveDust() }
      : { t: DUST.n + ' — Mastery', s: 'MASTERY ' + D.mast + ' → ' + (D.mast + 1), d: '+15% damage, -4% cooldowns.', c: DUST.c, lv: D.st + D.mast, f: () => evolveDust() }; }
  if (RV.on) { const nx = RSTAGES[RV.st];
    ev = nx ? { t: REAPER.n + ' — ' + nx.n, s: 'UNLOCK [' + (RV.st + 1) + ']', d: nx.d, c: REAPER.c, lv: RV.st, f: () => evolveReaper() }
      : { t: REAPER.n + ' — Mastery', s: 'MASTERY ' + RV.mast + ' → ' + (RV.mast + 1), d: '+15% damage, -4% cooldowns.', c: REAPER.c, lv: RV.st + RV.mast, f: () => evolveReaper() }; }
  if (NS.on) { const nx = NSTAGES[NS.st];
    ev = nx ? { t: NULLSTAR.n + ' — ' + nx.n, s: 'UNLOCK [' + (NS.st + 1) + ']', d: nx.d, c: NULLSTAR.c, lv: NS.st, f: () => evolveNullstar() }
      : { t: NULLSTAR.n + ' — Mastery', s: 'MASTERY ' + NS.mast + ' → ' + (NS.mast + 1), d: '+15% damage, -4% cooldowns.', c: NULLSTAR.c, lv: NS.st + NS.mast, f: () => evolveNullstar() }; }
  if (PG.on) { const nx = PSTAGES[PG.st];
    ev = nx ? { t: PARAGON.n + ' — ' + nx.n, s: 'UNLOCK [' + (PG.st + 1) + ']', d: nx.d, c: PARAGON.c, lv: PG.st, f: () => evolveParagon() }
      : { t: PARAGON.n + ' — Mastery', s: 'MASTERY ' + PG.mast + ' → ' + (PG.mast + 1), d: '+15% damage, -4% cooldowns.', c: PARAGON.c, lv: PG.st + PG.mast, f: () => evolveParagon() }; }
  if (AE.on) { const nx = ASTAGES[AE.st];
    ev = nx ? { t: AETH.n + ' — ' + nx.n, s: 'UNLOCK [' + (AE.st + 1) + ']', d: nx.d, c: AETH.c, lv: AE.st, f: () => evolveAeth() }
      : { t: AETH.n + ' — Mastery', s: 'MASTERY ' + AE.mast + ' → ' + (AE.mast + 1), d: '+15% damage, -4% cooldowns.', c: AETH.c, lv: AE.st + AE.mast, f: () => evolveAeth() }; }
  if (MI.on) { const nx = MSTAGES[MI.st];
    ev = nx ? { t: MIA.n + ' — ' + nx.n, s: 'UNLOCK [' + (MI.st + 1) + ']', d: nx.d, c: MIA.c, lv: MI.st, f: () => evolveMia() }
      : { t: MIA.n + ' — Mastery', s: 'MASTERY ' + MI.mast + ' → ' + (MI.mast + 1), d: '+15% damage, -4% cooldowns.', c: MIA.c, lv: MI.st + MI.mast, f: () => evolveMia() }; }
  if (SHR.on) { const nx = SHSTAGES[SHR.st];
    ev = nx ? { t: SHRINE.n + ' — ' + nx.n, s: 'UNLOCK [' + (SHR.st + 1) + ']', d: nx.d, c: SHRINE.c, lv: SHR.st, f: () => evolveShrine() }
      : { t: SHRINE.n + ' — Mastery', s: 'MASTERY ' + SHR.mast + ' → ' + (SHR.mast + 1), d: '+15% damage, -4% cooldowns.', c: SHRINE.c, lv: SHR.st + SHR.mast, f: () => evolveShrine() }; }
  if (SP.on) { const nx = SPSTAGES[SP.st];
    ev = nx ? { t: SPACE.n + ' — ' + nx.n, s: 'UNLOCK [' + (SP.st + 1) + ']', d: nx.d, c: SPACE.c, lv: SP.st, f: () => evolveSpace() }
      : { t: SPACE.n + ' — Mastery', s: 'MASTERY ' + SP.mast + ' → ' + (SP.mast + 1), d: '+15% damage, -4% cooldowns.', c: SPACE.c, lv: SP.st + SP.mast, f: () => evolveSpace() }; }
  if (AB.on) { const nx = VSTAGES[AB.st];
    ev = nx ? { t: VOID.n + ' — ' + nx.n, s: 'UNLOCK [' + (AB.st + 1) + ']', d: nx.d, c: VOID.c, lv: AB.st, f: () => evolveVoid() }
      : { t: VOID.n + ' — Mastery', s: 'MASTERY ' + AB.mast + ' → ' + (AB.mast + 1), d: '+15% damage, -4% cooldowns, +1 shard per 2.', c: VOID.c, lv: AB.st + AB.mast, f: () => evolveVoid() }; }
  if (S.on) { const nx = SSTAGES[S.st];
    ev = nx ? { t: SWORD.n + ' — ' + nx.n, s: 'UNLOCK [' + (S.st + 1) + ']', d: nx.d, c: SWORD.c, lv: S.st, f: () => evolveSword() }
      : { t: SWORD.n + ' — Mastery', s: 'MASTERY ' + S.mast + ' → ' + (S.mast + 1), d: '+15% blade damage, -4% blade cooldowns.', c: SWORD.c, lv: S.st + S.mast, f: () => evolveSword() }; }
  if (C.on) { const nx = STAGES[C.st];
    ev = nx ? { t: CLAW.n + ' — ' + nx.n, s: 'UNLOCK [' + (C.st + 1) + ']', d: nx.d, c: CLAW.c, lv: C.st, f: () => evolveClaws() }
      : { t: CLAW.n + ' — Mastery', s: 'MASTERY ' + C.mast + ' → ' + (C.mast + 1), d: '+15% claw damage, -4% claw cooldowns.', c: CLAW.c, lv: C.st + C.mast, f: () => evolveClaws() }; }
  const shuf = (l: any[]) => l.slice().sort(() => Math.random() - .5);
  if (G.rb > 0) { // after a rebirth: only ask when there is something new (level 0); otherwise auto-pick the lowest level
    const all = ev ? [ev, ...o] : o; const zero = all.filter(x => x.lv === 0);
    if (zero.length) return { cards: shuf(zero).slice(0, 3), auto: null };
    const mn = Math.min(...all.map(x => x.lv)); return { cards: [], auto: shuf(all.filter(x => x.lv === mn))[0] };
  }
  const rest = shuf(o);
  return { cards: ev ? [ev, ...rest.slice(0, 2)] : rest.slice(0, 3), auto: null };
}
function nextPick() {
  if (G.pend <= 0) { G.state = 'play'; ui.hide(); return; }
  G.pend--; G.state = 'pick'; snd.lvl();
  const r = levelCards();
  if (r.auto) { (r.auto.fa || r.auto.f)(); ui.toast('AUTO  ' + r.auto.t + '  ' + r.auto.s, r.auto.c); nextPick(); return; }
  const c = r.cards.map((x: any) => ({ ...x, f: () => { if (x.f() !== 'wait') nextPick(); } })); ui.cards('LEVEL ' + P.lv + (G.rb > 0 ? ' — new options' : ''), c);
}
function addXp(v: number) { /* also exposed as G.addXp for powers that grant XP directly (Aethora's souls) */
  P.xp += v * P.xpm * rbMul();
  while (P.xp >= P.need) { P.xp -= P.need; P.lv++; P.need = needFor(P.lv); G.pend++; V.flash = Math.max(V.flash, .25); }
  if (G.pend > 0 && G.state === 'play') nextPick();
}
G.addXp = addXp;
function chargeFx(dt: number) {
  const c = G.rdown ? G.c2 : 0; if (G.state !== 'play' || c < .25 || G.auto || PG.on) return;   // Shadow Paragon draws its own Event Horizon charge
  const f = Math.min(1, c / 1.1), m = G.mainCol || 0xffffff, col = [((m >> 16) & 255) / 255 * 2.2 + .3, ((m >> 8) & 255) / 255 * 2.2 + .3, (m & 255) / 255 * 2.2 + .3]; const fx = ctx.fx;
  fx.gnd(P.x, P.y, 90 - 55 * f, col, .5 + .5 * f, 1, .3, 0, 0, 1.4); fx.gnd(P.x, P.y, 26 + 40 * f, col, .35 + .4 * f, 0, 0, 0, 0, 1);
  const a = Math.random() * TAU, r = 100 - 40 * f; fx.p(P.x + Math.cos(a) * r, 14, P.y + Math.sin(a) * r, -Math.cos(a) * r * 2.5, 20, -Math.sin(a) * r * 2.5, .4, 8, col, 2, 0);
  if (f >= 1) fx.gnd(P.x, P.y, 70, [3, 3, 3], .8, 1, .2, 0, 0, 1.5);
}
export function tryUlt() { if (G.state === 'play' && !G.seq && G.ult >= 0 && G.charge >= 100) beginUlt(); }

function spawn(type: number) {
  const mult = Math.min(1.5, Math.max(1, .95 / (innerWidth / innerHeight)));
  const a = Math.random() * TAU; const d = (Math.sin(a) > 0 ? 400 : 640) * mult + rnd(0, 60); const t = TY[type];
  const hs = (1 + G.time / 55 * .4 + Math.pow(G.time / 120, 1.4) * .5) * (1 + G.rb * .18);
  E.push({ id: G.nid++, x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, hp: t.hp * hs, mhp: t.hp * hs, r: t.r, sp: t.sp * SLOW * Math.min(1.7, 1 + G.time / 500) * (1 + G.rb * .02), dm: t.dm * (1 + G.rb * .05), type, fl: 0, sil: 0, kx: 0, ky: 0, xp: t.xp * (1 + G.time / 400), col: t.c, oc: 0, ac: 0, sw: 0, rot: Math.random() * 6, dead: false, age: 0, pull: 0 });
}
const grid = new Map<number, Enemy[]>();
function enemies(dt: number) {
  grid.clear(); for (const e of E) { if (e.dead) continue; const k = ((e.x / 46) | 0) * 7919 + ((e.y / 46) | 0); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(e); }
  let w = 0;
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.dead) continue;
    e.age += dt; e.rot += dt * (e.type === 1 ? 5 : 1.6); e.fl = Math.max(0, e.fl - dt * 6); e.sil -= dt; e.oc -= dt; e.ac -= dt;
    if (e.hold && e.hold > 0) { e.hold -= dt; continue; }
    let dx = P.x - e.x, dy = P.y - e.y; const d = Math.hypot(dx, dy) || 1; if (e.slow > 0) e.slow -= dt; const sp = e.sp * (e.sil > 0 ? .4 : 1) * (e.slow > 0 ? .45 : 1);
    // telegraphed strike: wind-up (enemy stops, danger ring grows) → hit → recovery
    const reach = e.r + 50;
    if (!e.ap) { e.cdn = (e.cdn || 0) - dt; if (d < e.r + 26 && e.cdn <= 0) { e.ap = 1; e.aw = e.at = e.type === 4 ? .95 : e.type === 3 ? .75 : .6; } }
    else { e.at! -= dt * (e.sil > 0 ? .5 : 1); const pr = 1 - Math.max(0, e.at!) / e.aw!; const fxx = ctx.fx;
      fxx.gnd(e.x, e.y, reach * (.5 + .5 * pr), [2.4, .25, .15], .25 + .6 * pr, 1, pr, e.id, 0, 1.15); fxx.gnd(e.x, e.y, reach, [1.8, .12, .1], .1 + .22 * pr, 0, 0, 0, 0, 1.1);
      if (e.at! <= 0) { e.ap = 0; e.cdn = e.type === 4 ? 1.5 : 1.1; e.kx += dx / d * 170; e.ky += dy / d * 170; fxx.burst(e.x, e.r, e.y, 8, 200, .35, 9, [2.4, .5, .3], 2, .4);
        if (d < reach && P.inv <= 0) { const dmg = e.dm * 1.2 * (e.sil > 0 ? .5 : 1) * (G.dome ? .15 : 1) * (G.aegis > 0 ? .45 : 1) * (P.arm || 1); const dd = nsAbsorb(pAbsorb(rAbsorb(aAbsorb(mAbsorb(shAbsorb(dAbsorb(vAbsorb(absorb(dmg))))))))); P.hp -= dd; if (dd > 0) { snd.hurt(); vibe(18); V.shake = Math.max(V.shake, .25); V.ab = Math.max(V.ab, .006); fxx.burst(P.x, 14, P.y, 10, 220, .4, 9, [2.4, .3, .3], 2, .5); } } } }
    let vx = (e.ap ? 0 : dx / d * sp) + e.kx, vy = (e.ap ? 0 : dy / d * sp) + e.ky; e.kx *= Math.pow(.02, dt); e.ky *= Math.pow(.02, dt);
    // soft separation
    const cx = (e.x / 46) | 0, cy = (e.y / 46) | 0;
    for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) { const c = grid.get((cx + gx) * 7919 + cy + gy); if (!c) continue; for (const o of c) { if (o === e) continue; const ox = e.x - o.x, oy = e.y - o.y, od = ox * ox + oy * oy, rr = (e.r + o.r) * .8; if (od < rr * rr && od > .01) { const l = Math.sqrt(od); vx += ox / l * 45; vy += oy / l * 45; } } }
    e.x += vx * dt; e.y += vy * dt;
    if (d > 1400) { const a = Math.random() * TAU; e.x = P.x + Math.cos(a) * 640; e.y = P.y + Math.sin(a) * 640; }
  }
  for (let i = E.length - 1; i >= 0; i--) if (E[i].dead) { E[i] = E[E.length - 1]; E.pop(); }
}
function gems(dt: number) {
  for (let i = GEMS.length - 1; i >= 0; i--) { const g = GEMS[i]; const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1;
    if (d < P.mag) g.mag = true; if (g.mag) { const s = 380 + (400 - Math.min(400, d)) * 2; g.x += dx / d * s * dt; g.y += dy / d * s * dt; }
    if (d < 16) { addXp(g.v); GEMS.splice(i, 1); snd.gem(); ctx.fx.burst(P.x, 12, P.y, 2, 80, .25, 5, [.3, .8, .9], 0, .5); } }
  if (GEMS.length > 650) GEMS.splice(0, GEMS.length - 650);
}
let trailT = 0;
export function update(dt: number, rdt: number) {
  const fx = ctx.fx;
  if (G.state === 'play' && dt > 0) {
    G.time += dt;
    // movement
    let ix = inp.x, iy = inp.y; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const sp = P.sp * (G.qn > 0 ? 1.5 : (G.asc > 0 || SHR.ult > 0 ? 1.4 : 1)); P.vx += (ix * sp - P.vx) * Math.min(1, dt * 14); P.vy += (iy * sp - P.vy) * Math.min(1, dt * 14);
    P.x += P.vx * dt; P.y += P.vy * dt; if (l > .1) P.face = Math.atan2(iy, ix);
    P.inv = Math.max(0, P.inv - dt); P.hp = Math.min(P.mhp, P.hp + P.reg * dt); G.charge = Math.min(100, G.charge + dt * 1.2);
    if (G.sandbox) { if (G.sbGod || P.hp <= 0) P.hp = P.mhp; if (G.sbGod) P.inv = 1; if (G.sbCd) { P.cd = .02; H.en = 1; } if (G.sbUlt && G.ult >= 0) G.charge = 100; const rr = Math.hypot(P.x, P.y); if (rr > 1100) { P.x *= 1100 / rr; P.y *= 1100 / rr; } }
    // spawn
    if (!G.sandbox) {
    const rate = .6 * Math.min(16, 1.3 + G.time / 20) * (1 + G.rb * .07); G.spawnT -= dt;
    const alive = E.length; let guard = 0;
    while (G.spawnT <= 0 && alive + guard < 170 && guard < 6) { guard++; G.spawnT += 1 / rate; const t = G.time; let r = Math.random(), ty = 0;
      if (t > 25 && r < .25) ty = 1; if (t > 50 && r > .88) ty = 2; if (t > 130 && r > .8 && r < .86) ty = 2; spawn(ty); }
    if (G.spawnT < -1) G.spawnT = 0;
    G.eliteT -= dt; if (G.eliteT <= 0) { G.eliteT = Math.max(8, 25 - G.time / 30); spawn(3); }
    G.bossT -= dt; if (G.bossT <= 0) { G.bossT = 120; spawn(4); }
    }
    enemies(dt); if (G.sandbox) { GEMS.length = 0; P.xp = 0; G.pend = 0; } gems(dt);
    
    if (P.hp <= 0 && !trySave()) { P.hp = 0; G.state = 'dead'; ui.dead(); }
  }
  { const play = G.state === 'play' && dt > 0; G.fire1 = G.fb1 > 0; G.spReq = G.fb2 > 0; G.fb1 -= dt; G.fb2 -= dt; if (play && !G.auto) { if (G.mdown) G.c1 = Math.min(3, G.c1 + dt); if (G.rdown) G.c2 = Math.min(1.5, G.c2 + dt); } }
  { let ta = G.aim; if (G.auto) { const n = nearest(P.x, P.y, 650); if (n) ta = { x: n.x, y: n.y }; } G.tgt = ta; }
  updateWeapons(dt); tickTfx(dt); tickClaws(dt); tickSword(dt); tickVoid(dt); tickSpace(dt); tickDust(dt); tickShrine(dt); tickMia(dt); tickAeth(dt); tickReaper(dt); tickParagon(dt); tickNullstar(dt); tickGd(dt); tickRmbx(dt, C.on ? 'claws' : S.on ? 'sword' : AB.on ? 'abyss' : SP.on ? 'space' : D.on ? 'dust' : SHR.on ? 'shrine' : ''); if (G.sandbox && G.sbPow === 'none') blankTick(dt); G.spReq = false; G.fire1 = false; G.dashReq = false; (G.cast as number[]).length = 0; chargeFx(dt); tickUlts(dt);
  if (G.sandbox && G.aim) tickEfxGallery(G.aim.x, G.aim.y, G.pal || PAL.frost);
  if (G.sandbox) { const T = performance.now() * .001; fx.gnd(0, 0, 1100, [.5, .45, 1.2], .35, 1, 1, 0, 0, .3); void T; }
  // player ground glow
  fx.gnd(P.x, P.y, 34, [.15, .4, .7], .4, 0, 0, 0, 0, 1.2);
  if (G.dome) fx.gnd(P.x, P.y, 20, [.4, .8, 2], .3, 0, 0, 0, 0, 1.1);
}
/* ---------------- SANDBOX (test arena) ---------------- */
export function newSandbox() { fullReset(false); G.sandbox = true; G.sbGod = true; G.sbCd = false; G.sbUlt = true; G.dmgT = 0; G.state = 'play'; G.pend = 0; ui.hide(); sbPower('space'); sbUlt(8); }
/** sandbox 'Blank' power: no attacks of its own. LMB tap/hold = slot 1, RMB = slot 2, keys 3-9 = slots 3-9, so any infusion can be tested alone */
const BK: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
function blankTick(dt: number) {
  if (G.state !== 'play' || dt <= 0) return; for (let i = 1; i < 10; i++) BK[i] -= dt;
  const aim = G.tgt || G.aim || { x: P.x, y: P.y }, ang = Math.atan2(aim.y - P.y, aim.x - P.x), use = (n: number, cd: number) => { if (BK[n] <= 0) { BK[n] = cd; fuseCast(n); } };
  if (G.fire1) use(1, .35); if (G.spReq) use(2, .35); for (const n of G.cast as number[]) if (n >= 3 && n <= 9) use(n, .35);
  if (G.dashReq) use(7, .35);
  if (G.mdown && G.c1 > .25) fuseHold(dt, ang, aim, 1);
}
export function sbPower(id: string) {
  resetWeapons(); resetHold(); resetClaws(); resetSword(); resetVoid(); resetSpace(); resetDust(); resetShrine(); resetMia(); resetAeth(); resetReaper(); resetParagon(); resetNullstar(); clearRmbx(); clearUlts(); G.qn = 0;
  if (id === 'none') { G.pal = PAL.frost; G.mainCol = 0xdfe6ff; G.tint = makeTint(PAL.frost); G.sbPow = 'none'; E.length = 0; return; }
  const M: any = { claws: [takeClaws, evolveClaws, CLAW, PAL.blood], sword: [takeSword, evolveSword, SWORD, PAL.dawn], void: [takeVoid, evolveVoid, VOID, PAL.abyss], space: [takeSpace, evolveSpace, SPACE, PAL.space], dust: [takeDust, evolveDust, DUST, PAL.dust], shrine: [takeShrine, evolveShrine, SHRINE, PAL.shrine], mia: [takeMia, evolveMia, MIA, PAL.mia], aethora: [takeAeth, evolveAeth, AETH, PAL.aethora], reaper: [takeReaper, evolveReaper, REAPER, PAL.reaper], paragon: [takeParagon, evolveParagon, PARAGON, PAL.paragon], nullstar: [takeNullstar, evolveNullstar, NULLSTAR, PAL.nullstar] };
  const m = M[id]; m[0](); for (let i = 0; i < 7; i++) m[1](); setMain(m[2].c, m[3]); G.sbPow = id; E.length = 0;
}
export function sbUlt(id: number) { clearUlts(); G.ult = id; G.charge = 100; }
export function sbInfuse(id: string, slot: number, lv: number) { W[id] = { lv }; INF[id] = slot; syncInf(); }
export function sbClearInf() { for (const k in W) delete W[k]; for (const k in INF) delete INF[k]; syncInf(); }
export function sbSpawn(kind: string) {
  let ax = P.x + Math.cos(P.face) * 280, ay = P.y + Math.sin(P.face) * 280; const ar = Math.hypot(ax, ay); if (ar > 1000) { ax *= 1000 / ar; ay *= 1000 / ar; }
  if (kind === 'swarm') { for (let i = 0; i < 20; i++) spawn(i % 5 === 4 ? 1 : 0); return; }
  if (kind === 'elite') { spawn(3); return; } if (kind === 'boss') { spawn(4); return; }
  const n = kind === 'dummy5' ? 5 : 1;
  for (let i = 0; i < n; i++) { spawn(2); const e: any = E[E.length - 1]; const a = n > 1 ? i / n * TAU : 0, d = n > 1 ? 110 : 0; e.x = ax + Math.cos(a) * d; e.y = ay + Math.sin(a) * d; e.hp = e.mhp = 1e9; e.hold = 1e9; }
}
export function sbClear() { E.length = 0; }
export function sbRefresh() { keepClaws(); keepSword(); keepVoid(); keepSpace(); keepDust(); keepShrine(); keepMia(); H.en = 1; G.charge = 100; P.hp = P.mhp; }
export function sbToggle(k: string) { G[k] = !G[k]; if (k === 'sbCd' && !G.sbCd) recalc(); return G[k]; }
export function stepFrame(rdt: number) {
  let scale = 1; if (G.state === 'play') scale = seqTick(rdt) * animTimeScale(rdt); else if (G.state !== 'menu') scale = 0; else scale = .6;
  return rdt * scale;
}
export function hudData() { return { hp: P.hp, mhp: P.mhp, xp: P.xp / P.need, lv: P.lv, time: G.time, kills: G.kills, rb: G.rb, charge: G.charge, ult: G.ult, canRb: P.lv >= rbReq(), req: rbReq(), mul: rbMul() }; }
export { WD, W, PD as passives };

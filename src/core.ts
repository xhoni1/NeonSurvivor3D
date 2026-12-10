import type { FX } from './fx';
export const TAU = Math.PI * 2;
export const hex = (h: number) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export interface Enemy { id: number; x: number; y: number; hp: number; mhp: number; r: number; sp: number; dm: number; type: number; fl: number; sil: number; kx: number; ky: number; xp: number; col: number[]; oc: number; ac: number; sw: number; rot: number; dead: boolean; age: number; pull: number; hold?: number; bleed?: number; bt?: number; curse?: number; ap?: number; at?: number; aw?: number; cdn?: number; chain?: number }
export interface Gem { x: number; y: number; v: number; mag: boolean; ph: number }
export const E: Enemy[] = [];
export const GEMS: Gem[] = [];
export const ctx: { fx: FX } = { fx: null as any };
export const P: any = { x: 0, y: 0, hp: 100, mhp: 100, sp: 175, mag: 80, xpm: 1, pow: 1, crit: 0.05, reg: 0, lv: 0, xp: 0, need: 8, inv: 0, face: 0, vx: 0, vy: 0, pl: {} as Record<string, number>, hurtT: 0 };
// V = visual state read by the post-processing pass
export const V: any = { inv: 0, slashA: 0, slashP: 0, slashS: 0, ab: 0.0015, gl: 0, pinch: { x: 0.5, y: 0.5, s: 0 }, lens: [] as any[], beam: { x1: 0, z1: 0, x2: 0, z2: 0, s: 0, cur: 0 }, zoom: 0, shocks: [] as any[], vig: 0.38, flash: 0, seed: 0, shake: 0 };
export const G: any = { state: 'menu', time: 0, rb: 0, kills: 0, ult: -1, charge: 0, dome: 0, hapt: true, snd: true, seq: null, ultFx: [], spawnT: 0, eliteT: 25, bossT: 120, nid: 1, cast: [] as number[], qn: 0, aegis: 0, over: 0, tgt: null as any, pal: null as any, fire1: false, fb1: 0, fb2: 0, cm1: 1, cm2: 1, c1: 0, c2: 0, legacy: false, rbBest: 0, startPick: false };
/** charge multipliers: set when a charged click is released */
export const cm1 = () => (G.fire1 ? G.cm1 : 1);
// RMB shares LMB's cooldown, so its power is scaled down (quick tap = 40%, full charge ≈ the old strength)
export const SPF = .4;
export const cm2 = () => (G.spReq ? G.cm2 : 1) * SPF;
export const sz = (m: number) => 1 + (m - 1) * .4;
export const cdMul = () => (P.cd || 1) * (G.qn > 0 ? .4 : 1);
export const needFor = (lv: number) => Math.floor(12 + lv * 9 + Math.pow(lv, 1.8));
export const rbReq = () => (G.rbRun > 0 ? 30 : 20);   // the first rebirth of a run needs level 20, later ones 30 (G.rbRun resets each new run)
export const rbMul = () => 1 + .25 * G.rb;

export function nearest(x: number, y: number, max = 1e9, skip?: (e: Enemy) => boolean): Enemy | null {
  let b: Enemy | null = null, bd = max * max;
  for (const e of E) { if (e.dead || (skip && skip(e))) continue; const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = e; } }
  return b;
}
export function vibe(ms: number) { if (G.hapt && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

export function dropGem(x: number, y: number, v: number) { GEMS.push({ x, y, v, mag: false, ph: Math.random() * 6 }); }
export const killHooks: Array<(e: Enemy) => void> = [];
export function kill(e: Enemy, silent = false) {
  if (e.dead) return; e.dead = true; G.kills++; for (const h of killHooks) h(e);   /* powers react to kills (Aethora's souls, Reaper's meter...) */
  if (e.curse && e.curse > 0) for (const o of E) { if (!o.dead && o !== e && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 150 * 150) o.curse = 4; } if (P.vamp) P.hp = Math.min(P.mhp, P.hp + P.vamp);
  const fx = ctx.fx; const c = e.col;
  fx.burst(e.x, e.r, e.y, 5 + (e.r / 8 | 0), 110 + e.r, 0.4, 7, [c[0] * .6, c[1] * .6, c[2] * .6], 0, 0.5);
  { const kp = (G as any).pal, kc = kp ? kp.core : [2, 1.2, .8], kh = kp ? kp.hot : [2.4, 1.8, 1.2];   // death: ring pulse, streak sparks, spinning debris
    fx.p(e.x, 6, e.y, 0, 0, 0, .35, 70 + e.r * 2.2, kc, 3, 0, 0, .8);
    for (let i = 0; i < 4 + (e.r / 10 | 0); i++) { const aa = Math.random() * 6.2832, sp = 200 + Math.random() * 260; fx.p(e.x, e.r * .5, e.y, Math.cos(aa) * sp, 60 + Math.random() * 140, Math.sin(aa) * sp, .4 + Math.random() * .2, 7, kh, 2, 2.2, -160, 1); }
    const sh = e.type >= 3 ? 14 : e.type === 2 ? 7 : 3; for (let i = 0; i < sh; i++) { const aa = Math.random() * 6.2832, sp = 90 + Math.random() * 190; fx.p(e.x, e.r * .5, e.y, Math.cos(aa) * sp, 80 + Math.random() * 200, Math.sin(aa) * sp, .7 + Math.random() * .4, 8 + e.r * .25, [c[0] * .8, c[1] * .8, c[2] * .8], 5 + Math.random() * .99, 1.2, -380, 1); } }
  const n = e.type >= 3 ? (e.type === 4 ? 14 : 5) : 1;
  for (let i = 0; i < n; i++) dropGem(e.x + (n > 1 ? rnd(-30, 30) : 0), e.y + (n > 1 ? rnd(-30, 30) : 0), e.xp / n);
  G.charge = Math.min(100, G.charge + (e.type === 4 ? 30 : e.type === 3 ? 8 : 1.1));
  if (!silent) (window as any).__snd && (window as any).__snd.kill();
}
/** hooks filled by later modules so early ones can trigger ground damage without importing them */
export const GH: any = {};
export function hurt(e: Enemy, d: number, fx_: number, fy_: number, kb = 40) {
  if (e.dead || (e as any).ghost) return false;
  if (kb >= 250 && GH.hit) GH.hit(e.x, e.y, kb);
  const crit = Math.random() < P.crit; d *= P.pow * (crit ? 2 : 1) * (G.qn > 0 ? 2 : 1) * (G.over > 0 ? 1.3 : 1) * (G.infDmg || 1); if (e.curse && e.curse > 0) d *= 1.25;
  e.hp -= d; e.fl = 1; if (G.sandbox) G.dmgT = (G.dmgT || 0) + d;
  const a = Math.atan2(e.y - fy_, e.x - fx_); const kk = kb / (e.type === 4 ? 8 : e.type === 3 ? 3 : e.type === 2 ? 2 : 1);
  e.kx += Math.cos(a) * kk; e.ky += Math.sin(a) * kk;
  if (crit) ctx.fx.burst(e.x, e.r + 8, e.y, 6, 160, 0.4, 8, [2, 1.8, .6], 2, 0.6);
  // universal hit feedback in the main power's colours: a flash plus streak sparks thrown away from the source (throttled per enemy)
  if (G.time - ((e as any).ht ?? -1) > .07) { (e as any).ht = G.time; const hp = (G as any).pal, hc = hp ? hp.hot : [2.2, 1.6, 1.2], f = ctx.fx; const big = Math.min(1.6, .7 + d / 120);
    f.p(e.x, e.r * .6 + 8, e.y, 0, 0, 0, .12, (22 + e.r * .5) * big, hc, 4, 0, 0, .9);
    for (let i = 0; i < 3; i++) { const aa = a + (Math.random() - .5) * 1.3, sp = 240 + Math.random() * 220; f.p(e.x, e.r * .6 + 8, e.y, Math.cos(aa) * sp, 30 + Math.random() * 90, Math.sin(aa) * sp, .3 + Math.random() * .15, 7 * big, hc, 2, 2.4, -120, .95); } }
  if (e.hp <= 0) { kill(e); return true; }
  return false;
}

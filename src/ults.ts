import { E, P, G, V, ctx, rnd, TAU, hurt, kill, nearest, vibe } from './core';
import { addShock } from './scene';
import { strikePillar } from './weapons';
import { snd } from './audio';
import { startQueen } from './claws';
import { startSwordUlt } from './sword';
import { startVoidUlt } from './abyss';
import { startSpaceUlt } from './space';
import { startDustUlt } from './dust';
import { startShrineUlt } from './shrine';
import { startMiaUlt } from './mia';
import { startAethUlt } from './aethora';
import { startReaperUlt } from './reaper';
import { startParagonUlt } from './paragon';
import { startNullstarUlt } from './nullstar';
import { lensPulse } from './vfx';

export const UD = [
  { id: 0, n: 'Neon Slash', c: 0x35e8ff, d: 'Reality-cutting slashes across the screen. Huge crit damage.' },
  { id: 1, n: 'Orbital Strike', c: 0xffffff, d: 'A barrage of light pillars rains on the battlefield.' },
  { id: 2, n: 'Void Collapse', c: 0xa05bff, d: 'A black hole drags everything in, then collapses in a blast.' },
  { id: 3, n: 'Celestial Ascension', c: 0xe9e1ff, d: 'Grow wings, become invulnerable and rain pillars of light.' },
  { id: 13, n: 'Serrated Cataclysm', c: 0x6a8cff, d: 'Diamond frames lock onto every enemy, serrated blades hunt them down one after another, then a colossal ring saw lands, grinds across the arena and everything shatters into crystal.' },
  { id: 15, n: 'Awakening', c: 0xb4c0d8, d: 'A giant Null Star rises over the arena and every enemy is marked. Its cross-flare splits the field into four quadrants that collapse into black holes in turn, then the star falls and erases everything.' },
  { id: 14, n: 'Null Erase', c: 0x8ea0c8, d: 'In death, I leave nothing. The world flips to paper-white, every enemy becomes a cracked black silhouette, and one silent line sweeps the arena and deletes them.' },
  { id: 12, n: 'Midnight', c: 0x20e070, d: 'Soul Harvest Storm. Every enemy on screen has its soul ripped out at once. Thousands of souls spiral up into a tornado above you while it drains and holds everything, then it slams down as one giant blast with a banshee scream and hunting spirits.' },
  { id: 11, n: 'Beyond All', c: 0xd01a4a, d: 'An eclipse opens above you. For 10s dark meteors fall on your enemies, void dragons sweep out from you every few seconds, a shadow phoenix dives at the halfway point, you regenerate, and it ends in a cosmic collapse.' },
  { id: 10, n: 'Malevolent Shrine', c: 0xe0143c, d: 'Your domain opens: a black shrine field with pillars at its rim. For 8s everything inside is cut apart without pause, Black Flashes hit the nearest enemy, and you heal and move faster. It ends in a huge cross-cut.' },
  { id: 9, n: 'Jinton: Genesis Annihilation', c: 0xffc94a, d: 'A vast cube of dust closes around the field, holds everything, then erases all matter inside.' },
  { id: 8, n: 'Ultimate Space Law', c: 0xb8a8ff, d: 'Space itself is rewritten: every enemy is frozen in a grid, then folded into one point and crushed.' },
  { id: 7, n: 'Void Eclipse', c: 0x6fa8ff, d: 'An eclipse swallows the arena: enemies crawl, void spears rain down, then everything collapses.' },
  { id: 6, n: 'The Sword That Never Was', c: 0xdfe6ff, d: 'A colossal blade of dawn falls from the sky: a screen-wide blast, then a beacon that slows everything.', },
  { id: 5, n: 'Queen of Anguish', c: 0xff2a3a, d: 'Coronation: a blood nova hurls everything back. For 14s you reign, invulnerable and +50% speed: 2x damage, cooldowns cut by 60%, wing lashes at the nearest enemy, six orbiting blood blades, impaling spikes under 6 enemies every 2s, 4% HP regen per second. It ends in a huge collapse.', },
  { id: 4, n: 'Faded: Global Erasure', c: 0xd13bff, d: 'A reality-break sphere erases everything on screen.' },
];
interface UFx { t: number; dur: number; f: (dt: number, u: UFx) => void; d?: any }
const list: UFx[] = []; export const ultFxCount = () => list.length;
export function clearUlts() { G.qn = 0; list.length = 0; G.asc = 0; G.seq = null; V.inv = 0; V.slashS = 0; V.zoom = 0; V.pinch.s = 0; V.vig = .38; }

export function beginUlt() {
  G.seq = { t: 0, k: G.ult, fired: false, ang: rnd(TAU) }; G.charge = 0; snd.ult(); vibe(40);
}
/** returns sim-time scale for this frame, drives impact-frame visuals */
export function seqTick(rdt: number) {
  const s = G.seq; if (!s) return 1; s.t += rdt; const t = s.t;
  if (t < .14) { V.zoom = t / .14; V.inv = 0; return .03; }
  if (t < .23) { V.inv = 1; V.slashS = 0; return 0; }
  if (t < .32) { V.inv = 2; return 0; }
  if (t < .41) { V.inv = 1; V.slashA = s.ang; V.slashP = (t - .32) / .09; V.slashS = 1; return 0; }
  V.inv = 0; V.slashS = 0; V.flash = .6; V.shake = 1.1; V.ab = .012; V.seed = Math.random() * 50;
  castUlt(s.k); G.seq = null; return 1;
}
export function tickUlts(dt: number) {
  if (V.zoom > 0 && !G.seq) V.zoom = Math.max(0, V.zoom - dt * 3 - .01);
  for (let i = list.length - 1; i >= 0; i--) { const u = list[i]; u.t += dt; u.f(dt, u); if (u.t >= u.dur) { list.splice(i, 1); } }
  if (G.asc > 0) G.asc = Math.max(0, G.asc - dt);
}
const L = () => P.lv;
function castUlt(k: number) {
  const fx = ctx.fx; if (k !== 0) lensPulse(P.x, P.y, 520, 1, .7, true);
  if (k === 0) {
    const dmg = 260 + L() * 18; for (const e of E) { if (e.dead) continue; if ((e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 560 * 560) hurt(e, dmg, P.x, P.y, 320); }
    const base = G.seq.ang, N = 9; const sl: any[] = []; for (let i = 0; i < N; i++) sl.push({ a: base + (i - (N - 1) / 2) * .38 + rnd(-.07, .07), o: rnd(-80, 80), t0: i * .045, bow: rnd(-120, 120) });
    addShock(P.x, P.y, 20, 900, 1.3, .6); V.gl = 1; lensPulse(P.x, P.y, 600, 1.3, .8, true);
    list.push({ t: 0, dur: 1.1, f: (dt, u) => {
      for (const s of sl) { const lt = u.t - s.t0; if (lt < 0) continue; const grow = Math.min(1, lt / .09), e = Math.max(0, 1 - Math.max(0, lt - .15) / .85);
        const ca = Math.cos(s.a), sa = Math.sin(s.a), nx = -sa, ny = ca;
        const mk = (off: number, wob = 0) => { const pts: number[] = []; for (let j = 0; j <= 24; j++) { const q = (-1 + 2 * (j / 24) * grow) * 1100, w = Math.sin(Math.PI * (j / 24)) * s.bow + off + (Math.random() - .5) * wob; pts.push(P.x + ca * q + nx * (s.o + w), 20, P.y + sa * q + ny * (s.o + w)); } return pts; };
        fx.rib(mk(0), 70 * e, 70 * e, [0, 0, 0], .75 * Math.min(1, e * 1.5), 4, 1.6);   // dark cut in reality that lingers
        fx.rib(mk(0, 3), 46 * e, 46 * e, [.3, .9, 1.5], e * .7, 5, 2);                    // neon blade glow
        fx.rib(mk(0, 14), 14 * e, 4, [.4, 1.1, 1.8], e, 8, 1);                            // crackling plasma edge
        fx.rib(mk(0), 7 * e, 7 * e, [.95, 1.6, 2], e, 0, 1.2);                            // white-hot core
        { const tt = fx.tint; fx.tint = null; fx.rib(mk(10), 3, 3, [2.6, .3, .9], e * .6, 7, 0); fx.rib(mk(-10), 3, 3, [.2, 1.8, 2.7], e * .6, 7, 0); fx.tint = tt; } // chromatic split
        if (lt < .2) { const hq = (-1 + 2 * grow) * 1100; fx.p(P.x + ca * hq + nx * s.o, 22, P.y + sa * hq + ny * s.o, ca * 300 + rnd(-120, 120), rnd(-20, 80), sa * 300 + rnd(-120, 120), .5, 14, [1, 2, 2.6], 4, 1, 0, 1); }
        if (Math.random() < .5 * e) { const q = rnd(-1, 1) * 1000 * grow; fx.p(P.x + ca * q + nx * s.o, 20, P.y + sa * q + ny * s.o, rnd(-60, 60), rnd(30, 120), rnd(-60, 60), .7, 12 + rnd(0, 10), [.6, 1.6, 2.4], 5 + Math.random() * .95, .5, 0, e); } }
      const e2 = Math.min(1, u.t / .1) * Math.max(0, 1 - u.t / 1.1);
      fx.gnd(P.x, P.y, 80 + u.t * 900, [.3, .9, 1.5], e2 * .8, 1, u.t / 1.1, 0, 0, 1.4); } });
    fx.burst(P.x, 20, P.y, 80, 700, 1, 14, [.8, 2, 2.6], 2, .5);
  } else if (k === 1) {
    let n = 0; list.push({ t: 0, dur: 1.9, f: (dt, u) => { while (n < 16 && u.t > n * .09) { n++; const tg = E.filter(e => !e.dead); const e = tg.length ? tg[(Math.random() * tg.length) | 0] : null; const x = e ? e.x : P.x + rnd(-300, 300), y = e ? e.y : P.y + rnd(-300, 300); strikePillar(x, y, 90, 200 + L() * 14, [.5, 1.1, 1.8], true); } } });
  } else if (k === 2) {
    const tg = nearest(P.x, P.y, 600); let cx = P.x, cy = P.y; if (tg) { const a = Math.atan2(tg.y - P.y, tg.x - P.x); cx += Math.cos(a) * 150; cy += Math.sin(a) * 150; }
    let tick = 0; list.push({ t: 0, dur: 2.9, f: (dt, u) => { const k2 = u.t / 2.9; const grow = Math.min(1, u.t / .5); const R = 340;
      fx.gnd(cx, cy, (70 + 230 * grow) * (1 - Math.max(0, k2 - .85) * 4), [1.3, .5, 2.4], 1, 5, k2, 0, 0, 1.5);
      fx.gnd(cx, cy, 120 + 120 * grow, [.8, .3, 1.6], .5, 0, 0, 0, 0, 1.2);
      V.pinch.wx = cx; V.pinch.wz = cy; V.pinch.s = Math.min(1, k2 * 2) * (k2 > .93 ? 0 : 1); V.gl = Math.max(V.gl, .15);
      tick -= dt; for (const e of E) { if (e.dead) continue; const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy) || 1; if (d < R + 100) { const f = e.type === 4 ? 90 : 360; e.x += dx / d * f * dt * (1 - d / (R + 140) * .5); e.y += dy / d * f * dt * (1 - d / (R + 140) * .5); if (tick <= 0 && d < 190) hurt(e, 22 + L() * 2.5, cx, cy, 0); } }
      if (tick <= 0) tick = .2;
      for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = rnd(120, 330); fx.p(cx + Math.cos(a) * r, rnd(4, 30), cy + Math.sin(a) * r, -Math.cos(a) * r * 2 + Math.sin(a) * 160, 0, -Math.sin(a) * r * 2 - Math.cos(a) * 160, .6, 9, [1.8, .8, 2.6], 2, 1.2); }
      if (u.t > 2.7 && !u.d) { u.d = 1; V.pinch.s = 0; for (const e of E) { if (e.dead) continue; const d = Math.hypot(e.x - cx, e.y - cy); if (d < 360) { if (d < 80 && e.type < 4) kill(e); else hurt(e, 420 + L() * 28, cx, cy, 300); } }
        addShock(cx, cy, 10, 1000, 1.5, .7); V.flash = 1; V.shake = 1.2; fx.gnd(cx, cy, 420, [1.4, .6, 2.6], 1, 1, 0, 0, 0, 1.5); fx.burst(cx, 20, cy, 90, 700, 1, 14, [1.6, .8, 2.6], 2, .6); fx.burst(cx, 20, cy, 40, 500, 1, 10, [2, 2, 2.6], 1, .6); snd.boom(); } } });
  } else if (k === 3) {
    G.asc = 7.5; let tk = 0; list.push({ t: 0, dur: 7.5, f: (dt, u) => { P.inv = Math.max(P.inv, .15); const t = u.t, env = Math.min(1, t * 3) * Math.min(1, (7.5 - t) * 2);
      tk -= dt; if (tk <= 0) { tk = .2; const c = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 400 * 400); if (c.length) { const e = c[(Math.random() * c.length) | 0]; strikePillar(e.x + rnd(-15, 15), e.y + rnd(-15, 15), 54 + L() * .8, 70 + L() * 6, [1, .9, 1.7]); } }
      for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const th = -.2 + i * .15, len = (110 + i * 16) * env, flap = Math.sin(t * 5) * .14; const pts: number[] = [];
        for (let j = 0; j <= 9; j++) { const q = j / 9; const ang = th + flap * q; const x = P.x + sd * (12 + Math.cos(ang) * len * q), z = P.y + 8 + Math.sin(ang) * len * q * .9, y = 28 + Math.sin(q * 2.2) * (70 - i * 4) * env; pts.push(x, y, z); }
        fx.rib(pts, 20, 4, [1.1, 1, 1.7], .85 * env, 5, 0.8); }
      const halo: number[] = []; for (let j = 0; j <= 24; j++) { const a = j / 24 * TAU + t * 2; halo.push(P.x + Math.cos(a) * 26, 78, P.y + Math.sin(a) * 26); } fx.rib(halo, 5, 5, [2.2, 2, 2.6], env, 0, 0);
      fx.pil(P.x, P.y, 18, 900, [1, .9, 1.6], .18 * env, 0, 5); fx.gnd(P.x, P.y, 110, [.8, .7, 1.5], .4 * env, 1, .5, 0, 0, 1.3); fx.gnd(P.x, P.y, 90, [1, .9, 1.7], .7 * env, 2, 0, 3, t, 1.4);
      if (Math.random() < .8) fx.p(P.x + rnd(-80, 80), rnd(20, 110), P.y + rnd(-30, 60), rnd(-20, 20), rnd(30, 90), 0, 1.1, 8, [2, 1.8, 2.5], 2); } });
  } else if (k === 5) {
    startQueen();
  } else if (k === 6) {
    startSwordUlt();
  } else if (k === 7) {
    startVoidUlt();
  } else if (k === 8) {
    startSpaceUlt();
  } else if (k === 9) {
    startDustUlt();
  } else if (k === 10) {
    startShrineUlt();
  } else if (k === 11) {
    startMiaUlt();
  } else if (k === 12) {
    startAethUlt();
  } else if (k === 13) {
    startReaperUlt();
  } else if (k === 14) {
    startParagonUlt();
  } else if (k === 15) {
    startNullstarUlt();
  } else {
    let done = false; list.push({ t: 0, dur: 2.2, f: (dt, u) => { const t = u.t; const e = 1 - Math.pow(1 - Math.min(1, t / 1.15), 3); const R = e * 820; const a = t < 1.3 ? 1 : Math.max(0, 1 - (t - 1.3) / .9);
      V.gl = Math.max(V.gl, 1 * a); V.ab = Math.max(V.ab, .008 * a);
      fx.orb(P.x, 0, P.y, Math.max(1, R), [1, .25, 1.4], a, 1, 0, 5); fx.gnd(P.x, P.y, R * 1.08, [1.4, .4, 1.8], a * .8, 1, t / 2.2, 0, 0, 1.7);
      if (t > .45 && !done) { done = true; for (const en of E) { if (en.dead) continue; if (en.type === 4) { hurt(en, en.mhp * .35, P.x, P.y, 100); en.sil = 5; } else { en.sil = 5; kill(en); } }
        ctx.fx.burst(P.x, 30, P.y, 140, 900, 1.2, 14, [2, .5, 2.6], 1, .8); addShock(P.x, P.y, 10, 1400, 1.6, .9); snd.boom(); V.flash = .5; }
      if (Math.random() < .9) { const an = Math.random() * TAU; fx.p(P.x + Math.cos(an) * R, rnd(0, 120), P.y + Math.sin(an) * R, rnd(-60, 60), rnd(-30, 90), rnd(-60, 60), .7, 12, [2, .5, 2.5], 1, 1.5); } } });
  }
  snd.boom();
}

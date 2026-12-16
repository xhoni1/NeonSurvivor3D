// Shared effect library (v0.33): ten reusable, palette-driven magic effects, drawn from the "Magic Abilities" and gold-sigil reference sheets.
// Every piece is a STATELESS draw call: call it once per frame while the effect should be visible.
//   k = grow-in progress 0..1 (animate it yourself, e.g. min(1, t/.8)), a = overall opacity (fade out with it), t = running time in seconds.
// They take a Pal, so any power can re-colour them (Paragon: black ink + white rim; others: their own palette). Keep a <= 1 and radii <= ~300.
// Preview them all in the sandbox ("Effects gallery"). Add new pieces to EFX below so they show up there.
import { ctx, TAU, rnd, P } from './core';
import { PAL, type Pal, galaxy, portal, runeRing, cosmicEye, blackHole, eclipse, dome, helix, rift, chains, grid, cube, spikes, crescent, clockFace, accretion, starburst, ringBurst, wings, specter, nullStar, runeCompass, dustPillar, streakRain, ghost, sword, lance } from './vfx';
import { spawnGd, clearGd } from './gdfx';

const fx = () => ctx.fx;
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k: number) => 1 - Math.pow(1 - cl(k), 3);
const hs = (i: number, s = 0) => { const h = Math.sin(i * 91.7 + s * 13.1) * 43758.5; return h - Math.floor(h); };
/** layered glowing ribbon: wide soft halo, coloured body, hot hairline core */
function line(pts: number[], w: number, pal: Pal, a: number, taper = 1) {
  const f = fx(); f.rib(pts, w * 2.4, w * .6, pal.mid, .33 * a, 0, taper); f.rib(pts, w, w * .3, pal.core, .85 * a, 0, taper); f.rib(pts, w * .35, w * .1, pal.hot, .8 * a, 0, taper);
}

/** 1. LIGHT PILLAR: a tall soft beam with a bright core, a ring and rune circle on the floor, and rising sparks */
export function lightPillar(x: number, y: number, R: number, H: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.5, pal.mid, .3 * a * e, 0, 0, 0, 0, .5); f.gnd(x, y, R * 1.1, pal.core, .8 * a * e, 1, .3, 0, 0, 1.1); f.gnd(x, y, R * .8, pal.hot, .5 * a * e, 7, 0, 3, -t * .4, 1.2);
  f.pil(x, y, R * .4, H * e, pal.core, .65 * a, t, 1); f.pil(x, y, R * .14, H * e, pal.hot, .8 * a, t, 2);
  for (let i = 0; i < 2; i++) { const an = Math.random() * TAU, rr = Math.random() * R * .7; f.p(x + Math.cos(an) * rr, 4, y + Math.sin(an) * rr, 0, 110 + Math.random() * 150, 0, 1.1, 8 + Math.random() * 6, pal.hot, 4, .5, 0, a * e); }
  if (Math.random() < .5) { const an = Math.random() * TAU; f.p(x + Math.cos(an) * R * 1.05, 4, y + Math.sin(an) * R * 1.05, 0, 60, 0, .6, 14, pal.core, 3, 0, 0, .5 * a * e); }
}

/** 2. SPIRAL RIBBON: a glowing ribbon winding up above a thin rune ring (a head glint rides the tip) */
export function spiralRibbon(x: number, y: number, R: number, H: number, pal: Pal, a = 1, k = 1, t = 0, turns = 2.2) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.2, pal.core, .7 * a * e, 7, 0, 2, t * .3, 1); f.gnd(x, y, R * 1.3, pal.mid, .22 * a * e, 0, 0, 0, 0, .5);
  for (let s = 0; s < 2; s++) { const pts: number[] = [], N = 36;
    for (let j = 0; j <= N; j++) { const u = j / N * e, an = t * 1.7 + u * turns * TAU + s * Math.PI, r = R * (1 - .3 * u); pts.push(x + Math.cos(an) * r, 6 + u * H, y + Math.sin(an) * r); }
    line(pts, 6, pal, a, 1.2); const n = pts.length; f.p(pts[n - 3], pts[n - 2], pts[n - 1], 0, 0, 0, .1, 22 * a + 4, pal.hot, 4, 0, 0, a * e); }
  if (Math.random() < .6) { const an = Math.random() * TAU, rr = R * (.6 + Math.random() * .5); f.p(x + Math.cos(an) * rr, 6 + Math.random() * H * e, y + Math.sin(an) * rr, 0, 24, 0, .9, 7, pal.hot, 4, 0, 0, .8 * a); }
}

/** 3. RIBBON COLUMN: three ribbons twist and cross around a column of light that rises from a swirling pool */
export function ribbonColumn(x: number, y: number, R: number, H: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.25, pal.core, .7 * a * e, 5, .5, 0, t * .4, 1); f.gnd(x, y, R * 1.45, pal.mid, .25 * a * e, 0, 0, 0, 0, .6);
  f.pil(x, y, R * .5, H * e, pal.mid, .5 * a, t, 4); f.pil(x, y, R * .18, H * e, pal.hot, .55 * a, t, 5);
  for (let s = 0; s < 3; s++) { const pts: number[] = [], dir = s % 2 ? -1 : 1;
    for (let j = 0; j <= 30; j++) { const u = j / 30 * e, an = s * TAU / 3 + t * 1.3 * dir + u * Math.PI * 1.7 * dir, r = R * (.35 + .5 * Math.sin(u * Math.PI)); pts.push(x + Math.cos(an) * r, 4 + u * H, y + Math.sin(an) * r); }
    line(pts, 5, pal, a, 1.3); }
  if (Math.random() < .5) { const an = Math.random() * TAU, rr = Math.random() * R; f.p(x + Math.cos(an) * rr, 6, y + Math.sin(an) * rr, 0, 90, 0, 1, 7, pal.hot, 4, 0, 0, a * e); }
}

/** 4. ORBIT RINGS: tilted, softly pulsing rings that fade toward their far side, a dotted glyph trail on each, and bright nodes that drag comet tails
 *  around a glowing core (atom / planet / constellation look). n rings, each tilted and turned differently. */
export function orbitRings(x: number, y: number, h: number, R: number, pal: Pal, a = 1, k = 1, t = 0, n = 3) {
  const f = fx(), e = ease(k);
  for (let i = 0; i < n; i++) {
    const RR = R * e * (.8 + .2 * i / Math.max(1, n - 1)) * (1 + .03 * Math.sin(t * 2 + i * 2)), tilt = .45 + i * .5, yaw = i * TAU / n + t * (.2 + i * .05), ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const at = (th: number): number[] => { const u = Math.cos(th) * RR, v = Math.sin(th) * RR; return [x + u * cy - v * ct * sy, h + v * st, y + u * sy + v * ct * cy]; };
    const dep = (th: number) => .4 + .6 * (.5 + .5 * Math.sin(th));      // the far side of the ring is dimmer
    for (let s2 = 0; s2 < 12; s2++) { const th0 = s2 / 12 * TAU, pts: number[] = []; for (let j = 0; j <= 4; j++) pts.push(...at(th0 + j / 4 * TAU / 12)); const d = dep(th0 + TAU / 24);
      f.rib(pts, 5, 5, pal.mid, .25 * a * d, 0, 0); f.rib(pts, 2.2, 2.2, i % 2 ? pal.core : pal.hot, .85 * a * d, 0, 0); }
    for (let j = 0; j < 28; j++) { const th = j / 28 * TAU + t * .15, p = at(th), fl = .5 + .5 * Math.sin(t * 3 + j * 1.9); f.p(p[0], p[1], p[2], 0, 0, 0, .1, 3.5 + 2 * fl, pal.hot, 1, 0, 0, .55 * a * e * dep(th)); }   // dotted glyph trail
    for (let q = 0; q < 2; q++) { const th0 = t * (1.1 + i * .25) * (i % 2 ? -1 : 1) + i * 2 + q * Math.PI, dir = i % 2 ? 1 : -1, tail: number[] = [];
      for (let j = 0; j <= 12; j++) tail.push(...at(th0 + dir * j * .085)); f.rib(tail, 9, 0, pal.core, .5 * a, 0, 1.3); f.rib(tail, 2.6, 0, pal.hot, .85 * a, 0, 1.3);
      const p = at(th0), d = dep(th0); f.p(p[0], p[1], p[2], 0, 0, 0, .1, 20 + 8 * d, pal.hot, 4, 0, 0, a * e); f.p(p[0], p[1], p[2], 0, 0, 0, .1, 44, pal.core, 0, 0, 0, .4 * a * e * d); }
    const mo = at(t * (2.2 + i * .4) + i);  f.p(mo[0], mo[1], mo[2], 0, 0, 0, .1, 9, pal.hot, 4, 0, 0, .8 * a * e);   // a small moon on each ring
  }
  f.p(x, h, y, 0, 0, 0, .1, R * .55 * e + 10, pal.core, 0, 0, 0, .3 * a); f.p(x, h, y, 0, 0, 0, .1, 44 * e + 6, pal.hot, 4, 0, 0, a); f.p(x, h, y, 0, 0, 0, .1, 14 * e, [3, 3, 3], 0, 0, 0, .6 * a);
  f.gnd(x, y, R * .9 * e, pal.core, .22 * a, 0, 0, 0, 0, .8); f.gnd(x, y, R * e, pal.mid, .3 * a, 1, .5, 0, t * .3, 1);   // light cast on the floor beneath
}

/** 5. HEXAGRAM SIGIL: a layered star-of-six rune circle drawn flat on the floor, with small circles at the six points */
export function hexSigil(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k), rot = t * .2, RR = R * e;
  f.gnd(x, y, R * 1.15, pal.mid, .2 * a * e, 0, 0, 0, 0, .5); f.gnd(x, y, R * 1.02, pal.core, .85 * a * e, 1, .3, 0, 0, 1.0); f.gnd(x, y, R * .66, pal.core, .6 * a * e, 1, .6, 0, 0, 1.02); f.gnd(x, y, R * .86, pal.hot, .5 * a * e, 7, 0, 5, -rot, 1.04);
  for (let s = 0; s < 2; s++) { const pts: number[] = []; for (let j = 0; j <= 3; j++) { const an = rot + s * Math.PI / 3 + (j % 3) * TAU / 3 + Math.PI / 6; pts.push(x + Math.cos(an) * RR * .93, 3, y + Math.sin(an) * RR * .93); } line(pts, 2.4, pal, a, 0); }
  for (let j = 0; j < 6; j++) { const an = rot + j * TAU / 6 + Math.PI / 6; f.gnd(x + Math.cos(an) * RR * .93, y + Math.sin(an) * RR * .93, R * .14 * e, pal.core, .65 * a, 1, 0, 0, 0, 1.06); }
  f.gnd(x, y, R * .3, pal.hot, .5 * a * e, 0, 0, 0, 0, 1.1);
  if (Math.random() < .4) { const an = rot + Math.floor(Math.random() * 6) * TAU / 6 + Math.PI / 6; f.p(x + Math.cos(an) * RR * .93, 4, y + Math.sin(an) * RR * .93, 0, 60, 0, .7, 10, pal.hot, 4, 0, 0, a); }
}

/** 6. GALAXY SPIRAL: slowly turning spiral arms of glowing dots on the floor, with a nebula haze and a bright core */
export function galaxySpiral(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0, arms = 3) {
  const f = fx(), e = ease(k), RR = R * e;
  f.gnd(x, y, R * 1.1, pal.mid, .3 * a * e, 8, .5, 2, -t * .15, .6); f.gnd(x, y, R * .3, pal.core, .5 * a * e, 0, 0, 0, 0, .9);
  for (let s = 0; s < arms; s++) { const pts: number[] = []; for (let j = 0; j <= 30; j++) { const u = j / 30, r = RR * (.08 + .92 * u), an = s * TAU / arms + u * 3.3 - t * .5; pts.push(x + Math.cos(an) * r, 3, y + Math.sin(an) * r); } line(pts, 2.2, pal, .6 * a, 1.4);
    for (let q = 0; q < 2; q++) { const u = Math.random(), r = RR * (.08 + .92 * u), an = s * TAU / arms + u * 3.3 - t * .5 + rnd(-.12, .12); f.p(x + Math.cos(an) * r, 5, y + Math.sin(an) * r, 0, 12, 0, 1, 5 + Math.random() * 5, pal.hot, 1, 0, 0, a); } }
  f.p(x, 8, y, 0, 0, 0, .1, 30 * e + 6, pal.hot, 4, 0, 0, a);
}

/** 7. CRYSTAL BURST: a fan of sharp shards that grows out of the floor, on a frost ring */
export function crystalBurst(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, seed = 0, n = 9) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.2, pal.core, .5 * a * e, 1, .4, 0, 0, 1.0); f.gnd(x, y, R * 1.1, pal.mid, .3 * a * e, 2, 0, seed, 0, .9);
  for (let i = 0; i < n; i++) { const h1 = hs(i, seed), h2 = hs(i + 40, seed), an = i / n * TAU + h1 * .5, r0 = R * (.12 + .3 * (i % 2)), ln = R * (.55 + .65 * h2), Ht = ln * (.85 + h1 * .5) * e, lean = ln * .3 * e,
      bx = x + Math.cos(an) * r0, bz = y + Math.sin(an) * r0, tx = bx + Math.cos(an) * lean, tz = bz + Math.sin(an) * lean, w = 8 + 8 * h2, pts = [bx, 2, bz, (bx + tx) / 2, Ht * .55, (bz + tz) / 2, tx, Ht, tz];
    f.rib(pts, w * 2, 0, pal.mid, .3 * a, 0, 1.4); f.rib(pts, w, 0, pal.core, .75 * a, 0, 1.4); f.rib(pts, w * .3, 0, pal.hot, .8 * a, 0, 1.4); f.p(tx, Ht, tz, 0, 0, 0, .1, 10, pal.hot, 4, 0, 0, .8 * a * e); }
  if (Math.random() < .5) { const an = Math.random() * TAU, rr = Math.random() * R; f.p(x + Math.cos(an) * rr, 10, y + Math.sin(an) * rr, 0, 40, 0, 1.2, 6, pal.hot, 4, 0, 0, a * e); }
}

/** 8. SPIKE FLARE: a bright flare with long thin radiating spikes and flying glyph flecks (the gold "star explosion") */
export function spikeFlare(x: number, y: number, h: number, R: number, pal: Pal, a = 1, k = 1, t = 0, n = 14) {
  const f = fx(), e = ease(k);
  for (let i = 0; i < n; i++) { const h1 = hs(i, 3), an = i / n * TAU + h1 * .25, ln = R * (i % 3 ? .45 + .5 * h1 : 1.0) * e, c = Math.cos(an), s = Math.sin(an), pts = [x + c * 6, h, y + s * 6, x + c * ln, h + (h1 - .5) * 8, y + s * ln];
    f.rib(pts, 9, 0, pal.mid, .3 * a, 0, 1); f.rib(pts, 4.5, 0, i % 2 ? pal.core : pal.hot, .8 * a, 0, 1); }
  f.p(x, h, y, 0, 0, 0, .1, R * .9 * e + 10, pal.core, 0, 0, 0, .4 * a); f.p(x, h, y, 0, 0, 0, .1, R * .7 * e + 14, pal.hot, 4, 0, 0, a);
  f.gnd(x, y, R * .8 * e, pal.core, .35 * a, 1, .4, 0, t, 1);
  if (Math.random() < .8) { const an = Math.random() * TAU; f.p(x + Math.cos(an) * R * .3, h, y + Math.sin(an) * R * .3, Math.cos(an) * 200, rnd(-20, 40), Math.sin(an) * 200, .9, 5 + Math.random() * 4, pal.hot, 1, 1.2, 0, a * e); }
}

/** 9. STORM COLUMN: a cloud cap, a narrowing funnel of wind ribbons, bolts that strike the floor, and a swirl on the ground */
export function stormColumn(x: number, y: number, R: number, H: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k), top = H * e;
  f.gnd(x, y, R * 1.2, pal.core, .55 * a * e, 5, .5, 1, t * .8, 1); f.gnd(x, y, R * 1.4, pal.mid, .25 * a * e, 0, 0, 0, 0, .5);
  for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + t * .4; f.p(x + Math.cos(an) * R * .55, top, y + Math.sin(an) * R * .55, 0, 0, 0, .1, R * .75, pal.mid, 0, 0, 0, .38 * a * e); }
  f.p(x, top, y, 0, 0, 0, .1, R * .9, pal.core, 0, 0, 0, .25 * a * e);
  for (let s = 0; s < 3; s++) { const pts: number[] = []; for (let j = 0; j <= 28; j++) { const u = j / 28, an = t * 5 + u * 9 + s * TAU / 3, r = R * (.12 + .8 * u * u); pts.push(x + Math.cos(an) * r, 4 + u * top * .92, y + Math.sin(an) * r); } line(pts, 3.4, pal, .8 * a, 1); }
  if (Math.random() < .12 * a) { const bx = x + rnd(-R * .4, R * .4), bz = y + rnd(-R * .4, R * .4); f.bolt(bx, top, bz, x + rnd(-R, R), 2, y + rnd(-R, R), 4, pal.hot, a, 26, 8, true); }
}

/** 10. LIGHT RAIN: beams of light fall through the area, each with a bright head and a fading tail; on landing it flashes a short column,
 *  throws a ring and sparks, and the floor glows like a field of light. n = number of beams. */
export function lightRain(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0, n = 22) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.15, pal.mid, .25 * a * e, 0, 0, 0, 0, .5); f.gnd(x, y, R * 1.05, pal.core, .4 * a * e, 1, .4, 0, 0, 1.0); f.gnd(x, y, R * .8, pal.hot, .22 * a * e, 7, 0, 3, t * .2, 1.02);
  for (let i = 0; i < n; i++) {
    const an = hs(i, 1) * TAU, rr = R * Math.sqrt(hs(i, 2)), px = x + Math.cos(an) * rr, pz = y + Math.sin(an) * rr, ph = (t * (.5 + hs(i, 3) * .35) + hs(i, 4)) % 1, big = i % 5 === 0;
    if (ph < .8) { const fall = ph / .8, hy = 4 + (big ? 420 : 340) * (1 - Math.pow(fall, 1.6)) * e, w = big ? 1.5 : 1;
      for (let j = 0; j < 3; j++) { const y0 = hy + j * 46, y1 = hy + (j + 1) * 46, al = a / (1 + j * 1.1); f.rib([px, y0, pz, px, y1, pz], (6 - j) * w, (5 - j) * w, pal.mid, .28 * al, 0, 0); f.rib([px, y0, pz, px, y1, pz], (2.6 - j * .6) * w, (2.2 - j * .5) * w, j ? pal.core : pal.hot, .85 * al, 0, 0); }
      f.p(px, hy, pz, 0, 0, 0, .1, (big ? 20 : 12), pal.hot, 4, 0, 0, a * e);
    } else { const u = (ph - .8) / .2, fa = 1 - u;
      f.gnd(px, pz, 12 + u * (big ? 90 : 55), pal.core, .7 * fa * a, 1, 0, 0, 0, 1.1); if (i % 3 === 0) f.pil(px, pz, 5 + (big ? 3 : 0), (big ? 150 : 90) * fa, pal.core, .6 * fa * a, t, i);
      if (u < .25) { const an2 = Math.random() * TAU; f.p(px, 6, pz, Math.cos(an2) * 70, 90 + Math.random() * 110, Math.sin(an2) * 70, .7, 5, pal.hot, 4, .6, 1.2, a); } }
  }
}

/** 11. LASER BEAM: a straight energy beam from (x,y) along ang with a muzzle flare, crackle and a head. style 0 = burst head (purple), 1 = big glowing orb head (cyan), 2 = thin white needle */
export function laserBeam(x: number, y: number, ang: number, len: number, pal: Pal, a = 1, k = 1, t = 0, style = 0) {
  const f = fx(), e = ease(k), L = len * e, c = Math.cos(ang), s = Math.sin(ang), ex = x + c * L, ez = y + s * L, w = style === 2 ? 4 : 11, B = [x, 26, y, ex, 26, ez];
  f.rib(B, w * 2.6, w * 2.2, pal.mid, .3 * a, 0, 0); f.rib(B, w * 1.3, w * 1.1, pal.core, .85 * a, 0, 0); f.rib(B, w * .5, w * .4, pal.hot, .9 * a, 0, 0);
  const jp: number[] = []; for (let j = 0; j <= 16; j++) { const u = j / 16, o = Math.sin(u * 30 + t * 40) * w * .6; jp.push(x + (ex - x) * u - s * o, 26, y + (ez - y) * u + c * o); } f.rib(jp, 1.8, 1.8, pal.hot, .6 * a, 1, 0);
  f.p(x, 26, y, 0, 0, 0, .1, w * 4.5, pal.hot, 4, 0, 0, a * e);
  if (style === 1) { f.p(ex, 26, ez, 0, 0, 0, .1, 78, pal.core, 0, 0, 0, .5 * a * e); f.p(ex, 26, ez, 0, 0, 0, .1, 40, pal.hot, 0, 0, 0, a * e); }
  else if (style === 0) { f.p(ex, 26, ez, 0, 0, 0, .1, 64, pal.hot, 4, 0, 0, a * e); f.p(ex, 26, ez, 0, 0, 0, .1, 50, pal.core, 0, 0, 0, .5 * a * e); }
  else f.p(ex, 26, ez, 0, 0, 0, .1, 22, pal.hot, 3, 0, 0, a * e);
  const u = Math.random(); f.p(x + (ex - x) * u + rnd(-10, 10), 26 + rnd(-10, 10), y + (ez - y) * u + rnd(-10, 10), rnd(-90, 90), rnd(-40, 80), rnd(-90, 90), .6, 5, pal.hot, 1, .8, 0, a * e);
  f.p(ex + rnd(-8, 8), 26, ez + rnd(-8, 8), c * 160 + rnd(-90, 90), rnd(-30, 80), s * 160 + rnd(-90, 90), .5, 6, pal.hot, 1, .8, 0, a * e);
}

/** 12. DOME SIGIL: a glass dome over a floor circle holding two counter-turning squares (shield / ward) */
export function domeSigil(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k); dome(x, y, R * e, a, pal);
  f.gnd(x, y, R * 1.03, pal.core, .7 * a * e, 1, .3, 0, 0, 1.0); f.gnd(x, y, R * .88, pal.hot, .4 * a * e, 7, 0, 4, t * .2, 1.02); f.gnd(x, y, R * .42, pal.core, .5 * a * e, 1, .5, 0, 0, 1.03);
  for (let s2 = 0; s2 < 2; s2++) { const pts: number[] = [], rot = (s2 ? -1 : 1) * t * .18 + s2 * Math.PI / 4; for (let j = 0; j <= 4; j++) { const an = rot + j * TAU / 4 + Math.PI / 4; pts.push(x + Math.cos(an) * R * .72 * e, 3, y + Math.sin(an) * R * .72 * e); } line(pts, 2.2, pal, a, 0); }
}

/** 13. NEBULA CLOUD: a swirling cloud of soft light with twinkling stars and a ring round it */
export function nebulaCloud(x: number, y: number, h: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k);
  for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + t * (i % 2 ? .3 : -.2) + hs(i, 2), r = R * e * (.2 + .6 * hs(i, 5)); f.p(x + Math.cos(an) * r, h + Math.sin(t + i) * 12, y + Math.sin(an) * r, 0, 0, 0, .1, R * (.3 + .25 * hs(i, 6)), i % 3 ? pal.mid : pal.core, 0, 0, 0, .28 * a * e); }
  for (let i = 0; i < 12; i++) { const an = hs(i, 8) * TAU, r = R * e * (.1 + .8 * hs(i, 9)), tw = .5 + .5 * Math.sin(t * 3 + i * 2); f.p(x + Math.cos(an + t * .2) * r, h + hs(i, 3) * 20 - 10, y + Math.sin(an + t * .2) * r, 0, 0, 0, .1, 7 + 7 * tw, pal.hot, 4, 0, 0, a * e * tw); }
  orbitRings(x, y, h, R * 1.05, pal, a * .6, k, t, 1);
}

/** 14. PLANET + COMET: a glowing orb with a ring, small satellites and a long curving tail */
export function planetComet(x: number, y: number, h: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k), tail: number[] = [];
  for (let j = 0; j <= 24; j++) { const u = j / 24; tail.push(x - u * R * 1.7 * e, h + Math.sin(u * 4 + t * 2) * 10 + u * 22, y + Math.sin(u * 3 + t) * R * .28 * u); } line(tail, 11, pal, a, 1.3);
  f.p(x, h, y, 0, 0, 0, .1, 70 * e, pal.core, 0, 0, 0, .5 * a); f.p(x, h, y, 0, 0, 0, .1, 36 * e, pal.hot, 0, 0, 0, a); f.p(x, h, y, 0, 0, 0, .1, 22 * e, pal.hot, 4, 0, 0, a);
  orbitRings(x, h, y, R * .55, pal, a * .7, k, t, 2);
  for (let q = 0; q < 3; q++) { const an = t * (1.5 + q * .5) + q * 2.1; f.p(x + Math.cos(an) * R * .45 * e, h + Math.sin(an * 1.3) * 10, y + Math.sin(an) * R * .45 * e, 0, 0, 0, .1, 8, pal.hot, 4, 0, 0, a * e); }
}

/** 15. FIRE BURST: an explosion: a hot core, rolling flames, a shock ring and falling embers (loop k to repeat) */
export function fireBurst(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k), fade = 1 - k * .5;
  f.gnd(x, y, R * 1.3 * e, pal.mid, .35 * a * fade, 0, 0, 0, 0, .6); f.gnd(x, y, R * e, pal.core, .55 * a * fade, 1, 0, 0, 0, 1.1);
  f.p(x, 30, y, 0, 0, 0, .1, R * .9 * (1 - .4 * k), pal.hot, 4, 0, 0, a * fade); f.p(x, 30, y, 0, 0, 0, .1, R * 1.1, pal.core, 0, 0, 0, .4 * a * fade);
  for (let q = 0; q < 4; q++) f.p(x + rnd(-R * .5, R * .5) * e, 10, y + rnd(-R * .5, R * .5) * e, rnd(-60, 60), 120 + rnd(0, 180), rnd(-60, 60), .8, 24 + rnd(0, 20), pal.core, 0, 1.2, 0, .55 * a);
  for (let q = 0; q < 3; q++) f.p(x, 20, y, rnd(-220, 220), 120 + rnd(0, 240), rnd(-220, 220), 1.1, 5, pal.hot, 1, .6, 1.2, a);
}

/** 16. MUSHROOM BLAST: a rising stem topped by a spreading glowing cap, with embers raining from it */
export function mushroomBlast(x: number, y: number, R: number, H: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k), top = H * e, ring: number[] = [];
  f.gnd(x, y, R * 1.2, [0, 0, 0], .6 * a * e, 3, t * .2, 3, 0, .8); f.gnd(x, y, R, pal.core, .6 * a * e, 1, .3, 0, 0, 1.1);
  f.pil(x, y, R * .3, top, pal.core, .6 * a, t, 1); f.pil(x, y, R * .12, top, pal.hot, .6 * a, t, 2);
  for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + t * .3; f.p(x + Math.cos(an) * R * .65 * e, top, y + Math.sin(an) * R * .65 * e, 0, 0, 0, .1, R * .55, pal.mid, 0, 0, 0, .4 * a * e); }
  f.p(x, top + 10, y, 0, 0, 0, .1, R * .8, pal.core, 0, 0, 0, .4 * a * e); f.p(x, top, y, 0, 0, 0, .1, R * .4, pal.hot, 4, 0, 0, a * e);
  for (let j = 0; j <= 28; j++) { const an = j / 28 * TAU; ring.push(x + Math.cos(an) * R * .75 * e, top * .88, y + Math.sin(an) * R * .75 * e); } line(ring, 3, pal, .8 * a * e, 0);
  const an = Math.random() * TAU, rr = Math.random() * R * .7; f.p(x + Math.cos(an) * rr, top, y + Math.sin(an) * rr, 0, -120, 0, 1.4, 5, pal.hot, 1, 0, 0, a * e);
}

/** 17. VORTEX BEAM: a dark spinning disc with a bright swirling rim, spiral arms drawn inward and a beam of light from its centre (black hole + beam) */
export function vortexBeam(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.3, pal.mid, .3 * a * e, 0, 0, 0, 0, .6); f.gnd(x, y, R * e, [0, 0, 0], .95 * a, 3, t * .3, 2, 0, .9); f.gnd(x, y, R * 1.02 * e, pal.core, .8 * a, 5, .5, 0, t * .8, 1.0);
  for (let s2 = 0; s2 < 3; s2++) { const pts: number[] = []; for (let j = 0; j <= 24; j++) { const u = j / 24, r = R * e * (1 - .9 * u), an = s2 * TAU / 3 + t * 1.4 + u * 3; pts.push(x + Math.cos(an) * r, 3, y + Math.sin(an) * r); } line(pts, 2.4, pal, .7 * a, 1.2); }
  f.pil(x, y, R * .14, 380 * e, pal.hot, .8 * a, t, 2); f.pil(x, y, R * .35, 380 * e, pal.core, .35 * a, t, 3); f.p(x, 26, y, 0, 0, 0, .1, 44, pal.hot, 4, 0, 0, a * e);
}

/** 18. EQUALIZER RING: a ring of tall bars that dance up and down, with a bright sphere floating above (the cube-ring tile) */
export function equalizerRing(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0, n = 28) {
  const f = fx(), e = ease(k);
  f.gnd(x, y, R * 1.1, pal.core, .5 * a * e, 1, .3, 0, 0, 1.0); f.gnd(x, y, R * .95, [0, 0, 0], .7 * a * e, 3, t * .2, 1, 0, .9);
  for (let i = 0; i < n; i++) { const an = i / n * TAU + t * .2, px = x + Math.cos(an) * R, pz = y + Math.sin(an) * R, hg = (24 + 80 * (.5 + .5 * Math.sin(t * 4 + i * .9 + hs(i, 2) * 3))) * e, B = [px, 2, pz, px, hg, pz];
    f.rib(B, 9, 9, pal.core, .8 * a, 0, 0); f.rib(B, 2.6, 2.6, pal.hot, .85 * a, 0, 0); f.p(px, hg, pz, 0, 0, 0, .1, 12, pal.hot, 4, 0, 0, a * e); }
  f.p(x, 120 + Math.sin(t * 2) * 8, y, 0, 0, 0, .1, 78 * e, pal.core, 0, 0, 0, .45 * a); f.p(x, 120 + Math.sin(t * 2) * 8, y, 0, 0, 0, .1, 38 * e, pal.hot, 4, 0, 0, a);
}

/** 19. MAGIC CIRCLES (kind 0-11, from the red sigil sheet): thin hand-drawn style sigils drawn as glowing line work at height h above the floor.
 *  0 triangle-in-circle, 1 clock ring, 2 pentagram, 3 hex web, 4 three-circle alchemy triangle, 5 inverted triangle with arrows, 6 arrow comb,
 *  7 crescent S, 8 hourglass cross, 9 orb cross, 10 chalice fork, 11 eye arc. */
export function magicCircle(kind: number, x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0, h = 3, rot = t * .2) {
  const f = fx(), e = ease(k); if (e <= 0) return; const RR = R * (.6 + .4 * e), co = Math.cos(rot), si = Math.sin(rot);
  const P = (u: number, v: number): number[] => [x + (u * co - v * si) * RR, h, y + (u * si + v * co) * RR];
  const path = (q: number[][]) => { const o: number[] = []; for (const [u, v] of q) o.push(...P(u, v)); return o; };
  const arc = (cu: number, cv: number, r: number, a0: number, a1: number, n = 28) => { const q: number[][] = []; for (let i = 0; i <= n; i++) { const an = a0 + (a1 - a0) * i / n; q.push([cu + Math.cos(an) * r, cv + Math.sin(an) * r]); } return q; };
  const C = (cu: number, cv: number, r: number) => arc(cu, cv, r, 0, TAU, r < .15 ? 12 : 30);
  const poly = (r: number, n: number, a0: number, m = 1) => { const q: number[][] = []; for (let i = 0; i <= n; i++) { const an = a0 + (i * m % n) * TAU / n; q.push([Math.cos(an) * r, Math.sin(an) * r]); } return q; };
  const sk = (q: number[][], w = 2.2) => { const pts = path(q); f.rib(pts, w, w, pal.core, .65 * a * e, 0, 0); f.rib(pts, w * .35, w * .35, pal.hot, .4 * a * e, 0, 0); };
  const ln = (u0: number, v0: number, u1: number, v1: number, w = 2.2) => sk([[u0, v0], [u1, v1]], w);
  f.gnd(x, y, R * 1.05, pal.mid, .07 * a * e, 0, 0, 0, 0, h);
  switch (kind % 12) {
    case 0: sk(C(0, 0, 1), 2.6); sk(C(0, 0, .9)); sk(poly(.85, 3, -Math.PI / 2)); sk(C(0, 0, .5)); sk(C(0, -.85, .08)); sk(poly(.42, 3, Math.PI / 2)); break;
    case 1: sk(C(0, 0, 1), 2.6); sk(C(0, 0, .86)); sk(C(0, 0, .55)); for (let i = 0; i < 8; i++) { const an = i * TAU / 8; ln(Math.cos(an) * .55, Math.sin(an) * .55, Math.cos(an) * .86, Math.sin(an) * .86, 1.6); } sk(poly(.5, 3, -Math.PI / 2)); sk(C(0, 0, .12)); sk(C(0, .3, .06)); sk(C(0, -.3, .06)); break;
    case 2: sk(C(0, 0, 1), 2.6); sk(C(0, 0, .92)); sk(poly(.88, 5, -Math.PI / 2, 2)); sk(C(0, 0, .33)); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * TAU / 5; sk(C(Math.cos(an) * .88, Math.sin(an) * .88, .08)); } break;
    case 3: sk(C(0, 0, 1), 2.6); sk(C(0, 0, .78)); sk(poly(.75, 3, -Math.PI / 2)); sk(poly(.75, 3, Math.PI / 2)); sk(poly(.3, 6, 0)); for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ln(Math.cos(an) * .3, Math.sin(an) * .3, Math.cos(an) * .75, Math.sin(an) * .75, 1.3); sk(C(Math.cos(an) * .75, Math.sin(an) * .75, .06)); } break;
    case 4: sk(C(0, 0, 1), 2.6); sk(poly(.8, 3, -Math.PI / 2)); for (let i = 0; i < 3; i++) { const an = -Math.PI / 2 + i * TAU / 3; sk(C(Math.cos(an) * .8, Math.sin(an) * .8, .22)); } sk(C(0, 0, .15)); sk(poly(.4, 3, Math.PI / 2)); break;
    case 5: sk(poly(.95, 3, Math.PI / 2), 2.6); for (let i = 0; i < 3; i++) { const an = Math.PI / 2 + i * TAU / 3, px = Math.cos(an) * .95, py = Math.sin(an) * .95; sk([[px - .1, py - .1], [px + .1, py - .1], [px, py + .12], [px - .1, py - .1]]); } sk(C(0, 0, .35)); sk(C(0, 0, .12)); ln(-.4, 0, .4, 0, 1.6); break;
    case 6: for (let i = 0; i < 5; i++) { const u = -.7 + i * .35; ln(u, -.55, u, .55); sk([[u - .09, -.42], [u, -.58], [u + .09, -.42]], 1.8); sk(C(u, .72, .09)); } ln(-.8, .55, .8, .55); ln(-.8, -.65, .8, -.65, 1.4); break;
    case 7: sk(arc(0, 0, .85, .7, 5.7), 2.6); sk(arc(.1, 0, .55, 3.7, 8.2)); ln(0, -.2, 0, .2); sk(C(0, 0, .08)); ln(.55, -.15, .9, -.15, 1.6); ln(.55, .15, .9, .15, 1.6); break;
    case 8: sk([[-.85, -.75], [.85, -.75], [0, 0], [-.85, -.75]], 2.4); sk([[-.85, .75], [.85, .75], [0, 0], [-.85, .75]], 2.4); ln(0, -1, 0, 1); sk(C(0, -.5, .2)); sk(C(0, .5, .2)); sk(C(-.55, 0, .11)); sk(C(.55, 0, .11)); sk(C(0, -.97, .05)); break;
    case 9: ln(0, -1, 0, .95, 2.4); ln(-.9, .05, .9, .05); sk(C(0, -.4, .35)); sk(arc(0, .1, .8, .3, 2.8)); sk(C(0, .95, .05)); sk(C(-.9, .05, .05)); sk(C(.9, .05, .05)); break;
    case 10: sk(arc(0, -.35, .55, 0, Math.PI), 2.4); ln(0, .2, 0, .95, 2.4); sk(C(0, .98, .05)); ln(-.55, -.35, -.85, -.65); ln(.55, -.35, .85, -.65); sk(C(0, -.05, .2)); sk(C(0, -.05, .07)); ln(-.4, .5, .4, .5, 1.6); break;
    default: ln(0, -.95, 0, .9, 2.4); sk(arc(0, .1, .7, 3.5, 5.9), 2.4); sk(C(0, .1, .25)); sk(C(0, .1, .08)); ln(-.6, .4, .6, -.1); sk(C(-.6, .4, .05)); sk(C(.6, -.1, .05)); break;
  }
  if (kind % 12 < 5) f.gnd(x, y, R * .96, pal.core, .16 * a * e, 7, 0, kind + 2, -rot, h + .1);   // the tiny script ring between the lines
}

/** MAGIC STACK: several circles hover above each other (0 = on the floor) and turn in opposite directions, so the view parallaxes as you move.
 *  kinds = which design for each layer; gap = height between layers. Layers rise and appear one after another as k goes 0..1. */
export function magicStack(x: number, y: number, R: number, pal: Pal, a = 1, k = 1, t = 0, kinds: number[] = [0, 2, 4], gap = 26) {
  const f = fx(), n = kinds.length;
  for (let i = 0; i < n; i++) { const ki = cl((k * (1 + n * .18) - i * .18) / .6); if (ki <= 0) continue; const e = ease(ki), h = 3 + i * gap * e;
    magicCircle(kinds[i], x, y, R * (1 - i * .1), pal, a * (.8 - i * .1), 1, t, h, (i % 2 ? -1 : 1) * t * (.22 + .08 * i) + i * .9); if (i) f.p(x, h, y, 0, 0, 0, .1, 14, pal.hot, 4, 0, 0, .4 * a * e); }
  const top = 3 + (n - 1) * gap * ease(k); for (let j = 0; j < 3; j++) { const an = j * TAU / 3 + t * .2, px = x + Math.cos(an) * R * .7, pz = y + Math.sin(an) * R * .7; f.rib([px, 2, pz, px, top, pz], 1.6, 1.6, pal.core, .22 * a, 0, 1); }   // faint posts joining the layers
}

type GF = (x: number, y: number, p: Pal, a: number, k: number, T: number) => void;
let AIMX = 0, AIMY = 0;   // the real cursor position; the gallery draws at the player and uses this only for direction
const aim0 = (_x: number, _y: number) => Math.atan2(AIMY - P.y, AIMX - P.x) || 0;
const GAL: Record<string, GF> = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['mc' + i, ((x, y, p, a, k, T) => magicCircle(i, x, y, 150, p, a, k, T)) as GF])),
  pillar: (x, y, p, a, k, T) => lightPillar(x, y, 70, 420, p, a, k, T), spiral: (x, y, p, a, k, T) => spiralRibbon(x, y, 90, 230, p, a, k, T), column: (x, y, p, a, k, T) => ribbonColumn(x, y, 80, 300, p, a, k, T),
  orbit: (x, y, p, a, k, T) => orbitRings(x, y, 70, 110, p, a, k, T), hex: (x, y, p, a, k, T) => hexSigil(x, y, 150, p, a, k, T), galaxyS: (x, y, p, a, k, T) => galaxySpiral(x, y, 170, p, a, k, T),
  crystal: (x, y, p, a, k) => crystalBurst(x, y, 110, p, a, k, 3), flare: (x, y, p, a, k, T) => spikeFlare(x, y, 40, 150, p, a, k, T), storm: (x, y, p, a, k, T) => stormColumn(x, y, 110, 320, p, a, k, T), rain: (x, y, p, a, k, T) => lightRain(x, y, 160, p, a, k, T),
  laser0: (x, y, p, a, k, T) => laserBeam(P.x + Math.cos(aim0(x, y)) * 40, P.y + Math.sin(aim0(x, y)) * 40, aim0(x, y), 440, p, a, k, T, 0), laser1: (x, y, p, a, k, T) => laserBeam(P.x + Math.cos(aim0(x, y)) * 40, P.y + Math.sin(aim0(x, y)) * 40, aim0(x, y), 440, p, a, k, T, 1), laser2: (x, y, p, a, k, T) => laserBeam(P.x + Math.cos(aim0(x, y)) * 40, P.y + Math.sin(aim0(x, y)) * 40, aim0(x, y), 440, p, a, k, T, 2),
  domeS: (x, y, p, a, k, T) => domeSigil(x, y, 130, p, a, k, T), nebula: (x, y, p, a, k, T) => nebulaCloud(x, y, 50, 120, p, a, k, T), planet: (x, y, p, a, k, T) => planetComet(x, y, 50, 130, p, a, k, T),
  fire: (x, y, p, a, k, T) => fireBurst(x, y, 120, p, a, k, T), mushroom: (x, y, p, a, k, T) => mushroomBlast(x, y, 90, 260, p, a, k, T), vortex: (x, y, p, a, k, T) => vortexBeam(x, y, 110, p, a, k, T), equalizer: (x, y, p, a, k, T) => equalizerRing(x, y, 110, p, a, k, T),
  galaxy: (x, y, p, a, k, T) => galaxy(x, y, 160, p, a * k, T), portal: (x, y, p, a, k, T) => portal(x, y, 90, p, a * k, T), runeRing: (x, y, p, a, k, T) => runeRing(x, y, 130, a * k, p, T, 10, 1), cosmicEye: (x, y, p, a, k, T) => cosmicEye(x, y, 110, a * k, p, T, 1),
  blackHole: (x, y, p, _a, _k, T) => blackHole(x, y, 100, p, T), eclipse: (x, y, p, a, k, T) => eclipse(x, y, 120, a * k, p, T), dome: (x, y, p, a, k) => dome(x, y, 130, a * k, p), helix: (x, y, p, a, k, T) => helix(x - 150, y, 0, 300, p, T, 11, a * k),
  rift: (x, y, p, a, k) => rift(x - 160, y, x + 160, y, p, a, 12, 3, k), chains: (x, y, p, _a, _k, T) => chains(x, y, 100, p, T), grid: (x, y, p, a, k, T) => grid(x, y, 150, 6, p, a * k, T), cube: (x, y, p, a, k, T) => cube(x, y, 60, p, a * k, T),
  spikes: (x, y, p, a, k) => spikes(x, y, 110, 12, k, p, 2, 80, true, a), crescent: (x, y, p, a, k) => crescent(x, y, 0, 120, 2.4, k, p, 24, a), clock: (x, y, p, a, k, T) => clockFace(x, y, 100, p, a * k, T, 0), accretion: (x, y, p, a, k, T) => accretion(x, y, 100, p, a * k, T),
  starburst: (x, y, p, _a, _k, T) => starburst(x, y, (T % 2) / 2, 200, p, 1, 22), ringBurst: (x, y, p, _a, _k, T) => ringBurst(x, y, 160, (T % 1.6) / 1.6, p), wings: (x, y, p, a, k, T) => wings(x, y, a * k, T, p), specter: (x, y, p, a, k, T) => specter(x, y, 20, 0, a * k, T, p, 1),
  nullStar: (x, y, p, a, k, T) => nullStar(x, y, 60, 110, a * k, T, p), compass: (x, y, p, a, k, T) => runeCompass(x, y, 120, a * k, T, p), dustPillar: (x, y, p, a, k) => dustPillar(x, y, 260, 40, a * k, p), streakRain: (x, y, p, a, k) => streakRain(x, y, 160, 18, a * k, 1, p),
  mcS3: (x, y, p, a, k, T) => magicStack(x, y, 150, p, a, k, T, [0, 2, 4]), mcS4: (x, y, p, a, k, T) => magicStack(x, y, 150, p, a, k, T, [3, 1, 5, 2], 28), mcTower: (x, y, p, a, k, T) => magicStack(x, y, 150, p, a, k, T, [1, 9, 4, 10, 11, 7], 34),
  ghost: (x, y, p, a, k, T) => ghost(x, y, p, a * k, T), sword: (x, y, p, a, k, T) => sword(x - 80, y, 0, 160, p, a * k, T), lance: (x, y, p, a, k) => lance(x - 100, y, 0, 220, p, a * k),
};
/** gallery list: [id, label, group]. Ids starting 'gd:' are 00GameDevs library effects (3D, spawned at the cursor every 8 s) */
export const EFX: [string, string, string][] = [
  ['pillar', 'Light pillar', 'New'], ['spiral', 'Spiral ribbon', 'New'], ['column', 'Ribbon column', 'New'], ['orbit', 'Orbit rings', 'New'], ['hex', 'Hexagram sigil', 'New'], ['galaxyS', 'Galaxy spiral', 'New'], ['crystal', 'Crystal burst', 'New'], ['flare', 'Spike flare', 'New'], ['storm', 'Storm column', 'New'], ['rain', 'Light rain', 'New'],
  ['laser0', 'Laser (burst)', 'Sheet extras'], ['laser1', 'Laser (orb)', 'Sheet extras'], ['laser2', 'Laser (needle)', 'Sheet extras'], ['domeS', 'Dome sigil', 'Sheet extras'], ['nebula', 'Nebula cloud', 'Sheet extras'], ['planet', 'Planet + comet', 'Sheet extras'], ['fire', 'Fire burst', 'Sheet extras'], ['mushroom', 'Mushroom blast', 'Sheet extras'], ['vortex', 'Vortex beam', 'Sheet extras'], ['equalizer', 'Equalizer ring', 'Sheet extras'],
  ...Array.from({ length: 12 }, (_, i) => ['mc' + i, 'Circle ' + (i + 1), 'Magic circles'] as [string, string, string]), ['mcS3', 'Stack of 3', 'Magic circles'], ['mcS4', 'Stack of 4', 'Magic circles'], ['mcTower', 'Tower of 6', 'Magic circles'],
  ['galaxy', 'Galaxy', 'Game'], ['portal', 'Portal', 'Game'], ['runeRing', 'Rune ring', 'Game'], ['cosmicEye', 'Cosmic eye', 'Game'], ['blackHole', 'Black hole', 'Game'], ['eclipse', 'Eclipse', 'Game'], ['dome', 'Glass dome', 'Game'], ['helix', 'Helix', 'Game'], ['rift', 'Rift', 'Game'], ['chains', 'Chains', 'Game'], ['grid', 'Light grid', 'Game'], ['cube', 'Cube', 'Game'], ['spikes', 'Spikes', 'Game'], ['crescent', 'Crescent', 'Game'], ['clock', 'Clock face', 'Game'], ['accretion', 'Accretion disc', 'Game'], ['starburst', 'Starburst', 'Game'], ['ringBurst', 'Shock ring', 'Game'], ['wings', 'Wings', 'Game'], ['specter', 'Specter', 'Game'], ['nullStar', 'Null star', 'Game'], ['compass', 'Rune compass', 'Game'], ['dustPillar', 'Dust pillar', 'Game'], ['streakRain', 'Streak rain', 'Game'], ['ghost', 'Ghost hand', 'Game'], ['sword', 'Sword', 'Game'], ['lance', 'Lance', 'Game'],
  ...['black-hole', 'dimensional-rend', 'dark-gravity-sphere', 'dark-annihilation-beam', 'thousand-slashes', 'magma-fissure', 'celestial-arrow-rain', 'hellfire-pillar', 'darkchain-detonation', 'hyperdimensional-meteor-arrow', 'lightning-fire-tornado', 'soul-siphon', 'doomsday-meteor'].map(id => ['gd:' + id, id.replace(/-/g, ' '), 'Library (3D)'] as [string, string, string]),
];
export const EFX_PAL = ['paragon', 'frost', 'gold', 'blood', 'void', 'dawn', 'dust', 'aethora'];
/** gallery sizes (radius in game units) for the 3D library effects: native sizes are small, so each is scaled up to fill the view */
const GDR: Record<string, number> = { 'black-hole': 130, 'dimensional-rend': 380, 'dark-gravity-sphere': 130, 'dark-annihilation-beam': 420, 'thousand-slashes': 340, 'magma-fissure': 400, 'celestial-arrow-rain': 420, 'hellfire-pillar': 300, 'darkchain-detonation': 340, 'hyperdimensional-meteor-arrow': 440, 'lightning-fire-tornado': 300, 'soul-siphon': 300, 'doomsday-meteor': 120 };
/** how long (s) each 3D effect gets before it is respawned: the meteor needs ~14 s to fall and land */
const GDD: Record<string, number> = { 'doomsday-meteor': 16, 'hyperdimensional-meteor-arrow': 12 };
/** sandbox gallery state: id '' = off; pal '' = the current power's palette */
export const EG: { id: string; pal: string; gd: string; gt: number; err: string; hook: boolean } = { id: '', pal: '', gd: '', gt: -99, err: '', hook: false };

/** sandbox gallery: loops every 4.5 s (grow-in, hold, fade) at the cursor */
export function tickEfxGallery(mx: number, my: number, fallback: Pal) {
  const T = performance.now() * .001; AIMX = mx; AIMY = my; const ax = P.x, ay = P.y;   // effects play AT THE PLAYER, facing the cursor
  if (!EG.hook) { EG.hook = true; const oe = console.error; console.error = (...a: any[]) => { EG.err = a.map(String).join(' ').slice(0, 200); oe.apply(console, a); }; window.addEventListener('error', ev => { EG.err = String(ev.message).slice(0, 200); }); }   // so the gallery panel can show what broke
  if (EG.id.startsWith('gd:')) { if (EG.gd !== EG.id || T - EG.gt > (GDD[EG.id.slice(3)] || 8)) { clearGd(); EG.gd = EG.id; EG.gt = T; const pc = ((EG.pal && PAL[EG.pal]) || fallback).core, hx = (v: number) => Math.round(cl(v / 2.2) * 255).toString(16).padStart(2, '0'); spawnGd(EG.id.slice(3), ax, ay, { r: GDR[EG.id.slice(3)] || 300, life: (GDD[EG.id.slice(3)] || 8) - 2, max: 1, speed: 1, color: '#' + hx(pc[0]) + hx(pc[1]) + hx(pc[2]) }); } return; }
  if (EG.gd) { clearGd(); EG.gd = ''; }
  if (!EG.id) return; const ph = T % 4.5, k = cl(ph / 1.1), a = ph > 3.9 ? cl((4.5 - ph) / .6) : 1, pal = (EG.pal && PAL[EG.pal]) || fallback, fn = GAL[EG.id]; if (fn) { try { fn(ax, ay, pal, a, k, T); } catch (e) { EG.err = EG.id + ': ' + String((e as any)?.message || e).slice(0, 160); } }
}

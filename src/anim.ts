// Attack animation layer shared by every power. The player is a glowing core + shell, so "animation" means: the core and shell squash,
// stretch and lunge in time with a technique (anticipation, strike, settle), the camera kicks along the attack, heavy hits freeze the
// game for a few frames, and big moments can slow time. Each power picks its own poses/timings, so no two feel alike.
// Poses are played in REAL time (not game time) so a hit-stop never freezes the pose itself.
import { G } from './core';

/** pose keyframes: [time, horizontal scale, vertical scale, offset along attack dir (px), height offset (px), shell scale, extra spin] */
type K = [number, number, number, number, number, number, number];
const POSE: Record<string, K[]> = {
  slash:  [[0, 1, 1, 0, 0, 1, 0], [.05, .85, 1.15, -8, 0, .8, -6], [.12, 1.3, .8, 14, 0, 1.4, 10], [.28, 1, 1, 0, 0, 1, 0]],
  lance:  [[0, 1, 1, 0, 0, 1, 0], [.06, .8, 1.25, -7, 0, .8, 0], [.13, 1.3, .7, 16, 0, 1.3, 0], [.3, 1, 1, 0, 0, 1, 0]],
  rend:   [[0, 1, 1, 0, 0, 1, 0], [.11, .75, 1.3, -20, 3, .7, 0], [.2, 1.45, .6, 30, 0, 1.6, 0], [.42, 1, 1, 0, 0, 1, 0]],
  burst:  [[0, 1, 1, 0, 0, 1, 0], [.14, .55, .55, 0, -4, .55, 0], [.24, 1.7, 1.7, 0, 3, 1.9, 0], [.5, 1, 1, 0, 0, 1, 0]],
  shiver: [[0, 1, 1, 0, 0, 1, 0], [.05, 1.15, .85, 0, 0, 1.2, 14], [.12, .9, 1.15, 0, 0, .85, -14], [.2, 1.1, .9, 0, 0, 1.15, 14], [.36, 1, 1, 0, 0, 1, 0]],
  brace:  [[0, 1, 1, 0, 0, 1, 0], [.12, .7, .7, 0, -3, .5, 0], [.3, 1.2, 1.2, 0, 0, 1.8, 0], [.6, 1, 1, 0, 0, 1.25, 0]],
  pulse:  [[0, 1, 1, 0, 0, 1, 0], [.15, 1.35, 1.35, 0, 0, 1.4, 6], [.4, 1, 1, 0, 0, 1, 0]],
  dash:   [[0, 1, 1, 0, 0, 1, 0], [.05, .7, 1.4, -10, 0, .7, 0], [.12, .55, .55, 26, 0, .6, 0], [.36, 1.15, .9, 0, 0, 1.1, 0], [.5, 1, 1, 0, 0, 1, 0]],
  stomp:  [[0, 1, 1, 0, 0, 1, 0], [.12, .9, 1.3, 0, 14, 1.2, 0], [.2, 1.4, .5, 0, -6, 1.7, 0], [.5, 1, 1, 0, 0, 1, 0]],
  rise:   [[0, 1, 1, 0, 0, 1, 0], [.25, .85, 1.3, 0, 18, .8, 0], [.5, 1.4, .9, 0, 6, 2, 0], [.8, 1, 1, 0, 0, 1, 0]],
};
const AN = { pose: null as null | K[], t: 0, dx: 1, dz: 0, kx: 0, kz: 0, zk: 0, hs: 0, hsCool: 0, sm: 0, smk: 1, spin: 0 };
export const animState = AN;
/** play a named pose; (dx,dz) is the attack direction in world XZ (game x, game y) */
export function animPose(name: string, ang = 0) { AN.pose = POSE[name] || null; AN.t = 0; AN.dx = Math.cos(ang); AN.dz = Math.sin(ang); }
/** camera kicks along `ang` and eases back */
export function animKick(ang: number, mag: number) { AN.kx += Math.cos(ang) * mag; AN.kz += Math.sin(ang) * mag; }
/** zoom punch: the camera pushes in and eases back */
export function animZoom(m: number) { AN.zk = Math.max(AN.zk, m); }
/** freeze the game briefly on a heavy hit (rate limited so it never stutters play) */
export function animStop(sec: number) { if (AN.hsCool > 0 || G.state !== 'play') return; AN.hs = Math.max(AN.hs, Math.min(.12, sec)); AN.hsCool = .35; }
/** slow time to `k` for `sec` real seconds */
export function animSlow(sec: number, k = .35) { AN.sm = Math.max(AN.sm, sec); AN.smk = k; }
/** current visual pose of the player core */
export function animSample() {
  const o = { s: 1, sy: 1, ox: 0, oy: 0, oz: 0, shell: 1, spin: 0 }; const p = AN.pose; if (!p) return o;
  let i = 0; while (i < p.length - 1 && AN.t > p[i + 1][0]) i++; const a = p[i], b = p[Math.min(p.length - 1, i + 1)], u = b[0] > a[0] ? Math.max(0, Math.min(1, (AN.t - a[0]) / (b[0] - a[0]))) : 1, e = u * u * (3 - 2 * u);
  const L = (x: number, y: number) => x + (y - x) * e; o.s = L(a[1], b[1]); o.sy = L(a[2], b[2]); const off = L(a[3], b[3]); o.ox = AN.dx * off; o.oz = AN.dz * off; o.oy = L(a[4], b[4]); o.shell = L(a[5], b[5]); o.spin = L(a[6], b[6]); return o;
}
/** called once per frame from stepFrame: advances real-time timers and returns the game time scale (hit-stop / slow-mo) */
export function animTimeScale(rdt: number) {
  if (AN.pose) { AN.t += rdt; if (AN.t > AN.pose[AN.pose.length - 1][0]) AN.pose = null; }
  const k = Math.exp(-rdt * 9); AN.kx *= k; AN.kz *= k; AN.zk *= Math.exp(-rdt * 6); AN.hsCool -= rdt;
  let sc = 1; if (AN.hs > 0) { AN.hs -= rdt; sc = .02; } else if (AN.sm > 0) { AN.sm -= rdt; sc = AN.smk; }
  return sc;
}
export function clearAnim() { AN.pose = null; AN.kx = AN.kz = AN.zk = AN.hs = AN.sm = 0; }

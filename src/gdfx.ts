// gdfx — loader for the vendored 00GameDevs three.js VFX modules (MIT, see src/vendor/gdfx/LICENSE-00GameDevs.md).
// Each module is a self-contained scene object: add its group, call update(dt), dispose when finished. They are loaded lazily
// (in the offline build they are embedded as text and imported through a Blob URL, so only `three` is resolved by the import map).
// The game's powers call spawnGd(...) at a ground point; scale is chosen from the radius the caller wants.
import { G } from './core';
import { R } from './scene';

type Opts = { r?: number; size?: number; speed?: number; color?: string; opts?: any; rot?: number; h?: number; max?: number; life?: number; setup?: (fx: any, THREE: any) => void };
/** rough natural radius (module units) of each effect, so spawnGd can scale it to a wanted game radius */
const NOM: Record<string, number> = { 'black-hole': 5, 'dimensional-rend': 9, 'dark-gravity-sphere': 7, 'dark-annihilation-beam': 10, 'starblade-cataclysm': 20, 'thousand-slashes': 8, 'magma-fissure': 9, 'celestial-arrow-rain': 10, 'hellfire-pillar': 8, 'darkchain-detonation': 8, 'hyperdimensional-meteor-arrow': 10, 'lightning-fire-tornado': 6, 'soul-siphon': 7, 'doomsday-meteor': 12 };
const mods: Record<string, Promise<any> | undefined> = {};
/** meshes (by traversal order, measured in the browser) whose opacity is scaled down because they are huge smoke / shock-dome layers that block the view: id -> [mesh index, opacity] */
const FADE: Record<string, [number, number][]> = { 'doomsday-meteor': [[27, .2], [15, .12]] };
/** scale down the alpha of the big smoke / dome layers listed in FADE (rewrites their fragment shader once; meshes may appear later than spawn, so this also runs every frame) */
function fadeFx(id: string, group: any) {
  const fd = FADE[id]; if (!fd) return; let n = 0;
  group.traverse((o: any) => { if (!(o.isMesh || o.isPoints)) return; const e = fd.find(q => q[0] === n); n++; const m = o.material; if (!e || !m || !m.fragmentShader || m.userData.fade) return;
    m.userData.fade = 1; m.transparent = true; m.depthWrite = false; m.fragmentShader = m.fragmentShader.replace('void main(', 'void main_orig(') + '\nuniform float uOpa; void main(){ main_orig(); gl_FragColor.a *= uOpa; }'; m.uniforms = m.uniforms || {}; m.uniforms.uOpa = { value: e[1] }; m.needsUpdate = true; });
}
const live: { id: string; fx: any; age: number; max: number; life: number; stopped: boolean; cam: string }[] = [];
let THREE_: any = null;
const CAMFN: Record<string, string> = { 'dark-gravity-sphere': 'setCamera', 'thousand-slashes': 'setCameraPosition', 'flame-magic-bolt': 'setCameraPosition' };

export function preloadGd(ids: string[]) { for (const id of ids) loadGd(id); }
function loadGd(id: string) {
  if (!mods[id]) mods[id] = (async () => {
    if (!THREE_) THREE_ = await import('three');
    const src = (globalThis as any).__GDFX && (globalThis as any).__GDFX[id];
    const url = src ? URL.createObjectURL(new Blob([src], { type: 'text/javascript' })) : '/src/vendor/gdfx/' + id + '.js';
    return import(/* @vite-ignore */ url);
  })().catch(e => { console.error('[gdfx] load failed', id, e); mods[id] = undefined; return null; });
  return mods[id]!;
}
/** start an effect at game ground point (x, y). o.r = wanted radius in game units. Returns a handle; the effect appears as soon as its module is loaded. */
export function spawnGd(id: string, x: number, y: number, o: Opts = {}) {
  const h: any = { fx: null, dead: false, stop() { if (h.fx && h.fx.stop) h.fx.stop(); h.dead = true; } };
  loadGd(id).then(m => {
    if (!m || h.dead || !R.scene) return; if (live.length >= (o.max || 4)) { const old = live.shift()!; kill(old); }
    const opt: any = { ...(o.opts || {}) }; if (o.size !== undefined) opt.size = o.size; if (o.speed !== undefined) opt.speed = o.speed; if (o.color) opt.color = o.color;
    const sc = (o.r || NOM[id]) / NOM[id]; if (id === 'dark-gravity-sphere') opt.__k = sc; /* this effect resets its own group scale from config.scale every frame */ const fx = m.default(opt);
    fx.group.scale.setScalar(sc); fx.group.position.set(x, o.h || 0, y); fx.group.rotation.y = o.rot || 0; fx.group.traverse((c: any) => { c.frustumCulled = false; });
    R.scene.add(fx.group); fadeFx(id, fx.group); if (o.setup) o.setup(fx, THREE_); h.fx = fx; h.sc = sc; live.push({ id, fx, age: 0, max: (o.life || 30) + 3, life: o.life || 30, stopped: false, cam: CAMFN[id] || '' });
  });
  return h;
}
function kill(l: { fx: any }) { try { if (l.fx.group.parent) l.fx.group.parent.remove(l.fx.group); l.fx.dispose && l.fx.dispose(); } catch (e) { /* already gone */ } }
/** remove one effect at once (no fade-out) */
export function dropGd(h: any) { if (!h) return; h.dead = true; const i = live.findIndex(l => l.fx === h.fx); if (i >= 0) { kill(live[i]); live.splice(i, 1); } }
export function clearGd() { while (live.length) kill(live.pop()!); }
export function tickGd(dt: number) {
  if (!live.length || G.state !== 'play' || dt <= 0) return;
  const cam = R.cam;
  for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; l.age += dt; if (FADE[l.id]) fadeFx(l.id, l.fx.group);
    try { if (l.cam === 'setCamera' && l.fx.setCamera) l.fx.setCamera(cam); else if (l.cam === 'setCameraPosition' && l.fx.setCameraPosition) l.fx.setCameraPosition(cam.position); l.fx.update(dt); if (!l.stopped && l.age > l.life && l.fx.stop) { l.stopped = true; l.fx.stop(); } } catch (e) { console.error('[gdfx]', l.id, e); l.age = 999; }
    if (l.fx.finished || l.age > l.max) { kill(l); live.splice(i, 1); } }
}

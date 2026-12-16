import { animSample, animState } from './anim';
import * as THREE from 'three';
import { resolveLens } from './vfx';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FX } from './fx';
import { E, GEMS, P, G, V, ctx, TAU, GH } from './core';
import noise from './shaders/noise.glsl?raw';
import eV from './shaders/enemy.vert.glsl?raw';
import eF from './shaders/enemy.frag.glsl?raw';
import gV from './shaders/grid.vert.glsl?raw';
import gF from './shaders/grid.frag.glsl?raw';
import postF from './shaders/post.frag.glsl?raw';

export const R: any = { w: 1, h: 1, pr: 1 };
const ENM = 300;
let enemyMeshes: THREE.InstancedMesh[] = [], gemMesh: THREE.InstancedMesh, gridMat: THREE.ShaderMaterial, grid: THREE.Mesh, playerCore: THREE.Mesh, playerShell: THREE.Mesh;
let eAttr: { c: THREE.InstancedBufferAttribute; f: THREE.InstancedBufferAttribute; s: THREE.InstancedBufferAttribute }[] = [];
let finalPass: ShaderPass, bloom: UnrealBloomPass;
const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
const eTime = { value: 0 };
/** shared light uniforms: 16 dynamic lights (x, z, radius, intensity) + colours; read by the floor and enemy shaders */
const LU = { uL: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uLC: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) } };
let shadowMesh: THREE.InstancedMesh;
/** persistent lights: each frame's raw lights are matched to these and eased in/out, so one-frame random sparks can never flash the floor */
const PL: { x: number; z: number; r: number; c: number[]; cur: number; tgt: number; hit: boolean }[] = [];
function smoothLights(inc: { x: number; z: number; r: number; i: number; c: number[] }[], dt: number) {
  for (const p of PL) p.hit = false;
  for (const l of inc) { let b: any = null, bd = (l.r * .5 + 50) ** 2; for (const p of PL) { if (p.hit) continue; const d = (p.x - l.x) ** 2 + (p.z - l.z) ** 2; if (d < bd) { bd = d; b = p; } }
    if (!b) { if (PL.length >= 40) continue; b = { x: l.x, z: l.z, r: l.r, c: l.c, cur: 0, tgt: 0, hit: false }; PL.push(b); }
    b.hit = true; b.x += (l.x - b.x) * .5; b.z += (l.z - b.z) * .5; b.r += (l.r - b.r) * .4; b.c = l.c; b.tgt = l.i; }
  const kIn = 1 - Math.exp(-dt * 6), kOut = 1 - Math.exp(-dt * 5);
  for (let i = PL.length - 1; i >= 0; i--) { const p = PL[i]; if (!p.hit) p.tgt = 0; p.cur += (p.tgt - p.cur) * (p.tgt > p.cur ? kIn : kOut); if (!p.hit && p.cur < .02) PL.splice(i, 1); }
}
const SHM = 2400;

export function initScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.setClearColor(0x04030a, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, 10, 6000);
  R.renderer = renderer; R.scene = scene; R.cam = cam;
  const fx = new FX(scene, cam); ctx.fx = fx; R.fx = fx;

  // ground grid
  gridMat = new THREE.ShaderMaterial({ uniforms: { uT: eTime, uP: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(.25, .5, 1) }, uPulse: { value: 0 }, ...LU }, vertexShader: gV, fragmentShader: noise + gF, extensions: { derivatives: true } as any });
  grid = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), gridMat); grid.frustumCulled = false; scene.add(grid);

  // enemies: five geometries, one shared neon shader
  const geos = [new THREE.OctahedronGeometry(1), new THREE.TetrahedronGeometry(1.2), new THREE.DodecahedronGeometry(1), new THREE.IcosahedronGeometry(1), new THREE.IcosahedronGeometry(1, 1)];
  const em = new THREE.ShaderMaterial({ uniforms: { uT: eTime, ...LU }, vertexShader: eV, fragmentShader: eF });
  geos.forEach((g, i) => {
    const gg = g.clone() as THREE.BufferGeometry;
    const c = new THREE.InstancedBufferAttribute(new Float32Array(ENM * 3), 3), f = new THREE.InstancedBufferAttribute(new Float32Array(ENM), 1), s = new THREE.InstancedBufferAttribute(new Float32Array(ENM), 1);
    [c, f, s].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
    gg.setAttribute('aC', c); gg.setAttribute('aF', f); gg.setAttribute('aS', s);
    const m = new THREE.InstancedMesh(gg, em, ENM); m.frustumCulled = false; m.count = 0; scene.add(m); enemyMeshes.push(m); eAttr.push({ c, f, s });
  });
  // soft contact shadows under every enemy, gem and the player (drawn first, black, normal blending)
  { const smat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; float a=smoothstep(1.,.1,d); gl_FragColor=vec4(0.,0.,0.,a*a*.62); }' });
    shadowMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), smat, SHM); shadowMesh.frustumCulled = false; shadowMesh.count = 0; shadowMesh.renderOrder = -10; scene.add(shadowMesh); }
  // gems
  gemMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 700); gemMesh.frustumCulled = false; gemMesh.count = 0;
  gemMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(700 * 3), 3); scene.add(gemMesh);
  // player
  playerCore = new THREE.Mesh(new THREE.OctahedronGeometry(9), new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .9, .95) }));
  playerShell = new THREE.Mesh(new THREE.OctahedronGeometry(15), new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, .45, .7), wireframe: true }));
  scene.add(playerCore, playerShell);

  // post
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: ('ontouchstart' in window) ? 0 : 4 });
  const comp = new EffectComposer(renderer, rt); R.comp = comp;
  comp.addPass(new RenderPass(scene, cam));
  // sanitiser: a single NaN/Inf pixel from any effect shader would be smeared over the whole screen by the bloom blur (black screen). Non-finite or absurd values become 0, the rest is capped.
  comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); if(!(c.r<1e4&&c.g<1e4&&c.b<1e4&&c.a<1e4&&c.r>-1e4&&c.g>-1e4&&c.b>-1e4)) c=vec4(0.); gl_FragColor=min(c,vec4(60.)); }' }));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 1.0); comp.addPass(bloom);
  const shocks = Array.from({ length: 4 }, () => new THREE.Vector4());
  finalPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uT: eTime, uAb: { value: 0 }, uGl: { value: 0 }, uInv: { value: 0 }, uVig: { value: .4 }, uAsp: { value: 1 }, uSeed: { value: 0 }, uFlash: { value: 0 }, uExp: { value: 0.8 },
      uErase: { value: new THREE.Vector3() }, uShock: { value: shocks }, uPinch: { value: new THREE.Vector3() }, uBeam: { value: new THREE.Vector4() }, uBeamP: { value: new THREE.Vector2() }, uLens: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uSlash: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: noise + postF });
  comp.addPass(finalPass);
  R.resize = resize; resize();
  addEventListener('resize', resize);
}
export function setQuality(pr: number) { R.pr = pr; resize(); }
export function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, R.prCap || 1.75) * (R.qs || 1);
  R.w = w; R.h = h; R.pr = pr;
  R.renderer.setPixelRatio(pr); R.renderer.setSize(w, h, false); R.comp.setPixelRatio(pr); R.comp.setSize(w, h);
  R.cam.aspect = w / h; R.cam.updateProjectionMatrix();
}
export function addShock(x: number, z: number, r0: number, vr: number, str: number, life: number, follow = false) { if (GH.shock) GH.shock(x, z, vr * life * .55); if (V.shocks.length < 4) V.shocks.push({ x, z, r: r0, vr, str, life, l0: life, follow }); }

const _v = new THREE.Vector3();
export function screenToGround(cx: number, cy: number) { const cam = R.cam as THREE.PerspectiveCamera; _v.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1, .5).unproject(cam); const o = cam.position; const t = -o.y / (_v.y - o.y); return { x: o.x + (_v.x - o.x) * t, y: o.z + (_v.z - o.z) * t }; }
const gemCol = [[.1, .5, .75], [.12, .7, .25], [.8, .55, .12], [.8, .2, .6]];
export function updateVisuals(dt: number, rt: number) {
  const AS = animSample(), AK = animState;
  const cam = R.cam as THREE.PerspectiveCamera, fx = ctx.fx;
  eTime.value = rt;
  const aspect = R.w / R.h; const mult = Math.min(1.5, Math.max(1, 0.95 / aspect));
  G.camZ = G.camZ || 1; G.camZs = (G.camZs || 1) + (G.camZ - (G.camZs || 1)) * Math.min(1, dt * 8);
  const z = (1 - V.zoom * 0.2 - AK.zk) * G.camZs;
  const sh = V.shake; const sx = (Math.random() - .5) * sh * 14, sz = (Math.random() - .5) * sh * 14;
  cam.fov = 50; cam.updateProjectionMatrix();
  cam.position.set(P.x + sx + AK.kx, 590 * mult * z, P.y + 300 * mult * z + sz + AK.kz); cam.lookAt(P.x + sx * .3 + AK.kx * .6, 0, P.y + 20 + AK.kz * .6);
  cam.updateMatrixWorld();
  (fx.pU as any).uScale.value = (R.h * R.pr) / (2 * Math.tan(25 * Math.PI / 180)); (fx.pU as any).uRes.value.set(R.w * R.pr, R.h * R.pr);
  gridMat.uniforms.uP.value.set(P.x, P.y); grid.position.set(Math.round(P.x / 250) * 250, 0, Math.round(P.y / 250) * 250);
  gridMat.uniforms.uPulse.value = V.flash * 2 + V.gl;
  // player
  playerCore.position.set(P.x + AS.ox, 16 + AS.oy, P.y + AS.oz); playerShell.position.copy(playerCore.position); playerCore.scale.set(AS.s, AS.sy, AS.s); playerShell.scale.setScalar(AS.shell * (AS.s + 1) / 2);
  playerCore.rotation.y += dt * (2 + AS.spin); playerShell.rotation.y -= dt * (1.2 + AS.spin * .6); playerShell.rotation.x += dt * .8;
  const vis = P.inv > 0 && Math.floor(rt * 20) % 2 ? 0 : 1; playerCore.visible = playerShell.visible = !!vis || G.state === 'menu';
  // enemies
  let shn = 0; const shadow = (x: number, z: number, r: number, h = 0) => { if (shn >= SHM) return; const ox = (x - P.x) * .05 * (1 + h / 30), oz = (z - P.y) * .05 * (1 + h / 30) + r * .15; eu.set(0, 0, 0); qt.setFromEuler(eu); sc.set(r * 1.45, 1, r * 1.1); ps.set(x + ox, .6, z + oz); m4.compose(ps, qt, sc); shadowMesh.setMatrixAt(shn++, m4); };
  shadow(P.x, P.y, 17, 16);
  const cnt = [0, 0, 0, 0, 0];
  for (const e of E) {
    if (e.dead) continue; const t = e.type, i = cnt[t]++; if (i >= ENM) continue;
    const s = e.r * Math.min(1, 0.3 + e.age * 3.5);
    eu.set(.5 * Math.sin(e.rot * .5), e.rot, 0); qt.setFromEuler(eu); sc.set(s, s, s); ps.set(e.x, s * .9, e.y);
    m4.compose(ps, qt, sc); enemyMeshes[t].setMatrixAt(i, m4); shadow(e.x, e.y, s * (.8 + .5 * Math.min(1, e.age * 3.5)), s);
    const a = eAttr[t];
    if (V.eraseTime>=.9 && V.eraseTime<5.3 && e.sil>0) {
      a.c.setXYZ(i,0,0,0); a.f.setX(i,0); a.s.setX(i,0);
    } else {
      a.c.setXYZ(i,e.col[0],e.col[1],e.col[2]); a.f.setX(i,e.fl); a.s.setX(i,e.sil>0?1:0);
    }
  }
  for (let t = 0; t < 5; t++) { const m = enemyMeshes[t]; m.count = Math.min(cnt[t], ENM); m.instanceMatrix.needsUpdate = true; const a = eAttr[t]; a.c.needsUpdate = a.f.needsUpdate = a.s.needsUpdate = true; }
  // gems
  let gi = 0;
  for (const g of GEMS) { if (gi >= 700) break; const s = 4 + Math.min(5, g.v * .6); const k = g.v >= 20 ? 3 : g.v >= 6 ? 2 : g.v >= 2 ? 1 : 0;
    eu.set(rt * 2 + g.ph, rt * 3 + g.ph, 0); qt.setFromEuler(eu); sc.set(s, s * 1.5, s); ps.set(g.x, 7 + Math.sin(rt * 4 + g.ph) * 2, g.y); m4.compose(ps, qt, sc); gemMesh.setMatrixAt(gi, m4); shadow(g.x, g.y, 4.5, 7);
    const c = gemCol[k]; gemMesh.instanceColor!.setXYZ(gi, c[0], c[1], c[2]); gi++; }
  gemMesh.count = gi; gemMesh.instanceMatrix.needsUpdate = true; gemMesh.instanceColor!.needsUpdate = true;
  shadowMesh.count = shn; shadowMesh.instanceMatrix.needsUpdate = true;
  // dynamic lights: the player's own glow + the brightest effects of this frame
  { const pc = (G.pal && G.pal.core) || [.4, .7, 1.1], L = fx.L as any[]; const lu = LU.uL.value, lc = LU.uLC.value; smoothLights([{ x: P.x, z: P.y, r: 320, i: .5, c: [pc[0] * .35 + .15, pc[1] * .35 + .2, pc[2] * .35 + .3] }, ...L], dt); const all = PL.slice().sort((a, b) => b.cur - a.cur).slice(0, 16).map(p => ({ x: p.x, z: p.z, r: p.r, i: p.cur, c: p.c }));
    for (let k = 0; k < 16; k++) { const l = all[k]; if (l) { lu[k].set(l.x, l.z, l.r, l.i); lc[k].set(l.c[0], l.c[1], l.c[2]); } else lu[k].set(0, 0, 1, 0); } }
  // post uniforms
  const u = finalPass.uniforms as any; u.uAsp.value = aspect; u.uAb.value = V.ab; u.uGl.value = V.gl; u.uInv.value = V.inv; u.uVig.value = V.vig; u.uSeed.value = V.seed; u.uFlash.value = V.flash;
  u.uSlash.value.set(V.slashA, V.slashP, V.slashS);
  if(V.eraseTime>0){
    const center=fx.project(P.x,P.y);
    u.uErase.value.set(center[0],center[1],V.eraseTime);
  } else u.uErase.value.set(0,0,0);
  const pv = u.uPinch.value; if (V.pinch.s > 0) { const p = fx.project(V.pinch.wx, V.pinch.wz); pv.set(p[0], p[1], V.pinch.s); } else pv.set(0, 0, 0);
  resolveLens(dt);
  { const b = V.beam; b.cur += (b.s - b.cur) * Math.min(1, dt * (b.s > b.cur ? 9 : 6)); if (b.cur < .01) b.cur = 0; const p1 = fx.project(b.x1, b.z1), p2 = fx.project(b.x2, b.z2); u.uBeam.value.set(p1[0], p1[1], p2[0], p2[1]); u.uBeamP.value.set(.035, b.cur); b.s = 0; }
  { const la = u.uLens.value as THREE.Vector4[]; for (let i = 0; i < 6; i++) la[i].set(0, 0, 1, 0); for (let i = 0; i < Math.min(6, V.lens.length); i++) { const l = V.lens[i], c = fx.project(l.x, l.z), e = fx.project(l.x + l.r, l.z); const rr = Math.max(.01, Math.hypot((e[0] - c[0]) * aspect, e[1] - c[1])); la[i].set(c[0], c[1], l.ring ? -rr : rr, l.s); } V.lens.length = 0; }
  const sa = u.uShock.value as THREE.Vector4[]; for (let i = 0; i < 4; i++) sa[i].set(0, 0, 0, 0);
  for (let i = V.shocks.length - 1; i >= 0; i--) { const s = V.shocks[i]; s.life -= dt; s.r += s.vr * dt; if (s.life <= 0) { V.shocks.splice(i, 1); continue; }
    if(s.follow){ s.x=P.x; s.z=P.y; }
    const c = fx.project(s.x, s.z), e = fx.project(s.x + s.r, s.z); const rad = Math.hypot((e[0] - c[0]) * aspect, e[1] - c[1]); sa[i].set(c[0], c[1], rad, s.str * (s.life / s.l0)); }
  bloom.strength = 0.3 + V.gl * 0.2 + V.flash * 0.25;
}
export function render() { R.comp.render(); }

import * as THREE from 'three';
import noise from './shaders/noise.glsl?raw';
import partV from './shaders/particle.vert.glsl?raw';
import partF from './shaders/particle.frag.glsl?raw';
import ribV from './shaders/ribbon.vert.glsl?raw';
import ribF from './shaders/ribbon.frag.glsl?raw';
import gndV from './shaders/ground.vert.glsl?raw';
import gndF from './shaders/ground.frag.glsl?raw';
import pilV from './shaders/pillar.vert.glsl?raw';
import pilF from './shaders/pillar.frag.glsl?raw';
import orbV from './shaders/orb.vert.glsl?raw';
import orbF from './shaders/orb.frag.glsl?raw';
import panV from './shaders/panel.vert.glsl?raw';
import panF from './shaders/panel.frag.glsl?raw';

const premul = (m: THREE.ShaderMaterial) => {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  m.transparent = true; m.depthWrite = false; return m;
};
function inst(base: THREE.BufferGeometry, max: number) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute('aI0', mk()); g.setAttribute('aI1', mk()); g.setAttribute('aI2', mk());
  g.instanceCount = 0; return g;
}
const tmp = new Float32Array(2 * 3 * 300);

export class FX {
  tint: ((c: number[]) => number[]) | null = null;
  /** global opacity multiplier (hold abilities fade with the focus bar) */
  am = 1;
  t = 0; ut = { value: 0 }; rt = { value: 0 }; q = 1;
  cam: THREE.PerspectiveCamera;
  // particles
  PN = 30000; ph = 0; pD = false; pLo = 1e9; pHi = -1; pHW = 0;
  pA = new Float32Array(this.PN * 4); pB = new Float32Array(this.PN * 4); pC = new Float32Array(this.PN * 4); pE = new Float32Array(this.PN * 4);
  pU: any = { uT: this.ut, uScale: { value: 800 }, uRes: { value: new THREE.Vector2(1280, 720) } };
  // ribbons
  RMAX = 40000; rv = 0;
  rP = new Float32Array(this.RMAX * 3); rU = new Float32Array(this.RMAX * 3); rC = new Float32Array(this.RMAX * 4);
  rg = new THREE.BufferGeometry();
  // ground / pillars / orbs
  GM = 800; gi = 0; gg: THREE.InstancedBufferGeometry;
  PLM = 160; pli = 0; pg: THREE.InstancedBufferGeometry;
  OM = 24; oi = 0; og: THREE.InstancedBufferGeometry;
  PNM = 48; pni = 0; ng: THREE.InstancedBufferGeometry;

  constructor(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    this.cam = cam;
    for (let i = 0; i < this.PN; i++) { this.pA[i * 4 + 3] = -1000; this.pB[i * 4 + 3] = 1; this.pC[i * 4 + 3] = 0; }
    // particles are instanced quads (not GL points): no size limit, and fast sparks can be stretched into streaks along their motion
    const pg = new THREE.InstancedBufferGeometry(); this.pgeo = pg;
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); pg.setIndex([0, 1, 2, 0, 2, 3]);
    const mkA = (n: string, a: Float32Array) => { const at = new THREE.InstancedBufferAttribute(a, 4); at.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, at); };
    mkA('aA', this.pA); mkA('aB', this.pB); mkA('aC', this.pC); mkA('aD', this.pE); pg.instanceCount = 0;
    const pts = new THREE.Mesh(pg, premul(new THREE.ShaderMaterial({ uniforms: this.pU, vertexShader: partV, fragmentShader: partF, side: THREE.DoubleSide })));
    (pts.material as any).depthTest = true; pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
    // ribbons
    this.rg.setAttribute('position', new THREE.BufferAttribute(this.rP, 3).setUsage(THREE.DynamicDrawUsage));
    this.rg.setAttribute('aUV', new THREE.BufferAttribute(this.rU, 3).setUsage(THREE.DynamicDrawUsage));
    this.rg.setAttribute('aCol', new THREE.BufferAttribute(this.rC, 4).setUsage(THREE.DynamicDrawUsage));
    this.rg.setDrawRange(0, 0);
    const rm = premul(new THREE.ShaderMaterial({ uniforms: { uT: this.rt }, vertexShader: ribV, fragmentShader: noise + ribF, side: THREE.DoubleSide }));
    const rmesh = new THREE.Mesh(this.rg, rm); rmesh.frustumCulled = false; rmesh.renderOrder = 5; scene.add(rmesh);
    // ground
    const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.gg = inst(plane, this.GM);
    const gm = premul(new THREE.ShaderMaterial({ uniforms: { uT: this.rt }, vertexShader: gndV, fragmentShader: noise + gndF, side: THREE.DoubleSide }));
    const gmesh = new THREE.Mesh(this.gg, gm); gmesh.frustumCulled = false; gmesh.renderOrder = 1; scene.add(gmesh);
    // pillars
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0);
    this.pg = inst(cyl, this.PLM);
    const pm = premul(new THREE.ShaderMaterial({ uniforms: { uT: this.rt }, vertexShader: pilV, fragmentShader: noise + pilF, side: THREE.DoubleSide }));
    const pmesh = new THREE.Mesh(this.pg, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 3; scene.add(pmesh);
    // orbs
    const ico = new THREE.IcosahedronGeometry(1, 4);
    this.og = inst(ico, this.OM);
    const om = premul(new THREE.ShaderMaterial({ uniforms: { uT: this.rt }, vertexShader: orbV, fragmentShader: noise + orbF, side: THREE.DoubleSide }));
    const omesh = new THREE.Mesh(this.og, om); omesh.frustumCulled = false; omesh.renderOrder = 4; scene.add(omesh);
    // glowing floating panels (rune cards)
    const quad = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    this.ng = inst(quad, this.PNM);
    const nm = premul(new THREE.ShaderMaterial({ uniforms: { uT: this.rt }, vertexShader: panV, fragmentShader: noise + panF, side: THREE.DoubleSide }));
    const nmesh = new THREE.Mesh(this.ng, nm); nmesh.frustumCulled = false; nmesh.renderOrder = 3; scene.add(nmesh);
  }

  /** dynamic lights collected from this frame's effects; the floor and the enemies are lit by them */
  L: { x: number; z: number; r: number; i: number; c: number[] }[] = [];
  lit(x: number, z: number, r: number, c: number[], i: number) {
    if (i < .12 || r < 30 || c[0] + c[1] + c[2] < .4) return; i = Math.min(1.2, i); r = Math.min(r, 620);
    if (this.L.length < 16) { this.L.push({ x, z, r, i, c }); return; }
    let mi = 0; for (let k = 1; k < 16; k++) if (this.L[k].i < this.L[mi].i) mi = k; if (i > this.L[mi].i) this.L[mi] = { x, z, r, i, c };
  }
  begin() { this.L.length = 0; this.rv = 0; this.gi = 0; this.pli = 0; this.oi = 0; this.pni = 0; }
  end(realT: number) {
    this.rt.value = realT;
    this.rg.setDrawRange(0, this.rv);
    for (const n of ['position', 'aUV', 'aCol']) { const a: any = this.rg.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, this.rv * a.itemSize); a.needsUpdate = true; }
    const up = (g: THREE.InstancedBufferGeometry, n: number) => { g.instanceCount = n; for (const k of ['aI0', 'aI1', 'aI2']) (g.attributes[k] as any).needsUpdate = true; };
    up(this.gg, this.gi); up(this.pg, this.pli); up(this.og, this.oi); up(this.ng, this.pni);
    (this.pgeo as THREE.InstancedBufferGeometry).instanceCount = this.pHW;
    if (this.pD) { this.pD = false; const lo = this.pLo, cnt = this.pHi - this.pLo + 1; this.pLo = 1e9; this.pHi = -1;   // upload only the slice that changed
      for (const n of ['aA', 'aB', 'aC', 'aD']) { const a = pgAttr(this, n); a.clearUpdateRanges(); a.addUpdateRange(lo * 4, cnt * 4); a.needsUpdate = true; } }
  }
  pgeo: THREE.BufferGeometry | null = null;

  /** spawn particle. kind: 0 soft, 1 pixel, 2 spark, 3 ring */
  p(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, c: number[], kind = 0, drag = 1.5, grav = 0, a = 1) {
    if (this.q < 1 && Math.random() > this.q) return; a *= this.am; if (this.tint) c = this.tint(c);
    if (size >= 60 && kind === 0) this.lit(x, z, size * 1.3, c, a * .4);
    if (kind === 2 && vx * vx + vy * vy + vz * vz > 16900) kind = 4.25;   // fast sparks become motion streaks
    const i = this.ph; this.ph = (i + 1) % this.PN; const o = i * 4; if (i < this.pLo) this.pLo = i; if (i > this.pHi) this.pHi = i; if (i + 1 > this.pHW) this.pHW = i + 1;
    this.pA[o] = x; this.pA[o + 1] = y; this.pA[o + 2] = z; this.pA[o + 3] = this.t;
    this.pB[o] = vx; this.pB[o + 1] = vy; this.pB[o + 2] = vz; this.pB[o + 3] = life;
    this.pC[o] = c[0]; this.pC[o + 1] = c[1]; this.pC[o + 2] = c[2]; this.pC[o + 3] = size;
    this.pE[o] = kind; this.pE[o + 1] = drag; this.pE[o + 2] = grav; this.pE[o + 3] = a; this.pD = true;
  }
  burst(x: number, y: number, z: number, n: number, spd: number, life: number, size: number, c: number[], kind = 0, up = 0.5, drag = 2.2) {
    n = Math.min(180, Math.ceil(n * 1.8)); spd *= 1.25; const hot = [c[0] * 1.5 + .6, c[1] * 1.5 + .6, c[2] * 1.5 + .6];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, s = spd * (0.25 + Math.random() * 0.75);
      this.p(x, y, z, Math.cos(a) * s, (Math.random() * up) * s * 1.2, Math.sin(a) * s, life * (0.6 + Math.random() * 0.6), size * (0.5 + Math.random() * 0.8), c, kind, drag, -120);
      if (i % 2 === 0) { const a2 = Math.random() * 6.2832, s2 = spd * 1.9 * (0.5 + Math.random() * 0.6); this.p(x, y, z, Math.cos(a2) * s2, Math.random() * up * s2, Math.sin(a2) * s2, life * .42, size * .42, hot, 2, 3.2, -40); }
    }
  }
  /** camera-facing ribbon through flat xyz points. kinds: 0 beam 1 lightning 2 trail 3 glitch 4 ink 5 blade. taper>0 → lens shape */
  rib(pts: number[], w0: number, w1: number, c: number[], a = 1, kind = 0, taper = 0) {
    const n = Math.min(pts.length / 3 | 0, 299); if (n < 2 || this.rv + (n - 1) * 6 > this.RMAX) return; a *= this.am; if (this.tint) c = this.tint(c); if (a > .3 && Math.max(w0, w1) > 6) { const mi = (n >> 1) * 3; this.lit(pts[mi], pts[mi + 2], Math.max(w0, w1) * 9 + 60, c, a * .4); }
    const cp = this.cam.position;
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      const tx = pts[i1 * 3] - pts[i0 * 3], ty = pts[i1 * 3 + 1] - pts[i0 * 3 + 1], tz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2];
      const vx = cp.x - pts[i * 3], vy = cp.y - pts[i * 3 + 1], vz = cp.z - pts[i * 3 + 2];
      let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx;
      const l = Math.hypot(sx, sy, sz) || 1; const u = i / (n - 1);
      let w = w0 + (w1 - w0) * u; if (taper > 0) w *= Math.max(0.04, Math.pow(Math.sin(Math.PI * u), taper));
      w *= 0.5 / l; sx *= w; sy *= w; sz *= w;
      const o = i * 6; tmp[o] = pts[i * 3] - sx; tmp[o + 1] = pts[i * 3 + 1] - sy; tmp[o + 2] = pts[i * 3 + 2] - sz;
      tmp[o + 3] = pts[i * 3] + sx; tmp[o + 4] = pts[i * 3 + 1] + sy; tmp[o + 5] = pts[i * 3 + 2] + sz;
    }
    const emit = (pi: number, side: number, u: number) => {
      const v = this.rv++; const o = pi * 6 + (side > 0 ? 3 : 0);
      this.rP[v * 3] = tmp[o]; this.rP[v * 3 + 1] = tmp[o + 1]; this.rP[v * 3 + 2] = tmp[o + 2];
      this.rU[v * 3] = u; this.rU[v * 3 + 1] = side; this.rU[v * 3 + 2] = kind;
      this.rC[v * 4] = c[0]; this.rC[v * 4 + 1] = c[1]; this.rC[v * 4 + 2] = c[2]; this.rC[v * 4 + 3] = a;
    };
    for (let i = 0; i < n - 1; i++) {
      const u0 = i / (n - 1), u1 = (i + 1) / (n - 1);
      emit(i, -1, u0); emit(i, 1, u0); emit(i + 1, -1, u1);
      emit(i, 1, u0); emit(i + 1, 1, u1); emit(i + 1, -1, u1);
    }
  }
  /** jagged lightning bolt (re-randomised every call → flicker) */
  bolt(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, w: number, c: number[], a = 1, jag = 20, segs = 14, branch = true) {
    const pts: number[] = []; const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1; const len = Math.hypot(dx, dy, dz) || 1;
    // perpendicular basis
    let px = -dz, py = 0, pz = dx; const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl;
    const qx = (dy * pz - 0), qy = (dz * px - dx * pz), qz = (0 - dy * px); const ql = Math.hypot(qx, qy, qz) || 1;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, env = Math.sin(Math.PI * u) * jag; const r1 = (Math.random() - 0.5) * 2 * env, r2 = (Math.random() - 0.5) * 2 * env;
      pts.push(x1 + dx * u + px * r1 + (qx / ql) * r2, y1 + dy * u + (qy / ql) * r2, z1 + dz * u + pz * r1 + (qz / ql) * r2);
    }
    this.rib(pts, w, w * 0.7, c, a, 1, 0.3);
    if (branch && Math.random() < 0.6) {
      const k = (1 + (Math.random() * (segs - 3) | 0)) * 3; const bx = pts[k], by = pts[k + 1], bz = pts[k + 2];
      const ang = Math.random() * 6.28, L = len * (0.15 + Math.random() * 0.2);
      this.bolt(bx, by, bz, bx + Math.cos(ang) * L + dx / len * L * 0.5, by + (Math.random() - 0.3) * L * 0.5, bz + Math.sin(ang) * L + dz / len * L * 0.5, w * 0.55, c, a * 0.8, jag * 0.6, 6, false);
    }
  }
  gnd(x: number, z: number, r: number, c: number[], a: number, kind: number, t = 0, seed = 0, rot = 0, y = 1) {
    if (this.gi >= this.GM) return; a *= this.am; if (this.tint) c = this.tint(c); this.lit(x, z, r * 1.15, c, r > 36 ? a * .55 : 0); const i = this.gi++ * 4;
    const A = this.gg.attributes as any, a0 = A.aI0.array, a1 = A.aI1.array, a2 = A.aI2.array;
    a0[i] = x; a0[i + 1] = y; a0[i + 2] = z; a0[i + 3] = r; a1[i] = c[0]; a1[i + 1] = c[1]; a1[i + 2] = c[2]; a1[i + 3] = a; a2[i] = kind; a2[i + 1] = t; a2[i + 2] = seed; a2[i + 3] = rot;
  }
  pil(x: number, z: number, rad: number, h: number, c: number[], a: number, t = 0, seed = 0) {
    if (this.pli >= this.PLM) return; a *= this.am; if (this.tint) c = this.tint(c); this.lit(x, z, rad * 7, c, a * .5); const i = this.pli++ * 4;
    const A = this.pg.attributes as any, a0 = A.aI0.array, a1 = A.aI1.array, a2 = A.aI2.array;
    a0[i] = x; a0[i + 1] = 0; a0[i + 2] = z; a0[i + 3] = rad; a1[i] = c[0]; a1[i + 1] = c[1]; a1[i + 2] = c[2]; a1[i + 3] = a; a2[i] = h; a2[i + 1] = t; a2[i + 2] = seed; a2[i + 3] = 0;
  }
  orb(x: number, y: number, z: number, rad: number, c: number[], a: number, kind: number, t = 0, seed = 0) {
    if (this.oi >= this.OM) return; a *= this.am; if (this.tint) c = this.tint(c); this.lit(x, z, rad * 2.4, c, a * .35); const i = this.oi++ * 4;
    const A = this.og.attributes as any, a0 = A.aI0.array, a1 = A.aI1.array, a2 = A.aI2.array;
    a0[i] = x; a0[i + 1] = y; a0[i + 2] = z; a0[i + 3] = rad; a1[i] = c[0]; a1[i + 1] = c[1]; a1[i + 2] = c[2]; a1[i + 3] = a; a2[i] = kind; a2[i + 1] = t; a2[i + 2] = seed; a2[i + 3] = 0;
  }
  /** glowing vertical panel standing at (x,y,z), half-width w, height h, rotated yaw about Y */
  pan(x: number, y: number, z: number, w: number, h: number, yaw: number, c: number[], a: number, seed = 0) {
    if (this.pni >= this.PNM) return; a *= this.am; if (this.tint) c = this.tint(c); const i = this.pni++ * 4;
    const A = this.ng.attributes as any, a0 = A.aI0.array, a1 = A.aI1.array, a2 = A.aI2.array;
    a0[i] = x; a0[i + 1] = y; a0[i + 2] = z; a0[i + 3] = w; a1[i] = c[0]; a1[i + 1] = c[1]; a1[i + 2] = c[2]; a1[i + 3] = a; a2[i] = h; a2[i + 1] = yaw; a2[i + 2] = seed; a2[i + 3] = w * 2 / h;
  }
  project(x: number, z: number) { const v = new THREE.Vector3(x, 0, z).project(this.cam); return [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5]; }
}
function pgAttr(fx: FX, n: string): any { return (fx as any).pgeo.attributes[n]; }

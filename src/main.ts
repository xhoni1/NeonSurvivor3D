import { initScene, updateVisuals, render, R, resize, screenToGround } from './scene';
import { C, clawsSlots } from './claws';
import { S, swordSlots } from './sword';
import { AB, voidSlots } from './abyss';
import { H } from './holds';
import { SP, spaceSlots } from './space';
import { D, dustSlots } from './dust';
import { SHR, shrineSlots } from './shrine';
import { MI, miaSlots } from './mia';
import { AE, aethSlots } from './aethora';
import { RV, reaperSlots } from './reaper';
import { PG, paragonSlots } from './paragon';
import { NS, nullstarSlots } from './nullstar';
import { P, G, V, ctx, rnd, E, rbReq } from './core';
import { openSandbox, openGallery } from './sandbox';
import { update, stepFrame, hudData, newRun, newSandbox, rebirth, tryUlt, inp, recalc, WD, W, PD } from './game';
import { resetWeapons, strikePillar } from './weapons';
import { giveWeapon, infMap } from './fuse';
import { clearUlts } from './ults';
import { UD } from './ults';
import { ui } from './ui';
import { snd } from './audio';

const canvas = document.getElementById('c') as HTMLCanvasElement;
initScene(canvas);
try { G.rb = parseInt(localStorage.getItem('ns3d_rb') || '0') || 0; } catch (e) {}
recalc(); P.hp = P.mhp;
ui.on.newRun = () => { snd.init(); newRun(); };
ui.on.sandbox = () => { snd.init(); newSandbox(); openSandbox(); }; ui.on.gallery = () => { snd.init(); newSandbox(); openGallery(); }; ui.on.snd = () => snd.init();
ui.on.sndSet = () => { snd.on = G.snd; };
ui.on.resume = () => { ui.hide(); G.state = G.prev || 'play'; };
function pause() { if (G.state === 'play') { G.prev = 'play'; G.state = 'pause'; ui.pause(); } }
document.getElementById('pz')!.onclick = pause;
document.getElementById('ult')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); tryUlt(); });
document.getElementById('rb')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (G.state === 'play' && P.lv >= rbReq()) rebirth(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// ---- input
const keys: Record<string, boolean> = {}; let joyId = -1, jx = 0, jy = 0, jox = 0, joy0 = 0; let jvx = 0, jvy = 0;
addEventListener('keydown', (e) => { keys[e.code] = true; if (G.state === 'play' && !e.repeat) { const dg = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (dg) (G.cast as number[]).push(+dg[1]); } if (e.code === 'KeyE' && G.state === 'play' && !e.repeat && G.blockSlot) (G.cast as number[]).push(G.blockSlot); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') G.dashReq = true; if (e.code === 'KeyF') G.auto = !G.auto; if (e.code === 'Space' || e.code === 'KeyQ') { tryUlt(); e.preventDefault(); } if (e.code === 'Escape' || e.code === 'KeyP') { G.state === 'pause' ? ui.on.resume() : pause(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const joyEl = document.getElementById('joy')!, knob = document.getElementById('knob')!;
canvas.addEventListener('wheel', (e) => { e.preventDefault(); G.camZ = Math.max(.7, Math.min(2.4, (G.camZ || 1) * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: false });
canvas.addEventListener('pointerdown', (e) => { snd.init(); if (e.pointerType === 'mouse') { G.mouse = true; mx = e.clientX; my = e.clientY; if (e.button === 0) { G.mdown = true; G.c1 = 0; } if (e.button === 2) { G.rdown = true; G.c2 = 0; } return; } if (joyId >= 0) return; snd.init(); joyId = e.pointerId; jox = e.clientX; joy0 = e.clientY; joyEl.style.display = 'block'; joyEl.style.left = jox + 'px'; joyEl.style.top = joy0 + 'px'; knob.style.transform = 'translate(0,0)'; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== joyId) return; let dx = e.clientX - jox, dy = e.clientY - joy0; const l = Math.hypot(dx, dy), m = 56; if (l > m) { dx = dx / l * m; dy = dy / l * m; } jvx = dx / m; jvy = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endJ = (e: PointerEvent) => { if (e.pointerId !== joyId) return; joyId = -1; jvx = jvy = 0; joyEl.style.display = 'none'; };
canvas.addEventListener('pointerup', endJ); canvas.addEventListener('pointercancel', endJ);
let mx = innerWidth / 2, my = innerHeight / 2;
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; G.mouse = true; } });
addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') { if (e.button === 0 && G.mdown) { G.mdown = false; if (G.state === 'play' && G.c1 <= .25) { G.cm1 = 1; G.fb1 = .3; } G.c1 = 0; } if (e.button === 2 && G.rdown) { G.rdown = false; if (G.state === 'play') { G.cm2 = G.c2 > .25 ? 1 + 1.6 * Math.min(1, G.c2 / 1.1) : 1; G.fb2 = .3; } G.c2 = 0; } } });
const _ac = () => { G.mdown = G.rdown = false; G.c1 = G.c2 = 0; }; addEventListener('blur', _ac);
document.addEventListener('contextmenu', (e) => e.preventDefault());

let last = performance.now(), rt = 0, hudT = 0, fpsAcc = 0, fpsN = 0, qCool = 3;
const hex6 = (n: number) => '#' + n.toString(16).padStart(6, '0');
function loop(now: number) {
  requestAnimationFrame(loop);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; rt += rdt; const fx = ctx.fx;
  inp.x = jvx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); inp.y = jvy + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const dt = stepFrame(rdt); fx.t += dt; fx.ut.value = fx.t;
  V.seed = Math.floor(rt * 14) % 97; V.shake *= Math.exp(-rdt * 5); V.gl = Math.max(0, V.gl - rdt * (G.seq ? 0 : 1.1)); V.ab += (0.0015 - V.ab) * Math.min(1, rdt * 6); V.flash = Math.max(0, V.flash - rdt * 2.2);
  if (G.mouse) G.aim = screenToGround(mx, my); else G.aim = { x: P.x + Math.cos(P.face) * 200, y: P.y + Math.sin(P.face) * 200 };
  fx.begin(); update(dt, rdt); updateVisuals(rdt, rt); fx.end(rt); render();
  hudT -= rdt; if (hudT <= 0) { hudT = .1; const d: any = hudData(); d.ultC = G.ult >= 0 ? hex6((UD.find(u => u.id === G.ult) || UD[0]).c) : '#c9a85c';
    const col = hex6(G.mainCol || 0xffffff); const chip = (k: string, n: string, cd: number, max: number, on: boolean) => on ? `<span class="wi" style="--f:${max ? Math.min(1, cd / max).toFixed(2) : 0};color:${cd > 0 ? '#7a7f90' : col};border-color:${cd > 0 ? '#3a3f50' : col}"><b>${k}</b> ${n.toUpperCase()}${cd > 0 ? ' ' + cd.toFixed(1) : ''}</span>` : '';
    const sl: any[] = C.on ? clawsSlots() : S.on ? swordSlots() : AB.on ? voidSlots() : SP.on ? spaceSlots() : D.on ? dustSlots() : SHR.on ? shrineSlots() : MI.on ? miaSlots() : AE.on ? aethSlots() : RV.on ? reaperSlots() : PG.on ? paragonSlots() : NS.on ? nullstarSlots() : [];
    const im = infMap(); d.wl = sl.map(x => chip(x.k, x.n + (im[x.k] ? ' ✦' + im[x.k] : ''), x.cd, x.max, x.on)).join('');
    if (sl.length) d.wl += `<span class="wi wt" style="color:${H.en < .25 ? '#ff6a6a' : col};border-color:${H.en < .25 ? '#ff6a6a' : col}">HOLD LMB · FOCUS ${Math.round(H.en * 100)}%</span>`;
    if (G.qn > 0) d.wl += '<span class="wi wt" style="color:#ff3a4a;border-color:#ff3a4a">QUEEN ' + G.qn.toFixed(0) + '</span>';
    if (G.auto) d.wl += '<span class="wi wt" style="color:#c9a85c;border-color:#c9a85c">AUTO-AIM</span>';
    ui.hud(d); document.getElementById('ui')!.style.display = G.state === 'menu' ? 'block' : 'block'; }
  fpsAcc += rdt; fpsN++; qCool -= rdt; if (fpsN >= 60) { const avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0; if (qCool <= 0 && G.state === 'play') { if (avg > 0.026 && (R.qs || 1) > .55) { R.qs = (R.qs || 1) - .15; fx.q = Math.max(.45, fx.q - .15); resize(); qCool = 3; } } }
}
(window as any).__t = { G, P, V, E, W, giveWeapon, resetWeapons, tryUlt, ui, R, rebirth, strikePillar, clearUlts };
ui.menu(); requestAnimationFrame(loop);

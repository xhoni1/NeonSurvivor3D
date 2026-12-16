// Sandbox arena control panel: pick any power / ultimate / infusion, spawn dummies and enemies, toggle god mode and cooldowns.
import { G } from './core';
import { PAL } from './vfx';
import { UD } from './ults';
import { EFX, EFX_PAL, EG } from './efx';
import { WD, sbPower, sbUlt, sbInfuse, sbClearInf, sbSpawn, sbClear, sbRefresh, sbToggle } from './game';

const POW: [string, string][] = [['none', 'Blank (no attacks, test infusions only)'], ['claws', 'Claws of Anguish'], ['sword', 'Esperanza'], ['void', 'Void Sovereign'], ['space', 'Space Law'], ['dust', 'Dust Release'], ['shrine', 'Cursed Blood Shrine'], ['mia', 'Mia, the Cosmic Enchantress'], ['aethora', 'Aethora, Soul Manipulation'], ['reaper', 'Void Reaper'], ['paragon', 'Shadow Paragon'], ['nullstar', 'NullStar']];
let box: HTMLElement | null = null, selInf = 'chain', selSlot = 1, selLv = 3, lastT = 0, lastD = 0, dps = 0, timer: any = 0;

const CSS = `#sb{position:fixed;left:8px;top:8px;width:236px;max-height:calc(100vh - 16px);overflow:auto;z-index:30;background:rgba(8,8,12,.92);border:1px solid rgba(201,168,92,.45);font:12px Georgia,serif;color:#e8e0cc;padding:8px 10px;pointer-events:auto;user-select:none}
#sb h4{margin:8px 0 4px;font:600 10px Georgia,serif;letter-spacing:.2em;color:#c9a85c;text-transform:uppercase}
#sb .r{display:flex;flex-wrap:wrap;gap:4px}
#sb button{background:#14141c;border:1px solid rgba(201,168,92,.3);color:#e8e0cc;font:11px Georgia,serif;padding:3px 7px;cursor:pointer}
#sb button:hover{border-color:#c9a85c}#sb button.on{background:#c9a85c;color:#111}
#sb .t{display:flex;justify-content:space-between;align-items:center}#sb .dps{color:#c9a85c;font-weight:600}`;

function btn(label: string, on: boolean, fn: () => void, title = ''): HTMLButtonElement {
  const b = document.createElement('button'); b.textContent = label; b.title = title; if (on) b.className = 'on'; b.onclick = () => { fn(); render(); }; return b;
}
function section(t: string) { const h = document.createElement('h4'); h.textContent = t; box!.appendChild(h); const r = document.createElement('div'); r.className = 'r'; box!.appendChild(r); return r; }

function render() {
  if (!box) return; box.innerHTML = '';
  if (G.gallery) { let lastG = ''; const top = document.createElement('div'); top.className = 't'; top.innerHTML = '<b style="letter-spacing:.2em">EFFECTS GALLERY</b>'; box.appendChild(top);
    let g: HTMLElement = box; for (const [id, n, grp] of EFX) { if (grp !== lastG) { lastG = grp; g = section(grp); } g.appendChild(btn(n, EG.id === id, () => { EG.id = id; })); }
    g = section('Colour'); g.appendChild(btn('Default', !EG.pal, () => { EG.pal = ''; })); for (const p of EFX_PAL) g.appendChild(btn(p, EG.pal === p, () => { EG.pal = p; }));
    { const er = document.createElement('div'); er.className = 'gerr'; er.style.cssText = 'margin-top:8px;font-size:10px;line-height:1.4;color:#8fd48f;word-break:break-word'; er.textContent = 'No errors'; box.appendChild(er); } g = section(''); g.appendChild(btn('Exit gallery', false, () => location.reload())); const h = document.createElement('div'); h.style.cssText = 'margin-top:8px;opacity:.6;font-size:10px;line-height:1.4'; h.textContent = 'Move with WASD, aim with the mouse. Scroll wheel zooms. If an effect is broken, the error shows above.'; box.appendChild(h); return; }
  const top = document.createElement('div'); top.className = 't'; top.innerHTML = '<b style="letter-spacing:.2em">SANDBOX</b><span class="dps">DPS ' + Math.round(dps) + '</span>'; box.appendChild(top);
  let r = section('Power (all 9 techniques unlocked; Blank = infusions only: LMB/RMB/3-9 fire the attached infusions)'); for (const [id, n] of POW) r.appendChild(btn(n, G.sbPow === id, () => sbPower(id)));
  r = section('Ultimate (always charged) — the glowing one belongs to the chosen power'); const UOF: any = { claws: 5, sword: 6, void: 7, space: 8, dust: 9, shrine: 10, mia: 11, aethora: 12, reaper: 13, paragon: 14, nullstar: 15 }; for (const u of UD) { const b = btn(u.n, G.ult === u.id, () => sbUlt(u.id)); if (UOF[G.sbPow] === u.id) { b.style.boxShadow = '0 0 10px 2px #ffd36b, inset 0 0 8px #ffd36b88'; b.style.borderColor = '#ffd36b'; b.title = 'Matches your power'; } r.appendChild(b); }
  r = section('Infusion — element'); for (const w of WD) r.appendChild(btn(w.n, selInf === w.id, () => { selInf = w.id; }));
  r = section('Attach to technique'); for (let i = 1; i <= 9; i++) r.appendChild(btn(String(i), selSlot === i, () => { selSlot = i; }));
  r.appendChild(btn('LMB+RMB', selSlot === 12, () => { selSlot = 12; }, 'Attach to both the LMB and RMB techniques at once'));
  r = section('Infusion level'); for (const l of [1, 3, 5, 9]) r.appendChild(btn('Lv ' + l, selLv === l, () => { selLv = l; }));
  r = section('Apply'); r.appendChild(btn('Attach', false, () => sbInfuse(selInf, selSlot, selLv), 'Stack several on one technique to test fusions')); r.appendChild(btn('Clear infusions', false, () => sbClearInf()));
  { let lastG = ''; r = section('Effects gallery (shown at your cursor; click again to stop)'); for (const [id, n, grp] of EFX) { if (grp !== lastG) { lastG = grp; r = section(grp); } r.appendChild(btn(n, EG.id === id, () => { EG.id = EG.id === id ? '' : id; render(); })); } }
  r = section('Gallery colour'); r.appendChild(btn('Power colour', !EG.pal, () => { EG.pal = ''; render(); })); for (const p of EFX_PAL) r.appendChild(btn(p, EG.pal === p, () => { EG.pal = p; render(); }));
  r = section('Spawn'); for (const [l, k] of [['Dummy', 'dummy'], ['5 Dummies', 'dummy5'], ['Swarm ×20', 'swarm'], ['Elite', 'elite'], ['Boss', 'boss']]) r.appendChild(btn(l, false, () => sbSpawn(k), k.startsWith('dummy') ? 'Passive, never dies, spawns in front of you' : 'Real enemies that attack you'));
  r.appendChild(btn('Clear all', false, () => sbClear()));
  r = section('Options');
  r.appendChild(btn('God mode', !!G.sbGod, () => sbToggle('sbGod'))); r.appendChild(btn('No cooldowns', !!G.sbCd, () => sbToggle('sbCd'))); r.appendChild(btn('Ult always ready', !!G.sbUlt, () => sbToggle('sbUlt')));
  r.appendChild(btn('Reset cooldowns', false, () => sbRefresh())); r.appendChild(btn('Exit sandbox', false, () => location.reload()));
  const hint = document.createElement('div'); hint.style.cssText = 'margin-top:8px;opacity:.6;font-size:10px;line-height:1.4'; hint.textContent = 'Dummies spawn in front of you, never move and never die.'; box.appendChild(hint);
}

/** gallery mode: an empty arena where only the shared effects are shown, for previewing them */
export function openGallery() { G.gallery = true; sbPower('none'); sbClear(); G.pal = PAL.paragon; EG.id = 'pillar'; EG.pal = 'paragon'; openSandbox(); }
export function openSandbox() {
  if (!box) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'sb'; document.body.appendChild(box);
    box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('pointerup', e => e.stopPropagation()); box.addEventListener('mousedown', e => e.preventDefault());
    timer = setInterval(() => { const n = performance.now() / 1000; if (n - lastT >= 1) { dps = ((G.dmgT || 0) - lastD) / (n - lastT); lastD = G.dmgT || 0; lastT = n; const el = box!.querySelector('.dps'); if (el) el.textContent = 'DPS ' + Math.round(dps); }
    const ge = box!.querySelector('.gerr') as HTMLElement | null; if (ge) { ge.textContent = EG.err ? 'Last error: ' + EG.err : 'No errors'; ge.style.color = EG.err ? '#e07070' : '#8fd48f'; } }, 250);
  }
  box.style.display = 'block'; render();
}

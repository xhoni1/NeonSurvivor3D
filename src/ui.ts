import { G } from './core';
const $ = (id: string) => document.getElementById(id)!;
// UPDATE NOTES — newest first. Every change to the game MUST add an entry here (rule.md). tag: NEW / CHANGED / FIXED
export const NOTES: { v: string; d: string; items: [string, string][] }[] = [
  { v: '0.32', d: '10 Dec', items: [
    ['CHANGED', 'Power rework (Claws, Esperanza, Cursed Blood Shrine, Void Sovereign, Space Law, Dust Release, Aethora, Mia): every power has its own look for techniques 3-9 (blood veins, light rays and feathers, torii gates, space tears, cut-space panes and portals, sand spirals and falling cubes, ghost hands and soul wisps, constellations), instead of the shared rune ring.'],
    ['NEW', 'Attack animation: the core winds up, lunges and squashes on every attack, the camera kicks and zooms, heavy hits freeze the game for a moment and ultimates slow time just before the finish.'],
    ['NEW', 'Ground damage: big hits crack the floor with glowing plates, smoke and sparks, then the scar cools and fades. Cuts and lances tear lasting gashes. Added power by power where it fits.'],
    ['NEW', 'More 00GameDevs library effects for hero moments: lava fissures, arrow rain, hellfire pillar, dark chains, meteor arrows, a sand tornado, soul siphon and a doomsday meteor.'],
    ['CHANGED', 'Space Law charged RMB (Dimensional Fold) is now jagged tears with glass shards and floor cuts; Aethora charged RMB (Soul Harvest) uses giant ghost hands that close into fists; Dust ultimate has edge spirals, falling cubes, disintegrating grains and a slow-motion finish; Dust RMB and ultimate are dimmer.'],
  ] },
  { v: '0.31', d: '10 Dec', items: [
    ['NEW', 'Power: Shadow Paragon, a living-ink assassin (Null Fist and Null Barrage, Oblivion Burst and the Event Horizon sweep, Umbra Grip, Black Halo Core, Void Step, Shadow Swarm, Silent Collapse, Null Crush, Dragon of Oblivion). Hits stack Null Marks. Ultimate: Null Erase.'],
    ['NEW', 'Power: NullStar, a celestial sword power (Star Slash and Starfall Barrage, Nullstrike and the Awakened Nullstrike, Null Slash, Star Guard, Star Step, Null Rift, Null Distortion, Pillar Constellation, Singularity Plunge). Meteors, rifts and black holes land after a mark and windup; close marks resonate. Ultimate: Awakening.'],
    ['NEW', 'Power: Void Reaper, a mana devourer with serrated light blades (Saw Arc and Whirling Saw, Ripsaw Line and the Sawstorm, Mana Disc, Saw Ward, Saw Rush, Shard Blink, Tooth Spiral, Crystal Field, Final Saw). The DEVOURED meter powers it up. Ultimate: Serrated Cataclysm.'],
    ['FIXED', 'Aethora: every kill now tears a soul out that gives XP, including kills by Spirit Bind, Soul Harvest and Midnight.'],
    ['NEW', 'Aethora: the souls you rip from enemies now give XP when they reach you (Soul Grasp, Spirit Bind, Soul Walk, Midnight).'],
    ['CHANGED', 'Void Sovereign RMB black hole is dimmer; the charged RMB (Abyssal Maw) now has a real black-hole core, dimmer glow, chain links and a darker eruption.'],
    ['FIXED', 'Void Sovereign LMB: the space distortion now rides on the spears instead of sitting where you click.'],
    ['NEW', 'Special charged RMB (hold RMB, release) for every older power: Claws Crimson Coronation, Esperanza Dawn Rain, Void Sovereign Abyssal Maw, Space Law Dimensional Fold, Dust Cube Storm, Shrine Dismantle Storm.'],
    ['CHANGED', 'Stronger ultimates for Mia (Beyond All: faster meteors, bigger hits, black holes, double dragons) and Aethora (Midnight: faster tolls, bigger damage, more thralls).'],
    ['NEW', 'Mia: hold RMB and release for the Galactic Triad: three black holes orbit, spiral inward and merge into one huge collapse.'],
    ['FIXED', 'Esperanza, Space Law, Void Sovereign and Dust Release colours are less white: icy blue, violet, blue and amber instead of near-white.'],
    ['FIXED', 'Mixed infusions no longer blow the screen out: each infusion draws dimmer the more you carry, and very bright stacked effects now roll off smoothly.'],
    ['CHANGED', 'Infusions now stack damage: every infusion level adds +18% to all your damage, on top of their effects.'],
    ['NEW', 'Power: Aethora, Soul Manipulation (Soul Grasp, Spirit Bind with a charged Soul Harvest, Life Drain, Soul Shield, Soul Walk, Restless Legion, Hourglass Stasis, Wailing Banshee, Reaping, and the Midnight ultimate: Soul Harvest Storm).'],
    ['NEW', 'Power: Mia, the Cosmic Enchantress with 9 techniques: Void Orb, Black Hole, Constellation Lance, Void Illusions, Dimensional Step (dash), Energy Absorption (block), Void Dragon, Shadow Phoenix, Star Devourer, and the Beyond All ultimate.'],
  ] },
  { v: '0.30', d: '10 Dec', items: [
    ['NEW', 'Power: Cursed Blood Shrine (9 techniques, Black Flash, Shrine cuts).'],
    ['NEW', 'Ultimate: Malevolent Shrine (domain, endless cuts, cross-cut finish).'],
    ['CHANGED', 'Queen of Anguish reworked: 14s reign, coronation nova, wing lashes, orbiting blades, impaling spikes, 2x damage, finale. Speed bonus fixed.'],
    ['CHANGED', 'First rebirth of a run needs level 20, later ones 30. Enemies scale much less after rebirths (HP +18%, damage +5%, spawns +7% each).'],
    ['FIXED', 'Shrine Black Flash lunge no longer stops at the first enemy; it travels to your cursor.'],
    ['CHANGED', 'Every rebirth grants one infusion (no slot unlocking, none on level-ups); it mixes into both LMB and RMB automatically.'],
    ['CHANGED', 'Dash and block are unlocked from the start; block is now on E (RMB is mouse only).'],
    ['NEW', 'All powers: hits flash and throw streak sparks; enemies die in a ring pulse with spinning debris.'],
    ['NEW', 'Particles: motion-streak sparks, 30,000 capacity, no size limit.'],
    ['CHANGED', 'Shrine LMB: flying crescent blade; hold = judgement circle, lock-on, X-cuts.'],
    ['CHANGED', 'Shrine RMB: tendrils erupt under each enemy, spiral up, squeeze, then cut.'],
    ['NEW', 'Shrine cuts: white-hot hairline, gaping dark lips, sparks, lingering floor scar.'],
  ] },
  { v: '0.29', d: '10 Dec', items: [
    ['FIXED', 'Black rectangle flash after big flashes (bad pixels now dropped).'],
  ] },
  { v: '0.28', d: '10 Dec', items: [
    ['FIXED', 'Space Law hold: no more random bright flashes (lights now ease in/out).'],
    ['NEW', 'Dynamic light: every effect now lights the floor and enemies.'],
    ['NEW', 'Soft shadows under enemies, gems and you.'],
    ['NEW', 'Colour grade: cool shadows, warm highlights.'],
  ] },
  { v: '0.27', d: '10 Dec', items: [
    ['CHANGED', 'Frost: ice spikes, mist, snow, frozen-enemy ice, shatter shards.'],
    ['FIXED', 'Spears: falling spears are now thick glowing spears with heads, not thin lines.'],
    ['CHANGED', 'Shockwave RMB tremor: echo fronts, glowing fissures, debris, end pulse.'],
    ['FIXED', 'Spear LMB hold: clean lance with head, no tiny falling lines.'],
    ['CHANGED', 'Shockwave LMB hold: echo rings, spiral spokes, inward dust, end pulse.'],
    ['CHANGED', 'Arcane Bolts RMB: railgun beam kept, calmer layered look.'],
    ['CHANGED', 'Spectral Spears: line-up launch, lance thrusts, spiral rain.'],
    ['CHANGED', 'Shockwave: knock+stun ring, inward pulses, forward tremor wave.'],
    ['CHANGED', 'Infusions are calmer: no big domes, rune cards or flashes.'],
    ['CHANGED', 'RMB hold preview is now different and thin for each infusion.'],
    ['NEW', 'Sandbox: attach an infusion to LMB+RMB at once.'],
    ['CHANGED', 'Infusions: LMB hold = stream, RMB hold = charged big version. Different for each.'],
    ['CHANGED', 'All 9 infusions reworked with new looks; RMB hold shows a target preview.'],
    ['FIXED', 'Aegis: rune ring, pulses while held, charged bastion bursts at the end.'],
  ] },
  { v: '0.26', d: '10 Dec', items: [
    ['CHANGED', 'Keys 3-9 of every power: new layered blade, bolt, strike, cage and dash effects.'],
    ['CHANGED', 'Each technique ends with a dome, shards and screen distortion.'],
  ] },
  { v: '0.25', d: '10 Dec', items: [
    ['NEW', 'Sandbox: Blank power with no attacks, to test infusions alone.'],
  ] },
  { v: '0.24', d: '10 Dec', items: [
    ['CHANGED', 'Claws hold: braided red strands, blood veins, heartbeat ring, 5 targets.'],
    ['FIXED', 'Esperanza hold swords now dim strongly when the bar is low.'],
    ['CHANGED', 'Every LMB hold fades as the focus bar empties.'],
  ] },
  { v: '0.23', d: '10 Dec', items: [
    ['NEW', 'Esperanza RMB beacon swells, then ends with a light explosion.'],
  ] },
  { v: '0.22', d: '10 Dec', items: [
    ['CHANGED', 'Esperanza LMB: dark cut, plasma edge, gold/cyan fringe, star tips, hit flashes.'],
    ['CHANGED', 'Esperanza thrust finisher: plasma lance and small dome burst.'],
  ] },
  { v: '0.21', d: '10 Dec', items: [
    ['NEW', 'Mouse wheel zooms the camera out and in.'],
    ['FIXED', 'Start screen and card screens scroll when too tall.'],
  ] },
  { v: '0.20', d: '10 Dec', items: [
    ['CHANGED', 'The Sword That Never Was: rune ring, light column, big dome blast, ground cracks, debris.'],
    ['CHANGED', 'Void Eclipse: solar corona rays, plasma arcs, rune ring, darker screen, dome finale.'],
  ] },
  { v: '0.19', d: '10 Dec', items: [
    ['FIXED', 'Dust beam distortion is now a smooth shimmer along the whole beam.'],
  ] },
  { v: '0.18', d: '10 Dec', items: [
    ['CHANGED', 'Space Law LMB rift: draws in, dark gash, plasma edge, colour split, star ends, soft distortion.'],
    ['NEW', 'Dust Release hold beam has a little distortion.'],
  ] },
  { v: '0.17', d: '10 Dec', items: [
    ['CHANGED', 'Distortion is weaker and eases in and out.'],
    ['FIXED', 'Distortion no longer warps the player.'],
  ] },
  { v: '0.16', d: '10 Dec', items: [
    ['NEW', 'Screen distortion (lens) on black holes, domes, RMB and ultimates for every power.'],
    ['CHANGED', 'Neon Slash: 9 staggered curved blades with plasma, lingering dark cuts.'],
    ['CHANGED', 'Space Law RMB: cosmic galaxy layers and distortion.'],
    ['CHANGED', 'Claws hold and RMB: plasma tendrils, blood shards, blood dome.'],
    ['CHANGED', 'Void LMB spears: plasma trails and sparkles; hold: orbiting shards.'],
  ] },
  { v: '0.15', d: '10 Dec', items: [
    ['FIXED', 'Dummies spawn in front of you, inside the arena.'],
    ['FIXED', 'Arena floor no longer covers your effects.'],
    ['NEW', 'Sandbox arena: test every power, ultimate and infusion.'],
    ['NEW', 'Dummies, swarms, bosses, DPS meter, god mode, no cooldowns.'],
  ] },
  { v: '0.14', d: '10 Dec', items: [
    ['CHANGED', 'Space Law hold: new Spatial Tear beam.'],
    ['NEW', 'Tear drags enemies to a rune-ringed collapse point.'],
  ] },
  { v: '0.13', d: '10 Dec', items: [
    ['CHANGED', 'Infusions now unlock only through Rebirth.'],
    ['CHANGED', 'Rebirth 1 = 1 infusion, +1 slot per rebirth (max 5).'],
  ] },
  { v: '0.12', d: '10 Dec', items: [
    ['NEW', 'Update notes on this screen.'],
    ['NEW', 'Glass dome effect (Aegis, shields, Space Law ult).'],
    ['NEW', 'Rune circle with floating cards (Space Law Lock, Erase).'],
    ['NEW', 'Cosmic eye effect (Space Law ult).'],
    ['FIXED', 'Space Law ult no longer kills you.'],
  ] },
  { v: '0.11', d: '10 Dec', items: [
    ['CHANGED', 'LMB and RMB share one cooldown.'],
    ['CHANGED', 'RMB is weaker unless charged.'],
    ['CHANGED', 'Clearer power and technique texts.'],
    ['NEW', 'Play folder.'],
  ] },
  { v: '0.10', d: '10 Dec', items: [
    ['CHANGED', 'Old weapons are now 9 infusions.'],
    ['NEW', 'Infusions fire where you aim.'],
    ['NEW', 'Two infusions on one technique fuse.'],
  ] },
];
export const ui: any = {
  on: {} as any,
  show(html: string) { $('pbox').innerHTML = html; $('panel').style.display = 'flex'; },
  toast(text: string, c: number) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = text; el.style.color = '#' + c.toString(16).padStart(6, '0'); el.style.top = (80 + 34 * document.querySelectorAll('.toast').length) + 'px'; $('ui').appendChild(el); setTimeout(() => el.remove(), 1800); },
  hide() { $('panel').style.display = 'none'; },
  cards(title: string, cards: any[]) {
    this.show(`<h2>${title}</h2><div class="cards">${cards.map((c, i) => `<div class="card${c.rec ? ' rec' : ''}" data-i="${i}" style="--c:#${c.c.toString(16).padStart(6, '0')}"><b>${c.t}</b><i>${c.s}</i><span>${c.d}</span></div>`).join('')}</div>`);
    $('pbox').querySelectorAll('.card').forEach(el => el.addEventListener('pointerup', (ev) => { ev.stopPropagation(); const f = cards[+(el as HTMLElement).dataset.i!].f; ui.hide(); f(); }, { once: true }));
  },
  menu() {
    const K = (k: string, t: string) => `<div><kbd>${k}</kbd><span>${t}</span></div>`;
    this.show(`<h1>ASCENDANT</h1><p class="s">Choose one power. Every level awakens its next technique (1–9). Rebirth (level 30+) unlocks infusions that mix into your techniques.</p>
    <div class="st">REBIRTHS ${G.rb} &nbsp;·&nbsp; XP ×${(1 + .25 * G.rb).toFixed(2)}</div>
    <div class="row"><button class="btn pri" id="go">Begin</button><button class="btn" id="sbx">Sandbox arena</button></div>
    <div class="notes"><h3>Update notes</h3>${NOTES.map(n => `<div class="v">v${n.v}<i>${n.d}</i></div><ul style="margin:0;padding:0">${n.items.map(i => `<li><b>${i[0]}</b> ${i[1]}</li>`).join('')}</ul>`).join('')}</div>
    <div class="keys">${K('W A S D', 'Move')}${K('Mouse', 'Aim — every attack goes where you point')}${K('LMB', 'Tap: technique 1 · Hold: channel (uses your focus bar)')}${K('RMB', 'Technique 2 · Hold RMB to charge it stronger and bigger')}${K('1 – 9', 'Fire an unlocked technique')}${K('Mouse wheel', 'Zoom out / in to see more')}${K('Shift', 'Dash / blink (unlocked from the start)')}${K('E', 'Block / guard technique of your power (unlocked from the start)')}${K('Space', 'Ultimate once charged')}${K('F', 'Auto-aim')}${K('Cooldowns', 'LMB and RMB share one cooldown')}${K('Infusions', 'Rebirth unlocks infusion slots: attach an element (lightning, meteor, frost…) to a technique. Two on one technique fuse')}</div>`);
    $('go').onclick = () => { ui.on.snd(); ui.hide(); ui.on.newRun(); };
    $('sbx').onclick = () => { ui.on.snd(); ui.hide(); ui.on.sandbox(); };
  },
  pause() {
    this.show(`<h2>Paused</h2><div class="row"><button class="btn pri" id="rs">Resume</button></div>
    <div class="row"><button class="btn" id="hp">Haptics: ${G.hapt ? 'ON' : 'OFF'}</button><button class="btn" id="sd">Sound: ${G.snd ? 'ON' : 'OFF'}</button><button class="btn" id="rn">Restart</button></div>`);
    $('rs').onclick = () => ui.on.resume(); $('hp').onclick = () => { G.hapt = !G.hapt; ui.pause(); }; $('sd').onclick = () => { G.snd = !G.snd; ui.on.sndSet(); ui.pause(); };
    $('rn').onclick = () => { ui.hide(); ui.on.newRun(); };
  },
  dead() {
    const m = Math.floor(G.time / 60), s = Math.floor(G.time % 60);
    this.show(`<h1>FALLEN</h1><div class="st">Survived ${m}:${String(s).padStart(2, '0')} · ${G.kills} kills · Rebirths ${G.rb}</div>
    <div class="row"><button class="btn pri" id="rt2">Rise again</button></div>`);
    $('rt2').onclick = () => { ui.hide(); ui.on.newRun(); };
  },
  hud(d: any) {
    $('xpf').style.width = (d.xp * 100).toFixed(1) + '%'; $('hpf').style.width = Math.max(0, d.hp / d.mhp * 100).toFixed(1) + '%';
    $('hpt').textContent = `${Math.ceil(d.hp)}/${d.mhp}  ·  ⟲${d.rb} ×${d.mul}`;
    const m = Math.floor(d.time / 60), s = Math.floor(d.time % 60); $('tm').textContent = `${m}:${String(s).padStart(2, '0')}`; $('lvl').textContent = 'LV ' + d.lv;
    $('kl').textContent = d.kills + ' ☠';
    const rb = $('rb'); rb.className = 'btn' + (d.canRb ? ' rdy' : ''); rb.textContent = `⟲ REBIRTH (LV ${d.req}+)`;
    const u = $('ult'); if (d.ult >= 0) { u.style.display = 'flex'; u.style.setProperty('--p', String(d.charge)); u.className = d.charge >= 100 ? 'rdy' : ''; $('ultn').textContent = d.charge >= 100 ? 'ULT' : Math.floor(d.charge) + '%'; u.style.setProperty('--c', d.ultC); } else u.style.display = 'none';
    if (d.wl !== ui._wl) { ui._wl = d.wl; $('wl').innerHTML = d.wl; }
  },
};

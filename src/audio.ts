// Quiet synthesized WebAudio only. No external / loud samples.
let ac: AudioContext | null = null, master: GainNode, nbuf: AudioBuffer;
const last: Record<string, number> = {};
export const snd = { on: true,
  init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || (window as any).webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.22; master.connect(ac.destination);
      nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } },
  tone(f: number, f2: number, dur: number, vol: number, type: OscillatorType = 'sine', key = '', gap = 0.04) {
    if (!ac || !this.on) return; const n = ac.currentTime; if (key) { if (n - (last[key] || 0) < gap) return; last[key] = n; }
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + dur);
    g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + dur); o.connect(g); g.connect(master); o.start(n); o.stop(n + dur + 0.02); },
  noise(dur: number, vol: number, f0: number, f1: number, key = '', gap = 0.08) {
    if (!ac || !this.on) return; const n = ac.currentTime; if (key) { if (n - (last[key] || 0) < gap) return; last[key] = n; }
    const s = ac.createBufferSource(); s.buffer = nbuf; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(f0, n); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), n + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(n, Math.random() * 0.5, dur + 0.05); },
  hit() { this.tone(520, 260, 0.05, 0.05, 'triangle', 'hit', 0.03); },
  kill() { this.tone(300 + Math.random() * 120, 90, 0.09, 0.05, 'square', 'kill', 0.035); },
  gem() { this.tone(880 + Math.random() * 300, 1500, 0.07, 0.04, 'sine', 'gem', 0.05); },
  zap() { this.noise(0.18, 0.1, 3000, 800, 'zap', 0.1); },
  boom() { this.tone(110, 38, 0.4, 0.2, 'sine', 'boom', 0.12); this.noise(0.3, 0.08, 900, 120, 'boomn', 0.12); },
  whoosh() { this.noise(0.4, 0.07, 300, 2400, 'wh', 0.2); },
  lvl() { [0, 4, 7, 12].forEach((s, i) => setTimeout(() => this.tone(440 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), 0.18, 0.07, 'triangle'), i * 70)); },
  hurt() { this.tone(160, 70, 0.14, 0.09, 'sawtooth', 'hurt', 0.2); },
  ult() { this.tone(70, 28, 0.9, 0.25, 'sine'); this.noise(0.7, 0.12, 200, 4000); setTimeout(() => this.tone(1200, 200, 0.5, 0.08, 'triangle'), 60); },
  tick() { this.tone(1200, 1200, 0.03, 0.05, 'square', 'tick', 0.02); },
};
(window as any).__snd = snd;

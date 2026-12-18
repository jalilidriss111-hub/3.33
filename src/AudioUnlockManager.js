import { AUDIO, PATH } from './config.js';
// WebAudio manager: unlocks on first gesture, 4 mixer channels + master, positional sfx, procedural fallbacks.
export class AudioUnlockManager {
  constructor(settings) {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC(); this.buf = new Map(); this.unlocked = false; this.cbs = []; this.s = settings;
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.ch = {}; for (const n of ['menu', 'ambient', 'voice', 'sfx']) { const g = this.ctx.createGain(); g.connect(this.master); this.ch[n] = g; }
    this.applySettings(); this.loops = {};
    const go = () => { this.ctx.resume().then(() => { if (this.unlocked) return; this.unlocked = true; ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((e) => removeEventListener(e, go, true)); this.cbs.forEach((f) => f()); }).catch(() => {}); };
    ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((e) => addEventListener(e, go, true));
  }
  onUnlock(f) { this.unlocked ? f() : this.cbs.push(f); }
  applySettings() { const s = this.s.v; this.master.gain.value = s.master; this.ch.menu.gain.value = s.menu; this.ch.ambient.gain.value = s.ambient; this.ch.voice.gain.value = s.voice; this.ch.sfx.gain.value = s.sfx; }
  async load(name) {
    const d = AUDIO[name]; if (!d || this.buf.has(name)) return;
    try { const r = await fetch(PATH + d.url); if (!r.ok) throw 0; const ab = await r.arrayBuffer();
      this.buf.set(name, await new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)));
    } catch (e) { if (d.fb) this.buf.set(name, this.proc(d.fb)); else console.warn('audio missing', name); }
  }
  loadAll() { return Promise.all(Object.keys(AUDIO).map((n) => this.load(n))); }
  proc(kind) {
    const sr = this.ctx.sampleRate, len = Math.floor(sr * ({ drone: 8, thud: 0.9, beep: 0.5, click: 0.12 }[kind] || 0.5)), b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) { const x = i / sr, e = Math.exp(-x * 6);
      d[i] = kind === 'drone' ? (Math.sin(2 * Math.PI * 55 * x) + 0.6 * Math.sin(2 * Math.PI * 82.4 * x)) * 0.25 * (0.6 + 0.4 * Math.sin(2 * Math.PI * x / 4))
        : kind === 'thud' ? (Math.sin(2 * Math.PI * 55 * x) + (Math.random() - 0.5) * 0.5) * e
        : kind === 'beep' ? Math.sin(2 * Math.PI * 880 * x) * (x % 0.25 < 0.12 ? 0.4 : 0) : (Math.random() - 0.5) * Math.exp(-x * 60); }
    return b;
  }
  // opts: channel, loop, vol, rate, pos(Vector3)
  play(name, o = {}) {
    const b = this.buf.get(name); if (!b || this.ctx.state === 'closed') return null;
    const src = this.ctx.createBufferSource(); src.buffer = b; src.loop = !!o.loop; src.playbackRate.value = o.rate || 1;
    const g = this.ctx.createGain(); g.gain.value = o.vol ?? 1; let node = g; src.connect(g);
    if (o.pos) { const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 1;
      if (p.positionX) { p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; } else p.setPosition(o.pos.x, o.pos.y, o.pos.z); g.connect(p); node = p; }
    node.connect(this.ch[o.channel || 'sfx']); src.start();
    const h = { src, gain: g, duration: b.duration / (o.rate || 1), stop: (fade = 0.3) => { try { const t = this.ctx.currentTime; g.gain.setTargetAtTime(0, t, fade / 3); src.stop(t + fade + 0.05); } catch (e) { /* ended */ } } };
    return h;
  }
  dur(name) { const b = this.buf.get(name); return b ? b.duration : 2; }
  playMenuMusic() { this.stopMenuMusic(0); this.menuH = this.play('menu_music', { channel: 'menu', loop: true }); }
  stopMenuMusic(f = 1) { if (this.menuH) this.menuH.stop(f); this.menuH = null; }
  startAmbient() { if (!this.ambH) this.ambH = this.play('ambient', { channel: 'ambient', loop: true }); }
  stopAmbient() { if (this.ambH) this.ambH.stop(0.8); this.ambH = null; }
  vo(n) { this.voH && this.voH.stop(0.1); this.voH = this.play('vo' + n, { channel: 'voice' }); return this.dur('vo' + n); }
  footsteps(on) { // looped footstep sample gated by movement
    if (on && !this.fsH) this.fsH = this.play('footstep', { channel: 'sfx', loop: true, vol: 0.8, rate: 1.05 });
    else if (!on && this.fsH) { this.fsH.stop(0.12); this.fsH = null; }
  }
  stopAll() { this.stopMenuMusic(0.2); this.stopAmbient(); this.footsteps(false); if (this.voH) this.voH.stop(0.1); }
  updateListener(cam) {
    const l = this.ctx.listener, p = cam.getWorldPosition(this._p || (this._p = cam.position.clone())), q = cam.getWorldDirection(this._d || (this._d = cam.position.clone()));
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = q.x; l.forwardY.value = q.y; l.forwardZ.value = q.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(p.x, p.y, p.z); l.setOrientation(q.x, q.y, q.z, 0, 1, 0); }
  }
  suspend() { this.ctx.suspend(); } resume() { if (this.unlocked) this.ctx.resume(); }
}

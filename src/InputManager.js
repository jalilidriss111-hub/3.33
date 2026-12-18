// Unified input: keyboard/mouse (pointer lock) + touch (joystick, swipe look, HUD buttons). Auto-adaptive.
const MAP = { KeyE: 'interact', Space: 'jump', KeyF: 'torch', Tab: 'bag', KeyI: 'bag', Escape: 'pause', KeyP: 'pause' };
const $ = (s) => document.querySelector(s);
export class InputManager {
  constructor() {
    this.keys = new Set(); this.edges = new Set(); this.on_ = {}; this.look = { x: 0, y: 0 }; this.stick = { id: null, x: 0, y: 0 };
    this.lookId = null; this.last = null; this.drag = false; this.enabled = false; this.lastTouch = 0; this.game = $('#game');
    this.ring = $('#stick'); this.knob = $('#stick .knob');
    this.setDevice((matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) ? 'touch' : 'pc'); this.bind();
  }
  setDevice(d) { if (this.device === d) return; this.device = d; document.body.dataset.device = d; this.reset(); }
  on(act, f) { this.on_[act] = f; }
  fire(a) { if (this.on_[a]) this.on_[a](); }
  press(a) { if (a === 'pause' || a === 'bag') this.fire(a); else if (this.enabled) this.edges.add(a); }
  was(a) { return this.edges.delete(a); }
  consumeLook() { const l = { ...this.look }; this.look.x = this.look.y = 0; return l; }
  getMove() {
    const k = this.keys; let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.stick.x;
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - this.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y };
  }
  reset() { this.keys.clear(); this.edges.clear(); this.look.x = this.look.y = 0; this.stick.id = null; this.stick.x = this.stick.y = 0; this.lookId = null; this.drag = false;
    if (this.knob) this.knob.style.transform = ''; if (this.ring) this.ring.classList.remove('on'); document.querySelectorAll('.hb.on').forEach((b) => b.classList.remove('on')); }
  setEnabled(v) { this.enabled = v; this.reset(); }
  get locked() { return document.pointerLockElement === this.game; }
  lock() { if (this.device !== 'pc') return; try { const p = this.game.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
  unlock() { if (this.locked) document.exitPointerLock(); }
  bind() {
    addEventListener('keydown', (e) => { const a = MAP[e.code]; if (a && (this.enabled || a === 'pause' || a === 'bag')) { if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (!e.repeat) this.press(a); }
      if (this.enabled) { this.keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.reset(); this.fire('pause'); } });
    addEventListener('mousemove', (e) => { if (Date.now() - this.lastTouch > 800 && (Math.abs(e.movementX) + Math.abs(e.movementY) > 0)) this.setDevice('pc');
      if (this.enabled && (this.locked || this.drag)) { this.look.x += e.movementX; this.look.y += e.movementY; } });
    this.game.addEventListener('mousedown', () => { if (!this.enabled) return; this.drag = true; if (!this.locked) this.lock(); });
    addEventListener('mouseup', () => { this.drag = false; });
    // touch look (swipe) on game surface
    const g = this.game;
    g.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; this.lastTouch = Date.now(); this.setDevice('touch'); if (!this.enabled || this.lookId !== null) return; this.lookId = e.pointerId; this.last = [e.clientX, e.clientY]; g.setPointerCapture(e.pointerId); });
    g.addEventListener('pointermove', (e) => { if (e.pointerId !== this.lookId) return; this.look.x += (e.clientX - this.last[0]) * 1.6; this.look.y += (e.clientY - this.last[1]) * 1.6; this.last = [e.clientX, e.clientY]; });
    const end = (e) => { if (e.pointerId === this.lookId) this.lookId = null; };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    // joystick
    const r = this.ring, R = 55;
    r.addEventListener('pointerdown', (e) => { if (!this.enabled) return; e.preventDefault(); this.stick.id = e.pointerId; r.setPointerCapture(e.pointerId); r.classList.add('on'); this.moveStick(e); });
    r.addEventListener('pointermove', (e) => { if (e.pointerId === this.stick.id) this.moveStick(e); });
    const se = (e) => { if (e.pointerId !== this.stick.id) return; this.stick.id = null; this.stick.x = this.stick.y = 0; this.knob.style.transform = ''; r.classList.remove('on'); };
    r.addEventListener('pointerup', se); r.addEventListener('pointercancel', se); this.R = R;
    // HUD buttons
    document.querySelectorAll('.hb[data-act]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); this.lastTouch = Date.now(); this.press(b.dataset.act); });
      const up = () => b.classList.remove('on'); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  moveStick(e) { const b = this.ring.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), m = this.R;
    if (l > m) { dx *= m / l; dy *= m / l; } this.knob.style.transform = `translate(${dx}px,${dy}px)`; const k = (v) => (Math.abs(v / m) < 0.12 ? 0 : v / m); this.stick.x = k(dx); this.stick.y = k(dy); }
}

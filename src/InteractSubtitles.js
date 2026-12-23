import * as THREE from 'three';
import { t, onLang, getLang } from './i18n.js';
// Interactables: nearest in-range, in-view target. Subtitles: timed, language-aware.
export class Interactables {
  constructor(camera) { this.list = []; this.cam = camera; this.target = null; this._p = new THREE.Vector3(); this._d = new THREE.Vector3(); }
  add(it) { this.list.push(it); return it; }
  remove(it) { const i = this.list.indexOf(it); if (i >= 0) this.list.splice(i, 1); }
  clear() { this.list.length = 0; this.target = null; }
  update() {
    this.cam.getWorldPosition(this._p); this.cam.getWorldDirection(this._d); let best = null, bd = 1e9;
    for (const it of this.list) { if (it.enabled && !it.enabled()) continue; const p = it.pos(), dx = p.x - this._p.x, dz = p.z - this._p.z, dist = Math.hypot(dx, dz);
      if (dist > it.range || Math.abs(p.y - this._p.y) > 2.6) continue; const dot = (dx * this._d.x + dz * this._d.z) / (dist || 1);
      if (dist > 0.9 && dot < 0.35) continue; if (dist < bd) { bd = dist; best = it; } }
    this.target = best; return best;
  }
  use() { if (this.target) this.target.onUse(this.target); }
}
export class SubtitleManager {
  constructor() { this.el = document.getElementById('subtitle'); this.key = null; this.t = 0; onLang(() => this.key && this.render()); }
  render() { const k = this.key; this.el.textContent = typeof k === 'object' ? (k[getLang()] || k.en) : t(k); this.el.classList.add('on'); }
  show(key, sec) { try { if (JSON.parse(localStorage.getItem('n0333_settings') || '{}').subs === false) return; } catch (e) { /* ignore */ } this.key = key; this.t = sec; this.render(); }
  clear() { this.key = null; this.el.classList.remove('on'); }
  update(dt) { if (this.key && (this.t -= dt) <= 0) this.clear(); }
}

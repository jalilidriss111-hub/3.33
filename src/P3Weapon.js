import * as THREE from 'three';
import { loadGLB } from './P3Loader.js';
import { T, tx } from './P3Text.js';
const V = THREE.Vector3;
// 9mm pistol view-model + ammo/reload/recoil/muzzle-flash. Shots are resolved by the controller via onShoot(ray).
export class Weapon {
  constructor(g) {
    this.g = g; this.mag = 12; this.cap = 12; this.reserve = 12; this.reloading = false; this.cool = 0; this.kick = 0; this.flash = 0; this.visible = false;
    this.root = new THREE.Group(); this.root.position.set(0.17, -0.17, -0.34); this.root.visible = false; g.camera.add(this.root);
    this.flashL = new THREE.PointLight(0xffc880, 0, 9, 2); this.flashL.position.set(0.17, -0.1, -0.7); g.camera.add(this.flashL);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.set(0, 0.035, -0.17); m.visible = false; this.root.add(m); this.fl = m; this.model = null;
    this.hud = null;
  }
  async load() { if (this.model) return; const gl = await loadGLB('models/pistol.glb'), h = new THREE.Group();
    if (gl) { const o = gl.scene.clone(true); h.add(o); h.rotation.y = -Math.PI / 2; o.scale.setScalar(0.1); o.updateMatrixWorld(true); o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.renderOrder = 10; } }); }
    else { h.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: 0x111111 }))); }
    this.root.add(h); this.model = h; }
  show(v) { this.visible = v; this.root.visible = v; }
  addAmmo(n) { this.reserve += n; this.sync(); }
  sync() { if (this.hud) this.hud.textContent = `${this.mag}/${this.cap}  +${this.reserve}`; }
  reload() { if (this.reloading || this.mag >= this.cap) return; if (this.reserve <= 0) { this.g.ui.ts.textContent = tx(T.noammo); this.g.ui.ts.classList.add('on'); this.g.ui.tt = 1.6; return; }
    this.reloading = true; this.g.audio.play('gun_reload', { channel: 'sfx', vol: 0.9 }); this.rt = 1.5; }
  // returns true if a bullet left the barrel
  fire() { if (!this.visible || this.reloading || this.cool > 0) return false;
    if (this.mag <= 0) { this.g.audio.play('gun_empty', { channel: 'sfx', vol: 0.8 }); this.cool = 0.35; this.kick = 0.4; if (this.reserve > 0) this.reload(); return false; }
    this.mag--; this.cool = 0.22; this.kick = 1; this.flash = 0.06; this.g.audio.play('gun_shot', { channel: 'sfx', vol: 1 }); this.g.player.pitch = Math.min(1.4, this.g.player.pitch + 0.022); this.g.player.shake(0.18); this.sync(); return true; }
  update(dt) { this.cool = Math.max(0, this.cool - dt); this.kick = Math.max(0, this.kick - dt * 7);
    if (this.reloading) { this.rt -= dt; if (this.rt <= 0) { const n = Math.min(this.cap - this.mag, this.reserve); this.mag += n; this.reserve -= n; this.reloading = false; this.sync(); } }
    const rl = this.reloading ? Math.sin(Math.min(1, 1 - this.rt / 1.5) * Math.PI) : 0; this.root.position.set(0.17, -0.17 - rl * 0.16, -0.34 + this.kick * 0.07); this.root.rotation.set(this.kick * 0.18 + rl * 0.5, 0, rl * 0.2);
    this.flash = Math.max(0, this.flash - dt); this.fl.visible = this.flash > 0; this.flashL.intensity = this.flash > 0 ? 6 : 0; if (this.fl.visible) this.fl.rotation.z = Math.random() * 6.28; }
}

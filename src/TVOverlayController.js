import * as THREE from 'three';
import { A, S, VIDEO } from './config.js';
// News video (and procedural static glitch) fitted exactly over the CRT screen plane in house_interior.glb.
export class TVOverlayController {
  constructor(world) {
    this.w = world; this.isOn = false; this.mode = 'off'; this.t = 0;
    this.vid = Object.assign(document.createElement('video'), { src: VIDEO.news, loop: true, muted: true, playsInline: true, preload: 'auto' }); this.vid.setAttribute('webkit-playsinline', '');
    Object.assign(this.vid.style, { position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none' }); document.body.appendChild(this.vid);
    this.vtex = new THREE.VideoTexture(this.vid); this.vtex.colorSpace = THREE.SRGBColorSpace; this.vtex.repeat.x = (A.tvScreen.w / A.tvScreen.h) / (16 / 9); this.vtex.offset.x = (1 - this.vtex.repeat.x) / 2; // crop 16:9 to the 4:3 CRT
    this.cv = document.createElement('canvas'); this.cv.width = 96; this.cv.height = 56; this.cx = this.cv.getContext('2d'); this.img = this.cx.createImageData(96, 56);
    this.ctex = new THREE.CanvasTexture(this.cv); this.ctex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.ctex, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(A.tvScreen.w * S.house, A.tvScreen.h * S.house), this.mat);
    this.mesh.position.copy(world.H(A.tvScreen.x, A.tvScreen.y, A.tvScreen.z)); this.mesh.rotation.y = Math.PI; this.mesh.visible = false; world.scene.add(this.mesh);
    this.light = new THREE.PointLight(0x9fc4ff, 0, 7, 1.8); this.light.position.copy(this.mesh.position).add(new THREE.Vector3(0, 0.1, -0.7)); world.scene.add(this.light);
  }
  on(withStatic = 1.2) { this.isOn = true; this.mesh.visible = true; this.setMode('static'); this.t = withStatic; this.vid.currentTime = 0; this.vid.play().catch(() => {}); this.voiceT = 0; }
  startVoice() { const a = this.w.g.audio; if (this.voice) this.voice.stop(0.05); this.voice = a.play('news_voice', { channel: 'voice', vol: 1.8 }) || a.play('news_voice', { channel: 'sfx', vol: 1.8 }); }
  setMode(m) { this.mode = m; this.mat.map = m === 'video' ? this.vtex : this.ctex; this.mat.needsUpdate = true; }
  glitch(sec = 0.5) { if (!this.isOn) return; this.setMode('static'); this.t = sec; }
  off() { if (this.voice) { this.voice.stop(0.2); this.voice = null; } this.isOn = false; this.mesh.visible = false; this.light.intensity = 0; this.vid.pause(); }
  pause() { this.vid.pause(); } resume() { if (this.isOn) this.vid.play().catch(() => {}); }
  update(dt) {
    if (!this.isOn) return;
    if (this.mode === 'static') { const d = this.img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } this.cx.putImageData(this.img, 0, 0); this.ctex.needsUpdate = true;
      if ((this.t -= dt) <= 0) { this.setMode('video'); this.startVoice(); } }
    this.light.intensity = (this.mode === 'static' ? 1.4 : 0.9) * (0.85 + Math.random() * 0.3);
  }
}

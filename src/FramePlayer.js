import * as THREE from 'three';
import { PATH } from './config.js';
// Plays a clip stored as one JPEG sprite-sheet onto a canvas/CanvasTexture (no <video>: avoids iOS/Android video quirks).
export class FramePlayer {
  constructor(c) {
    this.c = c; this.cv = document.createElement('canvas'); this.cv.width = c.w; this.cv.height = c.h; this.cx = this.cv.getContext('2d'); this.cx.fillStyle = '#8a98a8'; this.cx.fillRect(0, 0, c.w, c.h);
    this.img = new Image(); this.img.src = PATH + c.url; this.t = 0; this.playing = false; this.ended = false; this.f = -1;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
  }
  get ready() { return this.img.complete && this.img.naturalWidth > 0; }
  loaded(ms = 8000) { return new Promise((r) => { const t0 = Date.now(), k = setInterval(() => { if (this.ready || Date.now() - t0 > ms) { clearInterval(k); r(this.ready); } }, 60); }); }
  play() { this.t = 0; this.f = -1; this.ended = false; this.playing = true; }
  stop() { this.playing = false; }
  update(dt) {
    if (!this.playing || !this.ready) return; const c = this.c; this.t += dt; let f = Math.floor(this.t * c.fps);
    if (f >= c.count) { if (c.loop) { this.t %= c.count / c.fps; f = Math.floor(this.t * c.fps); } else { f = c.count - 1; this.ended = true; this.playing = false; } }
    if (f === this.f) return; this.f = f; this.cx.drawImage(this.img, (f % c.cols) * c.w, Math.floor(f / c.cols) * c.h, c.w, c.h, 0, 0, c.w, c.h); this.tex.needsUpdate = true;
  }
}

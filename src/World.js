import * as THREE from 'three';
import { S, C, A, CIN, FRAMES } from './config.js';
import { FramePlayer } from './FramePlayer.js';
const V3 = THREE.Vector3;
const DBL = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
// Scenes: house / neighborhood / car, auto-generated ray colliders, lighting moods, props.
export class World {
  constructor(game) {
    this.g = game; this.scene = game.scene; this.assets = game.assets; this.ray = new THREE.Raycaster(); this.cols = []; this.bounds = null; this.lights = []; this.t = 0;
    this.amb = new THREE.HemisphereLight(0x8899bb, 0x201810, 0.5); this.scene.add(this.amb); this.moon = new THREE.DirectionalLight(0x6677aa, 0); this.scene.add(this.moon);
    this.house = null; this.city = null; this.car = null; this.props = [];
  }
  H(x, y, z) { return new THREE.Vector3(x * S.house, y * S.house, z * S.house); }
  collect(group, minSize) {
    group.updateMatrixWorld(true); const b = new THREE.Box3(), s = new THREE.Vector3(), out = [];
    group.traverse((o) => { if (!o.isMesh) return; b.setFromObject(o); b.getSize(s); if (Math.max(s.x, s.y, s.z) >= minSize) { o.geometry.computeBoundingSphere(); const p = new THREE.Mesh(o.geometry, DBL); p.matrixAutoUpdate = false; p.matrixWorld.copy(o.matrixWorld); out.push(p); } }); return out; // double-sided proxies: no walking through thin walls
  }
  async ensureHouse() {
    if (this.house) return; const g = await this.assets.model('house'); this.house = new THREE.Group();
    if (g) { this.house.add(g.scene); this.house.scale.setScalar(S.house); }
    else { const f = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x333333 })); f.position.set(-3, -0.05, 8); this.house.add(f); this.house.scale.setScalar(1); }
    this.house.traverse((o) => { const m = o.material; if (m && !m.map && !m.transparent && m.color && m.color.r + m.color.g + m.color.b < 0.12) m.color.setRGB(0.1, 0.095, 0.09); });
    this.scene.add(this.house); this.house.updateMatrixWorld(true); if (g) { const hb = new THREE.Box3().setFromObject(this.house); if (Number.isFinite(hb.min.y)) { this.house.position.y -= hb.min.y; this.house.updateMatrixWorld(true); } } this.houseCols = this.collect(this.house, 0.3);
    for (const [x, z, c, i] of [[-170, 530, 0xffd9a0, 1.0], [-250, 380, 0xffe0b0, 1.0], [-170, 190, 0xffe8c8, 1.1], [40, 190, 0xfff0d8, 1.0], [40, 400, 0xddeeff, 0.7]]) {
      const l = new THREE.PointLight(c, i, 9, 1.6); l.position.copy(this.H(x, 115, z)); l.userData.base = i; this.house.parent.add(l); this.lights.push(l); l.userData.house = true; }
  }
  async ensureCity() {
    if (this.city) return; const g = await this.assets.model('city'); this.city = new THREE.Group();
    if (g) { this.city.add(g.scene); this.city.scale.setScalar(S.city); } else { const f = new THREE.Mesh(new THREE.BoxGeometry(300, 0.2, 300), new THREE.MeshStandardMaterial({ color: 0x222222 })); this.city.add(f); }
    this.scene.add(this.city); this.city.updateMatrixWorld(true); this.cityCols = this.collect(this.city, 0.5);
    const bb = new THREE.Box3().setFromObject(this.city); this.cityBounds = { min: bb.min.clone().addScalar(2), max: bb.max.clone().addScalar(-2) };
    for (const [x, z] of [[-9, -2], [8, -2], [0, 14], [0, -20]]) { const l = new THREE.PointLight(0xffc880, 1.4, 30, 1.5); l.position.set(x, 6, z); this.city.parent.add(l); l.userData.city = true; this.lights.push(l); }
  }
  async ensureProps() { // fridge (kitchen) + small round table (living room), with colliders
    if (this.propsG) return; const G = new THREE.Group(); this.propsG = G; this.scene.add(G); G.visible = this.which === 'house';
    const mkBox = (p, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), DBL); m.position.copy(p); m.updateMatrixWorld(true); (this.houseCols || []).push(m); };
    const fp = this.H(A.fridge.x, 0, A.fridge.z), fr = new THREE.Group(), fm = await this.assets.clone('fridge'), k = 1.75 / 21.5;
    if (fm) { fm.updateMatrixWorld(true); const bb = new THREE.Box3(), cc = new THREE.Vector3(), door = [], body = new THREE.Box3();
      fm.traverse((o) => { if (!o.isMesh) return; bb.setFromObject(o); bb.getCenter(cc); if (cc.x > 5.2) door.push(o); else body.expandByObject(o); });
      const pv = new THREE.Group(); pv.position.set(body.max.x, 0, body.max.z - 0.1); fm.add(pv); pv.updateMatrixWorld(true); door.forEach((o) => pv.attach(o)); pv.rotation.y = -Math.PI * 0.75; this.fridgeDoor = pv; // closed
      fm.scale.setScalar(k); fm.position.y = 0.09 * k; fr.add(fm); } else fr.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.75, 0.8).translate(0, 0.87, 0), new THREE.MeshStandardMaterial({ color: 0xcccccc })));
    fr.position.copy(fp); G.add(fr); mkBox(fp, 0.9, 1.8, 0.9); this.fridge = { front: fp.clone().add(new V3(0.2, 1, 0.9)), shelf: fp.clone().add(new V3(0.6, 0.78, 0.7)) };
    const tp = this.H(A.table.x, 0, A.table.z), tg = new THREE.Group(), tm = await this.assets.clone('table'), tk = 0.8 / 2.01;
    if (tm) { tm.scale.setScalar(tk); tm.position.y = -0.02 * tk; tg.add(tm); } else tg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 16).translate(0, 0.2, 0), new THREE.MeshStandardMaterial({ color: 0x777777 })));
    tg.position.copy(tp); G.add(tg); mkBox(tp, 0.8, 0.4, 0.8); this.tableTop = tp.clone().setY(0.39);
  }
  freeIndoor() { // release GPU memory of the indoor/city scenes before the road chapter (mobile tabs get killed otherwise)
    for (const root of [this.house, this.city, this.cinema, this.propsG]) { if (!root) continue; root.visible = false; root.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); }); }); }
    if (this.g.tv && this.g.tv.mesh) { this.g.tv.off(); }
  }
  fridgeOpen(sec = 0.9) { const d = this.fridgeDoor; if (!d) return Promise.resolve(); return this.g.fsm.anim(sec, (p) => { d.rotation.y = -Math.PI * 0.75 * (1 - p); }); }
  async ensureCinema() {
    if (this.cinema) return; const g = await this.assets.model('cinema'); this.cinemaOK = !!g; this.cinema = new THREE.Group(); if (g) this.cinema.add(g.scene);
        const h = CIN.screen.h, scr = new THREE.Mesh(new THREE.PlaneGeometry(h * 16 / 9, h), new THREE.MeshBasicMaterial({ color: 0x5a6676, toneMapped: false, side: THREE.DoubleSide }));
    this.cinScr = scr; this.cinFP = new FramePlayer(FRAMES.cinema); scr.scale.x = 1.23; scr.renderOrder = 5; scr.position.set(CIN.screen.cx, CIN.screen.cy, CIN.screen.z - 0.08); scr.rotation.y = Math.PI; this.cinema.add(scr);
    const l = new THREE.PointLight(0xaec8ff, 5, 14, 1.5); l.position.set(CIN.screen.cx, CIN.screen.cy, CIN.screen.z - 1.2); this.cinema.add(l, new THREE.HemisphereLight(0x556070, 0x111114, 0.9)); this.cinemaLight = l;
    this.scene.add(this.cinema); this.cinema.visible = false;
  }
  async ensureCar() {
    if (this.car) return; this.car = new THREE.Group(); const m = await this.assets.clone('car');
    if (m) { m.scale.setScalar(S.car); m.traverse((o) => { if (o.isMesh && o.material && !o.material.transparent) o.material.side = THREE.DoubleSide; }); this.car.add(m); }
    else this.car.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 4.6), new THREE.MeshStandardMaterial({ color: 0x552222 })));
    for (const x of [-0.7, 0.7]) { const s = new THREE.SpotLight(0xfff2cc, 6, 45, 0.5, 0.5, 1); s.position.set(x, 0.8, 2.2); s.target.position.set(x, 0.5, 14); s.visible = false; this.car.add(s, s.target); (this.car.userData.hl ||= []).push(s); }
    this.scene.add(this.car); this.car.visible = false;
  }
  show(which) {
    if (this.propsG) this.propsG.visible = which === 'house'; if (this.cinema) this.cinema.visible = which === 'cinema'; if (this.house) this.house.visible = which === 'house'; if (this.city) this.city.visible = which === 'city'; if (this.car && which !== 'city') this.car.visible = false;
    this.lights.forEach((l) => { l.visible = (l.userData.house && which === 'house') || (l.userData.city && which === 'city'); });
    this.cols = (which === "house" ? this.houseCols : which === "city" ? this.cityCols : which === "road" ? this.roadCols : []) || []; this.bounds = which === 'city' ? this.cityBounds : which === 'road' ? this.roadBounds : null; if (this.roadGroup) this.roadGroup.visible = which === 'road'; this.which = which;
  }
  mood(m) { const sc = this.scene; if (m === 'road') { sc.background = new THREE.Color(0x0b0f14); sc.fog = new THREE.FogExp2(0x0b0f14, 0.05); this.amb.intensity = 0.45; this.moon.intensity = 0.5; this.moon.position.set(-20, 40, 10); return; } const night = m === 'night' || m === 'cinema', out = m === 'outside';
    sc.background = new THREE.Color(out ? 0x06080d : night ? 0x030304 : 0x141a22); sc.fog = new THREE.FogExp2(out ? 0x0a0d14 : night ? 0x040405 : 0x10151c, out ? 0.03 : 0.05);
    this.amb.intensity = m === 'cinema' ? 0.15 : out ? 0.55 : night ? 0.6 : 0.9; this.moon.intensity = out ? 0.7 : 0; this.moon.position.set(-20, 40, 10); }
  hit(o, d, far) { this.ray.set(o, d); this.ray.far = far; const r = this.ray.intersectObjects(this.cols, false); return r[0] || null; }
  groundY(x, y, z) { this._o = this._o || new THREE.Vector3(); this._d = this._d || new THREE.Vector3(0, -1, 0); this._o.set(x, y, z); const h = this.hit(this._o, this._d, 4); return h ? h.point.y : null; }
  settle(p, fromY = 3) { const h = this.hit(new THREE.Vector3(p.x, fromY, p.z), new THREE.Vector3(0, -1, 0), 10); return h ? h.point.y : p.y; }
  update(dt) { this.t += dt; if (this.cinFP && this.cinFP.playing) { this.cinFP.update(dt); const m = this.cinScr.material; if (m.map !== this.cinFP.tex && this.cinFP.f >= 0) { m.map = this.cinFP.tex; m.color.set(0xffffff); m.needsUpdate = true; } if (m.map) { this.cinScr.visible = true; } } else if (this.cinScr && this.cinema.visible) { const k = 0.22 + Math.random() * 0.1 + (Math.random() < 0.04 ? 0.25 : 0); this.cinScr.material.color.setRGB(k * 0.85, k * 0.95, k * 1.12); } if (this.cinemaLight) this.cinemaLight.intensity = 4 + Math.random() * 2; const f = this.lights[1]; if (f && f.userData.house) f.intensity = f.userData.base * (Math.random() < 0.04 ? 0.2 : 1); }
}

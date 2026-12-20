import * as THREE from 'three';
import { loadGLB, disposeTree, dropGLB, IS_TOUCH } from './P3Loader.js';
import { buildCompound } from './P3Compound.js';
const V = THREE.Vector3, UP = new V(0, -1, 0), DBL = THREE.DoubleSide;
export const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Sector definitions: one GLB each, fitted/oriented at runtime (longest axis -> X, start at -X, gate at +X).
export const SECTORS = [
  { id: 'compound', compound: true, need: ['keycard', 'fuse', 'fuse', 'power_key'], fog: 0.016, wall: true, locker: true },
];
const concrete = new THREE.MeshStandardMaterial({ color: 0x2a2b2d, roughness: 1, side: DBL }), metal = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.8, metalness: 0.2, side: DBL });
const PM = new THREE.MeshBasicMaterial({ side: DBL });
const box = (w, h, d, x, y, z, mat = concrete) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.updateMatrixWorld(true); return m; };
export class Sectors {
  constructor(g) { this.g = g; this.pend = {}; this.cur = null; this.t = 0; this.near = []; }
  // ---- load + fit (async, safe to call ahead of time)
  build(idx, rng) { if (!this.pend[idx]) this.pend[idx] = this._build(idx, rng); return this.pend[idx]; }
  async _build(idx, rng) {
    const def = SECTORS[idx], root = new THREE.Group(); root.visible = false; const s = { def, idx, root, always: [], cull: [], prox: [], spots: [], roomSpots: [], hides: [], waypoints: [], dyn: [] };
    if (def.compound) { this.g.scene.add(root); await buildCompound(this, s, rng); return s; }
    const lite = def.heavy && IS_TOUCH; let gl = lite ? null : await loadGLB(def.file); s.ok = !!gl;
    const holder = new THREE.Group(); root.add(holder); this.g.scene.add(root);
    if (gl) { const m = gl.scene; holder.add(m); m.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(holder), sz = b.getSize(new V()); if (sz.z > sz.x) holder.rotation.y = Math.PI / 2; holder.updateMatrixWorld(true);
      b.setFromObject(holder); sz = b.getSize(new V()); holder.scale.setScalar(def.target / Math.max(sz.x, sz.z)); holder.updateMatrixWorld(true); b.setFromObject(holder); const c = b.getCenter(new V()); holder.position.set(-c.x, 0, -c.z); holder.updateMatrixWorld(true);
      s.bbox = new THREE.Box3().setFromObject(holder); this.proxies(s, holder); // ground level: median of down-rays in the middle of the area
      const ys = [], bb = s.bbox, r0 = rngOf(7); for (let i = 0; i < 60; i++) { const h = this.rayDown(s.prox, bb.min.x + (bb.max.x - bb.min.x) * (0.2 + r0() * 0.6), bb.max.y + 1, bb.min.z + (bb.max.z - bb.min.z) * (0.25 + r0() * 0.5)); if (h !== null) ys.push(h); }
      ys.sort((a, c2) => a - c2); const gy = ys.length ? ys[Math.floor(ys.length * 0.5)] : bb.min.y; holder.position.y -= gy; holder.updateMatrixWorld(true); s.prox.forEach((p) => { p.matrixWorld.copy(p.userData.src.matrixWorld); p.userData.c.y -= gy; }); s.cull.forEach((c) => { c.c.y -= gy; }); s.bbox.translate(new V(0, -gy, 0)); }
    else { const w = def.target, d = Math.min(60, def.target * 0.6); s.bbox = new THREE.Box3(new V(-w / 2, -0.5, -d / 2), new V(w / 2, 10, d / 2)); this.yard(s, holder, rng, w, d); }
    const b = s.bbox; s.start = new V(b.min.x + 7, 0, 0); s.gateX = b.max.x - 8;
    s.ground = new THREE.Mesh(new THREE.PlaneGeometry(b.max.x - b.min.x + 40, b.max.z - b.min.z + 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 1 })); s.ground.position.set(0, -0.12, 0); s.ground.updateMatrixWorld(true); root.add(s.ground); s.always.push(s.ground);
    s.gateZ = 0; s.start.copy(this.free(s, s.start.x, 0, 14, rng)); await this.flood(s); this.fence(s, rng); this.populate(s, rng); return s;
  }
  proxies(s, holder) { // double-sided collision proxies (skip enormous scan meshes: raycasting 1M tris per frame is not viable)
    const bx = new THREE.Box3(), sp = new THREE.Sphere(); holder.traverse((o) => { if (!o.isMesh) return; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; bx.setFromObject(o); bx.getBoundingSphere(sp);
      s.cull.push({ o, c: sp.center.clone(), r: sp.radius }); if (n > 60000 || bx.getSize(new V()).length() < 0.35) return;
      const p = new THREE.Mesh(o.geometry, PM); p.matrixAutoUpdate = false; p.matrixWorld.copy(o.matrixWorld); p.userData = { src: o, c: sp.center.clone(), r: sp.radius }; s.prox.push(p); }); }
  rayDown(list, x, y, z) { this._r = this._r || new THREE.Raycaster(); this._r.set(new V(x, y, z), UP); this._r.far = 400; const hs = this._r.intersectObjects(list, false); for (let i = hs.length - 1; i >= 0; i--) { const h = hs[i], n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; if (!n || Math.abs(n.y) > 0.6) return h.point.y; } return hs.length ? hs[hs.length - 1].point.y : null; } // lowest floor-like surface in the column
  // ---- reachability: BFS over a coarse grid (async, time-sliced) so items / hides / gate never land in sealed areas
  async flood(s) { const st = 3, b = s.bbox, ox = s.start.x, oz = s.start.z, key = (i, j) => i + ',' + j, seen = new Set([key(0, 0)]), q = [[0, 0]], list = s.prox.concat(s.always), r = (this._r3 = this._r3 || new THREE.Raycaster()), cx = (i) => ox + i * st, cz = (j) => oz + j * st; let n = 0;
    const ok = (i, j) => { const x = cx(i), z = cz(j); return x > b.min.x + 2 && x < s.gateX + 1 && z > b.min.z + 2 && z < b.max.z - 2; };
    const clear = (x0, z0, x1, z1) => { const d = new V(x1 - x0, 0, z1 - z0), L = d.length(); d.normalize(); for (const y of [0.5, 1.3]) { r.set(new V(x0, y, z0), d); r.far = L; if (r.intersectObjects(list, false).length) return false; } return true; };
    while (q.length && seen.size < 2600) { const [i, j] = q.shift(); if (++n % 30 === 0) await new Promise((res) => setTimeout(res, 0));
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj, k = key(a, c); if (seen.has(k) || !ok(a, c)) continue; if (!this.isFree(s, cx(a), cz(c), 0.4) || !clear(cx(i), cz(j), cx(a), cz(c))) continue; seen.add(k); q.push([a, c]); } }
    if (seen.size < 25) { s.reach = null; return; } s.reach = { st, ox, oz, set: seen, cells: [...seen].map((k) => k.split(',').map(Number)) };
    let mx = -1e9; for (const [i] of s.reach.cells) mx = Math.max(mx, cx(i)); if (mx < s.gateX - 6) s.gateX = mx + 2.5;       // gate sits where the player can actually walk
    let best = null; for (const [i, j] of s.reach.cells) { const x = cx(i); if (x < s.gateX - 6 || x > s.gateX - 0.5) continue; if (!best || Math.abs(cz(j)) < Math.abs(best)) best = cz(j); } s.gateZ = best === null ? 0 : best; }
  inReach(s, x, z) { const R = s.reach; return !R || R.set.has(Math.round((x - R.ox) / R.st) + ',' + Math.round((z - R.oz) / R.st)); }
  anyReach(s, rng) { const R = s.reach; if (!R) return null; const [i, j] = R.cells[Math.floor(rng() * R.cells.length)]; return new V(R.ox + i * R.st, 0, R.oz + j * R.st); }
  // ---- gate fence across the whole width, one doorway in the middle (closed by a door until opened)
  fence(s, rng) {
    const b = s.bbox, x = s.gateX, gz = s.gateZ, zs = b.min.z - 2, ze = b.max.z + 2, gap = 1.4, H = 5, mk = (z0, z1) => { const m = box(0.5, H, z1 - z0, x, 0, (z0 + z1) / 2, metal); s.root.add(m); s.always.push(m); };
    s.gate = new V(x, 0, gz); mk(zs, gz - gap); mk(gz + gap, ze); const top = box(0.5, H - 3.2, gap * 2, x, 3.2, gz, metal); s.root.add(top); s.always.push(top);
    const door = box(0.4, 3.2, gap * 2, x, 0, gz, new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.7, metalness: 0.3, side: DBL })); s.root.add(door); s.always.push(door); s.door = door; s.doorOpen = false;
    const lamp = new THREE.PointLight(0xff3322, 0.8, 9, 2); lamp.position.set(x - 1.2, 2.6, gz); s.root.add(lamp); s.lamp = lamp;
    s.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 60, 6).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false, transparent: true, opacity: 0.55, depthWrite: false })); s.beacon.position.set(x - 0.6, 0, gz); s.root.add(s.beacon);
    const back = box(0.5, H, ze - zs, b.min.x + 1, 0, (zs + ze) / 2, metal); s.root.add(back); s.always.push(back); }
  openGate(s, sec = 1.4) { s.doorOpen = true; s.lamp.color.set(0x33ff77); s.beacon.material.color.set(0x33ff77); const col = s.doorCol || s.door, y0 = s.doorY0 || 0, H = s.doorH || 3.3; const i = s.always.indexOf(col); if (i >= 0) s.always.splice(i, 1); return this.g.fsm.anim(sec, (p) => { s.door.position.y = y0 + H * p; s.door.updateMatrixWorld(true); }); }
  closeGate(s, sec = 1.4) { s.doorOpen = false; s.lamp.color.set(0xff3322); s.beacon.material.color.set(0xff2a1a); const col = s.doorCol || s.door, y0 = s.doorY0 || 0, H = s.doorH || 3.3; if (!s.always.includes(col)) s.always.push(col); return this.g.fsm.anim(sec, (p) => { s.door.position.y = y0 + H * (1 - p); s.door.updateMatrixWorld(true); }); }
  // ---- free-space helpers (collision-aware)
  isFree(s, x, z, rad = 0.8) { const r = this._r2 = this._r2 || new THREE.Raycaster(); const list = s.prox.concat(s.always); r.far = 40; r.set(new V(x, 2.2, z), UP); const h = r.intersectObjects(list, false)[0]; if (!h || h.point.y < -0.3 || h.point.y > 0.8) return false;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; r.set(new V(x, 0.9, z), new V(Math.cos(a), 0, Math.sin(a))); r.far = rad; if (r.intersectObjects(list, false).length) return false; } return true; }
  free(s, x0, z0, rad, rng, tries = 60) { for (let i = 0; i < tries; i++) { const a = rng() * 6.283, d = i === 0 ? 0 : rad * Math.sqrt(rng()), x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (this.inReach(s, x, z) && this.isFree(s, x, z)) return new V(x, 0, z); } return this.anyReach(s, rng) || new V(x0, 0, z0); }
  yard(s, holder, rng, w, d) { // procedural industrial yard (mobile-lite plant / fallback when a GLB is missing)
    const mats = [0x39424a, 0x4a2e22, 0x2e3a2c, 0x50463a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: DBL }));
    for (let i = 0; i < 34; i++) { const cw = 6 + rng() * 6, cd = 2.5, x = (rng() - 0.5) * (w - 24), z = (rng() - 0.5) * (d - 10), rot = rng() < 0.5; if (Math.abs(x + w / 2 - 7) < 8) continue; const m = box(rot ? cd : cw, 2.6, rot ? cw : cd, x, 0, z, mats[i % 4]); holder.add(m); s.prox.push(m); s.cull.push({ o: m, c: m.position.clone(), r: 8 }); m.userData = { src: m, c: m.position.clone(), r: 8 }; }
    for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 9, 14), mats[1]); t.position.set((rng() - 0.5) * (w - 30), 4.5, (rng() - 0.5) * (d - 14)); t.updateMatrixWorld(true); holder.add(t); const p = t; p.userData = { src: t, c: t.position.clone(), r: 6 }; s.prox.push(t); s.cull.push({ o: t, c: t.position.clone(), r: 6 }); } }
  // ---- rooms, closets (hiding spots), item spots, patrol waypoints
  populate(s, rng) {
    const def = s.def, b = s.bbox, rx = () => b.min.x + 12 + rng() * (s.gateX - b.min.x - 18), rz = () => b.min.z + 4 + rng() * (b.max.z - b.min.z - 8);
    for (let i = 0; i < def.rooms; i++) for (let t = 0; t < 40; t++) { const w = 5 + rng() * 2, d = 4.5 + rng() * 2, x = rx(), z = rz(); let ok = true; for (let gx = -1; gx <= 1 && ok; gx++) for (let gz = -1; gz <= 1; gz++) if (!this.isFree(s, x + gx * w * 0.5, z + gz * d * 0.5, 0.5)) { ok = false; break; } if (!ok || !this.inReach(s, x, z + d / 2 + 1.5)) continue; this.room(s, x, z, w, d, rng); break; }
    for (let i = 0, made = 0; i < def.closets * 8 && made < def.closets; i++) { const p = this.free(s, rx(), rz(), 20, rng); if (this.wallCloset(s, p)) made++; }
    for (let i = 0; i < 36; i++) s.spots.push(this.free(s, rx(), rz(), 3, rng)); for (let i = 0; i < 9; i++) s.waypoints.push(this.free(s, rx(), rz(), 3, rng));
    if (def.locker) { const p = this.free(s, s.gateX - 12, s.gateZ, 6, rng); s.lockerPos = p; const L = box(1.2, 2.1, 0.7, p.x, 0, p.z, new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: 0.6, metalness: 0.4, side: DBL })); L.userData = { src: L, c: L.position.clone(), r: 2 }; s.root.add(L); s.always.push(L); s.locker = L; } }
  room(s, x, z, w, d, rng) { const g = new THREE.Group(), t = 0.25, H = 2.8, add = (m) => { g.add(m); s.always.push(m); };
    add(box(w, t, d, x, 0, z)); add(box(w, t, d, x, H, z)); add(box(w, H, t, x, 0, z - d / 2)); add(box(t, H, d, x - w / 2, 0, z)); add(box(t, H, d, x + w / 2, 0, z)); const gap = 1.3, sw = (w - gap) / 2; add(box(sw, H, t, x - w / 2 + sw / 2, 0, z + d / 2)); add(box(sw, H, t, x + w / 2 - sw / 2, 0, z + d / 2)); add(box(gap, H - 2.1, t, x, 2.1, z + d / 2));
    const l = new THREE.PointLight(0xffc080, 0.7, 7, 2); l.position.set(x, 2.3, z); g.add(l); s.dyn.push(l); s.root.add(g); this.closet(s, x + w / 2 - 0.8, z - d / 2 + 0.7, 0); for (let i = 0; i < 3; i++) s.roomSpots.push(new V(x + (rng() - 0.5) * (w - 1.6), 0, z + (rng() - 0.5) * (d - 1.6))); }
  wallCloset(s, p) { const list = s.prox.concat(s.always), r = (this._r4 = this._r4 || new THREE.Raycaster()); let best = null; // find the nearest wall and stand the closet against it, door facing the free side
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, d = new V(Math.cos(a), 0, Math.sin(a)); r.set(new V(p.x, 1, p.z), d); r.far = 7; const h = r.intersectObjects(list, false)[0]; if (h && (!best || h.distance < best.h.distance)) best = { h, d }; }
    if (!best || best.h.distance < 1.2) return false; const d = best.d, c = new V(best.h.point.x - d.x * 0.45, 0, best.h.point.z - d.z * 0.45), f = new V(-d.x, 0, -d.z), front = c.clone().addScaledVector(f, 1.2);
    if (!this.isFree(s, front.x, front.z, 0.4) || !this.inReach(s, front.x, front.z) || s.hides.some((q) => q.pos.distanceTo(c) < 8)) return false; this.closet(s, c.x, c.z, Math.atan2(f.x, f.z)); return true; }
  closet(s, x, z, yaw) { const c = box(0.95, 2.1, 0.75, x, 0, z, new THREE.MeshStandardMaterial({ color: 0x2f3a2f, roughness: 0.7, metalness: 0.3, side: DBL })); c.rotation.y = yaw; c.updateMatrixWorld(true); s.root.add(c); s.always.push(c); s.hides.push({ pos: new V(x, 0, z), yaw, mesh: c }); }
  // ---- activation / streaming
  activate(s) { if (this.cur && this.cur !== s) this.release(this.cur); this.cur = s; s.root.visible = true; const w = this.g.world, b = s.bbox; w.show('p3'); w.bounds = { min: new V(b.min.x + 1.5, -50, b.min.z + 1.5), max: new V(b.max.x - 1, 50, b.max.z - 1) }; this.t = 0; this.refresh(new V(s.start.x, 0, s.start.z)); }
  release(s) { s.root.visible = false; disposeTree(s.root); this.g.scene.remove(s.root); delete this.pend[s.idx]; dropGLB(s.def.file); if (this.cur === s) this.cur = null; }
  refresh(p) { const s = this.cur; if (!s) return; const FAR = IS_TOUCH ? 55 : 80; for (const c of s.cull) { const v = c.c.distanceTo(p) < c.r + FAR; if (c.o.visible !== v) c.o.visible = v; }
    const cols = []; for (const o of s.prox) { if (o.userData.c.distanceTo(p) < o.userData.r + 14) cols.push(o); } for (const o of s.always) cols.push(o); this.g.world.cols = cols; }
  update(dt, p) { if (!this.cur) return; this.t -= dt; if (this.t <= 0) { this.t = 0.3; this.refresh(p); } for (const l of this.cur.dyn) l.intensity = (l.userData.b || 1) * (0.8 + Math.random() * 0.25) * (Math.random() < 0.03 ? 0.2 : 1); }
}

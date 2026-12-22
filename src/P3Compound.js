import * as THREE from 'three';
import { loadGLB } from './P3Loader.js';
const V = THREE.Vector3, DBL = THREE.DoubleSide;
function ctex(w, base, spec, grid) { const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, w, w);
  for (let i = 0; i < w * 3; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.14)' : spec; x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  if (grid) { x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * w / 2); x.lineTo(w, i * w / 2); x.moveTo(i * w / 2, 0); x.lineTo(i * w / 2, w); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
function skyTex() { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0b1433'); gr.addColorStop(0.55, '#18294d'); gr.addColorStop(1, '#2c4066'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(255,255,240,${0.4 + Math.random() * 0.6})`; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 300, Math.random() < 0.12 ? 2.2 : 1.2, 0, 6.3); x.fill(); }
  x.fillStyle = 'rgba(200,215,255,.12)'; x.beginPath(); x.arc(760, 120, 50, 0, 6.3); x.fill(); x.fillStyle = '#e8eefc'; x.beginPath(); x.arc(760, 120, 16, 0, 6.3); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// Procedural compound (80x80 m, walled): grass yard, 5 enterable buildings + shed, iron gate in the east wall. Everything sits on y=0.
export async function buildCompound(sec, s, rng) {
  const root = s.root, M = (c, r = 0.95, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: DBL });
  const wallM = M(0x9a9ea2), perM = M(0x888c90), roofM = M(0x6a6e73), crateM = M(0x7a5a38), barrelM = M(0x4f6a58, 0.7, 0.3), rockM = M(0x77705f);
  const add = (m, col = true) => { root.add(m); if (col) s.always.push(m); m.updateMatrixWorld(true); return m; };
  const box = (w, h, d, x, y, z, mat = wallM, col = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); return add(m, col); };
  const wall = (ax, fix, a, b, th, H, mat, ops = []) => { const P = (u0, u1, y0, h) => (ax === 'x' ? box(u1 - u0, h, th, (u0 + u1) / 2, y0, fix, mat) : box(th, h, u1 - u0, fix, y0, (u0 + u1) / 2, mat)); ops.sort((p, q) => p.c - q.c); let u = a; const out = [];
    for (const o of ops) { const o0 = o.c - o.w / 2, o1 = o.c + o.w / 2; if (o0 > u) P(u, o0, 0, H); if (o.t === 'door') P(o0, o1, 2.4, H - 2.4); else if (o.t === 'panel') out.push({ o, m: P(o0, o1, 0, H) }); u = o1; } if (u < b) P(u, b, 0, H); return out; };
  const gt = ctex(256, '#3f5c2c', 'rgba(110,150,70,.25)'), st = ctex(128, '#8c8c88', 'rgba(255,255,255,.1)', true);
  const gz = 0; s.gateZ = gz; s.gateX = 40; s.start = new V(-34, 0, 0); s.gate = new V(40, 0, gz); s.zones = { yard: [], A: [], B: [], C: [], D: [], E: [], S: [] }; s.spots = []; s.roomSpots = [];
  s.bbox = new THREE.Box3(new V(-41, -2, -41), new V(46, 14, 41));
  // ground (grass) + sky dome
  gt.repeat.set(26, 20); s.ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 100).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, map: gt, roughness: 1 })); s.ground.position.set(3, 0, 0); add(s.ground);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; sky.frustumCulled = false; root.add(sky);
  // perimeter (east wall has the gate opening)
  const PH = 5.2; wall('x', -40, -40.4, 40.4, 0.8, PH, perM); wall('x', 40, -40.4, 40.4, 0.8, PH, perM); wall('z', -40, -40.4, 40.4, 0.8, PH, perM); wall('z', 40, -40.4, 40.4, 0.8, PH, perM, [{ c: gz, w: 9.6, t: 'gap' }]);
  const occ = [{ x: -34, z: 0, r: 5 }], foot = [];
  // ---- buildings
  const bld = (id, cx, cz, w, d, door, off, extra = {}) => { const H = 3.2, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, ops = (sd) => (door === sd ? [{ c: (sd === 'n' || sd === 's' ? cx : cz) + off, w: 1.7, t: 'door' }] : []).concat(extra[sd] || []), r = {};
    wall('x', z0, x0, x1, 0.35, H, wallM, ops('n')); wall('x', z1, x0, x1, 0.35, H, wallM, ops('s')); wall('z', x0, z0, z1, 0.35, H, wallM, ops('w')); r.w = wall('z', x1, z0, z1, 0.35, H, wallM, ops('e'));
    const fl = st.clone(); fl.needsUpdate = true; fl.repeat.set(w / 2, d / 2); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fl, roughness: 1, color: 0xffffff })); f.position.set(cx, 0.07, cz); add(f);
    box(w + 0.5, 0.25, d + 0.5, cx, H, cz, roofM, false); const px = cx + w * 0.2; wall('z', px, z0, z1, 0.25, H, wallM, [{ c: cz + d * 0.18, w: 1.6, t: 'gap' }]);
    const l = new THREE.PointLight(0xffd9a0, 14, 13, 1.6); l.userData.b = 14; l.position.set(cx - w * 0.1, 2.6, cz); root.add(l); s.dyn.push(l);
    for (let i = 0; i < 14; i++) { const x = x0 + 1.3 + rng() * (w - 2.6), z = z0 + 1.3 + rng() * (d - 2.6); if (Math.abs(x - px) > 1.1) s.zones[id].push(new V(x, 0.08, z)); }
    foot.push({ x0, x1, z0, z1 }); const dc = (door === 'n' || door === 's' ? cx : cz) + off, front = door === 'n' ? new V(dc, 0, z0 - 1.8) : door === 's' ? new V(dc, 0, z1 + 1.8) : door === 'w' ? new V(x0 - 1.8, 0, dc) : new V(x1 + 1.8, 0, dc); s.waypoints.push(front);
    return { x0, x1, z0, z1, H, dc, front, r, door }; };
  const A = bld('A', -22, -18, 13, 9, 's', 0), B = bld('B', 2, -28, 16, 9, 's', -2), C = bld('C', 24, -24, 12, 9, 's', 0);
  const D = bld('D', 26, 16, 15, 10, 'w', 2.9, { w: [{ c: 13.1, w: 2.6, t: 'gap' }] }); const E = bld('E', -8, 22, 14, 11, 'n', 0), S = bld('S', -31, 12, 6, 5, 'e', 0);
  // weak wall panel in D's west wall (stalker ambush): replace a wall chunk by a removable panel
  { const pc = 13.1; const pm = box(0.35, 3.2, 2.6, D.x0, 0, pc, M(0x858a8e)); s.wb = { m: pm, pos: new V(D.x0, 0, pc), inside: new V(D.x0 + 2.4, 0, pc), dir: new V(-1, 0, 0) }; }
  // lab door (sealed until generator + master key)
  s.labDoor = box(1.7, 2.4, 0.2, E.dc, 0, E.z0, M(0x3a4a58, 0.5, 0.6)); s.labPos = new V(E.dc, 0, E.z0 - 1.3); const ll = new THREE.PointLight(0xff2a1a, 1.2, 5, 2); ll.position.set(E.dc, 2.7, E.z0 - 0.8); root.add(ll); s.labLamp = ll;
  // generator (B)
  { const gx = B.x0 + 2.2, gzz = B.z0 + 1.4; box(1.8, 1.3, 1, gx, 0.08, gzz, M(0x3d5a3a, 0.6, 0.4)); box(0.4, 1.9, 0.4, gx - 0.6, 0.08, gzz - 0.2, M(0x555a5e, 0.5, 0.6)); s.genPos = new V(gx, 0, gzz + 1.1); s.genLamp = new THREE.PointLight(0xff3322, 1.5, 6, 2); s.genLamp.position.set(gx, 1.9, gzz + 0.6); root.add(s.genLamp); }
  // locker with keypad (C, against its east wall, facing -x)
  { const lx = C.x1 - 0.7, lz = C.z0 + 2.6; box(0.7, 2.1, 1.2, lx, 0.08, lz, M(0x3a4a3a, 0.6, 0.4)); box(0.06, 0.34, 0.24, lx - 0.38, 1.3, lz - 0.25, M(0x111111, 0.4, 0.3), false); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0x33ff88, fog: false })); scr.position.set(lx - 0.42, 1.38, lz - 0.25); scr.rotation.y = -Math.PI / 2; root.add(scr);
    s.lockerPos = new V(lx - 1, 0, lz); }
  // hiding lockers against walls (door facing the free side)
  for (const [x, z, yaw] of [[A.x0 + 0.6, A.z0 + 0.6, 0], [D.x1 - 0.6, D.z0 + 0.6, 0], [B.x1 - 0.6, B.z1 - 0.6, Math.PI], [E.x0 + 0.6, E.z1 - 0.6, Math.PI], [-12, -39.1, 0], [39.1 - 0.4, 22, -Math.PI / 2], [-39.1, -14, Math.PI / 2], [10, 39.1, Math.PI]]) sec.closet(s, x, z, yaw);
  // props: crates / barrels / rocks in the yard (colliders), debris piles along the walls
  const free = (x, z, r) => !foot.some((f) => x > f.x0 - r - 2.5 && x < f.x1 + r + 2.5 && z > f.z0 - r - 2.5 && z < f.z1 + r + 2.5) && !occ.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r) && !(x > 33 && Math.abs(z - gz) < 7);
  for (let i = 0, n = 0; i < 80 && n < 18; i++) { const x = (rng() - 0.5) * 70, z = (rng() - 0.5) * 70, k = rng(); if (!free(x, z, 1.2)) continue; n++; occ.push({ x, z, r: 1.4 });
    if (k < 0.4) { const c = box(1.1, 1.1, 1.1, x, 0, z, crateM); c.rotation.y = rng() * 3; c.updateMatrixWorld(true); } else if (k < 0.7) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 10), barrelM); b.position.set(x, 0.55, z); add(b); }
    else { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + rng() * 0.8, 0), rockM); r.position.set(x, 0.5, z); r.scale.y = 0.7; r.rotation.set(rng() * 3, rng() * 3, 0); add(r); } }
  for (let i = 0; i < 22; i++) { const side = i % 4, t = (rng() - 0.5) * 76; if (side === 3 && Math.abs(t - gz) < 6) continue; const p = [[t, -38.6], [t, 38.6], [-38.6, t], [38.6, t]][side], r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rng() * 1.1, 0), rockM); r.position.set(p[0], 0.4, p[1]); r.scale.y = 0.6; r.rotation.set(rng() * 3, rng() * 3, 0); add(r); occ.push({ x: p[0], z: p[1], r: 1.5 }); }
  for (let i = 0; i < 60 && s.zones.yard.length < 34; i++) { const x = (rng() - 0.5) * 72, z = (rng() - 0.5) * 72; if (free(x, z, 0.5) && Math.hypot(x + 34, z) > 8) s.zones.yard.push(new V(x, 0, z)); }
  s.spots = s.zones.yard.slice(); for (let i = 0; i < 6; i++) s.waypoints.push(s.zones.yard[Math.floor(rng() * s.zones.yard.length)]);
  // ---- iron gate (user model) in the east wall; lifts up when opened. Collider is a separate invisible box.
  // ---- exterior shells: the scanned abandoned house (barrack_s.glb) wraps every building (visual only; the grey walls inside stay as colliders)
  { const sg = await loadGLB('models/barrack_s.glb'); s.shells = []; if (sg) { if (!sg.scene.userData.cut) { sg.scene.userData.cut = 1; sg.scene.traverse((o) => { if (!o.isMesh || !o.geometry.index) return; const gg = o.geometry, Pp = gg.attributes.position, ix = gg.index.array, kp = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(Pp.getY(ix[i]), Pp.getY(ix[i + 1]), Pp.getY(ix[i + 2])) > -0.4) kp.push(ix[i], ix[i + 1], ix[i + 2]); gg.setIndex(kp); if (o.material && !o.material._ds) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; o.material._ds = 1; } gg.computeBoundingBox(); gg.computeBoundingSphere(); }); } const bb = new THREE.Box3().setFromObject(sg.scene), bs = bb.getSize(new V()), bc = bb.getCenter(new V()), dm = new THREE.MeshBasicMaterial({ color: 0x050607 });
    for (const b of [A, B, C, D, E, S]) { const w = b.x1 - b.x0 + 0.7, d = b.z1 - b.z0 + 0.7, sy = (b.H + 1.5) / bs.y, h = new THREE.Group(), m = sg.scene.clone(); m.position.set(-bc.x, -bb.min.y, -bc.z); h.add(m); h.scale.set(w / bs.x, sy, d / bs.z); h.position.set((b.x0 + b.x1) / 2, -0.15, (b.z0 + b.z1) / 2); root.add(h);
      const dp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.4), dm), o = 0.36 + 0.07; if (b.door === 's') { dp.position.set(b.dc, 1.2, b.z1 + o); } else if (b.door === 'n') { dp.position.set(b.dc, 1.2, b.z0 - o); dp.rotation.y = Math.PI; } else if (b.door === 'e') { dp.position.set(b.x1 + o, 1.2, b.dc); dp.rotation.y = Math.PI / 2; } else { dp.position.set(b.x0 - o, 1.2, b.dc); dp.rotation.y = -Math.PI / 2; } root.add(dp); s.shells.push({ h, dp, b }); } } }
  const k = 9.6 / 20.98, gate = new THREE.Group(); gate.position.set(40, 5.53 * k, gz); gate.rotation.y = Math.PI / 2; const gl = await loadGLB('models/iron_gate.glb'); const hold = new THREE.Group(); hold.scale.setScalar(k);
  if (gl) hold.add(gl.scene); else { for (let i = -4; i <= 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 10, 0.12), M(0x4a3a2a)); b.position.x = i * 1.1; hold.add(b); } } gate.add(hold); root.add(gate); s.door = gate; s.doorY0 = gate.position.y; s.doorH = 5.6;
  s.doorCol = box(0.5, PH, 9.6, 40, 0, gz, wallM, true); s.doorCol.visible = false;
  const lamp = new THREE.PointLight(0xff3322, 1.2, 10, 2); lamp.position.set(38.6, 3.2, gz); root.add(lamp); s.lamp = lamp;
  s.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 60, 6).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false, transparent: true, opacity: 0.55, depthWrite: false })); s.beacon.position.set(38.4, 0, gz); root.add(s.beacon);
  s.ok = true; }

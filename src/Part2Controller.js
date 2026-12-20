import * as THREE from 'three';
import { P2, PATH } from './config.js';
import { t } from './i18n.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
const $ = (s) => document.querySelector(s);
const V = THREE.Vector3, DBL = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

// Dashboard + steering wheel + dim glow so the driver seat reads correctly (seat = P2.seat, LHD).
export function decorateCar(car) {
  if (car.userData.dash) return; car.userData.dash = true; const s = P2.seat, g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.34), dark); dash.position.set(0, 0.86, 0.66); g.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.017, 8, 24), dark); wheel.position.set(s.x, 0.98, 0.42); wheel.rotation.x = -0.9; g.add(wheel);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0x33ff99, fog: false })); glow.position.set(s.x, 0.96, 0.495); glow.rotation.x = -0.5; g.add(glow);
  const l = new THREE.PointLight(0x33ff99, 0.35, 1.8, 2); l.position.set(s.x, 0.97, 0.4); g.add(l); car.add(g); car.userData.dashGlow = [glow, l];
}
// Headlights: stronger beams + faint additive cones (fog scatter)
function tuneLights(car, on) {
  (car.userData.hl || []).forEach((l) => { l.intensity = 16; l.distance = 70; l.angle = 0.55; l.penumbra = 0.6; l.visible = on; });
  if (!car.userData.cones) { car.userData.cones = [];
    for (const x of [-0.7, 0.7]) { const geo = new THREE.ConeGeometry(3, 16, 20, 1, true); geo.translate(0, -8, 0); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, 0.8, 2.3); car.add(m); car.userData.cones.push(m); } }
  car.userData.cones.forEach((c) => { c.visible = on; });
}

export function registerPart2(g) {
  const { fsm, fx, ui, audio, world, player } = g; const W = (s) => fsm.wait(s), flags = () => g.flags;
  const R = { s: 0, v: 0, lat: P2.lane, latT: P2.lane, yawOff: 0, target: 0, driving: false, veh: null, cam: false, look: new V(0, Math.PI, 0), seat: P2.seat, shake: 0, trees: [], t: 0 };
  const curve = new THREE.CatmullRomCurve3(P2.path.map(([x, z]) => new V(x, 0, z))); const L = curve.getLength();
  const at = (s, lat = 0) => { const u = Math.max(0, Math.min(1, s / L)), p = curve.getPointAt(u), tg = curve.getTangentAt(u); tg.y = 0; tg.normalize();
    if (s > L) p.addScaledVector(tg, s - L); const r = new V(-tg.z, 0, tg.x); return { p: p.addScaledVector(r, lat), tg, r }; };
  g.p2 = { R, at, L };
  let rnd = P2.trees.seed; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };

  // ---------- scene (built once, lazily)
  async function build() {
    if (R.group) return; const grp = new THREE.Group(); R.group = grp; world.roadGroup = grp; world.scene.add(grp);
    const gl = await g.assets.model('road'); if (gl) grp.add(gl.scene); else { grp.add(new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x10190f })));
      const pts = [], idx = []; for (let i = 0; i <= 90; i++) { const a = at(L * i / 90, -6), b = at(L * i / 90, 6); pts.push(a.p.x, 0.02, a.p.z, b.p.x, 0.02, b.p.z); if (i < 90) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); rg.setIndex(idx); grp.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x1d1d1f, side: THREE.DoubleSide }))); }
    // trees: instanced trunk + 2 foliage cones; positions stored as colliders
    const spots = []; for (let s = 2; s < L + 20; s += P2.trees.step) for (const side of [1, -1]) { if (rand() < 0.2) continue; spots.push([s, side * (P2.trees.latMin + rand() * (P2.trees.latMax - P2.trees.latMin)), 0.8 + rand() * 0.8]); }
    P2.crashTrees.forEach(([s, lat]) => spots.push([s, lat, 1.5]));
    const trunkG = new THREE.CylinderGeometry(0.18, 0.28, 3, 6).translate(0, 1.5, 0), c1G = new THREE.ConeGeometry(1.7, 4.5, 7).translate(0, 4.8, 0), c2G = new THREE.ConeGeometry(1.2, 3.5, 7).translate(0, 7, 0);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x2a1d14 }), leafM = new THREE.MeshStandardMaterial({ color: 0x102a17, roughness: 1 });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V(), pr = new THREE.CylinderGeometry(0.4, 0.4, 6, 6).translate(0, 3, 0), cols = [new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), DBL)];
    const CH = 40, chunks = new Map(); spots.forEach((sp) => { const k = Math.floor(sp[0] / CH); (chunks.get(k) || chunks.set(k, []).get(k)).push(sp); }); R.chunks = [];
    chunks.forEach((arr, k) => { const n = arr.length, tm = new THREE.InstancedMesh(trunkG, trunkM, n), f1 = new THREE.InstancedMesh(c1G, leafM, n), f2 = new THREE.InstancedMesh(c2G, leafM, n);
      arr.forEach(([s, lat, kk], i) => { const a = at(s, lat); q.setFromAxisAngle(new V(0, 1, 0), rand() * 6.28); sc.set(kk, kk * (0.9 + rand() * 0.4), kk); m.compose(a.p, q, sc); tm.setMatrixAt(i, m); f1.setMatrixAt(i, m); f2.setMatrixAt(i, m);
        R.trees.push({ x: a.p.x, z: a.p.z, r: 0.45 * kk }); const c = new THREE.Mesh(pr, DBL); c.position.copy(a.p); c.scale.setScalar(kk); c.updateMatrixWorld(true); cols.push(c); });
      [tm, f1, f2].forEach((o) => { o.frustumCulled = false; grp.add(o); }); R.chunks.push({ lo: k * CH, hi: (k + 1) * CH, o: [tm, f1, f2] }); });
    world.roadCols = cols; const bb = new THREE.Box3(); P2.path.forEach(([x, z]) => bb.expandByPoint(new V(x, 0, z))); bb.expandByScalar(40); world.roadBounds = { min: bb.min, max: bb.max };
    // gendarme car (file contains 2 cars -> keep the one with front on +z), scaled to real length
    const gcar = new THREE.Group(); const gm = await g.assets.clone('gendarme_car'); R.gcarOK = !!gm;
    if (gm) { gm.updateMatrixWorld(true); const bx = new THREE.Box3(), dead = []; gm.traverse((o) => { if (o.isMesh) { bx.setFromObject(o); if ((bx.min.x + bx.max.x) / 2 > 3.3) dead.push(o); } }); dead.forEach((o) => o.parent && o.parent.remove(o));
      const b = new THREE.Box3().setFromObject(gm), sz = b.getSize(new V()), k = P2.gendCar.length / sz.z, c = b.getCenter(new V()); gm.scale.setScalar(k); gm.position.set(-c.x * k, -b.min.y * k, -c.z * k); gcar.add(gm); R.gTop = sz.y * k; }
    else { gcar.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.4, 4.4).translate(0, 0.7, 0), new THREE.MeshStandardMaterial({ color: 0x1f3d22 }))); R.gTop = 1.4; }
    R.red = new THREE.PointLight(0xff1111, 0, 26, 1.6); R.blue = new THREE.PointLight(0x1133ff, 0, 26, 1.6); R.red.position.set(-0.4, R.gTop + 0.3, 0.1); R.blue.position.set(0.4, R.gTop + 0.3, 0.1);
    R.rm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.22), new THREE.MeshBasicMaterial({ color: 0x220000 })); R.bm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.22), new THREE.MeshBasicMaterial({ color: 0x000022 }));
    R.rm.position.set(-0.22, R.gTop + 0.04, 0.1); R.bm.position.set(0.22, R.gTop + 0.04, 0.1); gcar.add(R.red, R.blue, R.rm, R.bm); grp.add(gcar); R.gcar = gcar;
    const sa = at(P2.gendCar.s, P2.gendCar.lat); gcar.position.copy(sa.p); gcar.rotation.y = Math.atan2(sa.tg.x, sa.tg.z); R.gcarProxy = box(gcar, 2.0, 1.6, 4.4); cols.push(R.gcarProxy);
    // gendarme (static, arms lowered)
    const gd = new THREE.Group(); const gp = await g.assets.clone('gendarme'); if (gp) { gd.add(gp); gp.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gp), k = P2.gendarme.height / (b.max.y - b.min.y); gp.scale.setScalar(k); gp.position.y = -b.min.y * k; lowerArms(gp); }
    else { gd.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.7, 8).translate(0, 0.85, 0), new THREE.MeshStandardMaterial({ color: 0x2a3a5a }))); }
    grp.add(gd); R.gd = gd; gd.visible = false;
    // monster = skinned GLB (smily horror monster), normalised to ~2.4 m, faces the camera; shim keeps the old sprite API (position/material.opacity)
    const mon = new THREE.Group(); mon.visible = false; grp.add(mon); R.mon = mon; R.mk = 1; R.monMix = null;
    mon.material = { set opacity(o) { mon.visible = o > 0; mon.scale.setScalar(R.mk * (0.6 + 0.4 * Math.min(1, o))); } };
    const mg = await g.assets.model('monster');
    if (mg) { const mm = skClone(mg.scene); mon.add(mm); mm.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(mm), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), h = Math.max(sz.y, 1e-3), k = 2.4 / h;
      mm.scale.setScalar(k); mm.position.set(-c.x * k, -1.2 - bb.min.y * k, -c.z * k); mm.traverse((o) => { o.frustumCulled = false; });
      if (mg.animations && mg.animations[0]) { R.monMix = new THREE.AnimationMixer(mm); R.monMix.clipAction(mg.animations[0]).play(); } }
    else { mon.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }))); }
  }
  function box(obj, w, h, d) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), DBL); m.position.copy(obj.position); m.rotation.y = obj.rotation.y; m.updateMatrixWorld(true); return m; }
  function lowerArms(root) { // pull T-pose arms down using world-space bone directions
    try { root.updateMatrixWorld(true); const find = (n) => { let r = null; root.traverse((o) => { if (!r && o.isBone && o.name.includes(n)) r = o; }); return r; };
      for (const sd of ['L', 'R']) { const up = find(`Bip01_${sd}_UpperArm`), fo = find(`Bip01_${sd}_Forearm`); if (!up || !fo) continue;
        const a = up.getWorldPosition(new V()), d = fo.getWorldPosition(new V()).sub(a).normalize(), tg = new V(Math.sign(d.x || 1) * 0.12, -1, 0.05).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d, tg);
        const pw = up.getWorldQuaternion(new THREE.Quaternion()), pq = up.parent.getWorldQuaternion(new THREE.Quaternion()); up.quaternion.copy(pq.invert().multiply(q.multiply(pw))); up.updateMatrixWorld(true); }
    } catch (e) { /* keep T-pose */ }
  }
  const setVeh = (car) => { R.veh = car; }; const camTo = (car, seat) => { car.add(g.camera); R.seat = seat; R.cam = true; R.look.set(0, Math.PI, 0); };
  const sprite = (pos, o) => { R.mon.position.copy(pos); R.mon.material.opacity = o; R.mon.visible = o > 0; };

  // ---------- per-frame: vehicle follows the road path; camera vibration / look
  function tick(dt) {
    if (R.chunks) for (const c of R.chunks) { const v = c.hi > R.s - 25 && c.lo < R.s + 170; if (c.o[0].visible !== v) c.o.forEach((o) => { o.visible = v; }); }
    R.t += dt; const car = R.veh;
    if (R.driving && car) { R.v += (R.target - R.v) * Math.min(1, dt * 0.7); R.s += R.v * dt; R.lat += (R.latT - R.lat) * Math.min(1, dt * 2.2); const a = at(R.s, R.lat); car.position.copy(a.p); car.rotation.y = Math.atan2(a.tg.x, a.tg.z) + R.yawOff; audio.setEngine(R.v / 20);
      if (R.watch && !R.crashed) { const f = new V(Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y)).multiplyScalar(2).add(car.position); for (const tr of R.trees) if ((tr.x - f.x) ** 2 + (tr.z - f.z) ** 2 < (tr.r + 1) ** 2) { R.crashed = true; R.onCrash && R.onCrash(); break; } } }
    if (R.cam) { R.shake = Math.max(0, R.shake - dt * 1.2); const vib = (R.v / 12) * 0.004 + R.shake * 0.05, c = g.camera;
      const ln = (1 + Math.cos(R.look.y)) / 2, sd = R.seat.x < 0 ? 1 : -1; // looking back: lean toward the car centre so the rear glass, not the headrest, is in view
      c.position.set(R.seat.x + sd * 0.6 * ln + (Math.random() - 0.5) * vib, R.seat.y + 0.09 * ln + (Math.random() - 0.5) * vib, R.seat.z + 0.1 * ln); c.rotation.set(R.look.x, R.look.y, R.look.z + (R.shake ? (Math.random() - 0.5) * R.shake * 0.1 : 0)); }
    if (R.red) { const ph = R.t * P2.lightbarSpeed, k = (x) => Math.pow(Math.max(0, Math.sin(x)), 1.6), r = k(ph), b = k(ph + Math.PI); R.red.intensity = r * 9; R.blue.intensity = b * 9; R.rm.material.color.setRGB(0.15 + r * 0.85, 0, 0); R.bm.material.color.setRGB(0, 0, 0.15 + b * 0.85); }
  }
  g.hooks.push((dt) => { if (R.mon && R.mon.visible) { if (R.monMix) R.monMix.update(dt); const d = g.camera.getWorldPosition(new THREE.Vector3()).sub(R.mon.position); R.mon.rotation.y = Math.atan2(d.x, d.z); } });
  g.hooks.push(tick);
  g.resetters.push(() => { if (R.fov0) { g.camera.fov = R.fov0; g.camera.updateProjectionMatrix(); } g.resize(); R.driving = false; R.watch = false; R.cam = false; R.crashed = false; R.shake = 0; $('#roadPhone').classList.remove('on'); if (R.mon) R.mon.visible = false; if (R.gd) R.gd.visible = false; if (R.walkH) { R.walkH.stop(0.1); R.walkH = null; } if (world.car) tuneLights(world.car, false); if (world.roadGroup) world.roadGroup.visible = false; });

  // ---------- STATE: silent foggy drive -> phone -> monster -> swerve -> crash
  fsm.add('road', async () => {
    g.save({ k: 'road' }); g.interact.clear(); world.freeIndoor(); g.renderer.setPixelRatio(1); R.fov0 = g.camera.fov; await build(); await world.ensureCar(); const car = world.car; decorateCar(car); world.show('road'); world.mood('road');
    g.frozen = true; g.locked = true; player.root.visible = false; audio.stopAmbient(); g.setPlaying(true); ui.show(false); g.input.setEnabled(false);
    car.visible = true; car.rotation.set(0, 0, 0); setVeh(car); camTo(car, P2.seat); tuneLights(car, true); car.userData.dashGlow.forEach((o) => { o.visible = true; });
    Object.assign(R, { s: 0, v: 0, lat: P2.lane, latT: P2.lane, yawOff: 0, target: P2.speed, crashed: false, watch: false, driving: true }); R.gd.visible = false; R.mon.visible = false; R.gcar.visible = true;
    audio.engine(true); R.onCrash = () => crash(); await fx.fade(0, 2.5);
    await fsm.until(() => R.s > P2.phoneAt);                                        // silent drive, then the player checks the phone
    $('#roadPhone').classList.add('on'); $('#rpSig').textContent = t('nosig'); await fsm.anim(0.6, (p) => { R.look.x = -0.38 * p; });
    for (let i = 0; i < 5; i++) { $('#rpSig').style.opacity = i % 2 ? 1 : 0.15; await W(0.25); } $('#rpSig').style.opacity = 1; await fsm.until(() => R.s > P2.crashS - P2.monsterGap - 22);
    $('#roadPhone').classList.remove('on'); await fsm.anim(0.5, (p) => { R.look.x = -0.38 * (1 - p); });             // looks up
    await fsm.until(() => R.s > P2.crashS - P2.monsterGap);
    const a = at(R.s + P2.monsterGap, P2.lane), mp = a.p.clone().setY(1.2), cam = g.camera, zf = (k) => { cam.fov = R.fov0 - 36 * k; cam.updateProjectionMatrix(); };
    audio.play('monster_roar', { channel: 'sfx', vol: 0.9 }); sprite(mp, 0); await fsm.anim(0.4, (p) => sprite(mp, p));
    await fsm.anim(1.0, (p) => zf(p * p * (3 - 2 * p))); await W(0.6);                                              // the driver stares at it: zoom in
    audio.play('skid', { channel: 'sfx', vol: 1 }); R.watch = true;
    await fsm.anim(1.4, (p) => { zf(1 - Math.min(1, p * 2.2)); R.latT = P2.crashLat; R.yawOff = -0.55 * p; });       // zoom out + swerve into the trees
    await W(2.5); if (!R.crashed) crash();
  });
  function crash() {
    if (fsm.name !== 'road' || R.done) return; R.done = true; setTimeout(() => { R.done = false; }, 100); R.driving = false; R.v = 0; R.shake = 1.2; audio.engine(false); audio.play('crash', { channel: 'sfx', vol: 1 }); setTimeout(() => audio.play('scream', { channel: 'sfx', vol: 0.9 }), 450); g.camera.fov = R.fov0; g.camera.updateProjectionMatrix(); sprite(R.mon.position, 0);
    const car = world.car, lights = car.userData.hl || []; (async () => { try { for (let i = 0; i < 6; i++) { lights.forEach((l) => { l.intensity = i % 2 ? 0 : 16; }); await W(0.09); } lights.forEach((l) => { l.visible = false; }); tuneLights(car, false); await W(0.6); await fx.fade(1, 0.5); fsm.go('crash'); } catch (e) { /* state changed */ } })();
  }

  // ---------- STATE: gendarme dialogue (12..18) with walkie-talkie bed
  fsm.add('crash', async () => {
    const car = world.car; car.rotation.z = 0.05; R.latT = R.lat; R.look.z = 0.14; R.look.x = 0.05; R.look.y = Math.PI; R.proxyCar && R.proxyCar.parent; world.roadCols.push(box(car, 2.2, 1.6, 4.6));
    const gp = car.localToWorld(new V(P2.gendarme.side, 0, P2.gendarme.fwd)); gp.y = 0; R.gd.position.copy(gp); R.gd.visible = true; const d = car.position.clone().sub(gp); R.gd.rotation.y = Math.atan2(d.x, d.z) + P2.gendarme.yawOff; R.gp = gp;
    await W(1.0); R.walkH = audio.play('walkie', { channel: 'sfx', loop: true, vol: 0.28 }); R.look.y = -Math.PI + 0.35;
    for (const k of [0.55, 0.25]) { await fx.fade(k, 0.7); await fx.fade(1, 0.3); await W(0.25); }                    // blinks: waking up in the wreck
    const out = car.localToWorld(new V(-1.3, 0, 0.4)); out.y = 0; const toG = gp.clone().sub(out); player.root.visible = true; player.spawn(out.x, 0, out.z, Math.atan2(-toG.x, -toG.z), 0); // on the last blink he is out of the car
    car.remove(g.camera); player.pivot.add(g.camera); g.camera.position.set(0, 0, 0); g.camera.rotation.set(0, 0, 0); R.cam = false; g.frozen = false; g.locked = true; g.input.setEnabled(false);
    await fx.fade(0, 1.0);
    for (const n of [12, 16, 13, 17, 14, 18, 15]) await g.say(n);
    await W(1.4); g.say(19); await W(1.2); fsm.go('attack');
  });

  // ---------- STATE: monster grabs the gendarme; escape objective
  fsm.add('attack', async () => {
    const car = world.car, gp = R.gp, dir = gp.clone().sub(car.position).setY(0).normalize(), m0 = gp.clone().addScaledVector(dir, 9).setY(1.2);
    const face = (to) => { const d = to.clone().sub(R.gd.position); R.gd.rotation.y = Math.atan2(d.x, d.z); };
    audio.play('monster_roar', { channel: 'sfx', vol: 1 }); face(m0); await fsm.anim(0.9, (p) => sprite(m0.clone().lerp(gp.clone().setY(1.2), p * p), Math.min(1, p * 3)));
    audio.play('sar5a', { channel: 'voice' }); R.shake = 0.6; const end = m0.clone().addScaledVector(dir, 26);
    await fsm.anim(1.6, (p) => { const q = gp.clone().lerp(end, p * p); R.mon.position.set(q.x, 1.2, q.z); R.gd.position.set(q.x, 0.6 + Math.sin(p * 20) * 0.1, q.z); R.mon.material.opacity = 1 - Math.max(0, p - 0.6) * 2.5; });
    R.gd.visible = false; R.mon.visible = false; if (R.walkH) { R.walkH.stop(1); R.walkH = null; } audio.play('scary', { channel: 'sfx', vol: 0.9 }); ui.objective('escape');
    // player leaves the wreck
    g.locked = false; ui.show(true); g.input.setEnabled(true); g.input.lock();
    const gc = R.gcar; g.interact.add({ pos: () => gc.position, range: 3.6, label: () => t('car'), onUse: () => { flags().enterG = true; } }); await fsm.until(() => flags().enterG);
    g.interact.clear(); ui.objective(null); fsm.go('escape');
  });

  // ---------- STATE: drive the gendarme car away -> black
  fsm.add('escape', async () => {
    const gc = R.gcar; g.frozen = true; g.locked = true; g.input.unlock(); g.input.setEnabled(false); ui.show(false); player.root.visible = false; { const i = world.roadCols.indexOf(R.gcarProxy); if (i >= 0) world.roadCols.splice(i, 1); }
    camTo(gc, P2.gendCar.seat); Object.assign(R, { s: P2.gendCar.s, lat: P2.gendCar.lat, latT: P2.lane, yawOff: 0, v: 0, target: 0, shake: 0, watch: false }); setVeh(gc); audio.play('car_start', { channel: 'sfx' }); audio.engine(true); R.driving = true;
    await W(2.2); fsm.go('p3_chase');
  });
}

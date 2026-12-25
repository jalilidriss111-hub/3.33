import * as THREE from 'three';
import { cloneGLB, normalise, disposeTree } from './P3Loader.js';
import { FT } from './FinaleText.js';
import { A, S } from './config.js';
const V = THREE.Vector3, $ = (s) => document.querySelector(s);
// FINALE: village -> f_train (chase, ride, elevator, green ground, hatch) -> p4_lab ... tunnels -> f_raid (spotlight) -> f_house (+10h TV) -> credits.
export function registerFinale(g) {
  const { fsm, fx, ui, audio, world, player } = g, W = (s) => fsm.wait(s), ar = (s) => ({ ar: s, en: s, fr: s });
  const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, emissive: e || 0 }), IV = new THREE.MeshBasicMaterial({ visible: false });
  let FG = null, cols = [], tk = [], busy = false, eng = null, heli = null, sir = null, song = null;
  const gain = (h, v) => h && h.gain && (h.gain.gain.value = v);
  // optional model slots (put your GLBs in assets/models/): elevator.glb, hatch.glb, boss.glb (lab), house_interior.glb; news video: assets/video/news.mp4
  async function slot(file, size, byHeight = false) { try { const r = await cloneGLB('models/' + file); return r ? { o: normalise(r.scene, size, byHeight), anims: r.anims || [], scene: r.scene } : null; } catch (e) { return null; } }
  function safe(name, fn) { fsm.add(name, async (a) => { try { await fn(a); } catch (e) { console.error('Finale ' + name, e); fx.set(0); wh.style.opacity = 0; busy = false; g.locked = false; g.input.setEnabled(true); } }); }
  const css = document.createElement('style'); css.textContent = '#fh{position:fixed;inset:0;z-index:7;pointer-events:none;color:#fff;font-family:sans-serif}#fh .o{position:absolute;left:50%;top:14%;transform:translateX(-50%);background:#0009;padding:6px 14px;border-radius:6px;font-size:14px;direction:rtl}#fw{position:fixed;inset:0;background:#fff;opacity:0;z-index:8;pointer-events:none}#fcr{position:fixed;inset:0;z-index:80;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:sans-serif;text-align:center;padding:16px}#fcr h1{font-size:28px;margin:0}#fcr p{margin:0;font-size:16px;direction:rtl}#fcr button{margin-top:14px;padding:10px 22px;font-size:16px;background:#222;color:#fff;border:1px solid #888;border-radius:8px}#ftv{position:fixed;left:50%;bottom:12%;transform:translateX(-50%);width:78%;max-width:520px;background:#0b1830e8;border:2px solid #6af;border-radius:6px;padding:10px;z-index:7;direction:rtl;text-align:center;color:#fff;font:15px sans-serif}#ftv b{display:block;color:#f66;margin-bottom:4px}';
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'fh'; hud.hidden = true; hud.innerHTML = '<div class="o"></div>'; document.body.appendChild(hud);
  const wh = document.createElement('div'); wh.id = 'fw'; document.body.appendChild(wh);
  const obj = (t) => { const e = hud.querySelector('.o'); e.textContent = t || ''; e.style.display = t ? '' : 'none'; };
  const flash = (to, sec) => { const f = +wh.style.opacity || 0; return fsm.anim(sec, (p) => { wh.style.opacity = f + (to - f) * p; }); };
  let newsTV = null; // canvas overlay drawn on the TV screen (final scene)
  function makeNewsTV(X, z, screen) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 576; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); let txt = null, t0 = 0;
    const wrap = (t, w) => { const ws = t.split(' '), ls = []; let l = ''; for (const x of ws) { const n = l ? l + ' ' + x : x; if (cx.measureText(n).width > w && l) { ls.push(l); l = x; } else l = n; } l && ls.push(l); return ls; };
    const draw = (dt) => { t0 += dt; cx.fillStyle = txt ? '#0b1a33' : '#0a0e16'; cx.fillRect(0, 0, 1024, 576); if (txt) { cx.fillStyle = '#b3261e'; cx.fillRect(0, 0, 1024, 90); cx.direction = 'rtl'; cx.textAlign = 'right'; cx.fillStyle = '#fff'; cx.font = 'bold 54px sans-serif'; cx.fillText(FT.news, 990, 64); cx.font = '40px sans-serif'; cx.fillStyle = '#f2f2f2'; const ls = wrap(txt, 940); ls.forEach((l, i) => cx.fillText(l, 990, 160 + i * 62)); cx.fillStyle = '#ffffff22'; for (let y = 0; y < 576; y += 4) cx.fillRect(0, y, 1024, 1); cx.fillStyle = '#ffffff0d'; cx.fillRect(0, (t0 * 120) % 576, 1024, 30); } else { for (let i = 0; i < 400; i++) { cx.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.25 + ')'; cx.fillRect(Math.random() * 1024, Math.random() * 576, 6, 3); } } tex.needsUpdate = true; };
    screen.updateWorldMatrix(true, false); const bb = new THREE.Box3().setFromObject(screen), sz = bb.getSize(new V()), c = bb.getCenter(new V()); const pl = new THREE.Mesh(new THREE.PlaneGeometry(sz.x * 0.94, sz.y * 0.94), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(c.x, c.y, bb.max.z + 0.012); FG.add(pl); draw(0); tk.push(draw); return { show: (t) => { txt = t; } }; }
  async function say(name, text, fb = 3, tv) { const h = name && audio.play(name, { channel: 'voice', vol: 1 }), d = Math.max(fb, h && h.duration ? h.duration : 0); let b = null; g.subs.clear();
    if (tv && newsTV) newsTV.show(text); else if (tv) { b = document.createElement('div'); b.id = 'ftv'; b.innerHTML = '<b>' + FT.news + '</b>' + text; document.body.appendChild(b); } else g.subs.show(ar(text), d + 0.3);
    await W(d + 0.3); b && b.remove(); tv && newsTV && newsTV.show(null); h && h.stop && h.stop(0.1); g.subs.clear(); }
  // ---- scene helpers
  function open(bgc, fog, ambI) { fx.set(1); wh.style.opacity = 0; g.locked = true; g.setPlaying(true); g.frozen = false; ui.show(true); const h = $('#p4'); h && (h.hidden = true); const h3 = $('#p3'); h3 && (h3.hidden = true); world.show('p4'); g.interact.clear(); close(); FG = new THREE.Group(); world.scene.add(FG); cols = []; tk = []; world.cols = cols;
    const sc = world.scene; sc.background = new THREE.Color(bgc); sc.fog = new THREE.FogExp2(bgc, fog); world.amb.intensity = ambI; world.moon.intensity = 0.6; player.root.visible = false; g.camera.parent !== player.pivot && player.pivot.add(g.camera); player.speedMul = 1; hud.hidden = false; busy = false;
    g.hooks.push(function fh(dt) { if (!FG) { const i = g.hooks.indexOf(fh); i >= 0 && g.hooks.splice(i, 1); return; } for (const f of tk) f(dt); }); }
  function close() { if (FG) { world.scene.remove(FG); disposeTree(FG); FG = null; } cols = []; tk = []; g.interact.clear(); }
  const box = (w, h, d, c, x, y, z, col = false, em) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c, em)); m.position.set(x, y, z); FG.add(m); if (col) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), IV); k.position.set(x, y, z); FG.add(k); cols.push(k); } return m; };
  const spawn = (x, z, yaw) => player.spawn(x, 0, z, yaw, 0);
  const green = (X, Z, r = 150) => { box(r * 2, 0.5, r * 2, 0x1f5a25, X, -0.25, Z, true); };
  async function guardAt(x, z, yaw) { const r = await cloneGLB('models/guard.glb'); let o; if (r) o = normalise(r.scene, 1.85, true); else { o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 0.4), lam(0x223322)); o.position.y = 0.9; } const w = new THREE.Group(); w.add(o); w.position.set(x, 0, z); w.rotation.y = yaw; FG.add(w); return w; }
  const wait4 = (fn) => fsm.until(fn);
  const use = (pos, label, fn, range = 3) => { let d = false; g.interact.add({ pos: () => pos, range, label: () => label, enabled: () => !d && !busy, onUse: () => { d = true; fn(); } }); };

  // ================= TRAIN
  safe('f_train', async () => { const X = 1300; g.save({ k: 'f', s: 'f_train' }); audio.stopAll && audio.stopAll(); open(0x07090f, 0.02, 1.3); busy = true;
    // platform strip along -z, train on the right (x+4.5), doors every 6m
    box(14, 0.5, 120, 0x555a60, X, -0.25, -40, true); box(1, 6, 120, 0x333, X - 7, 3, -40, true); box(1, 6, 120, 0x333, X + 7.2, 3, -40, true); box(14, 0.3, 120, 0x222, X, 6, -40);
    for (let i = 0; i < 12; i++) { const L = new THREE.PointLight(0xffe0a0, 7, 22); L.position.set(X, 5.3, 8 - i * 10); FG.add(L); box(1.2, 0.1, 0.3, 0xffffff, X, 5.9, 8 - i * 10, false, 0xffffff); }
    const tr = new THREE.Group(); FG.add(tr); const tb = (w, h, d, c, x, y, z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c, e)); m.position.set(x, y, z); tr.add(m); return m; };
    tb(3.2, 3.4, 70, 0x8a1c1c, X + 5.5, 2.1, -70); tb(3.3, 0.5, 70, 0x222222, X + 5.5, 0.6, -70); for (let i = 0; i < 10; i++) tb(0.05, 0.8, 2, 0x9fd0ff, X + 3.88, 2.4, -42 - i * 6, 0x335577);
    const tcol = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 70), IV); tcol.position.set(X + 5.5, 2.1, -70); FG.add(tcol); cols.push(tcol);
    // opening in train wall at z=-40 (door) -> replace collider with 2 pieces
    cols.pop(); FG.remove(tcol); const piece = (z0, z1) => { const k = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, z1 - z0), IV); k.position.set(X + 5.5, 2.1, (z0 + z1) / 2); FG.add(k); cols.push(k); }; piece(-105, -42); piece(-38, -35);
    const dl = tb(0.1, 2.6, 2, 0x3a3a40, X + 3.85, 1.5, -41), dr = tb(0.1, 2.6, 2, 0x3a3a40, X + 3.85, 1.5, -39);
    const lamp = new THREE.PointLight(0xffffff, 14, 12); lamp.position.set(X + 4.5, 3, -40); FG.add(lamp);
    player.spawn(X, 0, 4, 0, 0); g.locked = false; g.input.setEnabled(true); g.input.lock(); player.speedMul = 1.25; world.bounds = { min: new V(X - 6, -20, -100), max: new V(X + 4.4, 50, 10) };
    const gs = []; for (let i = 0; i < 2; i++) gs.push(await guardAt(X - 1 + i * 2, 24 + i * 3, Math.PI)); const sp = [4.1, 3.7]; let caught = false, board = false;
    tk.push((dt) => { if (board) return; gs.forEach((q, i) => { const dx = player.pos.x - q.position.x, dz = player.pos.z - q.position.z, d = Math.hypot(dx, dz) || 1; q.position.x += dx / d * sp[i] * dt; q.position.z += dz / d * sp[i] * dt; q.rotation.y = Math.atan2(dx, dz); if (d < 1.2 && !caught) caught = true; }); });
    await fx.fade(0, 1); obj(FT.o_run); audio.play('p4_siren', { channel: 'sfx', vol: 0.4 });
    while (true) { await wait4(() => caught || player.pos.z < -37.5 && player.pos.x > X + 2.4); if (!caught) break; caught = false; g.locked = true; obj(FT.caught); await fx.fade(1, 0.5); audio.play('p4_takedown', { channel: 'sfx' }); player.spawn(X, 0, 4, 0, 0); gs.forEach((q, i) => q.position.set(X - 1 + i * 2, 0, 24 + i * 3)); g.locked = false; await fx.fade(0, 0.5); obj(FT.o_run); }
    board = true; busy = true; g.locked = true; g.input.setEnabled(false); obj(null); gs.forEach((q) => { q.visible = true; }); const f0 = player.pos.clone(), f1 = new V(X + 5.5, 0, -40); await fsm.anim(1, (p) => { const v = new V().lerpVectors(f0, f1, p); player.spawn(v.x, 0, v.z, player.yaw, 0); });
    audio.play('door', { channel: 'sfx', vol: 0.9 }); await fsm.anim(1.2, (p) => { dl.position.z = -41 + p; dr.position.z = -39 - p; dl.position.z = -41 + p * 0.9; dr.position.z = -39 - p * 0.9; }); dl.position.z = -41; dr.position.z = -39; gs.forEach((q) => { q.position.set(X + 3.4, 0, -37.5); q.rotation.y = Math.PI / 2; }); player.yaw = Math.PI / 2; await W(1.2);
    await fx.fade(1, 0.8); fsm.go('f_ride'); });
  safe('f_ride', async () => { const X = 1400; open(0x05060a, 0.03, 0.9); busy = true; g.locked = true; g.input.setEnabled(false);
    box(3.4, 0.2, 16, 0x2a2a2e, X, -0.1, 0, true); box(3.4, 0.2, 5, 0x2a2a2e, X, -0.1, -10.5, true); box(3.4, 0.2, 16, 0x555560, X, 3.1, 0); box(0.2, 3.2, 16, 0x6a6a72, X - 1.7, 1.5, 0, true); box(0.2, 3.2, 16, 0x6a6a72, X + 1.7, 1.5, 0, true); box(3.4, 3.2, 0.2, 0x4a4a52, X, 1.5, 8, true);
    box(0.9, 3.2, 0.2, 0x4a4a52, X - 1.25, 1.5, -8, true); box(0.9, 3.2, 0.2, 0x4a4a52, X + 1.25, 1.5, -8, true); box(3.4, 0.6, 0.2, 0x4a4a52, X, 3, -8);
    const dl = box(0.8, 2.6, 0.12, 0x8a8e96, X - 0.4, 1.3, -8), dr = box(0.8, 2.6, 0.12, 0x8a8e96, X + 0.4, 1.3, -8), dcol = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3, 0.3), IV); dcol.position.set(X, 1.5, -8); FG.add(dcol); cols.push(dcol);
    for (let i = 0; i < 4; i++) { box(0.8, 0.9, 1.4, 0x7a2222, X - 1.2, 0.5, -5 + i * 3.2); box(0.8, 0.9, 1.4, 0x7a2222, X + 1.2, 0.5, -5 + i * 3.2); }
    const L = new THREE.PointLight(0xfff0c0, 6, 16); L.position.set(X, 2.8, 0); FG.add(L); const wins = []; for (let i = 0; i < 6; i++) wins.push(box(0.05, 0.7, 1.2, 0x223344, X + 1.58, 1.9, -6 + i * 2.4, false, 0x223344));
    player.spawn(X + 1, 0, 3, Math.PI / 2 + 0.3, 0); player.eyeDrop = 0.45; world.bounds = { min: new V(X - 1.5, -5, -12.5), max: new V(X + 1.5, 20, 7.5) }; await fx.fade(0, 1.2); eng = audio.play('engine', { channel: 'sfx', vol: 0.4, loop: true });
    let t = 0, moving = true; tk.push((dt) => { t += dt; wins.forEach((w, i) => { w.material.emissive.setHex(moving && Math.sin(t * 6 + i * 2) > 0.2 ? 0x778899 : 0x112233); }); L.intensity = 5 + (moving ? Math.sin(t * 13) * 1.2 : 0); moving && player.shake && Math.random() < 0.05 && player.shake(0.1); });
    await W(9); moving = false; await W(1); g.locked = false; g.input.setEnabled(true); g.input.lock(); player.eyeDrop = 0; obj(FT.o_exit); let go = false; use(new V(X, 1.2, -7), FT.door, () => { go = true; }, 3.2); busy = false; await wait4(() => go); busy = true; obj(null); audio.play('door', { channel: 'sfx', vol: 0.9 });
    await fsm.anim(1.4, (p) => { dl.position.x = X - 0.4 - 0.8 * p; dr.position.x = X + 0.4 + 0.8 * p; }); const i = cols.indexOf(dcol); i >= 0 && cols.splice(i, 1); busy = false; g.locked = false; g.input.setEnabled(true);
    await wait4(() => player.pos.z < -9.6); busy = true; g.locked = true; await fx.fade(1, 0.8); eng && eng.stop(1.2); eng = null; fsm.go('f_lift'); });
  safe('f_lift', async () => { const X = 1500; open(0x0a0a0c, 0.05, 1.2); box(30, 0.5, 30, 0x44484e, X, -0.25, 0, true); box(30, 0.3, 30, 0x222, X, 4, 0); const D = 6; box(5, 4, 0.2, 0x3a3e44, X, 2, -D, true); box(5, 4, 0.2, 0x3a3e44, X, 2, D - 4, true);
    // elevator cabin (models/elevator.glb, opening faces +z; falls back to boxes). Sliding door leaves are procedural so they open/close.
    const cab = [box(3, 0.2, 2.4, 0x777777, X, -0.05, 0.3), box(3, 0.2, 2.4, 0x666666, X, 2.6, 0.3), box(0.2, 2.6, 2.4, 0x888888, X - 1.2, 1.3, 0.3, true), box(0.2, 2.6, 2.4, 0x888888, X + 1.2, 1.3, 0.3, true), box(2.6, 2.6, 0.2, 0x888888, X, 1.3, -0.9, true)];
    const dl = box(0.95, 2.4, 0.06, 0x9a9ca4, X - 1.4, 1.2, 1.5), dr = box(0.95, 2.4, 0.06, 0x9a9ca4, X + 1.4, 1.2, 1.5); let ev = null;
    try { const r = await cloneGLB('models/elevator.glb'); if (r) { const k = 0.0162; r.scene.scale.setScalar(k); r.scene.position.set(X - 24 * k, -3 * k, 1.5 - 80 * k); r.scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.side = THREE.DoubleSide; } }); FG.add(r.scene); ev = { scene: r.scene }; cab.forEach((m) => { m.visible = false; }); } } catch (e) { console.warn('elevator.glb', e); }
    const L = new THREE.PointLight(0xffeecc, 8, 14); L.position.set(X, 2.6, 0); FG.add(L); const L2 = new THREE.PointLight(0xaabbff, 4, 16); L2.position.set(X, 3, 6); FG.add(L2);
    player.spawn(X, 0, 9, 0, 0); world.bounds = { min: new V(X - 14, -5, -14), max: new V(X + 14, 20, 14) }; g.locked = false; g.input.setEnabled(true); g.input.lock(); await fx.fade(0, 1); obj(FT.o_lift);     await wait4(() => player.pos.z < 0.2 && Math.abs(player.pos.x - X) < 1.1); busy = true; g.locked = true; g.input.setEnabled(false); obj(null); const p0 = player.pos.clone(); await fsm.anim(0.8, (p) => { player.spawn(p0.x + (X - p0.x) * p, 0, p0.z + (-0.3 - p0.z) * p, Math.PI * p, 0); }); audio.play('door', { channel: 'sfx', vol: 0.9 }); await fsm.anim(1.2, (p) => { dl.position.x = X - 1.4 + 0.93 * p; dr.position.x = X + 1.4 - 0.93 * p; });
    let t = 0; await fsm.anim(5, (p) => { t += 0.016; player.shake && Math.random() < 0.08 && player.shake(0.08); L.intensity = 8 - 5 * p; }); await fx.fade(1, 1.2); await W(1.5); busy = false; fsm.go('f_green'); });
  safe('f_green', async () => { const X = 1600; open(0x02070b, 0.006, 1.5); world.moon.intensity = 1.3; world.moon.position.set(X - 20, 50, 20); green(X, 0, 200);
    // iron hatch, only thing on the ground
    const hs = await slot('hatch.glb', 1.8, false); if (hs) { hs.o.position.set(X, 0, -14); FG.add(hs.o); } else { box(1.6, 0.12, 1.6, 0x2a2c30, X, 0.06, -14, false); box(0.5, 0.05, 0.08, 0x777b82, X, 0.15, -14.6); box(1.8, 0.14, 0.12, 0x3a3d42, X, 0.06, -13.2); } const hl = new THREE.PointLight(0x88aa88, 1.5, 12); hl.position.set(X, 2, -12); FG.add(hl);
    player.spawn(X, 0, 4, 0, 0); world.bounds = { min: new V(X - 190, -10, -190), max: new V(X + 190, 50, 190) }; g.locked = false; g.input.setEnabled(true); g.input.lock(); busy = false; await fx.fade(0, 2); obj(FT.o_hatch); let go = false;
    use(new V(X, 0.5, -14), FT.hatch, () => { go = true; }, 3.2); await wait4(() => go); busy = true; g.locked = true; g.input.setEnabled(false); obj(null); audio.play('door', { channel: 'sfx', vol: 1 }); await fsm.anim(1.3, (p) => { player.eyeDrop = 0.9 * p; });
    await fx.fade(1, 1); close(); hud.hidden = true; player.eyeDrop = 0; fsm.go('p4_lab'); });

  // ================= HIDE VO + SLOW-MO EXIT (called from Part4Controller)
  g.finaleHide = async () => { const h = audio.play('p4_vo_ceo', { channel: 'voice', vol: 1 }); g.subs.show(ar(FT.hide_dir), Math.max(5, h && h.duration ? h.duration : 0)); };
  g.finaleSlowmo = async () => { const sh = [0.0, 1.1, 2.4]; g.locked = true; g.input.setEnabled(false); const s = document.createElement('div'); s.style.cssText = 'position:fixed;inset:0;z-index:6;pointer-events:none;background:radial-gradient(transparent 45%,#000b);'; document.body.appendChild(s); audio.play('gun_reload', { channel: 'sfx', vol: 0.6 }); await W(0.6);
    for (let i = 0; i < 3; i++) { audio.play('gun_shot', { channel: 'sfx', vol: 1 }); player.shake && player.shake(0.5); const y0 = player.pitch, tg = i < 2 ? -0.05 : 0.12; await fsm.anim(0.25, (p) => { player.pitch = y0 + (tg - y0) * p; wh.style.opacity = (1 - p) * 0.35; }); await W(i < 2 ? 0.9 : 1.2); }
    s.remove(); await flash(1, 0.5); fx.set(1); };

  // ================= RAID: spotlight continuity
  safe('f_raid', async () => { const X = 1800; g.save({ k: 'f', s: 'f_raid' }); audio.stopAll && audio.stopAll(); open(0x010402, 0.012, 0.5); green(X, 0, 200); const hx = X, hz = 0; busy = true;
    box(2.2, 0.15, 2.2, 0x15171a, hx, 0.05, hz, false); const pit = box(1.6, 0.2, 1.6, 0x000000, hx, 0.08, hz);
    const car = (x, z, yaw) => { const c = new THREE.Group(); const b = (w, h, d, col, X0, Y0, Z0, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(col, e)); m.position.set(X0, Y0, Z0); c.add(m); }; b(2, 0.7, 4.4, 0xe8e8ee, 0, 0.7, 0); b(1.7, 0.6, 2.2, 0x222a33, 0, 1.3, -0.2); b(2, 0.1, 0.5, 0x000000, 0, 0.3, 1.8); const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), lam(0xff2222, 0xff0000)), bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), lam(0x2244ff, 0x2244ff)); r.position.set(-0.4, 1.7, -0.2); bl.position.set(0.4, 1.7, -0.2); c.add(r, bl); c.position.set(x, 0, z); c.rotation.y = yaw; FG.add(c); const pl = new THREE.PointLight(0xff2222, 18, 26); pl.position.set(x, 2.5, z); FG.add(pl); let t = Math.random() * 3; tk.push((dt) => { t += dt; const on = Math.sin(t * 9) > 0; pl.color.setHex(on ? 0xff2222 : 0x2244ff); r.material.emissive.setHex(on ? 0xff0000 : 0x000000); bl.material.emissive.setHex(on ? 0x000000 : 0x2244ff); }); };
    async function policeVehicle(x, z, yaw, file) {
      const m = await slot(file, 5.2, false), v = new THREE.Group();
      if (m) v.add(m.o);
      else { const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.35, 4.4), lam(0xdde2e8)); body.position.y = 0.75; v.add(body); }
      v.position.set(x, 0, z); v.rotation.y = yaw; FG.add(v);
      const red = new THREE.PointLight(0xff2020, 0, 18), blue = new THREE.PointLight(0x2255ff, 0, 18);
      red.position.set(-0.45, 2.0, 0); blue.position.set(0.45, 2.0, 0); v.add(red, blue);
      let phase = Math.random() * 3; tk.push((dt) => { phase += dt * 9; red.intensity = Math.sin(phase) > 0 ? 22 : 0; blue.intensity = Math.sin(phase) > 0 ? 0 : 22; });
      return v;
    }
    await Promise.all([
      policeVehicle(hx - 14, hz - 7, 1.2, 'swat_van.glb'),
      policeVehicle(hx + 13, hz - 9, -1.1, 'gendarme_car.glb'),
      policeVehicle(hx - 12, hz + 11, 2.1, 'swat_van.glb'),
      policeVehicle(hx + 15, hz + 8, -2.2, 'swat_van.glb')
    ]);
    const raidVoice = audio.play('raid_surrounded_23', { channel: 'voice', vol: 1 }); g.subs.show(ar(FT.raid_surrounded), Math.max(4, raidVoice && raidVoice.duration ? raidVoice.duration : 4));
    const pos = [[-9, -3], [-8, 4], [8, -3], [9, 4], [0, -10], [-5, 9], [6, 9]]; for (const [dx, dz] of pos) { await guardAt(hx + dx, hz + dz, Math.atan2(-dx, -dz)); }
    // helicopter
    const hel = new THREE.Group(); const hm = await slot('hind_attack_helicopter.glb', 12, false); let rot = null, rot2 = null;
    if (hm) {
      hel.add(hm.o);
      if (hm.anims[0]) { const mixer = new THREE.AnimationMixer(hm.scene); mixer.clipAction(hm.anims[0]).play(); tk.push((dt) => mixer.update(dt)); }
    } else {
      const hb = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); hel.add(m); return m; };
      hb(2.2, 2, 5.5, 0x1a1e24, 0, 0, 0); hb(0.4, 0.4, 5, 0x1a1e24, 0, 0.4, 5); hb(0.1, 1.2, 0.8, 0x1a1e24, 0, 1, 7.4);
      rot = hb(11, 0.06, 0.3, 0x0a0a0a, 0, 1.3, 0); rot2 = hb(0.3, 0.06, 11, 0x0a0a0a, 0, 1.3, 0);
    }
    hel.position.set(hx - 30, 28, hz - 40); FG.add(hel);
    const sp = new THREE.SpotLight(0xffffff, 900, 120, 0.24, 0.35, 1); sp.position.set(0, -0.8, -1); const tg = new THREE.Object3D(); FG.add(tg); sp.target = tg; hel.add(sp);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); FG.add(cone);
    const tgt = new V(hx - 30, 0, hz + 30); const aim = () => { tg.position.copy(tgt); const a = hel.position.clone().add(new V(0, -0.8, -1)), d = tgt.clone().sub(a), L = d.length(); cone.position.copy(a).addScaledVector(d, 0.5); cone.scale.set(1, L / 60, 1); cone.quaternion.setFromUnitVectors(new V(0, -1, 0), d.normalize()); };
    let t = 0; tk.push((dt) => { t += dt; if (rot) rot.rotation.y += dt * 30; if (rot2) rot2.rotation.y += dt * 30; aim(); }); aim();
    // player emerges at the hatch, looking out
    player.spawn(hx, 0, hz, Math.PI, 0); player.eyeDrop = 0.9; world.bounds = { min: new V(X - 60, -10, -60), max: new V(X + 60, 50, 60) }; g.locked = true; g.input.setEnabled(false); wh.style.opacity = 1; fx.set(0);
    heli = audio.play('p4_heli', { channel: 'sfx', vol: 0.9, loop: true }); sir = audio.play('p4_siren', { channel: 'sfx', vol: 0.6, loop: true }); await W(0.3); const e0 = 0.9; flash(0, 2.5); await fsm.anim(2.5, (p) => { player.eyeDrop = e0 * (1 - p); });
    // helicopter beam sweeps over the ground toward the hatch, continuing the white exit light
    const h0 = hel.position.clone(), h1 = new V(hx - 6, 20, hz + 12), t0 = tgt.clone(); await fsm.anim(6, (p) => { const q = p * p * (3 - 2 * p); hel.position.lerpVectors(h0, h1, q); tgt.lerpVectors(t0, new V(hx, 0, hz), q); hel.lookAt(tgt.x, 20, tgt.z); });
    await W(1.5); await flash(1, 0.8); await fx.fade(1, 0.01); await flash(0, 0.01); heli && heli.stop(0.5); heli = null; sir && sir.stop(0.4); sir = null; close(); hud.hidden = true; g.p4 && g.p4.cleanupForFinale && g.p4.cleanupForFinale(); $('#loading').classList.add('on'); fx.showCard(FT.title, ''); fsm.go('f_house'); });

  // ================= +10 HOURS: house TV (house_interior.glb slot, news video overlay, song ramp, siren stays)
  // Procedural small flat: living room + big balcony, primitive furniture, models/tv.glb in front of the sofa, news as text overlay.
  async function tvModel(X, z) {
    const r = await cloneGLB('models/tv.glb'); const grp = new THREE.Group(); let screen = null;
    if (r) { const b = new THREE.Box3().setFromObject(r.scene), sz = b.getSize(new V()), ctr = b.getCenter(new V()), k = 1.5 / (sz.x || 1); r.scene.scale.setScalar(k); r.scene.position.set(-ctr.x * k, -b.min.y * k, -ctr.z * k); grp.add(r.scene);
      r.scene.updateMatrixWorld(true); let front = 1; r.scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (/screen/i.test((o.material && o.material.name) || o.name)) { screen = o; const sb = new THREE.Box3().setFromObject(o).getCenter(new V()); const wb = new THREE.Box3().setFromObject(r.scene).getCenter(new V()); front = sb.z >= wb.z ? 1 : -1; } } });
      grp.rotation.y = front > 0 ? 0 : Math.PI; // front faces +z (the sofa)
      if (screen) screen.material = new THREE.MeshBasicMaterial({ color: 0x6f9cff, toneMapped: false }); }
    else { const m = box(1.5, 0.9, 0.1, 0x111111, 0, 0.45, 0); grp.add(m); }
    grp.position.set(X, 0.62, z); FG.add(grp); return { grp, screen }; }
  safe('f_house', async () => { const X = 2000; newsTV = null; g.save({ k: 'f', s: 'f_house' }); audio.stopAll && audio.stopAll(); open(0x050507, 0.04, 0.5); hud.hidden = true; fx.set(1); $('#loading').classList.add('on'); fx.showCard(FT.title, ''); await W(1.5);
    world.amb.intensity = 0.9; world.moon.intensity = 0.7;
    // shell: floor, ceiling, walls (balcony opening in the +x wall), collision-free (player is seated)
    box(8, 0.2, 7, 0x6b5238, X, -0.1, 0); box(8, 0.2, 7, 0xb9b2a4, X, 3, 0); box(8, 3, 0.2, 0xa89f8c, X, 1.5, -3.5); box(8, 3, 0.2, 0xa89f8c, X, 1.5, 3.5); box(0.2, 3, 7, 0xa89f8c, X - 4, 1.5, 0);
    box(0.2, 3, 1.2, 0xa89f8c, X + 4, 1.5, -2.9); box(0.2, 3, 1.2, 0xa89f8c, X + 4, 1.5, 2.9); box(0.2, 0.5, 4.6, 0xa89f8c, X + 4, 2.75, 0); // wall pieces around the wide glass door
    // balcony (big): floor, rail, posts, dark city skyline with lit windows
    box(4.5, 0.2, 7, 0x4a4a4e, X + 6.25, -0.1, 0); box(4.5, 0.06, 0.08, 0x222226, X + 6.25, 1.05, -3.45, false); box(0.08, 0.06, 7, 0x222226, X + 8.5, 1.05, 0); box(4.5, 0.06, 0.08, 0x222226, X + 6.25, 1.05, 3.45);
    for (let i = -3; i <= 3; i++) box(0.05, 1, 0.05, 0x222226, X + 8.5, 0.5, i * 1.15); box(0.05, 1.1, 0.05, 0x222226, X + 6.25, 0.55, 3.45);
    for (let i = 0; i < 14; i++) { const h = 8 + ((i * 37) % 17), z = -26 + i * 4, w = 3 + (i % 3); box(w, h, 3, 0x0c0e14, X + 24 + (i % 4) * 4, h / 2 - 2, z); for (let k = 0; k < 6; k++) if ((i + k) % 3) box(0.5, 0.6, 0.05, 0xffd890, X + 22.4 + (i % 4) * 4, 1 + k * 1.2, z + ((k * 7) % 5) - 2, false, 0xffc060); }
    // furniture (primitive): sofa, rug, coffee table, TV stand, lamp, plant, shelf
    box(3.4, 0.01, 2.4, 0x5a2a2a, X, 0.01, 0.4); box(2.4, 0.45, 0.95, 0x3a4a6a, X, 0.28, 1.9); box(2.4, 0.55, 0.25, 0x3a4a6a, X, 0.72, 2.3); box(0.22, 0.65, 0.95, 0x34425e, X - 1.3, 0.35, 1.9); box(0.22, 0.65, 0.95, 0x34425e, X + 1.3, 0.35, 1.9);
    box(1.2, 0.04, 0.6, 0x2b2118, X, 0.42, 0.3); for (const dx of [-0.5, 0.5]) for (const dz of [-0.2, 0.2]) box(0.05, 0.4, 0.05, 0x2b2118, X + dx, 0.2, 0.3 + dz);
    box(1.9, 0.6, 0.6, 0x2b2118, X, 0.3, -2.6); box(0.3, 1.4, 0.3, 0x333333, X - 3.4, 0.7, -2.9); box(0.34, 0.3, 0.34, 0xffe2a8, X - 3.4, 1.5, -2.9, false, 0xffc878); box(0.4, 0.4, 0.4, 0x5a3a22, X + 3.3, 0.2, -2.9); box(0.5, 0.7, 0.5, 0x1f5a2a, X + 3.3, 0.7, -2.9); box(0.35, 1.7, 1.4, 0x3a2a1c, X - 3.7, 0.85, 1.2);
    { const tv = await tvModel(X, -2.6); if (tv.screen) { tv.grp.updateMatrixWorld(true); newsTV = makeNewsTV(X, -2.6, tv.screen); } }
    const tl = new THREE.PointLight(0x6699ff, 5, 7); tl.position.set(X, 1.1, -1.8); FG.add(tl); const lm = new THREE.PointLight(0xffd9a0, 3.5, 9); lm.position.set(X - 3.4, 1.8, -2.6); FG.add(lm); const mn = new THREE.PointLight(0x8aa8ff, 2, 14); mn.position.set(X + 6, 3, 0); FG.add(mn); let t = 0; tk.push((dt) => { t += dt; tl.intensity = 5 + Math.sin(t * 7) * 1.3; });
    $('#loading').classList.remove('on'); fx.hideCard();
    // sit-down animation: stand behind the sofa, walk in, lower the eye height onto the seat, face the TV (yaw 0 looks at -z)
    world.bounds = { min: new V(X - 3.6, -5, -3), max: new V(X + 3.6, 10, 3.2) }; player.spawn(X, 0, 3.0, 0, -0.04); g.locked = true; g.input.setEnabled(false); await fx.fade(0, 1.2);
    await fsm.anim(1.8, (p) => { player.pos.z = 3.0 - 1.15 * p; }); await fsm.anim(1.4, (p) => { const e = p * p * (3 - 2 * p); player.eyeDrop = 0.72 * e; player.pos.z = 1.85 - 0.0 * e; player.pitch = -0.04 + 0.04 * e; });
    player.eyeDrop = 0.72; await W(0.6); await say('final_news_24', FT.v50, 12, true);
    await W(1.5); await say('vf51', FT.v51, 3); song = audio.play('p4_happy_song', { channel: 'ambient', vol: 0.02, loop: true }); let sv = 0.02; tk.push((dt) => { sv = Math.min(0.9, sv + dt * 0.035); gain(song, sv); });
    audio.play('p4_warm_laugh', { channel: 'sfx', vol: 0.9 }); await W(4); await fx.fade(1, 2.5); await say('vf52', FT.v52, 3); await say('vf53', FT.v53, 3); await W(1); g.clearSave(); credits(); });

  function credits() { hud.hidden = true; fx.set(0); const d = document.createElement('div'); d.id = 'fcr'; d.innerHTML = `<h1>${FT.thanks}</h1><p>${FT.thanksAr}</p><p style="margin-top:22px;font-size:20px">${FT.dev}</p><p style="font-size:13px;opacity:.8;direction:ltr">${FT.roles}</p><button>${FT.menu}</button>`; document.body.appendChild(d); d.querySelector('button').onclick = () => { song && song.stop && song.stop(0.8); sir && sir.stop && sir.stop(0.8); song = sir = null; d.remove(); close(); fx.set(0); g.toMenu(); }; }
}

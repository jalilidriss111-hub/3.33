import * as THREE from 'three';
import { P2 } from './config.js';
import { Settings } from './Settings.js';
import { Sectors, SECTORS, rngOf } from './P3Sectors.js';
import { Weapon } from './P3Weapon.js';
import { Stalker, Minors } from './P3Creatures.js';
import { Items } from './P3Items.js';
import { disposeTree, IS_TOUCH } from './P3Loader.js';
import { T, tx, ITEM_NAMES } from './P3Text.js';
const V = THREE.Vector3, $ = (s) => document.querySelector(s);
// PART 3 — "Abandoned Sector": chase + 2nd crash, streamed sectors, sprint/hide, stalker, pistol, 30 items, hints, kill cutscenes, checkpoints.
export function registerPart3(g) {
  const { fsm, fx, ui, audio, world, player } = g, W = (s) => fsm.wait(s);
  const P = { active: false, busy: false, idx: 0, hp: 100, stam: 100, charge: 1, hidden: null, sprintBtn: false, fireQ: false, reloadQ: false, t: 0, prog: 0, hintLv: 0, cp: null, wallDone: false, chase: false, dead: false, seed: 1, rng: null, noiseT: 0, endGate: false };
  const sectors = new Sectors(g), weapon = new Weapon(g), stalker = new Stalker(g), minors = new Minors(g), items = new Items(g); g.p3 = { P, sectors, items, weapon, stalker };
  // ---------------- HUD (built once)
  const hud = document.createElement('div'); hud.id = 'p3'; hud.hidden = true;
  hud.innerHTML = '<div id="p3bars"><i id="p3hp"><b></b></i><i id="p3st"><b></b></i><span id="p3ammo"></span></div><div id="p3bag"></div><div id="p3msg" class="tx"></div><div id="p3hurt"></div><div id="p3hide"></div>' +
    '<div id="p3btns"><button class="hb" id="p3fire" aria-label="fire"><svg viewBox="0 0 24 24"><path d="M3 9h12l2-2h4v4h-3l-1 5h-4l-1-3H8l-1 5H3z"/></svg></button><button class="hb" id="p3rel" aria-label="reload"><svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 11-5 5H5a7 7 0 107-7z"/></svg></button><button class="hb" id="p3run" aria-label="sprint"><svg viewBox="0 0 24 24"><path d="M13 5a2 2 0 110-4 2 2 0 010 4zM9 22l2-7-3-3 1-5 4 1 2 3h4v2h-5l-2-3-1 3 3 3v6h-2v-5l-2-2-1 7z"/></svg></button></div>' +
    '<div id="p3pad" hidden><div class="box"><h3></h3><input id="p3code" inputmode="numeric" maxlength="4" autocomplete="off"><div class="row2"><button id="p3ok">OK</button><button id="p3no"></button></div></div></div><div id="p3note" hidden><div class="box"><p class="tx"></p><button id="p3nx"></button></div></div>';
  document.body.appendChild(hud); weapon.hud = $('#p3ammo');
  const msg = (txt, sec = 3.2) => { const e = $('#p3msg'); e.textContent = txt; e.classList.add('on'); clearTimeout(msg.t); msg.t = setTimeout(() => e.classList.remove('on'), sec * 1000); };
  const setObj = (txt) => { ui.okey = null; ui.obj.textContent = txt ? '› ' + txt : ''; ui.obj.classList.toggle('on', !!txt); };
  const press = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); if (P.active && !g.paused) on(); }); const u = () => { b.classList.remove('on'); off && off(); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, u)); };
  press('#p3fire', () => { P.fireQ = true; }); press('#p3rel', () => { P.reloadQ = true; }); press('#p3run', () => { P.sprintBtn = !P.sprintBtn; $('#p3run').classList.toggle('lit', P.sprintBtn); });
  $('#game').addEventListener('mousedown', (e) => { if (e.button === 0 && P.active && g.input.device === 'pc' && g.input.locked && !g.paused) P.fireQ = true; });
  const noteEl = $('#p3note'); $('#p3nx').onclick = () => { noteEl.hidden = true; g.locked = false; g.input.setEnabled(true); g.input.lock(); };
  const showNote = (txt) => { noteEl.querySelector('p').textContent = txt; $('#p3nx').textContent = tx(T.close); noteEl.hidden = false; g.input.setEnabled(false); g.input.unlock(); };
  const updBag = () => { const parts = Object.entries(items.bag).filter(([k]) => !k.startsWith('note')).map(([k, n]) => tx(ITEM_NAMES[k] || ITEM_NAMES.note) + (n > 1 ? ' ×' + n : '')); $('#p3bag').textContent = parts.join(' · '); };
  const bars = () => { $('#p3hp b').style.width = Math.max(0, P.hp) + '%'; $('#p3st b').style.width = Math.max(0, P.stam) + '%'; };
  const progress = () => { P.prog = P.t; P.hintLv = 0; };
  items.onAmmo = (n) => { weapon.addAmmo(n); msg('+' + n); }; items.onHeal = (n) => { P.hp = Math.min(100, P.hp + n); bars(); msg(tx(T.healed)); }; items.onBatt = () => { P.charge = Math.min(1, P.charge + 0.5); msg(tx(T.batt)); };
  items.onNote = (n) => showNote(items.noteText(n)); items.onGet = () => { progress(); setTimeout(updBag, 0); };
  // ---------------- helpers
  const camPos = () => g.camera.getWorldPosition(new V()), camDir = () => g.camera.getWorldDirection(new V());
  const fwd = () => new V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const mood = (def) => { const sc = world.scene, c = 0x080b10; sc.background = new THREE.Color(c); sc.fog = new THREE.FogExp2(c, def.fog * (IS_TOUCH ? 1.15 : 1)); world.amb.intensity = 1.1; world.moon.intensity = 0.7; world.moon.position.set(-30, 50, 20); };
  const noise = (r) => stalker.hear(player.pos, r);
  function hurt(n) { if (P.dead || P.busy) return; P.hp -= n; bars(); const h = $('#p3hurt'); h.style.opacity = 0.55; setTimeout(() => { h.style.opacity = 0; }, 160); player.shake(0.3); audio.play('growl', { channel: 'sfx', vol: 0.35 }); if (P.hp <= 0) kill('corridor'); }
  const makeCp = (pos = player.pos, yaw = player.yaw) => { P.cp = { idx: P.idx, pos: pos.clone(), yaw }; };
  // ---------------- sector flow
  async function enter(idx, first) { // load (or take preloaded) -> activate -> populate -> spawn
    const s = await sectors.build(idx, rngOf(P.seed + idx * 101)); P.idx = idx; P.cur = s; const rng = rngOf(P.seed * 7 + idx * 13); sectors.activate(s); mood(s.def); items.setup(s, idx, rng); minors.setup(s, rng); minors.alive = true;
    g.interact.clear(); player.spawn(s.start.x, 0, s.start.z, -Math.PI / 2, 0); player.lastGround = world.settle(player.pos, 6) || 0; player.pos.y = player.lastGround; player.root.visible = false;
    for (const h of s.hides) g.interact.add({ pos: () => new V(h.pos.x, player.pos.y + 1, h.pos.z), range: 1.9, label: () => tx(P.hidden === h ? T.leave : T.hide), onUse: () => toggleHide(h) });
    if (s.def.need.length || s.def.locker) g.interact.add({ pos: () => new V(s.gateX - 1.4, player.pos.y + 1, s.gateZ), range: 3.8, enabled: () => !s.doorOpen && s.def.need.length > 0, label: () => tx(T.gate), onUse: () => useGate(s) });
    if (s.def.locker) g.interact.add({ pos: () => new V(s.lockerPos.x, player.pos.y + 1, s.lockerPos.z), range: 2.2, enabled: () => !items.has('master_key'), label: () => tx(T.locker), onUse: () => useLocker() });
    P.wallDone = false; P.chase = false; P.endGate = false; stalker.despawn(); stalker.scripted = false; await stalker.load();
    if (idx >= 2) { const wp = s.waypoints[Math.floor(rng() * s.waypoints.length)] || s.gate; stalker.spawn(wp, 'patrol'); }
    makeCp(); setObj(tx(T.obj[s.def.id])); progress(); updBag(); bars(); g.save({ k: 'p3', idx, mag: weapon.mag, reserve: weapon.reserve }); if (!first) msg(tx(T.safe), 2.5); }
  async function advance() {
    if (P.busy) return; P.busy = true; g.locked = true; const next = P.idx + 1; const wasChase = P.chase; audio.play('door', { channel: 'sfx', vol: 0.9 }); await fx.fade(1, 0.6); stalker.despawn(); minors.clear(); items.clear(); P.hidden = null; $('#p3hide').classList.remove('on');
    if (next >= SECTORS.length) return finish(); $('#loading').classList.add('on'); await enter(next); $('#loading').classList.remove('on'); g.locked = false; await fx.fade(0, 0.9); P.busy = false; if (wasChase) msg(tx(T.safe), 3); }
  async function finish() { P.active = false; setObj(''); fx.showCard(tx(T.end), tx(T.endsub)); await W(5); fx.hideCard(); g.toMenu(); }
  function useGate(s) { const miss = items.missing(s.def.need); if (miss.length) { const names = [...new Set(miss)].map((k) => { const n = miss.filter((x) => x === k).length; return tx(ITEM_NAMES[k]) + (n > 1 ? ' ×' + n : ''); }); msg(tx(T.needs) + names.join('، '), 4); return; }
    audio.play('door', { channel: 'sfx' }); sectors.openGate(s); msg(tx(T.opened)); makeCp(); progress(); if (P.idx === SECTORS.length - 1) P.endGate = true; setObj(''); }
  function useLocker() { if (!items.has('hammer')) { msg(tx(T.hammer), 4); return; } $('#p3pad h3').textContent = tx(T.code); $('#p3no').textContent = tx(T.close); $('#p3code').value = ''; $('#p3pad').hidden = false; g.input.setEnabled(false); g.input.unlock(); setTimeout(() => $('#p3code').focus(), 50); }
  $('#p3ok').onclick = () => { if ($('#p3code').value === items.code) { $('#p3pad').hidden = true; items.add('master_key'); audio.play('pickup_item', { channel: 'sfx' }); updBag(); progress(); msg(tx(ITEM_NAMES.master_key), 4); g.input.setEnabled(true); g.input.lock(); setObj(tx(T.hint1).replace(/.*/, '') + tx(ITEM_NAMES.master_key) + ' → ' + tx(T.gate)); } else { msg(tx(T.wrong)); noise(24); } };
  $('#p3no').onclick = () => { $('#p3pad').hidden = true; g.input.setEnabled(true); g.input.lock(); };
  // ---------------- hiding
  function toggleHide(h) { if (P.busy) return; if (P.hidden === h) { P.hidden = null; const f = new V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); player.pos.set(h.pos.x + f.x * 1.1, player.pos.y, h.pos.z + f.z * 1.1); $('#p3hide').classList.remove('on'); audio.play('door', { channel: 'sfx', vol: 0.4 }); return; }
    P.hidden = h; const f = new V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); player.pos.set(h.pos.x - f.x * 0.05, player.pos.y, h.pos.z - f.z * 0.05); player.yaw = h.yaw + Math.PI; player.vel.set(0, 0, 0); $('#p3hide').classList.add('on'); audio.play('door', { channel: 'sfx', vol: 0.4 }); }
  // ---------------- shooting
  function shoot() { if (!weapon.fire()) return; const o = camPos(), d = camDir(); d.x += (Math.random() - 0.5) * 0.01; d.y += (Math.random() - 0.5) * 0.01; d.normalize(); const wh = world.hit(o, d, 80), wd = wh ? wh.distance : 80; noise(45);
    const m = minors.hitTest(o, d, wd); let sd = 1e9; if (stalker.state !== 'off' && !stalker.scripted) { const c = stalker.pos.clone().add(new V(0, 1.1, 0)), to = c.clone().sub(o), t = to.dot(d); if (t > 0 && t < wd && to.addScaledVector(d, -t).length() < 0.8) sd = t; }
    if (m && m.dist < sd) minors.damage(m.d, 1); else if (sd < wd) stalker.stagger(1.5); }
  // ---------------- per-frame
  const ctx = { pl: player.pos, hidden: false, hideAt: null, waypoints: [], stalk: 1, onChase: () => { progress(); }, onCatch: (k) => kill(k === 'closet' ? 'corner' : null) };
  let rPrev = false;
  function tick(dt) {
    if (!P.active) return; P.t += dt; const s = P.cur; if (!s || P.busy) { weapon.update(dt); return; } const pl = player.pos;
    sectors.update(dt, pl); items.update(dt, pl); minors.update(dt, pl, hurt); ctx.hidden = !!P.hidden; ctx.hideAt = P.hidden ? P.hidden.pos : null; ctx.waypoints = s.waypoints; ctx.stalk = P.chase ? 0.9 : 1; stalker.update(dt, ctx); weapon.update(dt);
    // sprint / stamina
    const k = g.input.keys, mv = g.input.getMove(), moving = Math.hypot(mv.x, mv.y) > 0.2, want = (k.has('ShiftLeft') || k.has('ShiftRight') || P.sprintBtn) && moving && !P.hidden; if (!moving && P.sprintBtn) { P.sprintBtn = false; $('#p3run').classList.remove('lit'); }
    if (want && P.stam > 0 && !P.tired) { P.stam -= 14 * dt; player.speedMul = 1.85; if (P.stam <= 0) { P.tired = true; msg(tx(T.tired), 2); } P.noiseT -= dt; if (P.noiseT <= 0) { P.noiseT = 0.6; noise(13); } }
    else { player.speedMul = P.hidden ? 0 : (P.tired ? 0.8 : 1); P.stam = Math.min(100, P.stam + (moving ? 6 : 14) * dt); if (P.tired && P.stam > 30) P.tired = false; if (moving && !P.hidden) { P.noiseT -= dt; if (P.noiseT <= 0) { P.noiseT = 1; noise(4.5); } } }
    // weapon input
    if (P.fireQ) { P.fireQ = false; shoot(); } const rk = k.has('KeyR'); if ((P.reloadQ || (rk && !rPrev)) && !P.hidden) { weapon.reload(); P.reloadQ = false; } rPrev = rk; weapon.show(!P.hidden && !P.endCut);
    // flashlight charge
    if (g.inv.flashOn) { P.charge -= dt / 220; if (P.charge <= 0) { P.charge = 0; g.inv.flashOn = false; g.updateFlash(); } else g.flash.intensity = 70 * Math.min(1, P.charge * 5) * (P.charge < 0.12 && Math.random() < 0.25 ? 0.2 : 1); }
    bars();
    // events: wall break, gate crossing, preload
    if (s.def.wall && !P.wallDone && pl.x > s.start.x + (s.gateX - s.start.x) * 0.45) wallBreak(s);
    if (pl.x > s.gateX + 1.6 && s.doorOpen) { if (P.endGate) finish(); else advance(); return; }
    if (!IS_TOUCH && P.idx + 1 < SECTORS.length && pl.x > s.gateX - 35 && !sectors.pend[P.idx + 1]) sectors.build(P.idx + 1, rngOf(P.seed + (P.idx + 1) * 101));
    // progressive hints
    if (P.t - P.prog > 70 * (P.hintLv + 1) && !P.chase) { hint(s); P.hintLv++; P.prog = P.t - 70 * P.hintLv; }
  }
  function hint(s) { const lv = P.hintLv % 3;
    if (lv === 0) msg(tx(T.hint0), 5); else if (lv === 1) { const miss = [...new Set(items.missing(s.def.need))].map((k) => tx(ITEM_NAMES[k])); msg(tx(T.hint1) + (miss.join('، ') || tx(T.opened)), 6); }
    else { const need = new Set(s.def.need.concat(['hammer'])); let best = null, bd = 1e9; for (const i of items.list) { if (i.taken) continue; const id = i.sp.id.replace(/\d+$/, ''); if (!(need.has(id) || i.sp.kind === 'note')) continue; const d = i.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = i; } }
      if (best) { const dx = best.pos.x - player.pos.x, dz = best.pos.z - player.pos.z, a = Math.round(((Math.atan2(dx, -dz) + 6.2832) % 6.2832) / 1.5708) % 4; msg(tx(T.hint2) + tx(T.dirs)[a] + ' (' + Math.round(bd) + 'm)', 6); } else msg(tx(T.hint0), 5); } }
  // ---------------- wall-break ambush (tunnel)
  async function wallBreak(s) { P.wallDone = true; P.busy = true; makeCp(player.pos.clone().add(new V(-6, 0, 0))); P.cp.pos.y = player.pos.y; const side = s.bbox.min.z + 1.2, wx = player.pos.x + 7; g.locked = true;
    const br = [], bm = new THREE.MeshStandardMaterial({ color: 0x3a342f, roughness: 1 }); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, 0.3), bm); m.position.set(wx + (Math.random() - 0.5) * 2.5, 0.5 + Math.random() * 2.2, side); m.userData.v = new V((Math.random() - 0.5) * 3, 1 + Math.random() * 3, 3 + Math.random() * 4); world.scene.add(m); br.push(m); }
    audio.play('wall_break', { channel: 'sfx', vol: 1, pos: new V(wx, 1.5, side) }); player.shake(1.2); const lt = new THREE.PointLight(0xff5533, 14, 16, 2); lt.position.set(wx, 2, side + 1); world.scene.add(lt);
    stalker.spawn(new V(wx, player.pos.y, side + 0.5), 'stalk'); stalker.scripted = true; stalker.yaw = Math.PI * 0.0; await stalker.load(); stalker.obj.visible = true;
    await fsm.anim(0.9, (p) => { for (const m of br) { m.position.addScaledVector(m.userData.v, 0.016); m.userData.v.y -= 0.3; m.rotation.x += 0.1; m.rotation.z += 0.07; } lt.intensity = 14 * (1 - p); const dx = player.pos.x - stalker.pos.x, dz = player.pos.z - stalker.pos.z; stalker.yaw = Math.atan2(dx, dz); stalker.sync(0.016, 1); });
    audio.play('stalker_roar', { channel: 'sfx', vol: 1 }); g.camera.fov += 0; msg(tx(T.run), 2.5); world.scene.remove(lt); setTimeout(() => br.forEach((m) => { world.scene.remove(m); m.geometry.dispose(); }), 3000);
    if (!s.doorOpen) sectors.openGate(s, 0.8); stalker.scripted = false; stalker.state = 'chase'; stalker.last.copy(player.pos); stalker.lost = 0; P.chase = true; P.busy = false; g.locked = false; setObj(tx(T.run)); }
  // ---------------- kill cutscenes (4 variants) + fast checkpoint restore
  async function kill(forced) { if (P.dead || !P.active) return; P.dead = true; P.busy = true; const was = P.chase; g.locked = true; g.input.setEnabled(false); P.hidden = null; $('#p3hide').classList.remove('on'); weapon.show(false); const kinds = ['bite', 'corner', 'corridor', 'breach'], k = forced || (was ? 'breach' : kinds[Math.floor(Math.random() * 4)]);
    stalker.scripted = true; await stalker.load(); stalker.obj.visible = true; const f = fwd(), pp = player.pos, cam = g.camera, S = stalker, y0 = player.yaw; const place = (v, yaw) => { S.pos.copy(v); S.yaw = yaw; S.sync(0.016, 0.5); }; const face = (v) => Math.atan2(pp.x - v.x, pp.z - v.z);
    audio.play('stalker_growl', { channel: 'sfx', vol: 1 });
    if (k === 'bite') { const a = pp.clone().addScaledVector(f, 3.2); place(a, face(a)); await fsm.anim(0.7, (p) => { const q = pp.clone().addScaledVector(f, 3.2 - 2.5 * p * p); place(q, face(q)); player.pitch = 0.2 * p; }); }
    else if (k === 'corner') { document.documentElement.style.setProperty('--vig', 1); const r = new V(f.z, 0, -f.x), a = pp.clone().addScaledVector(r, 1.1); place(a, face(a)); await W(0.35); await fsm.anim(0.35, (p) => { player.yaw = y0 - 1.3 * p; const q = pp.clone().addScaledVector(r, 1.1 - 0.5 * p); place(q, face(q)); }); document.documentElement.style.setProperty('--vig', Settings.v.vig); }
    else if (k === 'corridor') { const b = pp.clone().addScaledVector(f, -1.8); place(b, face(b)); await fsm.anim(0.9, (p) => { player.pitch = -1.2 * p; player.pos.y = Math.max(0, 0) ; cam.rotation.z = 0.6 * p; const q = pp.clone().addScaledVector(f, -1.8 + 1.4 * p); place(q, face(q)); }); cam.rotation.z = 0; }
    else { const a = pp.clone().addScaledVector(f, 2.2); place(a, face(a)); const from = pp.clone(); await fsm.anim(1.0, (p) => { player.pos.copy(from).addScaledVector(f, -2.4 * p); player.shake(0.6); player.pitch = 0.25 * Math.sin(p * 9); const q = player.pos.clone().addScaledVector(f, 2.0); place(q, face(q)); }); }
    audio.play('death_bite', { channel: 'sfx', vol: 1 }); audio.play('scream', { channel: 'sfx', vol: 0.5 }); const h = $('#p3hurt'); h.style.opacity = 0.9; player.shake(1.2); await W(0.35); await fx.fade(1, 0.25); h.style.opacity = 0; await W(0.4);
    // fast checkpoint restore: no reload, same sector
    const cp = P.cp, s = P.cur; P.hp = 100; P.stam = 100; P.tired = false; player.pitch = 0; cam.rotation.z = 0; player.spawn(cp.pos.x, cp.pos.y, cp.pos.z, cp.yaw, 0); S.despawn(); S.scripted = false; P.chase = false; const wp = s.waypoints.filter((p) => p.distanceTo(cp.pos) > 30); if (P.idx >= 2) S.spawn(wp[0] || s.gate, 'patrol'); else if (s.def.wall) P.wallDone = false;
    P.dead = false; P.busy = false; g.locked = false; g.input.setEnabled(true); g.input.lock(); progress(); await fx.fade(0, 0.8); }
  // ---------------- STATE: opening chase (continues the drive from Part 2) + second crash
  const mkTree = () => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 4, 7).translate(0, 2, 0), new THREE.MeshStandardMaterial({ color: 0x2a1d14 })), new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 8).translate(0, 6, 0), new THREE.MeshStandardMaterial({ color: 0x102a17, roughness: 1 }))); return t; };
  const C3 = { trees: [], tree: null }, glow = new THREE.PointLight(0x8fa0c0, 1.8, 16, 1); glow.position.set(0, 0.1, 0.2);
  fsm.add('p3_chase', async () => {
    const { R, at } = g.p2, gc = R.gcar, cam = g.camera; R.driving = true; R.watch = false; R.target = 24; R.crashed = false; R.fov0 = R.fov0 || cam.fov; C3.on = true; C3.crash = false; C3.blur = 0;
    for (let i = 0; i < 26; i++) { const t = mkTree(); world.scene.add(t); C3.trees.push({ o: t, s: R.s + 10 + i * 6, side: i % 2 ? 1 : -1 }); }
    await W(5.5); audio.play('sar5a', { channel: 'voice', vol: 1 }); R.shake = 0.5; await W(2.2);
    R.mon.visible = true; R.mon.material.opacity = 1; if (R.monMix) R.monMix.timeScale = 2.2; C3.mon = true; C3.gap = 13;
    await fsm.anim(0.55, (p) => { R.look.y = Math.PI * (1 - 0.8 * p); });                                                // quick glance through the rear window
    await W(2.0); audio.play('monster_roar', { channel: 'sfx', vol: 0.9 }); await fsm.anim(0.5, (p) => { R.look.y = Math.PI * (0.2 + 0.8 * p); }); C3.blur = 0.5;
    await W(2.6); C3.blur = 1; audio.play('stalker_growl', { channel: 'sfx', vol: 0.8 }); await W(1.6);
    // lunge: the monster leaps over the car to land ahead
    audio.play('stalker_roar', { channel: 'sfx', vol: 1 }); const sj = R.s; C3.mon = false; const land = () => at(R.s + 14, R.lat).p; const from = R.mon.position.clone();
    await fsm.anim(0.8, (p) => { const q = from.clone().lerp(land(), p); q.y = 1.2 + Math.sin(p * Math.PI) * 4; R.mon.position.copy(q); });
    R.shake = 1; audio.play('skid', { channel: 'sfx', vol: 1 }); const crashS = R.s + 26; const ct = mkTree(); ct.scale.setScalar(1.5); const cp = at(crashS, 6.2).p; ct.position.copy(cp); world.scene.add(ct); C3.tree = { o: ct, p: cp };
    R.watch = false; C3.crash = true; await fsm.anim(1.2, (p) => { R.latT = 6.2; R.yawOff = -0.5 * p; });
    await W(0.8); if (!C3.done) { C3.done = true; crash2(); }
  }, null);
  function chaseTick(dt) { const { R, at } = g.p2; if (!C3.on) return; const cam = g.camera;
    for (const t of C3.trees) { if (t.s < R.s - 25) t.s += 156 + Math.random() * 12; const a = at(t.s, t.side * (9 + (t.s * 7 % 6))); t.o.position.copy(a.p); }
    if (C3.mon) { const a = at(R.s - C3.gap, R.lat); R.mon.position.set(a.p.x, 1.2, a.p.z); C3.gap = Math.max(7, C3.gap - dt * 0.9); }
    const b = C3.blur || 0; if (b > 0) { cam.fov = R.fov0 + Math.sin(performance.now() / 120) * 2.5 * b; cam.updateProjectionMatrix(); R.look.z = Math.sin(performance.now() / 300) * 0.05 * b; R.shake = Math.max(R.shake, 0.25 * b); document.documentElement.style.setProperty('--vig', Math.min(0.97, 0.75 + 0.2 * b)); if (!IS_TOUCH) $('#fx').style.backdropFilter = `blur(${(b * 2.2).toFixed(1)}px)`; }
    if (C3.crash && C3.tree && !C3.done) { const car = R.veh, f = new V(Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y)).multiplyScalar(2).add(car.position); if (f.distanceTo(C3.tree.p) < 2.4) { C3.done = true; crash2(); } } }
  async function crash2() { const { R } = g.p2; R.driving = false; R.v = 0; R.shake = 2; audio.engine(false); audio.play('crash', { channel: 'sfx', vol: 1 }); setTimeout(() => audio.play('scream', { channel: 'sfx', vol: 0.8 }), 400); g.camera.fov = R.fov0; g.camera.updateProjectionMatrix(); $('#fx').style.backdropFilter = ''; document.documentElement.style.setProperty('--vig', Settings.v.vig); C3.blur = 0; R.mon.visible = false;
    await W(0.9); await fx.fade(1, 0.5); fsm.go('p3_arrive'); }
  // ---------------- STATE: arrival at the Abandoned Sector (exit the wreck, title card, load first sector)
  fsm.add('p3_arrive', async (sv) => {
    const { R } = g.p2; fx.set(1); C3.on = false; C3.done = false; for (const t of C3.trees) { world.scene.remove(t.o); disposeTree(t.o); } C3.trees = []; if (C3.tree) { world.scene.remove(C3.tree.o); C3.tree = null; }
    if (world.car) world.car.visible = false; if (R.gcar) R.gcar.visible = false; R.cam = false; if (g.camera.parent !== player.pivot) { g.camera.parent && g.camera.parent.remove(g.camera); player.pivot.add(g.camera); } g.camera.position.set(0, 0, 0); g.camera.rotation.set(0, 0, 0);
    if (world.roadGroup) { world.roadGroup.visible = false; disposeTree(world.roadGroup); } world.freeIndoor && world.freeIndoor(); sectors.pend = {}; P.seed = (Date.now() % 100000) + 1; items.reset(P.seed); P.hp = 100; P.stam = 100; P.charge = 1; P.tired = false; P.dead = false; P.busy = true; P.t = 0;
    g.renderer.setPixelRatio(IS_TOUCH ? 1 : g.dpr()); g.setPlaying(true); g.frozen = false; g.locked = true; g.input.setEnabled(false); ui.show(true); hud.hidden = false; fx.showCard(tx(T.title), tx(T.sub));
    $('#loading').classList.add('on'); await weapon.load(); weapon.mag = sv ? sv.mag : 12; weapon.reserve = sv ? sv.reserve : 12; weapon.sync(); await enter(sv ? sv.idx : 0, true); $('#loading').classList.remove('on'); g.inv.equipped = 'flashlight'; g.inv.flashOn = true; g.updateFlash(); Object.assign(g.flash, { distance: 38, decay: 1, angle: 0.62, intensity: 70 }); if (!glow.parent) g.camera.add(glow);
    audio.startAmbient(); await W(3.2); fx.hideCard(); P.active = true; await fx.fade(0, 1.6); g.locked = false; g.input.setEnabled(true); g.input.lock(); P.busy = false; msg(tx(T.hint0), 4);
  });
  g.hooks.push(chaseTick); g.hooks.push(tick);
  g.resetters.push(() => { P.active = false; P.busy = false; P.hidden = null; C3.on = false; hud.hidden = true; $('#p3pad').hidden = true; $('#p3note').hidden = true; $('#p3hide').classList.remove('on'); player.speedMul = 1; P.sprintBtn = false; glow.parent && glow.parent.remove(glow); Object.assign(g.flash, { distance: 22, decay: 1.2, angle: 0.5 }); weapon.show(false); stalker.despawn(); minors.clear(); items.clear(); for (const k in sectors.pend) { const p = sectors.pend[k]; p.then((s) => s && sectors.release(s)); } sectors.pend = {}; sectors.cur = null;
    for (const t of C3.trees) { world.scene.remove(t.o); } C3.trees = []; if (C3.tree) { world.scene.remove(C3.tree.o); C3.tree = null; } $('#fx').style.backdropFilter = ''; setObj(''); g.resize(); });
}

import * as THREE from 'three';
import { P2 } from './config.js';
import { Settings } from './Settings.js';
import { Sectors, SECTORS, rngOf } from './P3Sectors.js';
import { Weapon } from './P3Weapon.js';
import { Stalker, Minors } from './P3Creatures.js';
import { Items, buildP3 } from './P3Items.js';
import { ITEMS } from './items.js';
import { disposeTree, IS_TOUCH } from './P3Loader.js';
import { T, tx, ITEM_NAMES } from './P3Text.js';
import { t as tr } from './i18n.js';
const V = THREE.Vector3, $ = (s) => document.querySelector(s);
// PART 3 — "Abandoned Sector": chase + 2nd crash, streamed sectors, sprint/hide, stalker, pistol, 30 items, hints, kill cutscenes, checkpoints.
export function registerPart3(g) {
  const { fsm, fx, ui, audio, world, player } = g, W = (s) => fsm.wait(s);
  const P = { active: false, busy: false, idx: 0, hp: 100, stam: 100, charge: 1, hidden: null, sprintBtn: false, fireQ: false, reloadQ: false, t: 0, prog: 0, hintLv: 0, cp: null, wallDone: false, chase: false, dead: false, seed: 1, rng: null, noiseT: 0, endGate: false };
  const sectors = new Sectors(g), weapon = new Weapon(g), stalker = new Stalker(g), minors = new Minors(g), items = new Items(g); g.p3 = { P, sectors, items, weapon, stalker };
  // ---------------- HUD (built once)
  const hud = document.createElement('div'); hud.id = 'p3'; hud.hidden = true;
  hud.innerHTML = '<div id="p3bars"><i id="p3hp"><b></b></i><i id="p3st"><b></b></i><span id="p3ammo"></span></div><div id="p3msg" class="tx"></div><div id="p3hurt"></div><div id="p3hide"></div>' +
    '<div id="p3btns"><button class="hb" id="p3fire" aria-label="fire"><svg viewBox="0 0 24 24"><path d="M3 9h12l2-2h4v4h-3l-1 5h-4l-1-3H8l-1 5H3z"/></svg></button><button class="hb" id="p3rel" aria-label="reload"><svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 11-5 5H5a7 7 0 107-7z"/></svg></button><button class="hb" id="p3run" aria-label="sprint"><svg viewBox="0 0 24 24"><path d="M13 5a2 2 0 110-4 2 2 0 010 4zM9 22l2-7-3-3 1-5 4 1 2 3h4v2h-5l-2-3-1 3 3 3v6h-2v-5l-2-2-1 7z"/></svg></button></div>' +
    '<div id="p3pad" hidden><div class="box"><h3></h3><div id="p3disp"></div><div class="keys">' + [1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map((k) => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div><div class="row2"><button id="p3no"></button></div></div></div><div id="p3note" hidden><div class="box"><p class="tx"></p><button id="p3nx"></button></div></div>';
  document.body.appendChild(hud); weapon.hud = $('#p3ammo'); Object.assign(ITEMS, Object.fromEntries(['hammer', 'wrench', 'valve', 'cable', 'fuse', 'keycard', 'power_key', 'master_key', 'pistol'].map((k) => [k, { model: null, size: 0.18, rot: [0, 0, 0], p3: buildP3 }]))); g.inv.nameFn = (id) => (ITEM_NAMES[id.replace(/X?\d+$/, '')] ? items.name(id) : tr('it_' + id)); g.inv.onChange = () => gunSync();
  const msg = (txt, sec = 3.2) => { const e = $('#p3msg'); e.textContent = txt; e.classList.add('on'); clearTimeout(msg.t); msg.t = setTimeout(() => e.classList.remove('on'), sec * 1000); };
  const setObj = (txt) => { ui.okey = null; ui.obj.textContent = txt ? '› ' + txt : ''; ui.obj.classList.toggle('on', !!txt); };
  const press = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); if (P.active && !g.paused) on(); }); const u = () => { b.classList.remove('on'); off && off(); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, u)); };
  press('#p3fire', () => { P.fireQ = true; }); press('#p3rel', () => { P.reloadQ = true; }); press('#p3run', () => { P.sprintBtn = !P.sprintBtn; $('#p3run').classList.toggle('lit', P.sprintBtn); });
  $('#game').addEventListener('mousedown', (e) => { if (e.button === 0 && P.active && P.gunOn && g.input.device === 'pc' && g.input.locked && !g.paused) P.fireQ = true; });
  const noteEl = $('#p3note'); $('#p3nx').onclick = () => { noteEl.hidden = true; g.locked = false; g.input.setEnabled(true); g.input.lock(); };
  const showNote = (txt) => { noteEl.querySelector('p').textContent = txt; $('#p3nx').textContent = tx(T.close); noteEl.hidden = false; g.input.setEnabled(false); g.input.unlock(); };
  const updBag = () => {}; const gunSync = () => { const on = g.inv.has('pistol'); if (on !== P.gunOn) { P.gunOn = on; $('#p3btns').classList.toggle('gun', on); $('#p3ammo').classList.toggle('off', !on); if (on) g.save({ k: 'p3', idx: P.idx, mag: weapon.mag, reserve: weapon.reserve, gun: true }); } };
  const bars = () => { $('#p3hp b').style.width = Math.max(0, P.hp) + '%'; $('#p3st b').style.width = Math.max(0, P.stam) + '%'; };
  const progress = () => { P.prog = P.t; P.hintLv = 0; };
  items.onAmmo = (n) => { weapon.addAmmo(n); msg('+' + n); }; items.onHeal = (n) => { P.hp = Math.min(100, P.hp + n); bars(); msg(tx(T.healed)); }; items.onBatt = () => { P.charge = Math.min(1, P.charge + 0.5); msg(tx(T.batt)); };
  items.onNote = (n) => showNote(items.noteText(n)); items.onGet = (sp) => { progress(); if (sp.kind === 'gun') msg(tx(T.gun), 3); }; items.onFull = () => msg(tx(T.full), 2.5);
  // ---------------- helpers
  const camPos = () => g.camera.getWorldPosition(new V()), camDir = () => g.camera.getWorldDirection(new V());
  const fwd = () => new V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const mood = (def) => { const sc = world.scene, c = 0x080b10; sc.background = new THREE.Color(0x14203a); sc.fog = new THREE.FogExp2(0x101a2e, def.fog * (IS_TOUCH ? 1.15 : 1)); world.amb.intensity = 2.6; world.moon.intensity = 2.4; world.moon.position.set(-30, 50, 20); };
  const noise = (r) => stalker.hear(player.pos, r);
  function hurt(n) { if (P.dead || P.busy) return; P.hp -= n; bars(); const h = $('#p3hurt'); h.style.opacity = 0.55; setTimeout(() => { h.style.opacity = 0; }, 160); player.shake(0.3); audio.play('growl', { channel: 'sfx', vol: 0.35 }); if (P.hp <= 0) kill('corridor'); }
  const makeCp = (pos = player.pos, yaw = player.yaw) => { P.cp = { idx: P.idx, pos: pos.clone(), yaw }; };
  // ---------------- sector flow
  async function enter(idx, first) { // load -> activate -> populate -> spawn
    const s = await sectors.build(idx, rngOf(P.seed + idx * 101)); P.idx = idx; P.cur = s; const rng = rngOf(P.seed * 7 + idx * 13); sectors.activate(s); mood(s.def); items.setup(s, idx, rng); minors.setup(s, rng); minors.alive = true;
    g.interact.clear(); player.spawn(s.start.x, 0, s.start.z, -Math.PI / 2, 0); player.lastGround = world.settle(player.pos, 6) || 0; player.pos.y = player.lastGround; player.root.visible = false; const y1 = () => player.pos.y + 1;
    for (const h of s.hides) g.interact.add({ pos: () => new V(h.pos.x, y1(), h.pos.z), range: 1.9, label: () => tx(P.hidden === h ? T.leave : T.hide), onUse: () => toggleHide(h) });
    g.interact.add({ pos: () => new V(s.gateX - 1.4, y1(), s.gateZ), range: 4.2, enabled: () => !s.doorOpen || player.pos.x < s.gateX - 1.5, label: () => tx(s.doorOpen ? T.closeGate : T.gate), onUse: () => useGate(s) });
    g.interact.add({ pos: () => new V(s.lockerPos.x, y1(), s.lockerPos.z), range: 2.2, enabled: () => !P.gotMaster, label: () => tx(T.keycode), onUse: () => useLocker() });
    g.interact.add({ pos: () => new V(s.genPos.x, y1(), s.genPos.z), range: 2.4, enabled: () => !P.gen, label: () => tx(T.gen), onUse: () => useGen(s) });
    g.interact.add({ pos: () => new V(s.labPos.x, y1(), s.labPos.z), range: 2.6, enabled: () => !P.labOpen, label: () => tx(T.lab), onUse: () => useLab(s) });
    P.wallDone = false; P.chase = false; P.endGate = false; P.gen = false; P.labOpen = false; P.gotMaster = false; stalker.despawn(); stalker.scripted = false; await stalker.load();
    makeCp(); setObj(tx(T.obj[s.def.id])); progress(); updBag(); bars(); gunSync(); g.save({ k: 'p3', idx, mag: weapon.mag, reserve: weapon.reserve, gun: g.inv.has('pistol') }); if (!first) msg(tx(T.safe), 2.5); }
  async function advance() {
    if (P.busy) return; P.busy = true; g.locked = true; const next = P.idx + 1; const wasChase = P.chase; audio.play('door', { channel: 'sfx', vol: 0.9 }); await fx.fade(1, 0.6); stalker.despawn(); minors.clear(); items.clear(); P.hidden = null; $('#p3hide').classList.remove('on');
    if (next >= SECTORS.length) return finish(); $('#loading').classList.add('on'); await enter(next); $('#loading').classList.remove('on'); g.locked = false; await fx.fade(0, 0.9); P.busy = false; if (wasChase) msg(tx(T.safe), 3); }
  async function finish() { P.active = false; P.busy = true; setObj(''); g.locked = true; await fx.fade(1, 1.2); hud.hidden = true; weapon.show(false); fsm.go('p4_bridge'); }
  function useGate(s) { if (s.doorOpen) { audio.play('door', { channel: 'sfx', vol: 0.8 }); sectors.closeGate(s); return; }
    if (!s.paid) { const miss = items.missing(s.def.need); if (miss.length) { const names = [...new Set(miss)].map((k) => { const n = miss.filter((x) => x === k).length; return tx(ITEM_NAMES[k]) + (n > 1 ? ' ×' + n : ''); }); msg(tx(T.needs) + names.join('، '), 4); return; } s.def.need.forEach((k) => items.take(k)); s.paid = true; }
    audio.play('door', { channel: 'sfx' }); sectors.openGate(s); msg(tx(T.opened)); makeCp(); progress(); P.endGate = true; setObj(''); }
  function useGen(s) { const need = ['valve', 'wrench', 'cable'], miss = items.missing(need); if (miss.length) { msg(tx(T.genNeed), 4); return; } need.forEach((k) => items.take(k)); P.gen = true; s.genLamp.color.set(0x33ff77); audio.play('thud', { channel: 'sfx', vol: 0.8 }); msg(tx(T.genOn), 3.5); progress(); noise(30); }
  async function useLab(s) { if (!P.gen) { msg(tx(T.noPower), 3.5); return; } if (!items.has('master_key')) { msg(tx(T.needMaster), 3.5); return; } items.take('master_key'); P.labOpen = true; s.labLamp.color.set(0x33ff77); const i = s.always.indexOf(s.labDoor); if (i >= 0) s.always.splice(i, 1); audio.play('door', { channel: 'sfx' }); msg(tx(T.labOpen), 3); progress(); await fsm.anim(1.2, (p) => { s.labDoor.position.y = 1.2 + 2.5 * p; s.labDoor.updateMatrixWorld(true); }); }
  function useLocker() { if (!items.has('hammer')) { msg(tx(T.hammer), 4); return; } P.entry = ''; $('#p3disp').textContent = ''; $('#p3pad h3').textContent = tx(T.code); $('#p3no').textContent = tx(T.close); $('#p3pad').hidden = false; g.input.setEnabled(false); g.input.unlock(); }
  const unlockLocker = () => { $('#p3pad').hidden = true; items.add('master_key'); P.gotMaster = true; audio.play('pickup_item', { channel: 'sfx' }); progress(); msg(tx(ITEM_NAMES.master_key), 4); g.input.setEnabled(true); g.input.lock(); };
  $('#p3pad .keys').addEventListener('click', (e) => { const k = e.target.dataset && e.target.dataset.k; if (!k) return; if (k === '⌫') P.entry = P.entry.slice(0, -1); else if (k === 'OK') { if (P.entry === items.code) { if (!items.add('master_key')) { msg(tx(T.full)); return; } items.take('master_key'); unlockLocker(); return; } msg(tx(T.wrong)); noise(24); P.entry = ''; } else if (P.entry.length < 4) P.entry += k; $('#p3disp').textContent = P.entry; });
  $('#p3no').onclick = () => { $('#p3pad').hidden = true; g.input.setEnabled(true); g.input.lock(); };
  // ---------------- hiding
  function toggleHide(h) { if (P.busy) return; if (P.hidden === h) { P.hidden = null; const f = new V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); player.pos.set(h.pos.x + f.x * 1.1, player.pos.y, h.pos.z + f.z * 1.1); $('#p3hide').classList.remove('on'); audio.play('door', { channel: 'sfx', vol: 0.4 }); return; }
    P.hidden = h; const f = new V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); player.pos.set(h.pos.x - f.x * 0.05, player.pos.y, h.pos.z - f.z * 0.05); player.yaw = h.yaw + Math.PI; player.vel.set(0, 0, 0); $('#p3hide').classList.add('on'); audio.play('door', { channel: 'sfx', vol: 0.4 }); }
  // ---------------- shooting
  function shoot() { if (!P.gunOn || !weapon.fire()) return; const o = camPos(), d = camDir(); d.x += (Math.random() - 0.5) * 0.01; d.y += (Math.random() - 0.5) * 0.01; d.normalize(); const wh = world.hit(o, d, 80), wd = wh ? wh.distance : 80; noise(45);
    const m = minors.hitTest(o, d, wd); let sd = 1e9; if (stalker.state !== 'off' && !stalker.scripted) { const c = stalker.pos.clone().add(new V(0, 1.1, 0)), to = c.clone().sub(o), t = to.dot(d); if (t > 0 && t < wd && to.addScaledVector(d, -t).length() < 0.8) sd = t; }
    if (m && m.dist < sd) minors.damage(m.d, 1, d, m.part); else if (sd < wd) { const hy = o.y + d.y * sd; stalker.stagger(hy > 1.7 ? 3 : 1.6, d); } }
  // ---------------- per-frame
  const ctx = { pl: player.pos, hidden: false, hideAt: null, waypoints: [], stalk: 1, onChase: () => { progress(); }, onCatch: (k) => kill(k === 'closet' ? 'corner' : null) };
  let rPrev = false;
  function tick(dt) {
    if (!P.active) return; P.t += dt; const s = P.cur; if (!s || P.busy) { weapon.update(dt); return; } const pl = player.pos;
    sectors.update(dt, pl); items.update(dt, pl); minors.update(dt, pl, hurt, !!P.hidden); ctx.hidden = !!P.hidden; ctx.hideAt = P.hidden ? P.hidden.pos : null; ctx.waypoints = s.waypoints; ctx.stalk = P.chase ? 0.9 : 1; stalker.update(dt, ctx); weapon.update(dt);
    // sprint / stamina
    const k = g.input.keys, mv = g.input.getMove(), moving = Math.hypot(mv.x, mv.y) > 0.2, want = (k.has('ShiftLeft') || k.has('ShiftRight') || P.sprintBtn) && moving && !P.hidden; if (!moving && P.sprintBtn) { P.sprintBtn = false; $('#p3run').classList.remove('lit'); }
    if (want && P.stam > 0 && !P.tired) { P.stam -= 14 * dt; player.speedMul = 1.85; if (P.stam <= 0) { P.tired = true; msg(tx(T.tired), 2); } P.noiseT -= dt; if (P.noiseT <= 0) { P.noiseT = 0.6; noise(13); } }
    else { player.speedMul = P.hidden ? 0 : (P.tired ? 0.8 : 1); P.stam = Math.min(100, P.stam + (moving ? 6 : 14) * dt); if (P.tired && P.stam > 30) P.tired = false; if (moving && !P.hidden) { P.noiseT -= dt; if (P.noiseT <= 0) { P.noiseT = 1; noise(4.5); } } }
    // weapon input
    if (P.fireQ) { P.fireQ = false; shoot(); } const rk = k.has('KeyR'); if ((P.reloadQ || (rk && !rPrev)) && !P.hidden && P.gunOn) { weapon.reload(); P.reloadQ = false; } rPrev = rk; weapon.show(!P.hidden && !P.endCut && P.gunOn);
    if (s.shells) for (const q of s.shells) { const b = q.b, ins = pl.x > b.x0 - 0.3 && pl.x < b.x1 + 0.3 && pl.z > b.z0 - 0.3 && pl.z < b.z1 + 0.3; q.h.visible = !ins; q.dp.visible = !ins; }
    // flashlight charge
    if (g.inv.flashOn) { P.charge -= dt / 220; if (P.charge <= 0) { P.charge = 0; g.inv.flashOn = false; g.updateFlash(); } else { const fk = Math.min(1, P.charge * 5) * (P.charge < 0.12 && Math.random() < 0.25 ? 0.2 : 1); g.flash.intensity = 120 * fk; g.torch.intensity = 5 * fk; g.torch.distance = 20; g.flash.distance = 45; } }
    bars();
    // events: wall break, gate crossing, preload
    if (s.wb && !P.wallDone && pl.distanceTo(s.wb.pos) < 8 && Math.abs(pl.y - s.wb.pos.y) < 2) wallBreak(s);
    if (pl.x > s.gateX + 1.6 && s.doorOpen) { finish(); return; }
    
    // progressive hints
    if (P.t - P.prog > 70 * (P.hintLv + 1) && !P.chase) { hint(s); P.hintLv++; P.prog = P.t - 70 * P.hintLv; }
  }
  function hint(s) { const lv = P.hintLv % 3;
    if (lv === 0) msg(tx(T.hint0), 5); else if (lv === 1) { const miss = [...new Set(items.missing(s.def.need))].map((k) => tx(ITEM_NAMES[k])); msg(tx(T.hint1) + (miss.join('، ') || tx(T.opened)), 6); }
    else { const need = new Set(s.def.need.concat(['hammer', 'valve', 'wrench', 'cable'])); let best = null, bd = 1e9; for (const i of items.list) { if (i.taken) continue; const id = i.sp.id.replace(/\d+$/, ''); if (!(need.has(id) || i.sp.kind === 'note')) continue; const d = i.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = i; } }
      if (best) { const dx = best.pos.x - player.pos.x, dz = best.pos.z - player.pos.z, a = Math.round(((Math.atan2(dx, -dz) + 6.2832) % 6.2832) / 1.5708) % 4; msg(tx(T.hint2) + tx(T.dirs)[a] + ' (' + Math.round(bd) + 'm)', 6); } else msg(tx(T.hint0), 5); } }
  // ---------------- wall-break ambush (tunnel)
  async function wallBreak(s) { P.wallDone = true; P.busy = true; const wb = s.wb; makeCp(player.pos.clone()); P.cp.pos.y = player.pos.y; g.locked = true; const i = s.always.indexOf(wb.m); if (i >= 0) s.always.splice(i, 1); wb.m.visible = false;
    const br = [], bm = new THREE.MeshStandardMaterial({ color: 0x8d9195, roughness: 1 }); for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, 0.3), bm); m.position.set(wb.pos.x, 0.4 + Math.random() * 2.4, wb.pos.z + (Math.random() - 0.5) * 2.4); m.userData.v = new V(-(2 + Math.random() * 4), 1 + Math.random() * 3, (Math.random() - 0.5) * 3); world.scene.add(m); br.push(m); }
    audio.play('wall_break', { channel: 'sfx', vol: 1, pos: wb.pos.clone().setY(1.5) }); player.shake(1.2); const lt = new THREE.PointLight(0xff5533, 14, 16, 2); lt.position.set(wb.pos.x - 1, 2, wb.pos.z); world.scene.add(lt);
    stalker.spawn(wb.inside.clone().setY(0.08), 'stalk'); stalker.scripted = true; await stalker.load(); stalker.obj.visible = true;
    await fsm.anim(1.1, (p) => { for (const m of br) { m.position.addScaledVector(m.userData.v, 0.016); m.userData.v.y -= 0.35; m.rotation.x += 0.1; m.rotation.z += 0.07; } lt.intensity = 14 * (1 - p); stalker.pos.lerp(wb.pos.clone().setY(0.08), 0.03); const dx = player.pos.x - stalker.pos.x, dz = player.pos.z - stalker.pos.z; stalker.yaw = Math.atan2(dx, dz); stalker.sync(0.016, 1.5); });
    audio.play('stalker_roar', { channel: 'sfx', vol: 1 }); msg(tx(T.run), 2.5); world.scene.remove(lt); setTimeout(() => br.forEach((m) => { world.scene.remove(m); m.geometry.dispose(); }), 3500);
    stalker.scripted = false; stalker.state = 'chase'; stalker.last.copy(player.pos); stalker.lost = 0; P.chase = true; P.busy = false; g.locked = false; setObj(tx(T.run)); }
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
    const cp = P.cp, s = P.cur; P.hp = 100; P.stam = 100; P.tired = false; player.pitch = 0; cam.rotation.z = 0; player.spawn(cp.pos.x, cp.pos.y, cp.pos.z, cp.yaw, 0); S.despawn(); S.scripted = false; P.chase = false; const wp = s.waypoints.filter((p) => p.distanceTo(cp.pos) > 25); if (P.wallDone) S.spawn(wp[0] || s.gate, 'patrol');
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
    $('#loading').classList.add('on'); await weapon.load(); weapon.mag = sv ? sv.mag : 12; weapon.reserve = sv ? sv.reserve : 12; weapon.sync(); await enter(sv ? Math.min(sv.idx | 0, SECTORS.length - 1) : 0, true); $('#loading').classList.remove('on'); g.inv.clear(); g.inv.add('flashlight'); if (sv && sv.gun) g.inv.add('pistol'); g.inv.equipped = 'flashlight'; g.inv.flashOn = true; g.updateFlash(); gunSync(); Object.assign(g.flash, { distance: 38, decay: 1, angle: 0.62, intensity: 70 }); if (!glow.parent) g.camera.add(glow);
    audio.startAmbient(); await W(3.2); fx.hideCard(); P.active = true; await fx.fade(0, 1.6); g.locked = false; g.input.setEnabled(true); g.input.lock(); P.busy = false; msg(tx(T.hint0), 4);
  });
  g.hooks.push(chaseTick); g.hooks.push(tick);
  g.resetters.push(() => { P.gunOn = false; $('#p3btns').classList.remove('gun'); $('#p3ammo').classList.add('off'); P.active = false; P.busy = false; P.hidden = null; C3.on = false; hud.hidden = true; $('#p3pad').hidden = true; $('#p3note').hidden = true; $('#p3hide').classList.remove('on'); player.speedMul = 1; P.sprintBtn = false; glow.parent && glow.parent.remove(glow); Object.assign(g.flash, { distance: 22, decay: 1.2, angle: 0.5 }); weapon.show(false); stalker.despawn(); minors.clear(); items.clear(); for (const k in sectors.pend) { const p = sectors.pend[k]; p.then((s) => s && sectors.release(s)); } sectors.pend = {}; sectors.cur = null;
    for (const t of C3.trees) { world.scene.remove(t.o); } C3.trees = []; if (C3.tree) { world.scene.remove(C3.tree.o); C3.tree = null; } $('#fx').style.backdropFilter = ''; setObj(''); g.resize(); });
}

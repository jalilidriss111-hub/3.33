import * as THREE from 'three';
import { A, C, S, VIDEO, CIN, P2 } from './config.js';
import { decorateCar } from './Part2Controller.js';
import { t } from './i18n.js';
const $ = (s) => document.querySelector(s);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Part 1 story as FSM states: menu -> cinema -> bedroom(+morning) -> night -> outside -> drive -> end
export function registerStory(g) {
  const { fsm, fx, subs, ui, audio, world, player, inv } = g; const W = (s) => fsm.wait(s); const H = (p) => world.H(p.x, 0, p.z);
  const place = (p, yaw, pitch) => { const v = H(p); v.y = 0; player.spawn(v.x, 0, v.z, yaw, pitch); };
  const flags = () => g.flags;

  fsm.add('menu', async () => { g.setPlaying(false); });

  fsm.add('cinema', async () => {
    g.setPlaying(false); fx.set(1); $('#loading').classList.add('on'); $('#loadBar').style.width = '5%'; g.frozen = true;
    await g.assets.preload(['house', 'player', 'phone', 'car_key', 'flashlight', 'cinema', 'fridge', 'table'], (p) => { $('#loadBar').style.width = 5 + p * 90 + '%'; });
    await world.ensureHouse(); await world.ensureCinema(); await world.ensureProps(); player.loadBody(await g.assets.model('player')); $('#loading').classList.remove('on');
    if (world.cinemaOK) { // 3D cinema: player seated, film plays on the real screen
      world.show('cinema'); world.mood('cinema'); g.setPlaying(true); ui.show(false); g.input.setEnabled(false); g.locked = true; player.root.visible = false;
      player.spawn(CIN.seat.x, CIN.seat.y - player.pivot.position.y, CIN.seat.z, Math.PI, 0.03);
    }
    await fx.fade(0, 1.5); if (world.cinFP) world.cinFP.play(); await W(9); if (world.cinFP) { world.cinFP.stop(); world.cinScr.material.map = null; world.cinScr.material.needsUpdate = true; } await W(2);                                        // empty flickering screen, then the laugh
    audio.play('growl', { channel: 'sfx', vol: 0.5 }); audio.play('cinema_laugh', { channel: 'sfx' }); await W(2.6); await fx.fade(1, 1.2);
    $('#cut').classList.remove('on'); player.root.visible = true; fsm.go('bedroom');
  });

  fsm.add('bedroom', async () => {
    world.show('house'); world.mood('night'); g.frozen = false; g.setPlaying(true); g.locked = true; ui.show(false); ui.clock('03:33 AM'); audio.startAmbient();
    const b = H(A.bedLie); player.spawn(b.x, 0, b.z, 0, 1.15); player.eyeDrop = 0.85; g.input.setEnabled(false);
    await fx.fade(0, 2.5); await g.say(1);
    await Promise.all([g.say(2), fsm.anim(3, (p) => { player.eyeDrop = 0.85 * (1 - p); player.pitch = 1.15 * (1 - p); const s = H(A.bedStand); player.pos.z = b.z + (s.z - b.z) * p; })]);
    ui.wakePhone(true); await g.say(3); ui.wakePhone(false); await fx.fade(1, 1.2); ui.clock('');
    // morning
    world.mood('morning'); place(A.bedStand, 0, 0); g.locked = false; ui.show(true); g.input.setEnabled(true); g.input.lock();
    fx.showCard(t('c_morning'), '07:30 AM'); await W(2); fx.hideCard(); await fx.fade(0, 1.2);
    ui.objective('living'); await fsm.until(() => d2(player.pos, H(A.living)) < 2.6);
    ui.objective('tv'); const sp = world.H(A.tvScreen.x, 0, A.tvScreen.z);
    const tv = g.interact.add({ pos: () => sp, range: 5, label: () => t('tv_on'), enabled: () => !g.tv.isOn, onUse: () => { g.tv.on(1.4); flags().tvOn = true; } });
    await fsm.until(() => flags().tvOn); g.interact.remove(tv);
    ui.objective('tvclose'); await fsm.until(() => d2(player.pos, sp) < 2.6); ui.objective(null);
    await g.say(4); await fx.fade(1, 1.2); g.tv.off(); fsm.go('night');
  });

  fsm.add('resume', async (sv) => { // continue from the saved checkpoint
    g.setPlaying(false); fx.set(1); $('#loading').classList.add('on'); $('#loadBar').style.width = '5%'; g.frozen = true; const night = sv.k === 'night';
    await g.assets.preload(night ? ['house', 'player', 'phone', 'car_key', 'flashlight', 'fridge', 'table'] : ['player'], (p) => { $('#loadBar').style.width = 5 + p * 90 + '%'; });
    if (night) { await world.ensureHouse(); await world.ensureProps(); } player.loadBody(await g.assets.model('player')); $('#loading').classList.remove('on');
    if (night) { world.show('house'); g.frozen = false; g.setPlaying(true); ui.show(true); g.input.setEnabled(true); g.input.lock(); player.root.visible = true; }
    fsm.go(night ? 'night' : sv.k === 'road' ? 'road' : sv.k === 'p3' ? 'p3_arrive' : sv.k === 'p4' ? 'p4_lab' : sv.k === 'f' && sv.s ? sv.s : 'village', sv); });

  fsm.add('night', async () => {
    g.save({ k: 'night' });
    world.mood('night'); inv.clear(); g.interact.clear(); place(A.nightSpawn, Math.PI, 0); g.locked = false; g.tv.off(); flags().pickups = false;
    fx.showCard(t('c_evening'), '09:12 PM'); await W(2); fx.hideCard(); await fx.fade(0, 1.2);
    const tt = world.tableTop.clone(); flags().sofa = false; flags().fOpen = false;
    ui.objective('table'); g.interact.add({ pos: () => tt, range: 3, label: () => t('put_items'), enabled: () => !flags().sofa, onUse: async () => { flags().sofa = true;
      audio.play('pickup', { channel: 'sfx' }); await g.spawnItem('phone', tt.clone().add(new THREE.Vector3(-0.12, 0.01, 0)), () => flags().pickups); await g.spawnItem('car_key', tt.clone().add(new THREE.Vector3(0.12, 0.01, 0.05)), () => flags().pickups); } });
    await fsm.until(() => flags().sofa);
    g.tv.on(1.4); await W(3); // news bulletin starts, then the player is asked to bring food
    ui.objective('food'); const fr = world.fridge;
    g.interact.add({ pos: () => fr.front, range: 2.6, label: () => t('open_fridge'), enabled: () => !flags().fOpen, onUse: async () => { flags().fOpen = true; audio.play('door', { channel: 'sfx', vol: 0.6 }); await world.fridgeOpen(); await g.spawnItem('food', fr.shelf); } });
    await fsm.until(() => inv.has('food'));
    ui.objective(null); await W(2.2); audio.play('thud', { channel: 'sfx', vol: 1, pos: H(A.thud).setY(1) }); g.tv.glitch(0.6); player.shake(0.6);
    ui.objective('ret'); await fsm.until(() => d2(player.pos, H(A.living)) < 3); ui.objective(null);
    await W(0.8); await g.say(5); await W(0.8);
    audio.play('phone', { channel: 'sfx' }); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); ui.sms('sms'); await W(2); await g.say(6);
    const fl = H(A.flashlight); fl.y = world.settle(fl, 2.4); await g.spawnItem('flashlight', fl, () => flags().pickups); flags().pickups = true;
    ui.objective('pick'); await fsm.until(() => inv.has('phone') && inv.has('car_key') && inv.has('flashlight'));
    ui.objective('exit'); const dp = H(A.frontDoor);
    g.interact.add({ pos: () => dp, range: 3, label: () => t('door'), onUse: () => { flags().exit = true; } }); await fsm.until(() => flags().exit);
    ui.objective(null); g.locked = true; audio.play('door', { channel: 'sfx' }); await W(0.8); await fx.fade(1, 1.2); fsm.go('outside');
  });

  fsm.add('outside', async () => {
    g.interact.clear(); g.tv.off(); await world.ensureCity(); await world.ensureCar(); world.show('city'); world.mood('outside'); g.locked = true;
    player.spawn(C.spawn.x, 3, C.spawn.z, -Math.PI / 2, 0); const car = world.car; car.position.set(C.car.x, 0, C.car.z); car.rotation.y = C.car.yaw; car.position.y = world.settle(car.position, 20); car.visible = true;
    player.lastGround = world.settle(player.pos, 20); player.pos.y = player.lastGround; audio.startAmbient();
    await fx.fade(0, 2); g.locked = false; ui.objective('car');
    g.interact.add({ pos: () => car.position, range: 4.2, label: () => t('car'), onUse: () => { flags().enter = true; } }); await fsm.until(() => flags().enter);
    ui.objective(null); g.interact.clear(); g.locked = true; g.input.unlock(); fsm.go('drive');
  });

  const drive = { v: 0, go: false };
  fsm.add('drive', async () => {
    const car = world.car; g.frozen = true; player.root.visible = false; car.add(g.camera); decorateCar(car); g.camera.position.set(P2.seat.x, P2.seat.y, P2.seat.z); g.camera.rotation.set(0, Math.PI, 0); // car forward = +z, camera looks -z so turn it
    audio.play('car_start', { channel: 'sfx' }); await W(2.4); car.userData.hl.forEach((l) => { l.visible = true; }); drive.v = 0; drive.go = true; drive.t = 0;
    await W(6.5); await fx.fade(1, 2); drive.go = false; audio.stopAmbient(); fsm.go('road'); // straight into Part 2: no banner
  }, (dt) => { if (!drive.go) return; drive.t += dt; drive.v = Math.min(14, drive.v + 3 * dt); const car = world.car; car.translateZ(drive.v * dt); g.camera.position.y = 1.15 + Math.sin(drive.t * 9) * 0.006; });
}

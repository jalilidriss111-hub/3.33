import * as THREE from 'three';
import { Store } from './Storage.js';
import { Settings } from './Settings.js';
import { setLang, t, onLang } from './i18n.js';
import { S, A, VIDEO } from './config.js';
import { AudioUnlockManager } from './AudioUnlockManager.js';
import { AssetLoader } from './AssetLoader.js';
import { InputManager } from './InputManager.js';
import { CameraFPController } from './CameraFPController.js';
import { World } from './World.js';
import { Interactables, SubtitleManager } from './InteractSubtitles.js';
import { InventoryInspectSystem } from './InventoryInspectSystem.js';
import { TVOverlayController } from './TVOverlayController.js';
import { StateMachine } from './StateMachine.js';
import { SceneTransition } from './SceneTransition.js';
import { UI } from './UI.js';
import { PauseMenu, MainMenu } from './PauseMenu.js';
import { buildItem } from './items.js';
import { registerStory } from './Story.js';
import { registerPart2 } from './Part2Controller.js';
import { registerPart3 } from './Part3Controller.js';
import { registerPart4 } from './Part4Controller.js';
import { registerVillage } from './VillageController.js';
import { registerFinale } from './FinaleController.js';
const $ = (s) => document.querySelector(s);

export class Game {
  async boot() { window.__g = this;
    Settings.load(); setLang(Settings.v.lang); this.debug = /debug/.test(location.search);
    this.renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 400); this.scene.add(this.camera);
    this.clock = new THREE.Clock(); this.paused = false; this.playing = false; this.locked = false; this.flags = {}; this.sceneOn = false;
    this.audio = new AudioUnlockManager(Settings); this.assets = new AssetLoader(); this.input = new InputManager();
    this.fsm = new StateMachine(); this.fx = new SceneTransition(this.fsm); this.ui = new UI(); this.subs = new SubtitleManager();
    this.player = new CameraFPController(this.camera, Settings); this.scene.add(this.player.root); this.world = new World(this); this.interact = new Interactables(this.camera);
    this.inv = new InventoryInspectSystem(this); this.pauseMenu = new PauseMenu(this); this.menu = new MainMenu(this); this.tv = new TVOverlayController(this.world); this.frozen = false; this.hooks = []; this.resetters = [];
    this.flash = new THREE.SpotLight(0xfff0d0, 0, 38, 0.62, 0.5, 1); this.flash.position.set(0.12, -0.08, 0); this.flash.target.position.set(0, 0, -5); this.camera.add(this.flash, this.flash.target); this.torch = new THREE.PointLight(0xfff0d0, 0, 14, 1.3); this.torch.position.set(0, 0, 0.3); this.camera.add(this.torch);
    this.player.onJump = () => this.audio.play('jump', { channel: 'sfx' });
    this.applySettings(); addEventListener('resize', () => this.resize()); this.resize();
    this.input.on('pause', () => { if (this.playing && !this.invOpen) (this.paused ? this.resume() : this.pause()); else if (this.invOpen) this.closeInventory(); });
    this.input.on('bag', () => { if (!this.playing || this.paused) return; this.invOpen ? this.closeInventory() : this.openInventory(); });
    document.addEventListener('pointerlockchange', () => { if (!this.input.locked && this.playing && !this.paused && !this.invOpen && !this.locked && this.input.device === 'pc' && this.input.enabled) this.pause(); });
    $('#bPause').onclick = () => (this.paused ? this.resume() : this.pause()); $('#bBag').onclick = () => (this.invOpen ? this.closeInventory() : this.openInventory());
    $('#bEnd1').onclick = () => this.restart(); $('#bEnd2').onclick = () => this.toMenu();
    this.audio.onUnlock(() => { if (this.fsm.name === 'menu') this.audio.playMenuMusic(); });
    this.audio.loadAll().then(() => { if (this.audio.unlocked && this.fsm.name === 'menu' && !this.audio.menuH) this.audio.playMenuMusic(); });
    addEventListener('pointerdown', () => { const m = $('#menuVid'); if (m.paused && this.menu.open) m.play().catch(() => {}); });
    this.grain(); registerStory(this); registerPart2(this); try { registerPart4(this); } catch (e) { console.error('Part4 init failed', e); } try { registerFinale(this); } catch (e) { console.error('Finale init failed', e); } try { registerVillage(this); } catch (e) { console.error('Village init failed', e); } try { registerPart3(this); } catch (e) { console.error('Part3 init failed', e); } $('#loading').classList.remove('on');
    this.renderer.setAnimationLoop(() => this.tick()); this.toMenu(true);
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.dpr()); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  dpr() { const d = Settings.v.dpr; return d === 'auto' ? Math.min(devicePixelRatio || 1, 1.5) : Math.min(devicePixelRatio || 1, +d); }
  setShadows(on, res, spot) { const r = this.renderer, ch = r.shadowMap.enabled !== !!on, m = this.world.moon; r.shadowMap.enabled = !!on; r.shadowMap.type = THREE.PCFShadowMap; m.castShadow = !!on; if (on) { if (m.shadow.mapSize.x !== res) { m.shadow.mapSize.set(res, res); if (m.shadow.map) { m.shadow.map.dispose(); m.shadow.map = null; } } const c = m.shadow.camera; c.left = c.bottom = -32; c.right = c.top = 32; c.near = 1; c.far = 160; c.updateProjectionMatrix(); m.shadow.bias = -0.0006; if (!m.target.parent) this.scene.add(m.target); } this.flash.castShadow = !!on && !!spot; if (ch) this._shDirty = true; }
  shadowSync() { const on = !!Settings.v.shadows; this.scene.traverse((o) => { if (!o.isMesh || !o.material || o.material.visible === false) return; if (o.castShadow !== on || o.receiveShadow !== on) { o.castShadow = o.receiveShadow = on; const ms = Array.isArray(o.material) ? o.material : [o.material]; if (this._shDirty) ms.forEach((m) => { m.needsUpdate = true; }); } }); this._shDirty = false; }
  applySettings() { const v = Settings.v, st = document.documentElement.style; st.setProperty('--vig', v.vig); st.setProperty('--scan', v.scan); this.audio.applySettings(); this.renderer.toneMappingExposure = v.bright; this.camera.fov = v.fov || 75; this.camera.far = 400 * (v.viewDist || 1); this.setShadows(v.shadows, v.shadowRes || 1024, v.quality === 'ultra'); const fx = $('#fx'); fx && (fx.style.display = v.effects === false ? 'none' : ''); const fp = $('#fps'); fp && (fp.style.display = v.showFps ? '' : 'none'); this._sh = 0; this.resize(); }
  grain() { const c = $('#grain'), x = c.getContext('2d'); this._gcfg = () => { const w = Settings.v.grainRes | 0 || 160, h = Math.round(w * 9 / 16); if (c.width !== w) { c.width = w; c.height = h; this._im = x.createImageData(w, h); } }; this._gcfg(); this._gr = () => { this._gcfg(); const im = this._im, d = im.data, a = Math.round(Settings.v.grain * 255); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = Math.random() * 255; d[i + 3] = a; } x.putImageData(im, 0, 0); }; this._gt = 0; }
  tick() {
    const cap = Settings.v.fps, now = performance.now(); if (cap > 0) { if (now - (this._lt || 0) < 1000 / cap - 2) return; } this._lt = now; this._fc = (this._fc || 0) + 1; if (now - (this._f0 || 0) > 1000) { if (Settings.v.showFps) { const e = $('#fps'); e && (e.textContent = this._fc + ' FPS'); } this._fc = 0; this._f0 = now; }
    const dt = Math.min(this.clock.getDelta(), 0.05);
    { const f = this.scene.fog, vd = Settings.v.viewDist || 1; if (f && f.density !== undefined) { if (f._s !== f.density) f._b = f.density; f.density = f._b / vd; f._s = f.density; } if (Settings.v.shadows) { this._sh = (this._sh || 0) - dt; if (this._sh <= 0 || this._shDirty) { this._sh = 2.5; this.shadowSync(); } const m = this.world.moon, p = this.player.pos; m.target.position.set(p.x, 0, p.z); m.position.set(p.x - 20, 40, p.z + 10); } else if (this._shDirty) this.shadowSync(); } this._gt += dt; if (this._gt > 0.08 && !this.paused) { this._gt = 0; this._gr(); }
    if (!this.paused) { this.flashTick(dt);
      this.fsm.update(dt); this.ui.update(dt); this.subs.update(dt);
      if (this.playing) {
        if (!this.frozen) this.player.update(dt, this.input, this.world, this.locked); const tg = this.interact.update(); this.ui.prompt(tg && tg.label(), this.input.device); document.body.classList.toggle('hot', !!tg);
        if (this.input.was('interact') && !this.locked) this.interact.use(); if (this.input.was('torch')) this.inv.toggleFlash();
        this.audio.footsteps(this.player.moving && !this.locked); this.audio.updateListener(this.camera);
        if (this.debug) { const p = this.player.pos; $('#dbg').textContent = `house cm x:${(p.x / S.house).toFixed(0)} z:${(p.z / S.house).toFixed(0)}  world ${p.x.toFixed(1)},${p.y.toFixed(2)},${p.z.toFixed(1)}`; }
      }
      this.world.update(dt); if (this.tv) this.tv.update(dt); for (const f of this.hooks) f(dt);
    }
    if (this.sceneOn) this.renderer.render(this.scene, this.camera);
  }
  setPlaying(v) { this.playing = v; this.sceneOn = v; this.input.setEnabled(v && !this.paused); this.ui.show(v); if (!v) { this.ui.prompt(null); this.audio.footsteps(false); } }
  swapBattery() { const i = this.inv.slots.indexOf('battery'); if (i < 0) { this.ui.toast('batt_none'); return false; } this.inv.slots[i] = null; this.charge = 1; this.ui.toast('batt_changed'); if (this.inv.equipped === 'flashlight' && !this.inv.flashOn) { this.inv.flashOn = true; } this.inv.sel = -1; this.inv.render(); this.inv.onChange && this.inv.onChange(); return true; }
  // unified flashlight: same light + battery drain in every stage (set every frame so stage code cannot leave it off/dim)
  flashTick(dt) { const inv = this.inv, on = inv.flashOn && inv.equipped === 'flashlight'; if (this.charge === undefined) this.charge = 1; if (on) { this.charge -= dt / 240; if (this.charge <= 0) { this.charge = 0; inv.flashOn = false; this.ui.toast(inv.has('battery') ? 'batt_dead' : 'batt_none'); inv.render(); } }
    const k = on ? Math.min(1, this.charge * 6) * (this.charge < 0.1 && Math.random() < 0.25 ? 0.25 : 1) : 0; this.flash.visible = true; this.torch.visible = true; this.flash.castShadow = false; this.flash.intensity = 45 * k; this.flash.distance = 45; this.torch.intensity = 4 * k; this.torch.distance = 16; if (this.flash.parent !== this.camera) this.camera.add(this.flash, this.flash.target); if (this.torch.parent !== this.camera) this.camera.add(this.torch); }
  updateFlash() { this.flash.intensity = this.inv.flashOn ? 30 : 0; this.torch.intensity = this.inv.flashOn ? 4 : 0; }
  async ensureTV() {}
  // Audio-timed VO + subtitle; resolves when the line is done.
  async say(n, k) { const d = this.audio.vo(n); this.subs.show('s' + (k || n), d + 0.4); this._sk = false; this._sn = (this._sn || 0) + 1; const b = $('#skipBtn'); b.textContent = t('skip'); b.onclick = () => { this._sk = true; }; b.classList.add('on'); let el = 0; const f = (dt) => { el += dt; }; this.hooks.push(f);
    try { await this.fsm.until(() => el >= d + 0.5 || this._sk); } finally { this.hooks.splice(this.hooks.indexOf(f), 1); if (--this._sn <= 0) { this._sn = 0; b.classList.remove('on'); } }
    if (this._sk) { this._sk = false; this.audio.voH && this.audio.voH.stop(0.05); this.subs.clear(); } }
  // progress save (localStorage): night (Part 1 evening) < road (Part 2) < p3 sector n
  loadSave() { try { return JSON.parse(localStorage.getItem('c333')); } catch (e) { return null; } }
  clearSave() { Store.remove('c333'); }
  save(o) { try { localStorage.setItem('c333', JSON.stringify(o)); } catch (e) { /* ignore */ } Store.persist(); }
  _oldSave(o) { const rk = (x) => (x ? (x.k === 'night' ? 1 : x.k === 'road' ? 2 : 3 + (x.idx || 0)) : 0); try { if (rk(o) >= rk(this.loadSave())) localStorage.setItem('c333', JSON.stringify(o)); } catch (e) { /* ignore */ } }
  continueGame() { const s = this.loadSave(); if (!s) return this.startGame(); this.menu.show(false); this.audio.stopMenuMusic(1); this.fsm.go('resume', s); }
  pause() { if (this.paused) return; this.paused = true; this.input.setEnabled(false); this.input.unlock(); this.audio.suspend(); document.querySelectorAll('video').forEach((v) => { if (!v.paused) { v.dataset.wasPlaying = 1; v.pause(); } });
    this.pauseMenu.ctx = 'pause'; this.pauseMenu.show('pause'); }
  resume() { if (!this.paused) return; this.paused = false; this.pauseMenu.show(null); this.audio.resume(); document.querySelectorAll('video').forEach((v) => { if (v.dataset.wasPlaying) { delete v.dataset.wasPlaying; v.play().catch(() => {}); } });
    this.input.setEnabled(this.playing); this.input.lock(); this.clock.getDelta(); }
  openInventory() { this.invOpen = true; this.input.setEnabled(false); this.input.unlock(); this.inv.render(); $('#inv').classList.add('on'); }
  closeInventory() { this.inv.closeInspect(); $('#inv').classList.remove('on'); this.invOpen = false; this.input.setEnabled(this.playing && !this.paused); this.input.lock(); }
  // Items in the world
  async spawnItem(id, pos, enabled = () => true) {
    const o = await buildItem(id, this.assets); o.position.copy(pos); o.userData.prop = true; this.scene.add(o);
    const it = { pos: () => o.position, range: 2.3, label: () => t('take') + ' ' + t('it_' + id), enabled, obj: o,
      onUse: () => { if (this.inv.add(id)) { this.audio.play('pickup', { channel: 'sfx' }); this.scene.remove(o); this.interact.remove(it); } } };
    this.interact.add(it); return it;
  }
  async dropItem(id) { const f = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)), p = this.player.pos.clone().addScaledVector(f, 0.9); p.y = this.world.settle(p, this.player.pos.y + 1.5); await this.spawnItem(id, p); }
  clearRun() {
    this.audio.stopAll(); this._sn = 0; $('#skipBtn').classList.remove('on'); this.resetters.forEach((f) => f()); this.subs.clear(); this.fx.hideCard(); this.fx.set(0); this.interact.clear(); this.inv.clear(); this.flags = {}; this.frozen = false; this.ui.wakePhone(false); this.ui.objective(null); this.ui.clock('');
    $('#end').classList.remove('on'); $('#cut').classList.remove('on'); $('#cutVid').pause();
    if (this.tv) this.tv.off(); this.player.pivot.add(this.camera); this.camera.position.set(0, 0, 0); this.camera.rotation.set(0, 0, 0); this.player.root.visible = true;
    for (const o of this.scene.children.filter((c) => c.userData.prop)) this.scene.remove(o);
    if (this.world.car) this.world.car.visible = false;
  }
  toMenu(first) { this.paused = false; this.pauseMenu.show(null); this.audio.resume(); this.clearRun(); this.setPlaying(false); this.pauseMenu.ctx = 'menu'; this.input.unlock(); this.menu.show(true); this.fsm.go('menu'); if (this.audio.unlocked) this.audio.playMenuMusic(); }
  restart() { this.paused = false; this.pauseMenu.show(null); this.audio.resume(); this.clearRun(); this.startGame(true); }
  startGame() { this.charge = 1; this.clearSave(); this.menu.show(false); this.audio.stopMenuMusic(1);
    this.fsm.go('cinema'); }
}

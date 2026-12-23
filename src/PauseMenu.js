import { t, setLang, getLang, applyDOM } from './i18n.js';
import { Settings } from './Settings.js';
import { VERSION } from './config.js';
import { buildSettings } from './SettingsUI.js';
const $ = (s) => document.querySelector(s);
// Shared overlay panels (pause / settings / controls / language) used by both pause and main menu.
export class PauseMenu {
  constructor(game) {
    this.g = game; this.ctx = 'pause'; this.cur = null; this.root = $('#panels');
    buildSettings(game); this.bind(); this.langBtns();
  }
  sliders() {
    const box = $('#sliders'); const rows = [['master', 'master', 0, 1], ['menu', 'menumusic', 0, 1], ['ambient', 'ambient', 0, 1], ['voice', 'voice', 0, 1], ['sfx', 'sfx', 0, 1], ['sens', 'sens', 0.3, 2.5], ['bright', 'bright', 0.6, 1.8], ['grain', 'grain', 0, 0.6], ['grainRes', 'grainres', 60, 480], ['scan', 'scan', 0, 0.5], ['vig', 'vig', 0, 1]];
    for (const [k, lab, mn, mx] of rows) { const r = document.createElement('label'); r.className = 'row'; r.innerHTML = `<span data-i18n="${lab}"></span><input type="range" min="${mn}" max="${mx}" step="0.01">`;
      const i = r.querySelector('input'); i.value = Settings.v[k]; i.oninput = () => { Settings.set(k, +i.value); this.g.applySettings(); }; box.appendChild(r); }
    const d = document.createElement('label'); d.className = 'row'; d.innerHTML = '<span data-i18n="dprcap"></span><select><option value="auto" data-i18n="auto"></option><option value="0.75">0.75x</option><option value="1">1x</option><option value="1.5">1.5x</option><option value="2">2x</option></select>';
    const s = d.querySelector('select'); s.value = Settings.v.dpr; s.onchange = () => { Settings.set('dpr', s.value); this.g.applySettings(); }; box.appendChild(d);
    const b = document.createElement('label'); b.className = 'row'; b.innerHTML = '<span data-i18n="headbob"></span><input type="checkbox">'; const c = b.querySelector('input'); c.checked = Settings.v.bob; c.onchange = () => Settings.set('bob', c.checked); box.appendChild(b); applyDOM();
  }
  langBtns() { document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { setLang(b.dataset.lang); Settings.set('lang', b.dataset.lang); this.mark(); }; }); this.mark(); }
  mark() { document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('sel', b.dataset.lang === getLang())); }
  bind() {
    document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => this.show(b.dataset.go); });
    $('#pResume').onclick = () => this.g.resume(); $('#pRestart').onclick = () => this.g.restart(); $('#pMenu').onclick = () => this.g.toMenu();
    document.querySelectorAll('.pBack').forEach((b) => { b.onclick = () => this.show(this.ctx === 'pause' ? 'pause' : null); });
    $('#ctlText').textContent = '';
  }
  about() { $('#aboutTxt').textContent = 'قصة رعب نفسية: في الساعة 03:33 فجراً يبدأ كابوس السينما المهجورة... وتنتهي بكشف الحقيقة وإنقاذ الأطفال.\n\nA psychological horror story that begins at 03:33 AM in an abandoned cinema.\n\njaliiilx — Developer · Producer · Director · Story Writer\n' + VERSION; }
  show(name) { document.querySelectorAll('.pnl').forEach((p) => p.classList.remove('on')); this.cur = name; this.root.classList.toggle('on', !!name);
    if (name) { const p = $('#p_' + name); p.classList.add('on'); if (name === 'about') this.about(); if (name === 'settings' && this.g._renderSettings) this.g._renderSettings(); if (name === 'controls') $('#ctlText').textContent = t(document.body.dataset.device === 'touch' ? 'ctl_touch' : 'ctl_pc'); } }
}
// Main menu: keyboard / pointer navigation, menu video background, audio-unlock hint.
export class MainMenu {
  constructor(game) { this.g = game; this.el = $('#menu'); this.items = [...document.querySelectorAll('#menuList li')]; this.i = 0; $('#ver').textContent = VERSION + ' · 03:33 AM';
    this.items.forEach((li, n) => { li.onclick = () => { this.i = n; this.hl(); this.act(li.dataset.act); }; li.onmouseenter = () => { this.i = n; this.hl(); }; });
    $('#mGear').onclick = () => { this.g.audio.onUnlock(() => {}); this.g.pauseMenu.show('settings'); };
    addEventListener('keydown', (e) => { if (!this.open || game.pauseMenu.cur) return; const v = this.vis(), c = Math.max(0, v.indexOf(this.items[this.i])); if (e.code === 'ArrowDown') { this.i = this.items.indexOf(v[(c + 1) % v.length]); this.hl(); } else if (e.code === 'ArrowUp') { this.i = this.items.indexOf(v[(c + v.length - 1) % v.length]); this.hl(); } else if (e.code === 'Enter') this.act(this.items[this.i].dataset.act); });
    this.hl(); }
  vis() { return this.items.filter((li) => li.style.display !== 'none'); }
  hl() { this.items.forEach((li, n) => li.classList.toggle('sel', n === this.i)); }
  show(v) { this.open = v; this.el.classList.toggle('on', v); const has = !!this.g.loadSave(); this.items[0].style.display = has ? '' : 'none'; this.i = has ? 0 : 1; this.hl(); const m = $('#menuVid'); if (v) { m.play().catch(() => {}); } else m.pause(); }
  act(a) { this.g.audio.onUnlock(() => {});
    if (a === 'start') this.g.startGame(); else if (a === 'continue') this.g.continueGame(); else if (a === 'exit') { const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (cap && cap.exitApp) cap.exitApp(); else { window.close(); this.g.ui.toast('exit_msg'); } }
    else this.g.pauseMenu.show(a); }
}

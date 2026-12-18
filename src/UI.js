import { t, onLang } from './i18n.js';
const $ = (s) => document.querySelector(s);
// HUD helpers: objective, prompt, toast, SMS, phone, clock.
export class UI {
  constructor() { this.obj = $('#objective'); this.pr = $('#prompt'); this.ts = $('#toast'); this.sm = $('#sms'); this.ph = $('#phoneHud'); this.hud = $('#hud'); this.okey = null; this.tt = 0; this.st = 0;
    onLang(() => { if (this.okey) this.objective(this.okey); }); }
  show(v) { this.hud.hidden = !v; }
  objective(k) { this.okey = k; this.obj.textContent = k ? '› ' + t('o_' + k) : ''; this.obj.classList.toggle('on', !!k); }
  prompt(txt, device) { if (!txt) { this.pr.classList.remove('on'); return; } this.pr.textContent = (device === 'pc' ? '[E] ' : '') + txt; this.pr.classList.add('on'); }
  toast(k) { this.ts.textContent = t(k); this.ts.classList.add('on'); this.tt = 2; }
  sms(key) { $('#smsFrom').textContent = t('sms_from'); $('#smsBody').textContent = t(key); this.sm.classList.add('on'); this.st = 6; }
  phoneHud() { this.ph.classList.toggle('on'); this.pt = 4; }
  wakePhone(on) { document.getElementById('wakePhone').classList.toggle('on', on); }
  clock(txt) { const c = $('#clock'); c.textContent = txt || ''; c.classList.toggle('on', !!txt); }
  update(dt) { if (this.tt > 0 && (this.tt -= dt) <= 0) this.ts.classList.remove('on'); if (this.st > 0 && (this.st -= dt) <= 0) this.sm.classList.remove('on'); if (this.pt > 0 && (this.pt -= dt) <= 0) this.ph.classList.remove('on'); }
}

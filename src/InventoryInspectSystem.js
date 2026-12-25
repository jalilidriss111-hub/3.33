import * as THREE from 'three';
import { t, onLang } from './i18n.js';
import { buildItem } from './items.js';
const $ = (s) => document.querySelector(s);
// 4-slot backpack + Equip / 360° Inspect / Drop. Thumbnails & inspect share one small renderer.
export class InventoryInspectSystem {
  constructor(game) {
    this.g = game; this.slots = new Array(9).fill(null); this.nameFn = null; this.onChange = null; this.sel = -1; this.equipped = null; this.flashOn = false; this.thumbs = {};
    this.el = $('#inv'); this.grid = $('#slots'); this.info = $('#invInfo'); this.btns = { eq: $('#bEquip'), ins: $('#bInspect'), dr: $('#bDrop') };
    this.btns.eq.onclick = () => this.equip(); this.btns.ins.onclick = () => this.inspect(); this.btns.dr.onclick = () => this.drop(); $('#bInvClose').onclick = () => game.closeInventory();
    $('#bInspClose').onclick = () => this.closeInspect(); this.render(); onLang(() => this.render());
  }
  has(id) { return this.slots.some((s) => s === id); }
  clear() { this.slots.fill(null); this.onChange && this.onChange(); this.sel = -1; this.equipped = null; this.flashOn = false; this.g.updateFlash(); this.render(); }
  add(id) { const i = this.slots.indexOf(null); if (i < 0) { this.g.ui.toast('full'); return false; } this.slots[i] = id; this.thumb(id).then(() => this.render()); this.render(); this.onChange && this.onChange(); return true; }
  async thumb(id) { if (this.thumbs[id]) return; this.thumbs[id] = ''; const r = this.rend(); const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x444455, 2.2)); const o = await buildItem(id, this.g.assets); this.fit(sc, o, 1.1);
    r.setSize(96, 96, false); r.render(sc, this.cam); this.thumbs[id] = r.domElement.toDataURL(); }
  rend() { if (!this.r) { this.r = new THREE.WebGLRenderer({ canvas: $('#inspCanvas'), alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.cam = new THREE.PerspectiveCamera(35, 1, 0.01, 10); } return this.r; }
  fit(sc, o, dist) { sc.add(o); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length(); o.position.sub(c); this.cam.position.set(0, 0, s * dist * 1.3 + 0.05); this.cam.lookAt(0, 0, 0); return o; }
  render() {
    this.grid.innerHTML = ''; this.slots.forEach((id, i) => { const b = document.createElement('button'); b.className = 'slot' + (i === this.sel ? ' sel' : '') + (id && id === this.equipped ? ' eqd' : '');
      b.innerHTML = id ? `<img src="${this.thumbs[id] || ''}" alt=""><span>${this.nameFn ? this.nameFn(id) : t('it_' + id)}</span>` : `<em>${t('empty')}</em>`; b.onclick = () => { this.sel = i; this.render(); }; this.grid.appendChild(b); });
    const id = this.slots[this.sel]; this.info.textContent = id ? (id === this.equipped ? t('equipped') : '') : t('pickhint');
    for (const k in this.btns) this.btns[k].disabled = !id; this.btns.eq.textContent = id && id === this.equipped ? t('unequip') : t('equip');
  }
  equip() { const id = this.slots[this.sel]; if (!id) return;
    if (id === 'battery') { this.g.swapBattery(); }
    else if (id === 'flashlight') { this.equipped = this.equipped === id ? null : id; this.flashOn = this.equipped === id; this.g.updateFlash(); }
    else if (id === 'phone') { this.g.ui.phoneHud(); } else this.g.ui.toast('not_now');
    this.render(); }
  toggleFlash() { if (this.equipped !== 'flashlight') { this.g.ui.toast('no_light'); return; } if (!this.flashOn && this.g.charge <= 0) { this.g.ui.toast(this.has('battery') ? 'batt_dead' : 'batt_none'); return; } this.flashOn = !this.flashOn; this.g.updateFlash(); this.g.ui.toast(this.flashOn ? 'light_on' : 'light_off'); }
  drop() { const id = this.slots[this.sel]; if (!id) return; this.slots[this.sel] = null; if (this.equipped === id) { this.equipped = null; this.flashOn = false; this.g.updateFlash(); } this.g.dropItem(id); this.sel = -1; this.render(); this.onChange && this.onChange(); this.g.closeInventory(); }
  async inspect() {
    const id = this.slots[this.sel]; if (!id) return; const r = this.rend(); this.isc = new THREE.Scene(); this.isc.add(new THREE.HemisphereLight(0xffffff, 0x333344, 1.6)); const d = new THREE.DirectionalLight(0xffe0c0, 2.5); d.position.set(2, 3, 4); this.isc.add(d);
    this.piv = new THREE.Group(); this.isc.add(this.piv); const o = await buildItem(id, this.g.assets); this.fit(this.isc, o, 1.0); this.piv.add(o); this.isc.remove(o); this.piv.add(o); this.piv.rotation.set(0.3, 0, 0);
    { let e = $('#inspDesc'); if (!e) { e = document.createElement('p'); e.id = 'inspDesc'; $('#insp').insertBefore(e, $('#bInspClose')); } const dsc = this.g.descFn && this.g.descFn(id); e.textContent = dsc || ''; e.style.display = dsc ? '' : 'none'; }
    $('#insp').classList.add('on'); const cv = $('#inspCanvas'); const w = Math.min(420, innerWidth * 0.8, innerHeight * 0.6); r.setSize(w, w, false); cv.style.width = cv.style.height = w + 'px';
    let drag = null; cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); this.auto = false; };
    cv.onpointermove = (e) => { if (!drag) return; this.piv.rotation.y += (e.clientX - drag[0]) * 0.012; this.piv.rotation.x += (e.clientY - drag[1]) * 0.012; drag = [e.clientX, e.clientY]; };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; }; this.auto = true; this.open = true;
    const loop = () => { if (!this.open) return; if (this.auto) this.piv.rotation.y += 0.01; r.render(this.isc, this.cam); requestAnimationFrame(loop); }; loop();
  }
  closeInspect() { this.open = false; $('#insp').classList.remove('on'); }
}

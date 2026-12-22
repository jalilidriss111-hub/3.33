import * as THREE from 'three';
import { cloneGLB, normalise } from './P3Loader.js';
import { T, tx, ITEM_NAMES, NOTES } from './P3Text.js';
const V = THREE.Vector3;
// 30 items in the compound + the pistol. kind: tool|key|part|gun -> backpack (9 slots); note -> journal; ammo|medkit|battery -> instant use.
const S = (id, z, kind, model, size, extra = {}) => ({ id, z, kind, model, size, ...extra });
export const SPEC = [
  S('ammo1', 'yard', 'ammo'), S('ammo2', 'A', 'ammo'), S('ammo3', 'B', 'ammo'), S('ammo4', 'D', 'ammo'), S('ammo5', 'yard', 'ammo'), S('ammo6', 'S', 'ammo'), S('ammo7', 'C', 'ammo'),
  S('medkit1', 'yard', 'medkit', 'medkit', 0.32), S('medkit2', 'D', 'medkit', 'medkit', 0.32), S('medkit3', 'B', 'medkit', 'medkit', 0.32), S('medkit4', 'C', 'medkit', 'medkit', 0.32),
  S('battery1', 'yard', 'battery', 'battery', 0.14), S('battery2', 'A', 'battery', 'battery', 0.14), S('battery3', 'D', 'battery', 'battery', 0.14), S('battery4', 'E', 'battery', 'battery', 0.14),
  S('note0', 'yard', 'note', 'notebook', 0.22, { n: 0 }), S('note1', 'A', 'note', 'papers', 0.22, { n: 1 }), S('note2', 'D', 'note', 'papers', 0.22, { n: 2 }), S('note3', 'S', 'note', 'envelope', 0.2, { n: 3 }), S('note4', 'B', 'note', 'notebook', 0.22, { n: 4 }), S('note5', 'C', 'note', 'envelope', 0.2, { n: 5 }),
  S('hammer', 'A', 'tool'), S('wrench', 'S', 'tool'), S('valve', 'yard', 'part', 'valve', 0.4), S('cable', 'D', 'part'), S('fuse', 'B', 'part', 'fuse', 0.16), S('fuse', 'C', 'part', 'fuse', 0.16),
  S('keycard', 'E', 'key', 'keycard', 0.14), S('power_key', 'E', 'key', 'power_key', 0.16), S('master_key', 'C', 'key', 'master_key', 0.16, { hidden: true }), S('pistol', 'S', 'gun'),
];
const BAG = ['tool', 'key', 'part', 'gun'], GLBS = { fuse: ['fuse', 0.16], keycard: ['keycard', 0.14], power_key: ['power_key', 0.16], master_key: ['master_key', 0.16], valve: ['valve', 0.4], hammer: ['tools', 0.4], wrench: ['tools', 0.4], battery: ['battery', 0.16], medkit: ['medkit', 0.3], pistol: ['@pistol', 0.3] };
const gl = (id) => { const k = id.replace(/\d+$/, ''); if (GLBS[k]) return GLBS[k]; if (k.startsWith('note')) return [['notebook', 'papers', 'envelope'][(parseInt(id.replace(/\D/g, '')) || 0) % 3], 0.28]; return null; };
const gp = (m) => (m[0][0] === '@' ? `models/${m[0].slice(1)}.glb` : `models/item_${m[0]}.glb`);
const M = (c, r = 0.6, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), bx = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); return m; };
export function proc(id) { const g = new THREE.Group(); const red = 0xb02020, steel = 0x9aa0a6;
  if (id === 'hammer') g.add(bx(0.05, 0.05, 0.4, 0x8a6238), bx(0.09, 0.09, 0.18, steel, 0, 0, -0.21));
  else if (id === 'wrench') g.add(bx(0.04, 0.02, 0.32, steel), bx(0.1, 0.02, 0.08, steel, 0, 0, -0.18));
  else if (id === 'cable') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 14), M(0x7a7a80)); t.rotation.x = Math.PI / 2; const t2 = t.clone(); t2.position.y = 0.06; g.add(t, t2); }
  else if (id === 'pistol') g.add(bx(0.05, 0.07, 0.26, 0x2a2a2e), bx(0.045, 0.12, 0.07, 0x2a2a2e, 0, -0.08, 0.08));
  else if (id.startsWith('ammo')) g.add(bx(0.34, 0.2, 0.22, 0x4b5e34), bx(0.36, 0.04, 0.05, 0xe0bc28, 0, 0.04, 0));
  else g.add(bx(0.15, 0.15, 0.15, 0x9999bb)); return g; }
export async function buildP3(id) { const m = gl(id); if (m) { const r = await cloneGLB(gp(m)); if (r) return normalise(r.scene, m[1], false); } return proc(id); }
export class Items {
  constructor(g) { this.g = g; this.list = []; this.notes = []; this.code = ''; this.onGet = null; this.onFull = null; }
  count(id) { return this.g.inv.slots.filter((s) => s === id).length; }
  has(id, n = 1) { return this.count(id) >= n; }
  add(id) { return this.g.inv.add(id); }
  take(id, n = 1) { for (let k = 0; k < n; k++) { const i = this.g.inv.slots.indexOf(id); if (i >= 0) this.g.inv.slots[i] = null; } this.g.inv.sel = -1; this.g.inv.render(); this.g.inv.onChange && this.g.inv.onChange(); }
  reset(seed) { this.notes = []; let c = ''; const r = (k) => ((seed * 9301 + k * 49297) % 233280) / 233280; for (let i = 0; i < 4; i++) c += Math.floor(r(i + 3) * 10); this.code = c; }
  noteText(n) { return tx(NOTES[n]).replace('{c1}', this.code.slice(0, 2)).replace('{c2}', this.code.slice(2)); }
  name(id) { const k = id.replace(/X?\d+$/, ''); return tx(ITEM_NAMES[k] || ITEM_NAMES.note); }
  setup(sector, idx, rng) { this.clear(); const used = [];
    for (const sp of SPEC.filter((x) => !x.hidden)) { const pool = sector.zones[sp.z] || sector.spots; let p = null; for (let t = 0; t < 30 && !p; t++) { const c = pool[Math.floor(rng() * pool.length)]; if (c && used.every((u) => u.distanceTo(c) > 1.8)) p = c; } p = p || pool[0] || sector.start; used.push(p);
      this.list.push({ sp, pos: p.clone(), amount: sp.kind === 'ammo' ? 8 + Math.floor(rng() * 9) : 0, obj: null, h: null, taken: false }); } }
  clear() { for (const i of this.list) this.despawn(i); this.list = []; }
  async spawn(i) { if (i.obj || i.loading) return; i.loading = true; const sp = i.sp; let o;
    { const m = sp.model ? [sp.model, sp.size] : gl(sp.id); if (m) { const r = await cloneGLB(gp(m)); o = r ? normalise(r.scene, m[1], false) : null; } } if (!o) o = proc(sp.id.replace(/\d+$/, '')); i.loading = false; if (i.taken || !this.list.includes(i)) return;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ring.position.y = 0.02;
    const root = new THREE.Group(); root.add(ring, o); o.position.y += 0.08; root.position.copy(i.pos); root.rotation.y = Math.random() * 6; this.g.scene.add(root); i.obj = root;
    i.h = this.g.interact.add({ pos: () => i.pos.clone().setY(this.g.player.pos.y + 0.8), range: 2.1, label: () => (sp.kind === 'note' ? tx(T.read) : tx(T.take)) + ' · ' + this.name(sp.id), onUse: () => this.pickup(i) }); }
  despawn(i) { if (i.obj) { this.g.scene.remove(i.obj); i.obj = null; } if (i.h) { this.g.interact.remove(i.h); i.h = null; } }
  pickup(i) { const sp = i.sp, g = this.g; if (BAG.includes(sp.kind) && !this.add(sp.id.replace(/\d+$/, ''))) { this.onFull && this.onFull(); return; } i.taken = true; this.despawn(i); g.audio.play('pickup_item', { channel: 'sfx', vol: 0.8 }); this.onGet && this.onGet(sp, i);
    if (sp.kind === 'ammo') this.onAmmo(i.amount); else if (sp.kind === 'medkit') this.onHeal(40); else if (sp.kind === 'battery') this.onBatt(); else if (sp.kind === 'note') { this.notes.push(sp.n); this.onNote(sp.n); } }
  update(dt, pl) { for (const i of this.list) { if (i.taken) continue; const d = i.pos.distanceTo(pl); if (!i.obj && d < 30) this.spawn(i); else if (i.obj && d > 48) this.despawn(i); if (i.obj) i.obj.children[0].material.opacity = 0.18 + 0.12 * Math.sin(performance.now() / 400); } }
  missing(need) { const have = {}; this.g.inv.slots.forEach((s) => { if (s) have[s] = (have[s] || 0) + 1; }); const out = []; for (const id of need) { if (have[id] > 0) have[id]--; else out.push(id); } return out; }
}

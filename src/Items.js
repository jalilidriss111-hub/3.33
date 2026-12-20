import * as THREE from 'three';
import { cloneGLB, normalise } from './Loader.js';
import { T, tx, ITEM_NAMES, NOTES } from './text.js';
const V = THREE.Vector3;
// 30 items across 5 sectors. kind: tool | key | part | note | ammo | medkit | battery
const S = (id, s, kind, model, size, extra = {}) => ({ id, s, kind, model, size, ...extra });
export const SPEC = [
  S('bolt_cutters', 0, 'tool'), S('hammer', 0, 'tool'), S('pliers', 0, 'tool'), S('note1', 0, 'note', 'notebook', 0.22, { n: 0 }), S('ammo1', 0, 'ammo'), S('ammo2', 0, 'ammo'), S('medkit1', 0, 'medkit', 'medkit', 0.32), S('battery1', 0, 'battery', 'battery', 0.14),
  S('note2', 1, 'note', 'papers', 0.22, { n: 1 }), S('battery2', 1, 'battery', 'battery', 0.14), S('ammo3', 1, 'ammo'), S('medkit2', 1, 'medkit', 'medkit', 0.32),
  S('keycard', 2, 'key', 'keycard', 0.14), S('screwdriver', 2, 'tool'), S('fuse', 2, 'part', 'fuse', 0.16), S('fuse', 2, 'part', 'fuse', 0.16), S('note3', 2, 'note', 'papers', 0.22, { n: 2 }), S('note4', 2, 'note', 'envelope', 0.2, { n: 3 }), S('ammo4', 2, 'ammo'), S('medkit3', 2, 'medkit', 'medkit', 0.32), S('battery3', 2, 'battery', 'battery', 0.14),
  S('valve', 3, 'part', 'valve', 0.4), S('wrench', 3, 'tool'), S('power_key', 3, 'key', 'power_key', 0.16), S('cable', 3, 'part'), S('ammo5', 3, 'ammo'), S('note5', 3, 'note', 'notebook', 0.22, { n: 4 }),
  S('note6', 4, 'note', 'papers', 0.22, { n: 5 }), S('medkit4', 4, 'medkit', 'medkit', 0.32), S('master_key', 4, 'key', 'master_key', 0.16, { hidden: true }),
];
const M = (c, r = 0.6, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), bx = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); return m; };
function proc(id) { const g = new THREE.Group(); const red = 0xb02020, steel = 0x8a8f94, dark = 0x222222;
  if (id === 'bolt_cutters') { const a = bx(0.04, 0.04, 0.7, red, 0, 0, 0), b = a.clone(); a.rotation.y = 0.18; b.rotation.y = -0.18; g.add(a, b); g.add(bx(0.1, 0.05, 0.1, steel, 0, 0, -0.34)); }
  else if (id === 'hammer') { g.add(bx(0.04, 0.04, 0.38, 0x6b4a2b, 0, 0, 0), bx(0.07, 0.07, 0.16, steel, 0, 0.0, -0.2)); }
  else if (id === 'pliers') { const a = bx(0.03, 0.02, 0.22, red, 0.02, 0, 0); a.rotation.y = 0.2; const b = a.clone(); b.position.x = -0.02; b.rotation.y = -0.2; g.add(a, b, bx(0.06, 0.02, 0.07, steel, 0, 0, -0.14)); }
  else if (id === 'screwdriver') { g.add(bx(0.04, 0.04, 0.12, 0xd9a520, 0, 0, 0.06), bx(0.012, 0.012, 0.16, steel, 0, 0, -0.07)); }
  else if (id === 'wrench') { g.add(bx(0.035, 0.015, 0.3, steel), bx(0.09, 0.015, 0.07, steel, 0, 0, -0.17)); }
  else if (id === 'cable') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14), M(0x6a6a70)); t.rotation.x = Math.PI / 2; const t2 = t.clone(); t2.position.y = 0.05; g.add(t, t2); }
  else if (id.startsWith('ammo')) { g.add(bx(0.34, 0.2, 0.22, 0x3b4a2a), bx(0.36, 0.04, 0.05, 0xd9b020, 0, 0.04, 0)); }
  else g.add(bx(0.15, 0.15, 0.15, 0x8888aa)); return g; }
export class Items {
  constructor(g) { this.g = g; this.bag = {}; this.list = []; this.notes = []; this.sector = -1; this.onGet = null; this.code = ''; }
  has(id, n = 1) { return (this.bag[id] || 0) >= n; }
  add(id) { this.bag[id] = (this.bag[id] || 0) + 1; }
  reset(seed) { this.bag = {}; this.notes = []; let c = ''; const r = (k) => ((seed * 9301 + k * 49297) % 233280) / 233280; for (let i = 0; i < 4; i++) c += Math.floor(r(i + 3) * 10); this.code = c; }
  noteText(n) { return tx(NOTES[n]).replace('{c1}', this.code.slice(0, 2)).replace('{c2}', this.code.slice(2)); }
  name(id) { const k = id.replace(/X?\d+$/, ''); return tx(ITEM_NAMES[k] || ITEM_NAMES.note); }
  setup(sector, idx, rng) { this.clear(); this.sector = idx; const used = []; const pick = (pool) => { for (let t = 0; t < 30; t++) { const p = pool[Math.floor(rng() * pool.length)]; if (p && used.every((u) => u.distanceTo(p) > 5) && p.distanceTo(sector.start) > 10) { used.push(p); return p; } } return sector.spots[Math.floor(rng() * sector.spots.length)] || sector.start; };
    for (const sp of SPEC.filter((x) => x.s === idx && !x.hidden)) { const rooms = (sp.kind === 'key' || sp.kind === 'tool' || sp.kind === 'part') && sector.roomSpots.length, p = pick(rooms ? sector.roomSpots.concat(sector.spots.slice(0, 6)) : sector.spots); const amount = sp.kind === 'ammo' ? 8 + Math.floor(rng() * 9) : 0; this.list.push({ sp, pos: p.clone(), amount, obj: null, h: null, taken: false }); }
    // guarantee: every sector has at least one ammo crate (min total per run)
    if (!this.list.some((i) => i.sp.kind === 'ammo') && idx < 4) this.list.push({ sp: S('ammoX' + idx, idx, 'ammo'), pos: pick(sector.spots).clone(), amount: 10, obj: null, h: null, taken: false }); }
  clear() { for (const i of this.list) this.despawn(i); this.list = []; }
  async spawn(i) { if (i.obj || i.loading) return; i.loading = true; const sp = i.sp; let o;
    if (sp.model) { const r = await cloneGLB(`models/p3/items/${sp.model}.glb`); o = r ? normalise(r.scene, sp.size, false) : null; } if (!o) o = proc(sp.id.replace(/\d+$/, '')); i.loading = false; if (i.taken || !this.list.includes(i)) return;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ring.position.y = 0.02;
    const root = new THREE.Group(); root.add(ring, o); o.position.y += 0.08; root.position.copy(i.pos); root.rotation.y = Math.random() * 6; this.g.scene.add(root); i.obj = root;
    i.h = this.g.interact.add({ pos: () => i.pos.clone().setY(this.g.player.pos.y + 0.8), range: 2.1, label: () => (sp.kind === 'note' ? tx(T.read) : tx(T.take)) + ' · ' + this.name(sp.id), onUse: () => this.pickup(i) }); }
  despawn(i) { if (i.obj) { this.g.scene.remove(i.obj); i.obj = null; } if (i.h) { this.g.interact.remove(i.h); i.h = null; } }
  pickup(i) { const sp = i.sp, g = this.g; i.taken = true; this.despawn(i); g.audio.play('pickup_item', { channel: 'sfx', vol: 0.8 }); this.onGet && this.onGet(sp, i);
    if (sp.kind === 'ammo') this.onAmmo(i.amount); else if (sp.kind === 'medkit') this.onHeal(40); else if (sp.kind === 'battery') this.onBatt(); else if (sp.kind === 'note') { this.add(sp.id); this.onNote(sp.n); } else this.add(sp.id.replace(/\d+$/, '')); }
  update(dt, pl) { for (const i of this.list) { if (i.taken) continue; const d = i.pos.distanceTo(pl); if (!i.obj && d < 30) this.spawn(i); else if (i.obj && d > 48) this.despawn(i); if (i.obj) i.obj.children[0].material.opacity = 0.16 + 0.1 * Math.sin(performance.now() / 400); } }
  missing(need) { const have = { ...this.bag }, out = []; for (const id of need) { if (have[id] > 0) have[id]--; else out.push(id); } return out; }
}

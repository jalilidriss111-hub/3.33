import * as THREE from 'three';
import { cloneGLB, normalise, IS_TOUCH } from './P3Loader.js';
const V = THREE.Vector3;
function steer(world, pos, dir, step) { // move with simple wall avoidance (probe, then fan out)
  const o = new V(pos.x, 0.9, pos.z); for (const a of [0, 0.7, -0.7, 1.4, -1.4]) { const d = dir.clone().applyAxisAngle(new V(0, 1, 0), a); if (!world.hit(o, d, 0.9)) { pos.x += d.x * step; pos.z += d.z * step; const gy = world.groundY(pos.x, pos.y + 1.2, pos.z); if (gy !== null) pos.y = gy; return true; } } return false; }
const gait = (h, dt, spd) => { if (!h) return; h._g = (h._g || 0) + dt * (2 + spd * 3.2); const k = Math.min(1, spd); h.position.y = Math.abs(Math.sin(h._g)) * 0.07 * k; h.rotation.z = Math.sin(h._g) * 0.07 * k; h.rotation.x = 0.1 * k + Math.sin(h._g * 2) * 0.03 * k; };
function animate(mix, clips) { if (!mix || !clips || !clips[0]) return null; const a = mix.clipAction(clips[0]); a.play(); return a; }
// ---------- The Stalker: unkillable; patrol -> investigate noise -> chase -> search; bullets only stagger it.
export class Stalker {
  constructor(g) { this.g = g; this.state = 'off'; this.pos = new V(); this.yaw = 0; this.target = new V(); this.t = 0; this.last = new V(); this.lost = 0; this.wp = []; this.obj = null; this.found = false; this.scripted = false; this.catchCb = null; }
  async load() { if (this.obj) return; const m = await this.g.assets.clone('monster'), gl = await this.g.assets.model('monster'); const h = new THREE.Group();
    if (m) { const n = normalise(m, 2.3); h.add(n); if (gl && gl.animations[0]) { this.mix = new THREE.AnimationMixer(m); this.act = animate(this.mix, gl.animations); } } else h.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.5, 4, 8), new THREE.MeshStandardMaterial({ color: 0x111111 })));
    h.visible = false; this.g.scene.add(h); this.obj = h; }
  spawn(p, state = 'patrol') { this.pos.copy(p); this.state = state; this.obj.visible = true; this.t = 0; this.lost = 0; this.found = false; this.obj.position.copy(p); }
  despawn() { this.state = 'off'; if (this.obj) this.obj.visible = false; }
  hear(p, r) { if (this.state === 'off' || this.state === 'chase' || this.state === 'stun' || this.scripted) return; if (this.pos.distanceTo(p) < r) { this.state = 'investigate'; this.target.copy(p); this.t = 0; } }
  stagger(sec = 1.4, dir) { if (this.state === 'off') return; if (dir) { this.pos.x += dir.x * 0.5; this.pos.z += dir.z * 0.5; } this.prev = this.state === 'stun' ? this.prev : this.state; this.state = 'stun'; this.t = sec; this.g.audio.play('stalker_roar', { channel: 'sfx', vol: 0.7, pos: this.pos }); }
  canSee(pl, hidden) { const d = this.pos.distanceTo(pl); const far = hidden ? 2.4 : 17; if (d > far) return false; const f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), to = new V(pl.x - this.pos.x, 0, pl.z - this.pos.z).normalize(); if (d > 2.5 && f.dot(to) < 0.6) return false;
    const o = new V(this.pos.x, 1.7, this.pos.z), dir = new V(pl.x, 1.5, pl.z).sub(o), L = dir.length(); const h = this.g.world.hit(o, dir.normalize(), L); return !h; }
  update(dt, ctx) { if (this.state === 'off' || this.scripted) { if (this.obj && this.obj.visible) this.sync(dt, 0); return; } const w = this.g.world, pl = ctx.pl; let spd = 0, boost = ctx.stalk || 1;
    const see = this.canSee(pl, ctx.hidden);
    if (see && this.state !== 'chase' && this.state !== 'stun') { this.state = 'chase'; this.lost = 0; this.g.audio.play('stalker_roar', { channel: 'sfx', vol: 1, pos: this.pos }); ctx.onChase && ctx.onChase(); }
    switch (this.state) {
      case 'patrol': { if (!this.wp.length || this.pos.distanceTo(this.target) < 1.5) { this.target.copy(ctx.waypoints[Math.floor(Math.random() * ctx.waypoints.length)] || this.pos); this.t = 0; } spd = 1.5; this.face(this.target, dt); this.t += dt; if (this.t > 20) { this.target.copy(this.pos); } this.wp.length = 1; break; }
      case 'investigate': { spd = 2.6; this.face(this.target, dt); if (this.pos.distanceTo(this.target) < 1.6 || (this.t += dt) > 12) { this.state = 'search'; this.t = 5; } break; }
      case 'chase': { spd = 4.15 * boost; if (see) { this.last.copy(pl); this.lost = 0; } else this.lost += dt * (this.pos.distanceTo(pl) > 6 ? 1.7 : 1); this.face(see ? pl : this.last, dt); const d = this.pos.distanceTo(pl);
        if (d < 1.35 && !ctx.hidden && see) { ctx.onCatch && ctx.onCatch('close'); this.state = 'off'; return; }
        if (this.lost > 2.4) { this.state = 'search'; this.t = 7; this.target.copy(this.last); this.g.audio.play('stalker_growl', { channel: 'sfx', vol: 0.8, pos: this.pos }); } else if (!see && this.pos.distanceTo(this.last) < 1.5) spd = 0; break; }
      case 'search': { this.t -= dt; const near = this.pos.distanceTo(this.target) < 1.6; spd = near ? 0 : 2.4; if (near) this.yaw += dt * 1.4 * Math.sin(this.t * 2.2); else this.face(this.target, dt);
        if (ctx.hidden && ctx.hideAt && this.pos.distanceTo(ctx.hideAt) < 3.4 && Math.random() < dt * 0.22) { ctx.onCatch && ctx.onCatch('closet'); this.state = 'off'; return; } if (this.t <= 0) { this.state = 'patrol'; this.wp.length = 0; } break; }
      case 'stun': { this.t -= dt; if (this.t <= 0) this.state = this.prev === 'chase' || this.prev === 'search' ? 'chase' : 'investigate'; if (this.state === 'chase') this.lost = 0; spd = 0; break; }
    }
    if (spd > 0) { const dir = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); steer(w, this.pos, dir, spd * dt); }
    this.sync(dt, spd); }
  face(p, dt) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z; if (dx * dx + dz * dz < 0.01) return; let d = Math.atan2(dx, dz) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 6); }
  sync(dt, spd) { this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw; if (this.mix) { this.mix.timeScale = this.state === 'stun' ? 0.1 : 0.5 + spd * 0.35; this.mix.update(dt); } gait(this.obj.children[0], dt, spd); gait(this.obj.children[0], dt, spd); }
}
// ---------- Minor enemies (killable): necromorph + tribal monster
const KINDS = { necro: { file: 'models/necromorph.glb', size: 1.85, byH: true, hp: 3, speed: 1.7, dmg: 12, r: 0.6 }, tribal: { file: 'models/tribal.glb', size: 2.7, byH: false, hp: 5, speed: 2.1, dmg: 18, r: 0.95 } };
export class Minors {
  constructor(g) { this.g = g; this.defs = []; this.nTribal = 0; }
  setup(sector, rng) { this.clear(); const z = sector.zones, far = z.yard.filter((p) => p.distanceTo(sector.start) > 28), pts = [far[0], far[Math.floor(far.length / 2)], z.D[0], z.B[1]].filter(Boolean); pts.forEach((p, i) => this.defs.push({ kind: i === 2 ? 'tribal' : 'necro', pos: p.clone(), home: p.clone(), obj: null, hp: 0, state: 'wander', dead: false, loading: false })); }
  clear() { for (const d of this.defs) this.drop(d); this.defs = []; }
  drop(d) { if (d.obj) { this.g.scene.remove(d.obj); if (d.kind === 'tribal') this.nTribal--; d.obj = null; d.mix = null; } }
  async make(d) { if (d.loading) return; d.loading = true; if (d.kind === 'tribal' && this.nTribal >= (IS_TOUCH ? 1 : 2)) d.kind = 'necro'; const K = KINDS[d.kind], r = await cloneGLB(K.file); d.loading = false; if (!r || d.dead || !this.defs.includes(d)) return;
    const h = normalise(r.scene, K.size, K.byH), root = new THREE.Group(); root.add(h); root.position.copy(d.pos); d.obj = root; this.g.scene.add(root); if (d.kind === 'tribal') this.nTribal++; d.hp = K.hp; d.K = K; d.mix = new THREE.AnimationMixer(r.scene); d.act = animate(d.mix, r.anims); d.yaw = Math.random() * 6; }
  hitTest(o, dir, maxD) { let best = null, bd = maxD; for (const d of this.defs) { if (!d.obj || d.dead) continue; const c = d.obj.position.clone().add(new V(0, d.K.size * (d.kind === 'necro' ? 0.55 : 0.4), 0)), to = c.clone().sub(o), t = to.dot(dir); if (t < 0 || t > bd) continue; if (to.addScaledVector(dir, -t).length() < d.K.r) { best = d; bd = t; } }
    if (!best) return null; const py = o.y + dir.y * bd, rel = (py - best.obj.position.y) / best.K.size; return { d: best, dist: bd, part: rel > 0.74 ? 'head' : rel < 0.32 ? 'leg' : 'body' }; }
  damage(d, n = 1, dir, part = 'body') { if (d.dead) return; const k = part === 'head' ? 3 : part === 'leg' ? 0.7 : 1; d.hp -= n * k; d.state = 'chase'; d.lost = 0; d.stun = part === 'leg' ? 1 : 0.55; if (dir) { d.pos.x += dir.x * 0.45; d.pos.z += dir.z * 0.45; d.dir = dir.clone(); }
    this.g.audio.play(d.hp <= 0 ? 'stalker_growl' : 'stalker_roar', { channel: 'sfx', vol: d.hp <= 0 ? 0.6 : 0.45, pos: d.obj.position }); if (d.hp <= 0) { d.dead = true; d.fall = 0; } }
  sees(d, pl, hidden) { const dx = pl.x - d.pos.x, dz = pl.z - d.pos.z, L = Math.hypot(dx, dz); if (L > (hidden ? 2 : 12)) return false; const f = new V(Math.sin(d.yaw), 0, Math.cos(d.yaw)); if (L > 2 && (f.x * dx + f.z * dz) / L < 0.55) return false; const o = new V(d.pos.x, 1.5, d.pos.z), t = new V(pl.x, 1.4, pl.z).sub(o), len = t.length(); return !this.g.world.hit(o, t.normalize(), len); }
  update(dt, pl, hurt, hidden) { this.alive = true; for (const d of this.defs) { const dist = d.pos.distanceTo(pl);
      if (!d.obj && !d.dead && dist < 42) this.make(d); else if (d.obj && dist > 75 && !d.dead) this.drop(d); if (!d.obj) continue; const o = d.obj, K = d.K;
      if (d.dead) { d.fall += dt; o.rotation.x = -Math.min(1.5, d.fall * 3); if (d.dir) o.rotation.z = Math.min(0.5, d.fall * 1.2) * Math.sign(d.dir.x || 1); if (d.mix) d.mix.timeScale = Math.max(0, 1 - d.fall * 3); if (d.fall > 5) o.position.y -= dt * 0.5; if (d.fall > 8) this.drop(d); if (d.mix) d.mix.update(dt); continue; }
      let spd = 0; if (d.stun > 0) d.stun -= dt;
      else { const sees = this.sees(d, pl, hidden);
        if (d.state !== 'chase') { if (sees) { d.state = 'chase'; d.lost = 0; this.g.audio.play('stalker_growl', { channel: 'sfx', vol: 0.6, pos: d.pos }); }
          else { d.wt = (d.wt || 0) - dt; if (!d.tg || d.wt <= 0 || d.pos.distanceTo(d.tg) < 1) { const a = Math.random() * 6.283, r = 2 + Math.random() * 5; d.tg = new V(d.home.x + Math.cos(a) * r, 0, d.home.z + Math.sin(a) * r); d.wt = 4 + Math.random() * 4; } const dx = d.tg.x - d.pos.x, dz = d.tg.z - d.pos.z, L = Math.hypot(dx, dz) || 1; d.yaw = Math.atan2(dx, dz); spd = 0.8; steer(this.g.world, d.pos, new V(dx / L, 0, dz / L), spd * dt); } }
        if (d.state === 'chase') { if (sees) { d.last = pl.clone(); d.lost = 0; } else d.lost += dt * (dist > 7 ? 1.8 : 1); const tgt = sees || !d.last ? pl : d.last, dx = tgt.x - d.pos.x, dz = tgt.z - d.pos.z, L = Math.hypot(dx, dz);
          if (d.lost > 2.8 || dist > 22) { d.state = 'wander'; d.home = d.pos.clone(); d.tg = null; } else { d.yaw = Math.atan2(dx, dz); if (L > 1.15) { spd = K.speed; steer(this.g.world, d.pos, new V(dx / L, 0, dz / L), spd * dt); } else if (sees) { d.cd = (d.cd || 0) - dt; if (d.cd <= 0) { d.cd = 1.3; hurt(K.dmg, d); } } } } }
      o.position.copy(d.pos); o.rotation.y = d.yaw; if (d.mix) { d.mix.timeScale = spd > 0 ? Math.min(1.4, 0.4 + spd * 0.5) : 0.15; d.mix.update(dt); } gait(o.children[0], dt, spd); } }
}

import * as THREE from 'three';
import { EYE_OFFSET } from './config.js';
import { IS_DESKTOP } from './Settings.js';
const UP = new THREE.Vector3(0, 1, 0), R = 0.26, G = 12, SPEED = 2.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// First-person controller: camera sits at player.glb's head-joint socket (head mesh culled by bone weights), capsule-style ray collision.
export class CameraFPController {
  constructor(camera, settings) {
    this.cam = camera; this.s = settings; this.root = new THREE.Group(); this.pivot = new THREE.Object3D(); this.root.add(this.pivot); this.pivot.add(camera);
    this.pos = this.root.position; this.yaw = 0; this.pitch = 0; this.vy = 0; this.grounded = true; this.lastGround = 0; this.vel = new THREE.Vector3();
    this.bobT = 0; this.moveAmt = 0; this.smooth = 0; this.eyeDrop = 0; this.shakeT = 0; this.moving = false; this.mixer = null; this.onJump = null;
    this.pivot.position.set(0, IS_DESKTOP ? 1.78 : 1.65, 0); // desktop eye height slightly higher; phones unchanged
     this.o = new THREE.Vector3(); this.d = new THREE.Vector3();
  }
  loadBody(gltf) {
    if (!gltf) return; if (this.body) this.root.remove(this.body); const body = gltf.scene; body.rotation.y = Math.PI; this.root.add(body); this.root.updateMatrixWorld(true); this.body = body;
    let head = null; body.traverse((o) => { if (o.isBone && /^mixamorig:Head_?\d*$/.test(o.name)) head = head || o;
      if (!o.isSkinnedMesh) return; o.frustumCulled = false;
      const bones = o.skeleton.bones, flag = bones.map((b) => (/Head|Eye|Jaw|Hair/i.test(b.name) ? 1 : 0)), si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, a = new Float32Array(si.count);
      for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) w += flag[si.getComponent(i, k)] * sw.getComponent(i, k); a[i] = w; }
      o.geometry.setAttribute('aHead', new THREE.BufferAttribute(a, 1));
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHead;\nvarying float vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead=aHead;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHead;').replace('void main() {', 'void main() {\nif(vHead>0.5) discard;'); };
        m.customProgramCacheKey = () => 'nohead'; m.needsUpdate = true; });
    });
    if (head) { const v = head.getWorldPosition(new THREE.Vector3()); this.pivot.position.set(v.x + EYE_OFFSET[0], v.y + EYE_OFFSET[1], v.z + EYE_OFFSET[2]); }
    const clip = gltf.animations.find((c) => /pose/i.test(c.name)) || gltf.animations[0]; // static pose, no anim drift under the camera
    if (clip) { this.mixer = new THREE.AnimationMixer(body); this.mixer.clipAction(clip).play(); this.mixer.update(0); this.mixer.timeScale = 0; }
  }
  spawn(x, y, z, yaw = 0, pitch = 0) { this.pos.set(x, y, z); this.yaw = yaw; this.pitch = pitch; this.vy = 0; this.lastGround = y; this.vel.set(0, 0, 0); this.smooth = 0; this.eyeDrop = 0; this.root.rotation.y = yaw; this.pivot.rotation.x = pitch; }
  shake(s) { this.shakeT = s; }
  update(dt, input, world, locked) {
    const l = input.consumeLook(), sens = 0.0022 * this.s.v.sens;
    const iv = this.s.v, sx = iv.invX ? -1 : 1, sy_ = iv.invY ? -1 : 1; if (!locked) { this.yaw -= l.x * sens * sx; this.pitch = clamp(this.pitch - l.y * sens * sy_, -1.45, 1.45); }
    const mv0 = locked ? { x: 0, y: 0 } : input.getMove(), mv = this.s.v.invMove ? { x: mv0.x, y: -mv0.y } : mv0, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const wx = mv.x * cy - mv.y * sy, wz = -mv.x * sy - mv.y * cy, k = 1 - Math.exp(-10 * dt);
    const sm = SPEED * (this.speedMul ?? 1); this.vel.x += (wx * sm - this.vel.x) * k; this.vel.z += (wz * sm - this.vel.z) * k;
    const sp = Math.hypot(this.vel.x, this.vel.z); this.moveAmt += ((sp > 0.3 ? 1 : 0) - this.moveAmt) * Math.min(1, dt * 8);
    if (sp > 0.02) this.slide(this.vel.x * dt, this.vel.z * dt, world);
    if (world.bounds) { const b = world.bounds; this.pos.x = clamp(this.pos.x, b.min.x, b.max.x); this.pos.z = clamp(this.pos.z, b.min.z, b.max.z); }
    if (!locked && input.was('jump') && this.grounded) { this.vy = 4.2; this.grounded = false; if (this.onJump) this.onJump(); } else input.was('jump');
    const g = world.groundY(this.pos.x, this.pos.y + 0.6, this.pos.z), gy = g === null ? this.lastGround : g; this.vy -= G * dt; let ny = this.pos.y + this.vy * dt;
    if (ny <= gy && this.vy <= 0) { if (this.grounded && gy - this.pos.y > 0.02) this.smooth -= gy - this.pos.y; ny = gy; this.vy = 0; this.grounded = true; } else this.grounded = false;
    this.lastGround = gy; this.pos.y = ny; this.smooth *= Math.exp(-12 * dt); this.moving = this.grounded && sp > 0.4;
    this.root.rotation.y = this.yaw; this.pivot.rotation.x = this.pitch;
    this.bobT += dt * sp * 3.4; const bob = this.s.v.bob ? this.moveAmt : 0; this.shakeT = Math.max(0, this.shakeT - dt);
    const sh = this.shakeT * 0.04 * (Math.random() - 0.5);
    this.cam.position.set(Math.cos(this.bobT) * 0.018 * bob + sh, Math.sin(this.bobT * 2) * 0.03 * bob + this.smooth - this.eyeDrop + sh, 0); this.cam.rotation.z = Math.sin(this.bobT) * 0.006 * bob; if (this.cam.parent === this.pivot) { this.cam.rotation.x = 0; this.cam.rotation.y = 0; this.cam.up.set(0, 1, 0); } if (this.root.scale.x !== 1) this.root.scale.set(1, 1, 1); if (this.pivot.scale.x !== 1) this.pivot.scale.set(1, 1, 1); // defensive: leftover car/cutscene camera state must never invert controls
  }
  slide(mx, mz, world) {
    let v = new THREE.Vector3(mx, 0, mz); const L = v.length(); if (L < 1e-6) return;
    for (let pass = 0; pass < 2; pass++) {
      const dir = v.clone().normalize(), len = v.length();
      for (const h of [0.3, 0.9, 1.5]) for (const a of [0, 0.7, -0.7]) { this.o.set(this.pos.x, this.pos.y + h, this.pos.z); const dd = a ? dir.clone().applyAxisAngle(UP, a) : dir; const hit = world.hit(this.o, dd, R + len); if (!hit) continue;
        const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); n.y = 0; if (n.lengthSq() < 1e-6) continue; n.normalize(); if (n.dot(dd) > 0) n.negate();
        v.addScaledVector(n, -Math.min(0, v.dot(n))); if (hit.distance < R) v.addScaledVector(n, R - hit.distance); }
    }
    this.pos.x += v.x; this.pos.z += v.z;
  }
}

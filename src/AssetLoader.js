import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { MODELS, PATH } from './config.js';
// Loads/caches GLBs (null on failure -> callers use procedural fallbacks).
export class AssetLoader {
  constructor() { this.loader = new GLTFLoader(); this.loader.setMeshoptDecoder(MeshoptDecoder); this.cache = new Map(); }
  model(name) {
    if (!this.cache.has(name)) this.cache.set(name, this.loader.loadAsync(PATH + MODELS[name]).then(async (g) => { await fixMats(g); return g; }).catch((e) => { console.error('[ASSET MISSING] model: ' + name + ' -> ' + MODELS[name], e); (window.__missing = window.__missing || []).push(MODELS[name]); return null; }));
    return this.cache.get(name);
  }
  async preload(names, cb) { let n = 0; await Promise.all(names.map((k) => this.model(k).then(() => cb && cb(++n / names.length)))); }
  async clone(name) { const g = await this.model(name); return g ? skClone(g.scene) : null; }
}
// Repair KHR_materials_pbrSpecularGlossiness (dropped by newer three) + cheapen transmission.
async function fixMats(g) {
  const tasks = [], p = g.parser;
  g.scene.traverse((o) => { const m = o.material; if (!m || m.userData._f) return; m.userData._f = 1;
    const e = m.userData.gltfExtensions && m.userData.gltfExtensions.KHR_materials_pbrSpecularGlossiness;
    if (e && !m.map) { if (e.diffuseFactor) m.color.setRGB(e.diffuseFactor[0], e.diffuseFactor[1], e.diffuseFactor[2]);
      if (e.diffuseTexture) tasks.push(p.getDependency('texture', e.diffuseTexture.index).then((t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }));
      m.roughness = 1 - (e.glossinessFactor ?? 0.4); m.metalness = 0; }
    if (m.metalness > 0.2) m.metalness = 0.2;
    if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.5; }
  });
  await Promise.all(tasks);
}

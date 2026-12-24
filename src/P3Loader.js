import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { PATH } from './config.js';
// Part 3 asset loader: meshopt support, runtime texture downscale (mobile-safe), unlit/metal fixes, explicit disposal.
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const cache = new Map();
export const IS_TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
export const MAX_TEX = IS_TOUCH ? 512 : 1024;
const TEXKEYS = ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap'];
function shrink(t) { const im = t.image; if (!im || t.userData.s) return; t.userData.s = 1; const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight; if (!w || Math.max(w, h) <= MAX_TEX) return;
  const k = MAX_TEX / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close(); t.image = c; t.needsUpdate = true; } catch (e) { /* keep original */ } }
function prep(root) { root.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = true; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!m || m.userData._p) return; m.userData._p = 1;
  if (m.metalness > 0.2) m.metalness = 0.2; if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.5; } if (m.color) m.color.multiplyScalar(m.isMeshBasicMaterial ? 0.85 : 1.9); // night mood but readable: unlit scans x0.85, lit materials brightened
  TEXKEYS.forEach((k) => m[k] && shrink(m[k])); }); }); }
export function loadGLB(path) { if (!cache.has(path)) { const one = (pp) => loader.loadAsync(PATH + pp).then((g) => { prep(g.scene); return g; }); const alt = path.replace('models/item_', 'models/'); cache.set(path, one(path).catch((e) => (alt !== path ? one(alt) : Promise.reject(e))).catch((e) => { console.error('[ASSET MISSING] model failed to load: ' + path, e); (window.__missing = window.__missing || []).push(path); return null; })); } return cache.get(path); }
export async function cloneGLB(path) { const g = await loadGLB(path); return g ? { scene: skClone(g.scene), anims: g.animations } : null; }
export function disposeTree(root) { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); }); }); }
export function dropGLB(path) { const p = cache.get(path); cache.delete(path); if (p) p.then((g) => g && disposeTree(g.scene)); }
// Normalise a skinned/static model: height (or longest side) -> metres, feet on y=0, centred.
export function normalise(obj, size, byHeight = true) { obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = size / Math.max(1e-3, byHeight ? s.y : Math.max(s.x, s.y, s.z));
  const h = new THREE.Group(); h.add(obj); obj.scale.multiplyScalar(k); obj.position.set(-c.x * k, -b.min.y * k, -c.z * k); obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return h; }

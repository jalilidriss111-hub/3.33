import * as THREE from 'three';
// Item defs + 3D builder (normalised size, bottom at y=0, centred).
export const ITEMS = {
  phone: { model: 'phone', size: 0.16, rot: [-Math.PI / 2, 0, 0] },
  car_key: { model: 'car_key', size: 0.07, rot: [0, 0, 0] },
  flashlight: { model: 'flashlight', size: 0.22, rot: [0, 0, 0] },
  food: { model: null, size: 0.11, rot: [0, 0, 0] },
};
export async function buildItem(id, assets) {
  const d = ITEMS[id], inner = new THREE.Group(); let obj = d.p3 ? await d.p3(id) : d.model ? await assets.clone(d.model) : null;
  if (!obj) { obj = new THREE.Group(); // procedural can
    obj.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xa02020, roughness: 0.5, metalness: 0.4 })));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.104, 16), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.8, roughness: 0.3 })); top.scale.set(1, 0.08, 1); top.position.y = 0.052; obj.add(top); }
  inner.add(obj); inner.rotation.set(...d.rot); inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = d.size / Math.max(s.x, s.y, s.z);
  const g = new THREE.Group(); g.add(inner); inner.position.set(-c.x, -b.min.y, -c.z); inner.scale.setScalar(1); g.scale.setScalar(k);
  const out = new THREE.Group(); out.add(g); g.position.set(-c.x * k, -b.min.y * k, -c.z * k); inner.position.set(0, 0, 0);
  return out;
}

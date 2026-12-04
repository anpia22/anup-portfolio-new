// Draw calls, not triangles, were what held the frame rate down: the road is built from thousands
// of separate meshes. Static ones that share a material are baked into one mesh per 48 m square of
// ground, so the scene still culls and casts shadows per area but is drawn in far fewer calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KEEP = new Set(['position', 'normal', 'uv']);

/** a copy of the geometry in world space with exactly position, normal and uv, indexed */
function baked(mesh) {
  const g = mesh.geometry.clone();
  for (const name of Object.keys(g.attributes)) if (!KEEP.has(name)) g.deleteAttribute(name);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.index) {
    const n = g.attributes.position.count;
    const index = new Uint32Array(n);
    for (let i = 0; i < n; i++) index[i] = i;
    g.setIndex(new THREE.BufferAttribute(index, 1));
  }
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

/**
 * @param root     the scene
 * @param isLive   (object) => true for anything that moves, swaps its children or is shown and hidden later
 * @param cell     size of a ground square, metres
 * @returns {{ before: number, after: number }} mesh counts
 */
export function mergeStatic(root, isLive, cell = 48) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  const why_ = {};
  let before = 0;
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled) return;
    before++;
    const m = o.material;
    const skip = (why) => { why_[why] = (why_[why] || 0) + 1; };
    if (!m || Array.isArray(m)) return skip('array');
    if (m.transparent) return skip('transparent');
    if (m.vertexColors || m.isShaderMaterial || !m.isMeshStandardMaterial) return skip('material kind');
    const g = o.geometry;
    if (!g.attributes.position || g.attributes.position.itemSize !== 3 || g.groups.length > 1 || g.morphAttributes.position) return skip('geometry');
    for (let p = o; p; p = p.parent) {
      if (!p.visible) return skip('hidden');
      if (p.isLOD) return skip('lod');
      if (isLive(p)) return skip('live');
    }
    if (!g.boundingBox) g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    const key = `${m.uuid}|${+o.castShadow}${+o.receiveShadow}|${o.renderOrder}|${Math.floor(c.x / cell)},${Math.floor(c.z / cell)}`;
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    list.push(o);
  });
  let after = before;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geometry = mergeGeometries(list.map(baked), false);
    if (!geometry) continue; // attribute formats differ: leave these as they are
    const first = list[0];
    const merged = new THREE.Mesh(geometry, first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.renderOrder = first.renderOrder;
    merged.name = 'merged';
    for (const o of list) o.parent.remove(o);
    root.add(merged);
    after -= list.length - 1;
  }
  return { before, after, skipped: why_ };
}

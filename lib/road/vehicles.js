// Shared model-building kit: a shape collector that bakes everything into one mesh per
// material, so a detailed model still costs few draw calls, plus the basic materials.
// (The vehicles themselves are in scooter.js, bikes.js, auto.js and bus.js.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function materials() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMapIntensity: 0.7, ...o });
  const paint = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15, envMapIntensity: 0.8 });
  return {
    black: paint('#17181A'),
    yellow: paint('#F2BC18'),
    red: paint('#B21F2A'),
    cream: paint('#EFE9DC'),
    glass: std('#25384A', { roughness: 0.06, metalness: 0.7, envMapIntensity: 1.4 }),
    chrome: std('#C9CED4', { roughness: 0.22, metalness: 1 }),
    rubber: std('#121212', { roughness: 0.92 }),
    trim: std('#26272A', { roughness: 0.7 }),
    seat: std('#5A3426'),
    khaki: std('#A99A72'),
    skin: std('#B9805F'),
    hair: std('#1E1A18'),
    lamp: std('#FFFFFF', { emissive: '#FFF2C0', emissiveIntensity: 1.4 }),
    tail: std('#D8261C', { emissive: '#D8261C', emissiveIntensity: 0.8 }),
    amber: std('#FF9A1F', { emissive: '#FF9A1F', emissiveIntensity: 0.5 }),
  };
}

/**
 * Collects shapes, then bakes them into one mesh per material.
 * turn: rotate models drawn facing +x so that they face -z.
 */
export function builder({ turn = true, detail = 2 } = {}) {
  const roundSegments = detail >= 2 ? 3 : detail >= 1 ? 2 : 1;
  const sphereSegments = detail >= 1 ? [16, 12] : [8, 6];
  const rodSides = detail >= 2 ? 8 : detail >= 1 ? 6 : 4;
  const parts = new Map();
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  let base = null;

  function add(material, geometry, position = [0, 0, 0], rotation = [0, 0, 0], order = 'XYZ') {
    if (!material) throw new Error('builder: part added without a material');
    // order 'ZYX' applies the x turn first, then y, then z: handy for parts tilted along a fork or pipe
    matrix.compose(V(...position), quaternion.setFromEuler(euler.set(rotation[0], rotation[1], rotation[2], order)), V(1, 1, 1));
    const baked = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    baked.applyMatrix4(matrix);
    if (base) baked.applyMatrix4(base);
    geometry.dispose();
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material).push(baked);
  }

  const api = {
    add,
    /** transform applied to everything added from now on */
    place(matrix4) {
      base = matrix4;
    },
    box: (m, w, h, d, x, y, z, rotation) => add(m, new THREE.BoxGeometry(w, h, d), [x, y, z], rotation),
    round: (m, w, h, d, x, y, z, r = 0.05, rotation) => add(m, new RoundedBoxGeometry(w, h, d, roundSegments, r), [x, y, z], rotation),
    ball: (m, r, x, y, z) => add(m, new THREE.SphereGeometry(r, ...sphereSegments), [x, y, z]),
    /** round bar between two points */
    rod(m, a, b, r) {
      const direction = V(...b).sub(V(...a));
      const geometry = new THREE.CylinderGeometry(r, r, direction.length(), rodSides);
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.normalize()));
      add(m, geometry, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    },
    /** side outline drawn in x/y, given a width along z */
    profile(m, draw, width, bevel = 0.05) {
      const shape = new THREE.Shape();
      draw(shape);
      const depth = width - bevel * 2;
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: detail >= 2 ? 3 : 1, curveSegments: detail >= 2 ? 16 : detail >= 1 ? 8 : 4 });
      geometry.translate(0, 0, -depth / 2);
      add(m, geometry);
    },
    /** wheel standing on the road, axle along z */
    wheel(mats, x, z, radius, tube) {
      const y = radius + tube;
      add(mats.rubber, new THREE.TorusGeometry(radius, tube, 12, 28), [x, y, z]);
      add(mats.chrome, new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, tube * 1.3, 24), [x, y, z], [Math.PI / 2, 0, 0]);
      add(mats.trim, new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, tube * 1.45, 20), [x, y, z], [Math.PI / 2, 0, 0]);
      add(mats.chrome, new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, tube * 1.9, 12), [x, y, z], [Math.PI / 2, 0, 0]);
    },
    build() {
      const group = new THREE.Group();
      for (const [material, geometries] of parts) {
        const merged = mergeGeometries(geometries);
        geometries.forEach((g) => g.dispose());
        if (turn) merged.rotateY(Math.PI / 2);
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    },
  };
  return api;
}

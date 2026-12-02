// Pune auto-rickshaw and PMPML bus.
// Both are drawn facing +x, then turned to face -z (the road's forward) and merged
// into one mesh per material, so a detailed model still costs few draw calls.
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

/** Flat sign with text, facing +x before the model is turned. */
function sign(text, width, height, background, colour) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round((512 * height) / width);
  const g = canvas.getContext('2d');
  g.fillStyle = background;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = colour;
  g.font = `bold ${Math.round(canvas.height * 0.68)}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.92);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.2 }),
  );
}

/** Add a sign to a built vehicle; x/y/z and facing use the same +x-forward axes. */
function attach(group, mesh, x, y, z, facing) {
  mesh.position.set(z, y, -x);
  mesh.rotation.y = facing; // 0 = toward the back, PI = toward the front, ±PI/2 = sides
  group.add(mesh);
}

export function createAutoRickshaw() {
  const m = materials();
  const b = builder();

  // black lower body: rear tub, floor and the rounded nose
  b.profile(m.black, (s) => {
    s.moveTo(-1.28, 0.42);
    s.lineTo(-0.2, 0.42);
    s.lineTo(-0.2, 0.7);
    s.quadraticCurveTo(-0.24, 0.9, -0.42, 0.92);
    s.lineTo(-1.2, 1.08);
    s.quadraticCurveTo(-1.34, 1.06, -1.34, 0.9);
    s.lineTo(-1.34, 0.5);
    s.quadraticCurveTo(-1.34, 0.42, -1.28, 0.42);
  }, 1.32);
  b.round(m.black, 1.1, 0.1, 1.1, 0.3, 0.42, 0);
  b.profile(m.black, (s) => {
    s.moveTo(0.74, 0.44);
    s.quadraticCurveTo(1.04, 0.6, 1.3, 0.66);
    s.quadraticCurveTo(1.36, 0.92, 1.16, 1.12);
    s.quadraticCurveTo(1.02, 1.2, 0.86, 1.14);
    s.quadraticCurveTo(0.74, 0.82, 0.74, 0.44);
  }, 0.86, 0.1);

  // yellow roof with its curved front lip and rear hood
  b.profile(m.yellow, (s) => {
    s.moveTo(-1.34, 1.5);
    s.quadraticCurveTo(-1.36, 1.92, -0.92, 1.95);
    s.quadraticCurveTo(0.1, 2.02, 0.72, 1.9);
    s.quadraticCurveTo(1.02, 1.84, 1.04, 1.64);
    s.lineTo(0.94, 1.63);
    s.quadraticCurveTo(0.86, 1.76, 0.6, 1.79);
    s.lineTo(-0.9, 1.82);
    s.quadraticCurveTo(-1.18, 1.8, -1.2, 1.5);
    s.lineTo(-1.34, 1.5);
  }, 1.34);
  b.round(m.yellow, 0.12, 0.52, 1.3, -1.27, 1.31, 0, 0.04);
  b.round(m.glass, 0.04, 0.24, 0.72, -1.34, 1.42, 0, 0.015);

  for (const z of [-0.62, 0.62]) {
    b.rod(m.black, [1.12, 1.1, z * 0.68], [0.96, 1.7, z * 0.92], 0.032); // windscreen pillar
    b.rod(m.black, [-0.24, 0.9, z], [-0.2, 1.84, z], 0.03);
    b.rod(m.black, [-1.22, 1.05, z], [-1.22, 1.62, z], 0.035);
    b.rod(m.chrome, [-0.18, 1.12, z * 1.04], [-0.9, 1.12, z * 1.04], 0.016); // passenger rail
    b.round(m.yellow, 1.04, 0.07, 0.025, -0.78, 0.8, z * 1.075, 0.01); // side stripe
    b.rod(m.chrome, [1.06, 1.18, z * 0.66], [1.12, 1.34, z * 1.12], 0.012);
    b.round(m.black, 0.04, 0.17, 0.11, 1.12, 1.4, z * 1.14, 0.015); // mirror
    b.ball(m.amber, 0.05, 1.37, 0.88, z * 0.6);
    b.round(m.tail, 0.05, 0.16, 0.09, -1.41, 0.78, z * 0.9, 0.02);
    // rear mudguard
    b.add(m.black, new THREE.TorusGeometry(0.36, 0.05, 8, 24, Math.PI), [-0.84, 0.32, z * 1.1]);
  }

  // windscreen, wiper and frame
  b.box(m.glass, 0.025, 0.58, 0.98, 1.04, 1.4, 0, [0, 0, 0.26]);
  b.rod(m.black, [0.97, 1.69, -0.57], [0.97, 1.69, 0.57], 0.028);
  b.rod(m.black, [1.12, 1.11, -0.46], [1.12, 1.11, 0.46], 0.028);
  b.rod(m.trim, [1.14, 1.15, 0.05], [1.07, 1.42, -0.2], 0.01);

  // lamp, bumpers, plates, front mudguard and fork
  b.add(m.chrome, new THREE.CylinderGeometry(0.13, 0.13, 0.09, 24), [1.39, 0.96, 0], [0, 0, Math.PI / 2]);
  b.add(m.lamp, new THREE.CylinderGeometry(0.1, 0.1, 0.1, 24), [1.41, 0.96, 0], [0, 0, Math.PI / 2]);
  b.rod(m.chrome, [1.43, 0.64, -0.3], [1.43, 0.64, 0.3], 0.028);
  b.rod(m.chrome, [-1.4, 0.5, -0.66], [-1.4, 0.5, 0.66], 0.035);
  b.box(m.yellow, 0.02, 0.13, 0.5, -1.4, 0.64, 0);
  b.add(m.black, new THREE.TorusGeometry(0.34, 0.07, 8, 24, Math.PI * 0.85), [1.02, 0.31, 0], [0, 0, 0.12]);
  for (const z of [-0.12, 0.12]) b.rod(m.chrome, [1.02, 0.31, z], [0.94, 0.9, z], 0.028);

  // seats and driver
  b.round(m.seat, 0.46, 0.14, 1.12, -0.72, 0.82, 0);
  b.round(m.seat, 0.14, 0.56, 1.12, -1.1, 1.12, 0, 0.05, [0, 0, 0.12]);
  b.round(m.seat, 0.36, 0.12, 0.5, 0.12, 0.84, 0);
  b.box(m.trim, 0.24, 0.36, 0.4, 0.12, 0.62, 0);
  b.add(m.khaki, new THREE.CapsuleGeometry(0.19, 0.34, 6, 14), [0.17, 1.18, 0], [0, 0, -0.18]);
  b.ball(m.skin, 0.13, 0.25, 1.62, 0);
  b.add(m.hair, new THREE.SphereGeometry(0.137, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), [0.24, 1.635, 0], [0, 0, 0.35]);
  for (const z of [-0.18, 0.18]) {
    b.rod(m.khaki, [0.22, 1.36, z], [0.5, 1.12, z * 1.35], 0.058);
    b.rod(m.skin, [0.5, 1.12, z * 1.35], [0.76, 1.13, z * 1.45], 0.045);
    b.rod(m.trim, [0.14, 0.9, z * 0.8], [0.52, 0.9, z], 0.075);
    b.rod(m.trim, [0.52, 0.9, z], [0.68, 0.5, z], 0.062);
  }
  b.rod(m.chrome, [0.78, 1.13, -0.34], [0.78, 1.13, 0.34], 0.022);
  b.rod(m.trim, [0.78, 1.13, 0], [0.92, 0.72, 0], 0.035);

  b.wheel(m, 1.02, 0, 0.22, 0.09);
  for (const z of [-0.66, 0.66]) b.wheel(m, -0.84, z, 0.22, 0.095);

  const group = b.build();
  attach(group, sign('MH 12  AU 4721', 0.46, 0.11, '#F2BC18', '#111111'), -1.415, 0.64, 0, 0);
  return group;
}

export function createBus() {
  const m = materials();
  const b = builder();
  const HALF = 1.25;

  // red lower body, cream roof, window band between them
  b.round(m.red, 10.4, 1.35, 2.5, 0, 1.2, 0, 0.18);
  b.round(m.trim, 10.2, 1.2, 2.36, -0.03, 2.4, 0, 0.1);
  b.round(m.cream, 10.4, 0.42, 2.5, 0, 3.17, 0, 0.18);
  b.round(m.cream, 3.4, 0.24, 1.7, -1.4, 3.46, 0, 0.1); // roof AC unit
  b.round(m.cream, 1.2, 0.12, 1.2, 2.6, 3.42, 0, 0.05);

  for (const side of [-1, 1]) {
    const z = side * HALF;
    b.box(m.cream, 10.3, 0.1, 0.03, 0, 1.8, z);
    b.box(m.cream, 10.3, 0.05, 0.03, 0, 0.95, z);
    for (let i = 0; i < 8; i++) {
      const x = -4.35 + i * 1.12;
      // the kerb side (-z, India drives on the left) gives up two bays to doors
      if (side === -1 && (i === 1 || i === 6)) continue;
      b.round(m.glass, 0.98, 0.94, 0.06, x, 2.42, z * 0.965, 0.025);
      b.box(m.chrome, 0.98, 0.025, 0.02, x, 2.62, z * 0.992);
    }
    for (let i = 0; i <= 8; i++) b.box(m.cream, 0.1, 1.12, 0.06, -4.91 + i * 1.12, 2.42, z * 0.972);
    for (const x of [-3.3, 3.2]) {
      b.add(m.trim, new THREE.CircleGeometry(0.66, 28, 0, Math.PI), [x, 0.6, z * 1.004], [0, side === 1 ? 0 : Math.PI, 0]);
    }
  }

  // two doors on the kerb side
  for (const x of [-3.23, 2.37]) {
    b.box(m.trim, 1.02, 2.4, 0.05, x, 1.75, -HALF - 0.005);
    for (const dx of [-0.25, 0.25]) {
      b.box(m.glass, 0.43, 1.7, 0.03, x + dx, 1.96, -HALF - 0.035);
      b.rod(m.chrome, [x + dx * 0.2, 1.2, -HALF - 0.07], [x + dx * 0.2, 2.1, -HALF - 0.07], 0.018);
    }
    b.box(m.chrome, 1.02, 0.07, 0.2, x, 0.56, -HALF - 0.06);
  }

  // front: split windscreen, destination board surround, grille, lamps, mirrors
  b.round(m.glass, 0.06, 1.34, 2.24, 5.2, 2.22, 0, 0.025);
  b.box(m.trim, 0.04, 1.34, 0.06, 5.235, 2.22, 0);
  for (const z of [-0.62, 0.62]) b.rod(m.trim, [5.25, 1.57, z - 0.3], [5.25, 2.02, z + 0.3], 0.015);
  b.box(m.trim, 0.05, 0.42, 2.0, 5.19, 3.12, 0);
  b.box(m.trim, 0.04, 0.34, 1.1, 5.21, 1.0, 0);
  for (let i = 0; i < 4; i++) b.box(m.chrome, 0.02, 0.025, 1.04, 5.235, 0.88 + i * 0.08, 0);
  b.round(m.trim, 0.2, 0.28, 2.54, 5.2, 0.66, 0, 0.06);
  b.round(m.trim, 0.2, 0.28, 2.54, -5.2, 0.66, 0, 0.06);

  for (const z of [-0.88, 0.88]) {
    b.round(m.lamp, 0.05, 0.19, 0.3, 5.22, 1.04, z, 0.02);
    b.round(m.amber, 0.05, 0.19, 0.12, 5.215, 1.04, z * 1.27, 0.02);
    b.round(m.tail, 0.05, 0.42, 0.16, -5.21, 1.25, z * 1.18, 0.02);
    b.rod(m.trim, [5.05, 2.86, z * 1.38], [5.46, 2.68, z * 1.66], 0.03);
    b.round(m.trim, 0.12, 0.42, 0.2, 5.48, 2.46, z * 1.68, 0.05);
  }

  // rear window and engine vents
  b.round(m.glass, 0.06, 0.84, 2.0, -5.19, 2.5, 0, 0.025);
  for (let i = 0; i < 5; i++) b.box(m.trim, 0.03, 0.045, 1.3, -5.21, 0.98 + i * 0.12, 0);

  for (const x of [-3.3, 3.2]) {
    for (const z of [-1.17, 1.17]) b.wheel(m, x, z, 0.37, 0.15);
  }

  const group = b.build();
  attach(group, sign('SWARGATE  ⇄  PUNE STN', 1.9, 0.34, '#141414', '#FFB320'), 5.225, 3.12, 0, Math.PI);
  attach(group, sign('MH 12  QG 1087', 0.62, 0.15, '#F4F2EC', '#111111'), 5.31, 0.66, 0, Math.PI);
  attach(group, sign('MH 12  QG 1087', 0.62, 0.15, '#F4F2EC', '#111111'), -5.31, 0.66, 0, 0);
  for (const side of [-1, 1]) {
    attach(group, sign('PMPML', 1.5, 0.34, '#B21F2A', '#F6F1E6'), -0.1, 1.42, side * (HALF + 0.012), side * (Math.PI / 2));
  }
  return group;
}

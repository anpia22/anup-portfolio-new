// Human anatomy used by the pedestrians and the rider: lofted body parts, a sculpted head
// with a painted face, fitted hair, and hands with fingers.
// Everything is drawn facing +x (x forward, y up, z sideways), in metres.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Smooth tube through rings: [x, y, z, depth radius, width radius].
 * `fold` (angle -> radius multiplier) adds cloth creases and pleats.
 */
/** Catmull-Rom between rings, so silhouettes curve instead of kinking */
function smoothRings(rings, steps) {
  if (rings.length < 3 || steps < 2) return rings;
  const out = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const p0 = rings[Math.max(0, i - 1)];
    const p1 = rings[i];
    const p2 = rings[i + 1];
    const p3 = rings[Math.min(rings.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(p1.map((v, c) => {
        const value = 0.5 * (2 * v + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * v + 4 * p2[c] - p3[c]) * t * t + (3 * v - p0[c] - 3 * p2[c] + p3[c]) * t ** 3);
        return c > 2 ? Math.max(0.001, value) : value;
      }));
    }
  }
  out.push(rings[rings.length - 1]);
  return out;
}

export function loft(input, segments = 16, fold = null) {
  const rings = smoothRings(input, segments >= 12 ? 3 : 1);
  const pos = [];
  const uv = [];
  const index = [];
  const centres = rings.map((r) => V(r[0], r[1], r[2]));
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const [, , , a, b] = rings[i];
    const tangent = centres[Math.min(i + 1, n - 1)].clone().sub(centres[Math.max(i - 1, 0)]).normalize();
    // cross-section axes: "forward" (+x) and "side" (+z), made perpendicular to the path
    let forward = V(1, 0, 0).sub(tangent.clone().multiplyScalar(tangent.x));
    if (forward.lengthSq() < 1e-4) forward = V(0, 1, 0).sub(tangent.clone().multiplyScalar(tangent.y));
    forward.normalize();
    const side = V(0, 0, 1).sub(tangent.clone().multiplyScalar(tangent.z));
    side.sub(forward.clone().multiplyScalar(side.dot(forward))).normalize();
    for (let s = 0; s <= segments; s++) {
      const angle = (s / segments) * Math.PI * 2;
      const wrinkle = fold ? fold(angle, i / (n - 1)) : 1;
      const p = centres[i].clone()
        .addScaledVector(forward, Math.cos(angle) * a * wrinkle)
        .addScaledVector(side, Math.sin(angle) * b * wrinkle);
      pos.push(p.x, p.y, p.z);
      uv.push(s / segments, i / (n - 1));
    }
  }
  const row = segments + 1;
  const rising = centres[n - 1].y >= centres[0].y;
  for (let i = 0; i < n - 1; i++) {
    for (let s = 0; s < segments; s++) {
      const k = i * row + s;
      if (rising) index.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
      else index.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
    }
  }
  // close both ends
  for (const [ring, flip] of [[0, !rising], [n - 1, rising]]) {
    const centre = pos.length / 3;
    pos.push(centres[ring].x, centres[ring].y, centres[ring].z);
    uv.push(0.5, ring ? 1 : 0);
    for (let s = 0; s < segments; s++) {
      const k = ring * row + s;
      if (flip) index.push(centre, k + 1, k);
      else index.push(centre, k, k + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// ---------- head ----------

const HX = 0.092; // half depth
const HY = 0.116; // half height
const HZ = 0.075; // half width
const bump = (v, centre, spread) => Math.exp(-(((v - centre) / spread) ** 2));
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** width and depth taper toward the jaw and nape */
const jawWidth = (y, jaw) => (y < 0 ? 1 - jaw * clamp01(-y / HY) ** 2.1 : 1 - 0.05 * clamp01(y / HY) ** 3);

/** how far facial features push out (+) or sink in (-) at face position (y, z) */
function relief(y, z) {
  const az = Math.abs(z);
  let d = 0;
  d -= 0.013 * bump(y, 0.006, 0.014) * bump(az, 0.031, 0.016); // eye sockets
  d += 0.006 * bump(y, 0.024, 0.009) * bump(az, 0.028, 0.03); // brow ridge
  const down = clamp01((0.014 - y) / 0.048);
  const noseFade = y < -0.033 ? bump(y, -0.033, 0.006) : y > 0.014 ? bump(y, 0.014, 0.008) : 1;
  d += (0.004 + 0.019 * down ** 1.4) * noseFade * bump(z, 0, 0.0065 + 0.0055 * down); // nose bridge and tip
  d += 0.007 * bump(y, -0.031, 0.006) * bump(az, 0.012, 0.0055); // nostril wings
  d += 0.0045 * bump(y, -0.05, 0.0045) * bump(z, 0, 0.019); // upper lip
  d -= 0.003 * bump(y, -0.0565, 0.0025) * bump(z, 0, 0.022); // mouth line
  d += 0.0055 * bump(y, -0.063, 0.0048) * bump(z, 0, 0.016); // lower lip
  d -= 0.002 * bump(y, -0.074, 0.005) * bump(z, 0, 0.018);
  d += 0.008 * bump(y, -0.093, 0.012) * bump(z, 0, 0.022); // chin
  d += 0.004 * bump(y, -0.016, 0.016) * bump(az, 0.05, 0.016); // cheekbones
  return d;
}

/** front surface of the face at (y, z), for placing eyes and glasses */
export function faceX(y, z, jaw = 0.34) {
  const dy = y / HY;
  const dz = z / (HZ * jawWidth(y, jaw));
  return HX * Math.sqrt(Math.max(0, 1 - dy * dy - dz * dz)) + relief(y, z);
}

export function headGeometry(jaw = 0.34, columns = 72, rows = 54) {
  const geometry = new THREE.SphereGeometry(1, columns, rows);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const dx = at.getX(i);
    const dy = at.getY(i);
    const dz = at.getZ(i);
    const y = dy * HY;
    const low = clamp01(-dy);
    let x = dx * HX;
    const z = dz * HZ * jawWidth(y, jaw);
    if (dx < 0) x *= 1 - 0.42 * low ** 1.6; // nape tucks in under the skull
    else {
      x *= 1 - 0.04 * low;
      x += relief(y, z) * clamp01((dx - 0.15) / 0.4);
    }
    if (dx < 0 && dy > -0.2) x *= 1.05; // back of the skull
    at.setXYZ(i, x, y, z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** texture coordinate (in canvas pixels) of face position (y, z) on headGeometry */
function faceUV(y, z, jaw, W, H) {
  const dy = Math.max(-1, Math.min(1, y / HY));
  const dz = Math.max(-1, Math.min(1, z / (HZ * jawWidth(y, jaw))));
  const dx = Math.sqrt(Math.max(0, 1 - dy * dy - dz * dz));
  let phi = Math.atan2(dz, -dx);
  if (phi < 0) phi += Math.PI * 2;
  return [(phi / (Math.PI * 2)) * W, (Math.acos(dy) / Math.PI) * H];
}

const textures = new Map();

/** painted skin: tone variation, pores, eyebrows, lips, shadows under the nose, stubble */
export function faceMaterial({ skin, lips, woman = false, stubble = false, jaw = 0.34, bindi = false }) {
  const key = [skin, lips, woman, stubble, jaw, bindi].join();
  if (textures.has(key)) return textures.get(key);
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = skin;
  g.fillRect(0, 0, W, H);

  // mottled tone and pores
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = 8 + Math.random() * 26;
    const tone = i % 3 === 0 ? '150,60,40' : i % 3 === 1 ? '70,40,20' : '255,215,180';
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${tone},.09)`);
    gradient.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gradient;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 2 ? 'rgba(60,30,20,.10)' : 'rgba(255,225,200,.09)';
    g.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4);
  }

  for (let py = 0; py < H * 0.82; py += 3) {
    for (let px = 0; px < W; px += 3) {
      const theta = (py / H) * Math.PI;
      const phi = (px / W) * Math.PI * 2;
      const y = Math.cos(theta) * HY;
      const x = -Math.cos(phi) * Math.sin(theta) * HX;
      const z = Math.sin(phi) * Math.sin(theta) * HZ * jawWidth(y, jaw);
      const jitter = (Math.random() - 0.5) * 0.01;
      if (!scalp(x, y + jitter - 0.003, z)) continue;
      g.fillStyle = Math.random() > 0.3 ? 'rgba(22,15,12,.8)' : 'rgba(22,15,12,.45)';
      g.fillRect(px, py, 3.4, 3.4);
    }
  }

  const P = (y, z) => faceUV(y, z, jaw, W, H);
  const soft = (y, z, rx, ry, colour) => {
    const [x, v] = P(y, z);
    g.save();
    g.translate(x, v);
    g.scale(rx, ry);
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, colour);
    gradient.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gradient;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };

  for (const side of [-1, 1]) {
    soft(0.007, side * 0.031, 38, 22, 'rgba(70,30,20,.34)'); // eye socket shade
    soft(-0.012, side * 0.031, 30, 9, 'rgba(80,35,35,.20)'); // under-eye
    soft(-0.028, side * 0.043, 46, 34, 'rgba(185,70,55,.16)'); // cheek warmth
    soft(-0.036, side * 0.011, 9, 6, 'rgba(40,12,8,.55)'); // nostril
    soft(-0.045, side * 0.023, 8, 22, 'rgba(90,40,30,.18)'); // nasolabial fold
  }
  soft(-0.039, 0, 26, 8, 'rgba(70,28,18,.34)'); // shadow under the nose
  soft(-0.076, 0, 34, 9, 'rgba(70,28,18,.26)'); // under the lower lip
  soft(-0.004, 0.0085, 5, 30, 'rgba(80,35,22,.20)'); // sides of the nose
  soft(-0.004, -0.0085, 5, 30, 'rgba(80,35,22,.20)');
  soft(-0.002, 0, 7, 34, 'rgba(255,215,180,.20)'); // light down the bridge

  // eyebrows, drawn hair by hair
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 150; i++) {
      const t = Math.random();
      const z = side * (0.012 + t * 0.038);
      const arch = 0.022 + Math.sin(t * Math.PI * 0.85) * 0.006 + (Math.random() - 0.5) * (woman ? 0.0035 : 0.006) * (1 - t * 0.6);
      const [x, y] = P(arch, z);
      const [x2, y2] = P(arch + 0.0025 - t * 0.003, z + side * 0.0055);
      g.strokeStyle = 'rgba(24,14,10,.75)';
      g.lineWidth = woman ? 1.5 : 2.1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
    }
    // lash line and crease
    for (const [offset, colour, width] of [[0.0088, 'rgba(35,16,12,.8)', woman ? 5 : 3.5], [0.0135, 'rgba(80,36,26,.45)', 3], [-0.0015, 'rgba(70,30,22,.4)', 2.5]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const [x, y] = P(offset + Math.sin(t * Math.PI) * (offset > 0 ? 0.0028 : -0.002), side * (0.019 + t * 0.024));
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
  }

  // lips: upper with a cupid's bow, fuller lower, and the line between
  const shape = (points, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    points.forEach(([y, z], i) => {
      const [x, v] = P(y, z);
      if (i) g.lineTo(x, v);
      else g.moveTo(x, v);
    });
    g.closePath();
    g.fill();
  };
  const full = woman ? 1.12 : 1;
  shape([[-0.0565, -0.0235], [-0.0505, -0.012], [-0.0462 * (2 - full), -0.0055], [-0.049, 0], [-0.0462 * (2 - full), 0.0055], [-0.0505, 0.012], [-0.0565, 0.0235], [-0.0568, 0.008], [-0.0575, 0], [-0.0568, -0.008]], lips);
  shape([[-0.0565, -0.0235], [-0.0572, -0.008], [-0.058, 0], [-0.0572, 0.008], [-0.0565, 0.0235], [-0.064, 0.015], [-0.0685 * full, 0], [-0.064, -0.015]], lips);
  soft(-0.0645, 0, 22, 5, 'rgba(255,200,185,.30)');
  g.strokeStyle = 'rgba(55,15,15,.75)';
  g.lineWidth = 2.4;
  g.beginPath();
  [-0.0245, -0.012, 0, 0.012, 0.0245].forEach((z, i) => {
    const [x, y] = P(-0.0565 - (i === 2 ? 0.0012 : 0), z);
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  });
  g.stroke();

  if (stubble) {
    for (let i = 0; i < 5200; i++) {
      const y = -0.04 - Math.random() * 0.065;
      const z = (Math.random() - 0.5) * 0.11;
      if (y > -0.072 && y < -0.046 && Math.abs(z) < 0.022) continue; // keep the lips clean
      const [x, v] = P(y, z);
      g.fillStyle = 'rgba(28,20,18,.32)';
      g.fillRect(x, v, 1.6, 1.6);
    }
  }
  if (bindi) {
    const [x, y] = P(0.038, 0);
    g.fillStyle = '#9C0F18';
    g.beginPath();
    g.arc(x, y, 6, 0, Math.PI * 2);
    g.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.25,
    roughness: 0.52,
    envMapIntensity: 0.4,
    emissive: new THREE.Color(skin).multiplyScalar(0.09), // soft light inside the skin
  });
  textures.set(key, material);
  return material;
}

/** a copy of part of a surface, pushed outward with strand-like unevenness */
export function shell(source, keep, lift, ridges = 0) {
  const geometry = source.toNonIndexed();
  const at = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const pos = [];
  const uvs = [];
  const normals = [];
  for (let i = 0; i < at.count; i += 3) {
    const cx = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3;
    const cy = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3;
    const cz = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3;
    if (!keep(cx, cy, cz)) continue;
    for (let k = i; k < i + 3; k++) {
      const x = at.getX(k);
      const y = at.getY(k);
      const z = at.getZ(k);
      const wave = ridges ? (Math.sin(z * 520 + y * 140) + Math.sin(x * 410 - z * 90)) * ridges : 0;
      const off = lift + wave;
      pos.push(x + nor.getX(k) * off, y + nor.getY(k) * off, z + nor.getZ(k) * off);
      uvs.push(uv.getX(k), uv.getY(k));
      normals.push(nor.getX(k), nor.getY(k), nor.getZ(k));
    }
  }
  geometry.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return out;
}

let strands = null;
/** hair material with fine strand texture */
export function hairMaterial(colour = '#17110E') {
  if (!strands) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d');
    g.fillStyle = '#9a9a9a';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const light = Math.random() > 0.5 ? 255 : 40;
      g.strokeStyle = `rgba(${light},${light},${light},.5)`;
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 4, y + 14, x + (Math.random() - 0.5) * 10, y + 30);
      g.stroke();
    }
    strands = new THREE.CanvasTexture(canvas);
    strands.wrapS = strands.wrapT = THREE.RepeatWrapping;
    strands.repeat.set(6, 3);
    strands.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colour).multiplyScalar(1.7),
    map: strands,
    bumpMap: strands,
    bumpScale: 0.6,
    roughness: 0.55,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });
}

/** hairline: high on the forehead, down past the ears, low at the nape */
export const scalp = (x, y, z) => {
  if (x > 0.045) return y > 0.062 + Math.abs(z) * 0.15;
  if (x > 0.012) return y > 0.04 || (y > -0.012 && Math.abs(z) > 0.062);
  if (x > -0.03) return y > 0.022;
  return y > -0.062;
};

/**
 * Eyes, lids and ears. materials: { skin (plain), white, iris, dark }.
 * `at` is the head centre.
 */
export function addFaceParts(b, materials, at, jaw = 0.34) {
  const [ox, oy, oz] = at;
  for (const side of [-1, 1]) {
    const z = side * 0.031;
    const y = 0.005;
    const x = faceX(y, z, jaw) - 0.0078;
    b.add(materials.white, new THREE.SphereGeometry(0.0105, 14, 10), [ox + x, oy + y, oz + z]);
    b.add(materials.iris, new THREE.SphereGeometry(0.0052, 12, 8), [ox + x + 0.0073, oy + y - 0.0004, oz + z]);
    b.add(materials.dark, new THREE.SphereGeometry(0.0024, 8, 6), [ox + x + 0.0112, oy + y - 0.0004, oz + z]);
    // upper and lower lids wrap the eyeball
    const lid = (from, length) => new THREE.SphereGeometry(0.0118, 16, 6, Math.PI - 1.25, 2.5, from, length);
    b.add(materials.skin, lid(0.35, 1.08), [ox + x - 0.0004, oy + y, oz + z]);
    b.add(materials.skin, lid(1.83, 0.85), [ox + x - 0.0004, oy + y, oz + z]);
    // ear: outer rim, inner bowl and lobe
    const ez = side * (HZ * 0.99);
    b.add(materials.skin, new THREE.TorusGeometry(0.019, 0.0055, 8, 18, Math.PI * 1.45).scale(0.72, 1.35, 0.7), [ox - 0.008, oy - 0.006, oz + ez], [0, side * 0.25, -0.5]);
    b.add(materials.skin, new THREE.SphereGeometry(0.016, 10, 10).scale(0.65, 1.3, 0.25), [ox - 0.008, oy - 0.007, oz + ez]);
    b.add(materials.skin, new THREE.SphereGeometry(0.0055, 10, 8).scale(1, 1.2, 0.6), [ox - 0.004, oy - 0.029, oz + ez * 0.985]);
  }
}

/**
 * Hand hanging from the wrist: palm, four jointed fingers and a thumb.
 * `curl` bends the fingers (0 relaxed, 1 gripping).
 */
export function addHand(b, skin, wrist, { side = 1, curl = 0.25, tilt = 0 } = {}) {
  const [x, y, z] = wrist;
  const rotation = new THREE.Matrix4().makeRotationZ(tilt);
  const place = (px, py, pz) => V(px, py, pz).applyMatrix4(rotation).add(V(x, y, z)).toArray();
  const ring = (px, py, pz, a, c) => [...place(px, py, pz), a, c];
  // palm is thin front-to-back of the body (z) and broad along x
  b.add(skin, loft([ring(0, 0, 0, 0.024, 0.016), ring(0.002, -0.03, 0, 0.034, 0.015), ring(0.004, -0.072, 0, 0.036, 0.012), ring(0.005, -0.085, 0, 0.03, 0.009)], 10));
  for (let f = 0; f < 4; f++) {
    const fx = -0.022 + f * 0.016;
    const length = [0.058, 0.07, 0.074, 0.064][f];
    const bend = -side * curl * 0.04;
    b.add(skin, loft([
      ring(fx, -0.078, 0, 0.0082, 0.0082),
      ring(fx + 0.001, -0.08 - length * 0.45, bend * 0.4, 0.0076, 0.0076),
      ring(fx + 0.001, -0.08 - length * (0.78 - curl * 0.25), bend, 0.0068, 0.0068),
      ring(fx + 0.001, -0.08 - length * (1 - curl * 0.6), bend * (1.35 + curl * 0.4), 0.0045, 0.0045),
    ], 8));
  }
  b.add(skin, loft([ring(0.022, -0.018, 0, 0.013, 0.011), ring(0.044, -0.045, -side * 0.006, 0.0095, 0.0095), ring(0.05, -0.072, -side * 0.014, 0.0065, 0.0065)], 8));
}

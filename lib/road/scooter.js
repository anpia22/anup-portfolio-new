// The rider's scooter, modelled in detail. Frame: +x forward, y up, z sideways, metres.
// Fixed points the rider is posed on: seat top about 0.89, grips at (0.34, 1.07, ±0.29..0.40),
// floorboard top about 0.375. Wheels are 0.27 m radius at x = 0.64 and -0.62.
import * as THREE from 'three';
import { builder } from './vehicles';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WHEEL = 0.27;
const FRONT = 0.64;
const REAR = -0.62;
const BAR = -0.16; // the handlebar and everything on it sits this far back from where it is drawn
const rake = (y) => Math.max(0, y - 0.58) * 0.36; // the front end leans back above the wheel

// 2 = the rider's own scooter, 1 = parked bikes close up, 0 = a light copy far from the camera
let DETAIL = 2;
const lod = (hero, near, far) => (DETAIL >= 2 ? hero : DETAIL >= 1 ? near : far);
/** run `build` at a detail level; the helpers below read it */
export function withDetail(level, build) {
  const before = DETAIL;
  DETAIL = level;
  try {
    return build();
  } finally {
    DETAIL = before;
  }
}

/** apply the rake to a shape already in scooter space */
function raked(geometry) {
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) - rake(at.getY(i)));
  geometry.computeVertexNormals();
  return geometry;
}

// ---------- round primitives: fewer segments at lower detail ----------

/** segment count for the current detail level (never below `min`) */
const seg = (n, min) => lod(n, Math.max(min, Math.round(n * 0.6)), Math.max(min, Math.round(n / 4)));
export const torus = (...a) => new THREE.TorusGeometry(a[0], a[1], seg(a[2] ?? 12, 3), seg(a[3] ?? 48, 6), a[4]);
export const cylinder = (...a) => new THREE.CylinderGeometry(a[0], a[1], a[2], seg(a[3] ?? 8, 5), a[4], a[5], a[6], a[7]);
export const sphere = (...a) => new THREE.SphereGeometry(a[0], seg(a[1] ?? 32, 6), seg(a[2] ?? 16, 4), a[3], a[4], a[5], a[6]);
export const lathe = (points, segments = 12, ...rest) => new THREE.LatheGeometry(points, seg(segments, 6), ...rest);
export const circle = (r, segments = 8, ...rest) => new THREE.CircleGeometry(r, seg(segments, 6), ...rest);

// ---------- surface helpers ----------

/** Catmull-Rom through rows of numbers, so hand-written sections become a smooth surface. */
function smooth(rows, steps = lod(5, 4, 1)) {
  if (DETAIL < 1) steps = 1;
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const [p0, p1, p2, p3] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(p1.map((v, c) => 0.5 * (2 * v + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * v + 4 * p2[c] - p3[c]) * t * t + (3 * v - p0[c] - 3 * p2[c] + p3[c]) * t ** 3)));
    }
  }
  out.push(rows[rows.length - 1]);
  return out;
}

/**
 * A body panel from cross-sections [t, low, high, halfWidth, centre?]. Each section is a
 * superellipse (squareness k: 2 is oval, higher is boxier).
 * axis 'x': t=x, low/high=y, half=z · axis 'y': t=y, low/high=x, half=z · axis 'z': t=z, low/high=y, half=x about centre.
 */
function hull(sections, { axis = 'x', k = 3, around = lod(48, 32, 12) } = {}) {
  const rows = smooth(sections);
  const pos = [];
  const uv = [];
  const index = [];
  const power = (v) => Math.sign(v) * Math.abs(v) ** (2 / k);
  const place = (t, a, b, c) => (axis === 'x' ? [t, a, b] : axis === 'y' ? [a, t, b] : [c + b, a, t]);
  rows.forEach(([t, low, high, half, centre = 0], i) => {
    for (let s = 0; s < around; s++) {
      const angle = (s / around) * Math.PI * 2;
      pos.push(...place(t, (low + high) / 2 + ((high - low) / 2) * power(Math.sin(angle)), Math.max(0.001, half) * power(Math.cos(angle)), centre));
      uv.push(s / around, i / (rows.length - 1));
    }
  });
  for (let i = 0; i < rows.length - 1; i++) {
    for (let s = 0; s < around; s++) {
      const a = i * around + s;
      const b = i * around + ((s + 1) % around);
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  for (const [i, flip] of [[0, true], [rows.length - 1, false]]) {
    const start = pos.length / 3;
    for (let s = 0; s < around; s++) {
      pos.push(pos[(i * around + s) * 3], pos[(i * around + s) * 3 + 1], pos[(i * around + s) * 3 + 2]);
      uv.push(0.5, 0.5);
    }
    for (let s = 1; s < around - 1; s++) index.push(start, start + (flip ? s + 1 : s), start + (flip ? s : s + 1));
  }
  // turn the faces outward whichever way the sections run
  let volume = 0;
  const p = (j) => V(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
  for (let f = 0; f < index.length; f += 3) volume += p(index[f]).dot(p(index[f + 1]).cross(p(index[f + 2])));
  if (volume < 0) for (let f = 0; f < index.length; f += 3) [index[f + 1], index[f + 2]] = [index[f + 2], index[f + 1]];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A curved mudguard hugging a wheel centred at (cx, cy). */
function fender(cx, cy, radius, from, to, halfWidth, droop) {
  const geometry = new THREE.PlaneGeometry(1, 1, lod(40, 28, 10), lod(14, 10, 3));
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const t = at.getX(i) + 0.5;
    const s = at.getY(i) * 2;
    const angle = from + (to - from) * t;
    const end = Math.abs(t * 2 - 1) ** 4;
    const r = radius - droop * Math.abs(s) ** 2.4;
    at.setXYZ(i, cx + r * Math.cos(angle), cy + r * Math.sin(angle), s * halfWidth * (1 - 0.4 * end));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const tube = (points, radius, segments = 48, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p)), closed), lod(segments, Math.round(segments * 0.6), Math.max(4, Math.round(segments / 6))), radius, lod(10, 8, 4), closed);

function canvasTexture(width, height, paint, colour = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// ---------- materials ----------

/** a street to reflect: warm sky, buildings with windows on the horizon, dark road below */
function streetReflection() {
  const texture = canvasTexture(1024, 512, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, 262);
    sky.addColorStop(0, '#8C9DB8');
    sky.addColorStop(0.65, '#D9C7BC');
    sky.addColorStop(1, '#F2D2AC');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, 262);
    const walls = ['#B9785C', '#D2B191', '#8C6A5B', '#C99A7A', '#9AA0A0', '#E0C8A8'];
    for (let x = 0, i = 0; x < W; i++) {
      const w = 38 + ((i * 37) % 52);
      const h = 34 + ((i * 53) % 62);
      g.fillStyle = walls[i % walls.length];
      g.fillRect(x, 262 - h, w, h + 8);
      g.fillStyle = '#34404F';
      for (let wy = 262 - h + 8; wy < 252; wy += 18) for (let wx = x + 6; wx < x + w - 8; wx += 14) g.fillRect(wx, wy, 7, 10);
      x += w + ((i * 11) % 14);
    }
    const road = g.createLinearGradient(0, 268, 0, H);
    road.addColorStop(0, '#8A745F');
    road.addColorStop(0.25, '#4C4541');
    road.addColorStop(1, '#191817');
    g.fillStyle = road;
    g.fillRect(0, 268, W, H - 268);
    const sun = g.createRadialGradient(300, 140, 0, 300, 140, 70);
    sun.addColorStop(0, 'rgba(255,248,225,1)');
    sun.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = sun;
    g.fillRect(200, 60, 200, 160);
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

/** fine ripple under the clearcoat */
function peelNormals() {
  const size = 128;
  const height = new Float32Array(size * size).map(() => Math.random());
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  const soft = (x, y) => (at(x, y) * 4 + at(x - 1, y) * 2 + at(x + 1, y) * 2 + at(x, y - 1) * 2 + at(x, y + 1) * 2 + at(x - 1, y - 1) + at(x + 1, y + 1) + at(x - 1, y + 1) + at(x + 1, y - 1)) / 16;
  const texture = canvasTexture(size, size, (g) => {
    const image = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = V((soft(x - 1, y) - soft(x + 1, y)) * 3, (soft(x, y + 1) - soft(x, y - 1)) * 3, 1).normalize();
        image.data.set([128 + n.x * 127, 128 + n.y * 127, 128 + n.z * 127, 255], (y * size + x) * 4);
      }
    }
    g.putImageData(image, 0, 0);
  }, false);
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 10);
  return texture;
}

/** soft patches of duller and shinier surface */
function blotches() {
  const texture = canvasTexture(256, 256, (g) => {
    g.fillStyle = 'rgb(200,200,200)';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 30;
      const v = Math.random() > 0.5 ? 255 : 140;
      const patch = g.createRadialGradient(x, y, 0, x, y, r);
      patch.addColorStop(0, `rgba(${v},${v},${v},.35)`);
      patch.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = patch;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, false);
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

/** where the road dust sits on a vehicle: arches = wheel centres [x, y], size scales the splash round them, height = how high it reaches */
const SCOOTER_DUST = { arches: [[0.64, 0.27], [-0.62, 0.27]], size: 1, height: 0.76 };

function dusty(material, amount, shape = SCOOTER_DUST) {
  const near = shape.arches.map(([x, y]) => `arch = min(arch, length(vScooter.xy - vec2(${x.toFixed(3)}, ${y.toFixed(3)})));`).join('\n        ');
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vScooter;\nvoid main() {\nvScooter = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vScooter;
        float dustHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        float dustNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(mix(dustHash(i),dustHash(i+vec3(1,0,0)),f.x),mix(dustHash(i+vec3(0,1,0)),dustHash(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(dustHash(i+vec3(0,0,1)),dustHash(i+vec3(1,0,1)),f.x),mix(dustHash(i+vec3(0,1,1)),dustHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main() {`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float arch = 99.0;
        ${near}
        float dust = max(smoothstep(${shape.height.toFixed(3)}, ${(shape.height * 0.342).toFixed(3)}, vScooter.y), (1.0 - smoothstep(${(0.3 * shape.size).toFixed(3)}, ${(0.5 * shape.size).toFixed(3)}, arch)) * 0.95);
        float splash = smoothstep(0.62, 0.8, dustNoise(vScooter * 60.0)) * smoothstep(0.8, 0.35, vScooter.y);
        dust *= (0.35 + 0.65 * dustNoise(vScooter * 22.0)) * (0.6 + 0.4 * dustNoise(vScooter * 95.0)) * ${amount.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.25, 0.17), clamp(dust * 0.62 + splash * 0.18, 0.0, 0.6));
        roughnessFactor = mix(roughnessFactor, 0.92, dust);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat *= 1.0 - dust;
        #endif`);
  };
  material.customProgramCacheKey = () => `dusty-${amount}-${JSON.stringify(shape)}`;
  return material;
}


function materialSet() {
  const street = streetReflection();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMap: street, envMapIntensity: 0.8, ...o });
  const physical = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05, envMap: street, envMapIntensity: 0.9, ...o });
  // clearcoat with a faint orange-peel ripple and uneven gloss, like sprayed paint
  const peel = peelNormals();
  const gloss = blotches();

  // tyre: charcoal rubber; the tread is cut into the geometry and shaded by vertex colour
  const tyre = new THREE.MeshStandardMaterial({ color: '#2B2B2C', vertexColors: true, roughness: 0.86, envMap: street, envMapIntensity: 0.25 });
  const sidewall = canvasTexture(2048, 96, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#8d8d8d';
    g.font = 'bold 44px sans-serif';
    g.textBaseline = 'middle';
    for (const [text, x] of [['ROADGRIP', 40], ['90/90-12  54J', 420], ['TUBELESS', 800], ['ROADGRIP', 1064], ['90/90-12  54J', 1444], ['MADE IN INDIA', 1780]]) g.fillText(text, x, H / 2, 300);
  });
  const lettering = new THREE.MeshStandardMaterial({ map: sidewall, transparent: true, roughness: 0.75, depthWrite: false });

  const leather = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = i % 2 ? '#9a9a9a' : '#5e5e5e';
      g.beginPath();
      g.arc(Math.random() * 256, Math.random() * 256, 0.8 + Math.random() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
  }, false);
  leather.wrapT = THREE.RepeatWrapping;
  leather.repeat.set(5, 3);
  const heat = canvasTexture(64, 512, (g, W, H) => {
    // canvas bottom is the hot end by the header pipe: straw, bronze and blue discoloration
    const fade = g.createLinearGradient(0, H, 0, 0);
    for (const [stop, colour] of [[0, '#3b3230'], [0.07, '#8a6a45'], [0.15, '#b49a62'], [0.22, '#6d6486'], [0.3, '#59708f'], [0.42, '#8d9298'], [1, '#a4a8ad']]) fade.addColorStop(stop, colour);
    g.fillStyle = fade;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)';
      g.fillRect(Math.random() * W, Math.random() * H, 1, 3 + Math.random() * 9);
    }
  });

  const paints = new Map();
  /** the clearcoat paint in another colour (same ripple, gloss variation and dust) */
  const paintFor = (color, dust = 0.75, shape = SCOOTER_DUST, extra = {}) => {
    const key = `${color}-${dust}-${JSON.stringify(shape)}-${JSON.stringify(extra)}`;
    if (!paints.has(key)) {
      paints.set(key, dusty(physical({ color, metalness: 0.12, roughness: 0.42, roughnessMap: gloss, clearcoatNormalMap: peel, clearcoatNormalScale: new THREE.Vector2(0.09, 0.09), side: THREE.DoubleSide, ...extra }), dust, shape));
    }
    return paints.get(key);
  };

  return {
    paintFor,
    std,
    physical,
    // one red for every painted panel; low metalness so it stays the same red from every angle
    paint: dusty(physical({ color: '#A4111D', metalness: 0.12, roughness: 0.42, roughnessMap: gloss, clearcoatNormalMap: peel, clearcoatNormalScale: new THREE.Vector2(0.09, 0.09), side: THREE.DoubleSide }), 0.75),
    gloss: dusty(physical({ color: '#0E0F11', metalness: 0.2, roughness: 0.3, roughnessMap: gloss, side: THREE.DoubleSide }), 0.9),
    plastic: dusty(std('#1B1C1E', { roughness: 0.72, envMapIntensity: 0.4, side: THREE.DoubleSide }), 1),
    gap: std('#050506', { roughness: 0.9, envMapIntensity: 0.1 }),
    rubber: dusty(std('#141414', { roughness: 0.9, envMapIntensity: 0.25 }), 0.8),
    leather: std('#2A2523', { roughness: 0.5, roughnessMap: gloss, bumpMap: leather, bumpScale: 1.4, envMapIntensity: 0.7 }),
    stitch: std('#C9B593', { roughness: 0.8, emissive: '#2A2318' }),
    tan: std('#5A3A27', { roughness: 0.55, roughnessMap: gloss, bumpMap: leather, bumpScale: 1.2 }),
    chrome: std('#D9DDE1', { metalness: 1, roughness: 0.14, envMapIntensity: 1.1 }),
    alloy: std('#9AA0A7', { metalness: 1, roughness: 0.36 }),
    gunmetal: std('#3C4046', { metalness: 0.9, roughness: 0.4 }),
    steel: dusty(std('#5F646B', { metalness: 0.9, roughness: 0.5 }), 0.8),
    silencer: std('#FFFFFF', { map: heat, metalness: 0.9, roughness: 0.34 }),
    guard: std('#121214', { metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide }),
    brake: std('#B08F34', { metalness: 0.8, roughness: 0.4 }),
    spring: physical({ color: '#B98A17', metalness: 0.5, roughness: 0.35 }),
    lens: physical({ color: '#FFFFFF', metalness: 0, roughness: 0.015, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2.4 }),
    drl: std('#E9F1F8', { emissive: '#DCE9FF', emissiveIntensity: 0.55 }),
    redLens: physical({ color: '#8E0A0A', roughness: 0.05, transparent: true, opacity: 0.82, emissive: '#3A0000' }),
    amberLens: physical({ color: '#C66A08', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#301800' }),
    redGlow: std('#FF2A1A', { emissive: '#FF2A1A', emissiveIntensity: 0.7 }),
    // reflects a bright sky even in shade, so it never reads as a black disc
    mirror: std('#E8F0F8', { metalness: 1, roughness: 0.04, envMapIntensity: 1.8, emissive: '#3E4A5C', emissiveIntensity: 0.55 }),
    tyre,
    lettering,
  };
}

let shared = null;
/** the materials are expensive to build, so every bike shares one set */
export function getMaterials() {
  shared ??= materialSet();
  return shared;
}

// ---------- wheel ----------

/**
 * Tyre with chevron tread cut into the crown and lettering on both sidewalls.
 * R: outer radius, rim: radius where it meets the rim, half: half the section width.
 */
export function addTyre(w, m, { R, rim, half, lettering }) {
  const hi = DETAIL >= 1;
  const base = [[0.176, -0.046], [0.196, -0.06], [0.226, -0.064], [0.252, -0.052], [0.265, -0.032], [0.27, 0], [0.265, 0.032], [0.252, 0.052], [0.226, 0.064], [0.196, 0.06], [0.176, 0.046]];
  const widen = half / 0.065;
  const map = ([r, a]) => new THREE.Vector2(rim + ((r - 0.176) / 0.094) * (R - rim), a * widen);
  const curve = new THREE.SplineCurve(base.map(map));
  const tyre = new THREE.LatheGeometry(curve.getPoints(lod(72, 24, 10)), lod(240, 120, 40));
  const at = tyre.attributes.position;
  const shade = new Float32Array(at.count * 3);
  const step = THREE.MathUtils.smoothstep;
  const crown = rim + 0.735 * (R - rim);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const axial = at.getY(i);
    const z = at.getZ(i);
    const radius = Math.hypot(x, z);
    let cut = 0;
    if (radius > crown) {
      // chevron grooves every 5 cm, plus a channel round the middle
      const phase = (Math.atan2(z, x) * R) / 0.05 + Math.abs(axial) / 0.05;
      const f = phase - Math.floor(phase);
      const a = Math.abs(axial) / widen;
      const chevron = step(f, 0.0, 0.08) * (1 - step(f, 0.26, 0.34)) * step(a, 0.006, 0.01);
      const channel = 1 - step(a, 0.003, 0.0055);
      cut = Math.max(chevron, channel);
    }
    const r = radius - cut * 0.008;
    at.setXYZ(i, (x / radius) * r, axial, (z / radius) * r);
    shade.fill(1 - cut * 0.78, i * 3, i * 3 + 3);
  }
  tyre.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  tyre.computeVertexNormals();
  w.add(m.tyre, tyre, [0, 0, 0], [Math.PI / 2, 0, 0]);
  if (!hi) return;
  // lettering wraps each sidewall, and a rim-protector rib sits beside it
  for (const side of [-1, 1]) {
    const band = [[0.201, 0.0612], [0.214, 0.0638], [0.228, 0.065], [0.241, 0.061]].map(([r, a]) => map([r, a * side]));
    const ring = new THREE.LatheGeometry(side > 0 ? band.reverse() : band, lod(120, 96, 48));
    const uv = ring.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, side > 0 ? 1 - uv.getX(i) : uv.getX(i), side > 0 ? 1 - uv.getY(i) : uv.getY(i));
    w.add(lettering, ring, [0, 0, 0], [Math.PI / 2, 0, 0]);
    w.add(m.rubber, torus(rim + (0.02 / 0.094) * (R - rim), 0.0032, 6, 96), [0, 0, side * 0.0605 * widen]);
  }
}

function createWheel(m, disc) {
  const w = builder({ turn: false, detail: DETAIL });
  const hi = DETAIL >= 1;
  addTyre(w, m, { R: 0.27, rim: 0.176, half: 0.065, lettering: m.lettering });
  // rim barrel and polished lips
  w.add(m.gunmetal, cylinder(0.168, 0.168, 0.09, hi ? 64 : 32, 1, true), [0, 0, 0], [Math.PI / 2, 0, 0]);
  w.add(m.gunmetal, cylinder(0.16, 0.16, 0.09, hi ? 64 : 32, 1, true).scale(-1, 1, 1), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (const z of [-0.046, 0.046]) {
    w.add(m.alloy, torus(0.175, 0.008, hi ? 10 : 5, hi ? 72 : 32), [0, 0, z]);
    w.add(m.alloy, new THREE.RingGeometry(0.158, 0.172, hi ? 72 : 32), [0, 0, z * 1.02], [0, z > 0 ? 0 : Math.PI, 0]);
  }
  // five twin spokes
  const spoke = new THREE.Shape();
  spoke.moveTo(0.04, -0.012);
  spoke.quadraticCurveTo(0.1, -0.007, 0.163, -0.011);
  spoke.lineTo(0.163, 0.011);
  spoke.quadraticCurveTo(0.1, 0.007, 0.04, 0.012);
  spoke.closePath();
  const blade = new THREE.ExtrudeGeometry(spoke, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
  blade.translate(0, 0, -0.011);
  for (let i = 0; i < 5; i++) {
    for (const offset of hi ? [-0.13, 0.13] : [0]) w.add(m.gunmetal, blade.clone(), [0, 0, 0], [0, 0, (i / 5) * Math.PI * 2 + offset]);
  }
  blade.dispose();
  // hub, cap and wheel nuts
  w.add(m.alloy, cylinder(0.048, 0.048, 0.095, 32), [0, 0, 0], [Math.PI / 2, 0, 0]);
  w.add(m.chrome, sphere(0.024, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), [0, 0, 0.047], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < (hi ? 5 : 0); i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    for (const z of [-0.05, 0.05]) w.add(m.chrome, cylinder(0.006, 0.006, 0.006, 8), [Math.cos(a) * 0.035, Math.sin(a) * 0.035, z], [Math.PI / 2, 0, 0]);
  }
  if (hi) w.rod(m.chrome, [0, -0.168, 0.02], [0, -0.14, 0.034], 0.005); // valve
  if (disc) {
    const rotor = new THREE.Shape();
    rotor.absarc(0, 0, 0.128, 0, Math.PI * 2);
    const bore = new THREE.Path();
    bore.absarc(0, 0, 0.074, 0, Math.PI * 2, true);
    rotor.holes.push(bore);
    for (let i = 0; i < (hi ? 22 : 0); i++) {
      const a = (i / 22) * Math.PI * 2;
      const hole = new THREE.Path();
      const r = 0.098 + (i % 2) * 0.014;
      hole.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0065, 0, Math.PI * 2, true);
      rotor.holes.push(hole);
    }
    w.add(m.alloy, new THREE.ExtrudeGeometry(rotor, { depth: 0.005, bevelEnabled: false, curveSegments: hi ? 48 : 20 }), [0, 0, 0.058]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      w.rod(m.steel, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.058], [Math.cos(a + 0.35) * 0.076, Math.sin(a + 0.35) * 0.076, 0.06], 0.007);
    }
  }
  return w.build();
}

// ---------- bodywork and running gear ----------

function bodywork(b, m, lamp) {
  const mirrored = (draw) => [-1, 1].forEach(draw);

  // rear body: one curved shell with the wheel arch underneath
  const rear = [[-0.97, 0.66, 0.72, 0.03], [-0.93, 0.605, 0.772, 0.1], [-0.82, 0.578, 0.806, 0.156], [-0.66, 0.6, 0.826, 0.19], [-0.5, 0.52, 0.826, 0.206], [-0.36, 0.4, 0.808, 0.208], [-0.24, 0.345, 0.782, 0.192], [-0.14, 0.34, 0.66, 0.14], [-0.11, 0.345, 0.56, 0.07]];
  b.add(m.paint, hull(rear, { k: 3.8 }));
  // lower cladding and the chrome waistline
  b.add(m.plastic, hull([[-0.52, 0.5, 0.56, 0.209], [-0.38, 0.39, 0.47, 0.214], [-0.24, 0.338, 0.41, 0.198], [-0.14, 0.336, 0.4, 0.145]], { k: 3.4 }));
  mirrored((side) => {
    const flank = (list, level, out = 0.0006) => smooth(list, 4).map(([x, low, high, half]) => [x, low + (high - low) * level, side * (half + out)]);
    b.add(m.gap, tube(flank(rear.slice(1, 8), 0.58), 0.0015, 80)); // panel split
    b.add(m.gap, tube(flank(rear.slice(2, 7), 0.2, -0.004), 0.0014, 60));
    b.add(m.alloy, tube(flank(rear.slice(3, 6), 0.52, 0.002), 0.0036, 40)); // moulding
    // pillion footpeg
    b.rod(m.chrome, [-0.46, 0.4, side * 0.17], [-0.46, 0.39, side * 0.245], 0.012);
    b.rod(m.rubber, [-0.46, 0.39, side * 0.215], [-0.46, 0.389, side * 0.262], 0.018);
  });

  // floorboard with a ribbed rubber mat
  b.add(m.plastic, hull([[-0.14, 0.28, 0.358, 0.14], [0, 0.285, 0.362, 0.172], [0.22, 0.285, 0.362, 0.178], [0.38, 0.295, 0.37, 0.162], [0.45, 0.31, 0.375, 0.1]], { k: 4 }));
  for (let i = 0; i < 9; i++) b.round(m.rubber, 0.34, 0.012, 0.014, 0.13, 0.367, -0.12 + i * 0.03, 0.004);
  mirrored((side) => b.add(m.chrome, tube([[-0.08, 0.33, side * 0.166], [0.12, 0.33, side * 0.18], [0.34, 0.335, side * 0.17]], 0.005)));

  // front apron / leg shield
  const apron = [[0.31, 0.31, 0.37, 0.12], [0.36, 0.33, 0.395, 0.168], [0.46, 0.4, 0.47, 0.2], [0.54, 0.445, 0.545, 0.22], [0.61, 0.47, 0.66, 0.232], [0.71, 0.49, 0.71, 0.236], [0.82, 0.505, 0.7, 0.226], [0.92, 0.52, 0.668, 0.19], [1.0, 0.538, 0.628, 0.112]];
  b.add(m.paint, raked(hull(apron, { axis: 'y', k: 3.5 })));
  // slim centre panel with a single chrome blade and a round emblem
  b.add(m.paint, raked(hull([[0.6, 0.655, 0.667, 0.012], [0.66, 0.692, 0.712, 0.024], [0.76, 0.69, 0.71, 0.03], [0.85, 0.674, 0.694, 0.036], [0.9, 0.652, 0.674, 0.012]], { axis: 'y', k: 2.6 })));
  b.add(m.chrome, raked(tube([[0.711, 0.655, 0], [0.714, 0.74, 0], [0.708, 0.82, 0]], 0.0032, 24)));
  b.add(m.chrome, torus(0.017, 0.0035, 10, 32), [0.696 - rake(0.865), 0.865, 0], [0, Math.PI / 2, 0]);
  b.add(m.alloy, circle(0.015, 32), [0.696 - rake(0.865), 0.865, 0], [0, Math.PI / 2, 0]);
  mirrored((side) => {
    b.add(m.gap, raked(tube([[0.65, 0.93, side * 0.132], [0.7, 0.8, side * 0.192], [0.706, 0.68, side * 0.2], [0.652, 0.575, side * 0.188], [0.55, 0.46, side * 0.196]], 0.0013, 48)));
    b.add(m.amberLens, sphere(1, 20, 14).scale(0.01, 0.044, 0.019), [0.689 - rake(0.8), 0.8, side * 0.178], [0, -side * 0.5, side * 0.38]);
    b.add(m.chrome, torus(1, 0.07, 6, 32).scale(0.02, 0.046, 0.016), [0.688 - rake(0.8), 0.8, side * 0.178], [0, Math.PI / 2 - side * 0.5, 0]);
  });
  // inner wall behind the wheel, with a luggage hook
  b.add(m.plastic, raked(hull([[0.42, 0.405, 0.43, 0.17], [0.6, 0.462, 0.49, 0.21], [0.82, 0.492, 0.515, 0.19], [0.94, 0.51, 0.532, 0.13]], { axis: 'y', k: 3 })));
  b.add(m.chrome, raked(tube([[0.495, 0.76, 0], [0.45, 0.755, 0], [0.445, 0.72, 0], [0.47, 0.71, 0]], 0.007, 24)));

  // steering column and handlebar cowl
  b.add(m.plastic, hull([[0.94, 0.4, 0.5, 0.055], [1.02, 0.37, 0.46, 0.05]], { axis: 'y', k: 2.4, around: 28 }));
  // everything from here to the seat rides on the handlebar, set back toward the rider
  b.place(new THREE.Matrix4().makeTranslation(BAR, 0, 0));
  const cowl = [[-0.258, 1.042, 1.1, 0.036, 0.518], [-0.2, 1.008, 1.128, 0.068, 0.548], [-0.11, 0.968, 1.152, 0.094, 0.574], [0, 0.948, 1.162, 0.104, 0.582], [0.11, 0.968, 1.152, 0.094, 0.574], [0.2, 1.008, 1.128, 0.068, 0.548], [0.258, 1.042, 1.1, 0.036, 0.518]];
  b.add(m.paint, hull(cowl, { axis: 'z', k: 3.1 }));
  b.add(m.gloss, tube([[0.612, 1.012, -0.17], [0.682, 0.99, -0.07], [0.69, 0.985, 0], [0.682, 0.99, 0.07], [0.612, 1.012, 0.17]], 0.007, 40)); // cowl seam

  // headlamp: bezel, ringed chrome reflector, projector bulb, daytime strip and a clear lens
  const oval = (geometry) => geometry.scale(1, 1, 1);
  b.add(m.chrome, torus(1, 0.075, 10, 56).scale(0.086, 0.052, 0.08), [0.683, 1.058, 0], [0, Math.PI / 2, 0]);
  b.add(m.gunmetal, circle(1, 56).scale(0.082, 0.049, 1), [0.672, 1.058, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.2;
    b.add(m.chrome, oval(torus(1, 0.06, 8, 48).scale(0.074 * k, 0.043 * k, 0.045)), [0.674 + i * 0.0012, 1.058, 0], [0, Math.PI / 2, 0]);
  }
  b.add(m.chrome, sphere(0.021, 24, 14), [0.673, 1.058, 0]);
  b.add(lamp, sphere(0.0125, 20, 14), [0.69, 1.058, 0]);
  b.add(m.drl, tube([[0.683, 1.027, -0.055], [0.692, 1.02, 0], [0.683, 1.027, 0.055]], 0.0034, 24));
  b.add(m.lens, sphere(1, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.049, 0.026, 0.08), [0.684, 1.058, 0], [0, 0, -Math.PI / 2]);

  // instrument pod
  b.add(m.gloss, hull([[1.12, 0.49, 0.57, 0.075], [1.148, 0.495, 0.562, 0.068]], { axis: 'y', k: 2.2, around: 36 }));

  // handlebar, grips, switches, levers, mirrors
  b.rod(m.chrome, [0.5, 1.07, -0.3], [0.5, 1.07, 0.3], 0.014);
  mirrored((side) => {
    b.rod(m.rubber, [0.5, 1.07, side * 0.292], [0.5, 1.07, side * 0.39], 0.019);
    for (let i = 0; i < 8; i++) b.add(m.rubber, torus(0.019, 0.0028, 6, 20), [0.5, 1.07, side * (0.298 + i * 0.012)]);
    b.rod(m.chrome, [0.5, 1.07, side * 0.39], [0.5, 1.07, side * 0.408], 0.021); // bar end
    b.round(m.plastic, 0.052, 0.052, 0.045, 0.502, 1.072, side * 0.268, 0.012); // switch box
    b.add(side > 0 ? m.redLens : m.amberLens, cylinder(0.008, 0.008, 0.008, 12), [0.478, 1.088, side * 0.268], [0, 0, Math.PI / 2]);
    b.add(m.alloy, tube([[0.535, 1.082, side * 0.258], [0.566, 1.078, side * 0.292], [0.568, 1.07, side * 0.345], [0.556, 1.064, side * 0.395]], 0.0065, 24));
    b.add(m.gloss, tube([[0.53, 1.115, side * 0.2], [0.512, 1.22, side * 0.255], [0.495, 1.3, side * 0.32], [0.49, 1.325, side * 0.352]], 0.0065, 24));
    const shell = sphere(1, 28, 18).scale(0.028, 0.048, 0.074);
    b.add(m.gloss, shell, [0.492, 1.338, side * 0.375], [side * 0.12, 0, 0]);
    b.add(m.mirror, circle(1, 32).scale(0.066, 0.041, 1), [0.463, 1.338, side * 0.375], [side * 0.12, -Math.PI / 2, 0]);
    b.add(m.chrome, torus(1, 0.07, 8, 40).scale(0.071, 0.046, 0.05), [0.468, 1.338, side * 0.375], [side * 0.12, Math.PI / 2, 0]); // surround, visible from the front too
  });

  b.place(null);

  // seat with piping, stitched seams and ribbed cover
  const seat = [[-0.822, 0.838, 0.874, 0.06], [-0.75, 0.815, 0.886, 0.13], [-0.6, 0.812, 0.893, 0.16], [-0.42, 0.808, 0.897, 0.156], [-0.27, 0.8, 0.895, 0.138], [-0.16, 0.795, 0.893, 0.125], [-0.08, 0.792, 0.878, 0.1], [-0.045, 0.79, 0.838, 0.045]];
  b.add(m.leather, hull(seat, { k: 2.8 }));
  mirrored((side) => {
    const flank = (level, out) => smooth(seat.slice(0, 8), 5).map(([x, low, high, half]) => [x, low + (high - low) * level, side * (half + out)]);
    const panel = flank(0.4, 0.0006);
    b.add(m.tan, tube(panel, 0.009, 90));
    b.add(m.stitch, tube(flank(0.62, 0.0022), 0.0017, 90));
    b.add(m.stitch, tube(flank(0.18, 0.0022), 0.0017, 90));
    b.add(m.gap, tube(flank(0.78, 0.001), 0.0026, 90)); // welt seam
  });
  mirrored((side) => {
    b.add(m.chrome, tube(smooth(seat, 4).map(([x, low, high, half]) => [x, low + (high - low) * 0.2, side * (half + 0.002)]), 0.0035, 80));
    b.add(m.stitch, tube(smooth(seat.slice(1, 7), 4).map(([x, low, high, half]) => [x, high - 0.006, side * half * 0.74]), 0.0021, 80));
    b.add(m.gap, tube(smooth(seat.slice(1, 7), 4).map(([x, low, high, half]) => [x, high - 0.004, side * half * 0.6]), 0.0022, 80));
  });
  // stitched ribs across the passenger end
  for (let i = 0; i < 6; i++) {
    const x = -0.74 + i * 0.058;
    b.add(m.gap, tube([[x, 0.884, -0.09], [x, 0.8945, -0.04], [x, 0.896, 0], [x, 0.8945, 0.04], [x, 0.884, 0.09]], 0.0018, 24));
    b.add(m.stitch, tube([[x + 0.006, 0.884, -0.088], [x + 0.006, 0.8944, -0.04], [x + 0.006, 0.896, 0], [x + 0.006, 0.8944, 0.04], [x + 0.006, 0.884, 0.088]], 0.0008, 24));
  }

  // grab rail
  b.add(m.alloy, tube([[-0.72, 0.822, -0.186], [-0.84, 0.862, -0.17], [-0.945, 0.87, -0.11], [-0.98, 0.87, 0], [-0.945, 0.87, 0.11], [-0.84, 0.862, 0.17], [-0.72, 0.822, 0.186]], 0.014, 64));
  for (const z of [-0.09, 0.09]) b.rod(m.alloy, [-0.955, 0.866, z], [-0.9, 0.78, z * 0.8], 0.008);

  // tail lamp and rear indicators
  b.add(m.redGlow, sphere(1, 20, 12).scale(0.018, 0.016, 0.07), [-0.958, 0.7, 0]);
  b.add(m.redLens, sphere(1, 32, 18).scale(0.038, 0.036, 0.105), [-0.958, 0.7, 0]);
  b.add(m.chrome, torus(1, 0.08, 8, 40).scale(0.108, 0.04, 0.05), [-0.945, 0.7, 0], [0, Math.PI / 2, 0]);
  mirrored((side) => b.add(m.amberLens, sphere(1, 20, 14).scale(0.036, 0.016, 0.02), [-0.93, 0.694, side * 0.128], [0, side * 0.6, 0]));
  // number-plate hanger and reflector
  b.add(m.plastic, tube([[-0.9, 0.64, 0], [-0.95, 0.575, 0], [-0.975, 0.48, 0]], 0.022, 24));
  b.round(m.plastic, 0.014, 0.13, 0.23, -0.968, 0.52, 0, 0.005, [0, 0, -0.25]);
  b.add(m.redLens, sphere(1, 12, 8).scale(0.008, 0.012, 0.03), [-0.992, 0.438, 0]);

  // mudguards and wheel-arch liners
  b.add(m.paint, fender(FRONT, WHEEL, 0.318, 0.22, 2.75, 0.095, 0.045));
  b.add(m.plastic, fender(FRONT, WHEEL, 0.305, 0.3, 2.65, 0.08, 0.04));
  b.add(m.plastic, fender(REAR, WHEEL, 0.318, 0.55, 2.55, 0.095, 0.03));
  b.add(m.gloss, fender(REAR, WHEEL, 0.33, 2.2, 2.9, 0.1, 0.04)); // rear mud flap
}

function running(b, m, { sideStand = false } = {}) {
  const mirrored = (draw) => [-1, 1].forEach(draw);

  // telescopic fork with boots, lower legs and axle
  mirrored((side) => {
    const z = side * 0.082;
    b.rod(m.chrome, [0.6, 0.43, z], [0.505, 0.8, z], 0.019);
    b.rod(m.gunmetal, [FRONT, WHEEL, z], [0.594, 0.455, z], 0.027);
    for (let i = 0; i < 6; i++) b.add(m.rubber, torus(0.021, 0.007, 6, 20), [0.593 - i * 0.0103, 0.462 + i * 0.04, z], [Math.PI / 2, 0, -0.252]);
    b.add(m.alloy, cylinder(0.02, 0.02, 0.025, 16), [FRONT, WHEEL, side * 0.092], [Math.PI / 2, 0, 0]);
  });
  b.rod(m.steel, [FRONT, WHEEL, -0.09], [FRONT, WHEEL, 0.09], 0.012);
  // brake caliper over the disc, with its hose
  b.round(m.brake, 0.06, 0.095, 0.045, FRONT - 0.103, WHEEL + 0.052, 0.072, 0.018, [0, 0, 1.05]);
  for (const dy of [-0.018, 0.022]) b.add(m.chrome, cylinder(0.007, 0.007, 0.006, 10), [FRONT - 0.105, WHEEL + 0.052 + dy, 0.097], [Math.PI / 2, 0, 0]);
  b.add(m.rubber, tube([[FRONT - 0.11, WHEEL + 0.09, 0.075], [FRONT - 0.17, 0.5, 0.12], [0.49, 0.72, 0.12], [0.4, 1.0, 0.07]], 0.006));
  b.add(m.rubber, tube([[0.4, 1.03, -0.07], [0.41, 0.86, -0.13], [0.42, 0.45, -0.09], [0.1, 0.27, -0.08]], 0.005));

  // rear: swing arm and engine case on the left with covers and bolts
  b.add(m.steel, hull([[-0.69, 0.235, 0.31, 0.035], [-0.62, 0.21, 0.335, 0.05], [-0.45, 0.235, 0.33, 0.042], [-0.3, 0.2, 0.37, 0.06], [-0.14, 0.23, 0.33, 0.045]], { k: 2.6, around: 32 }), [0, 0, -0.118]);
  b.add(m.gunmetal, cylinder(0.062, 0.068, 0.028, 40), [REAR, WHEEL, -0.162], [Math.PI / 2, 0, 0]);
  b.add(m.alloy, torus(0.044, 0.004, 8, 36), [REAR, WHEEL, -0.178]);
  b.add(m.chrome, cylinder(0.014, 0.014, 0.014, 16), [REAR, WHEEL, -0.182], [Math.PI / 2, 0, 0]);
  b.rod(m.steel, [REAR, WHEEL, -0.18], [REAR + 0.045, WHEEL + 0.075, -0.18], 0.006);
  b.add(m.alloy, cylinder(0.075, 0.085, 0.03, 40), [-0.3, 0.285, -0.18], [Math.PI / 2, 0, 0]);
  b.add(m.chrome, torus(0.05, 0.005, 8, 32), [-0.3, 0.285, -0.197]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add(m.chrome, cylinder(0.007, 0.007, 0.008, 8), [-0.3 + Math.cos(a) * 0.066, 0.285 + Math.sin(a) * 0.066, -0.197], [Math.PI / 2, 0, 0]);
  }
  b.rod(m.chrome, [-0.3, 0.285, -0.2], [-0.37, 0.42, -0.215], 0.008); // kick lever
  b.rod(m.rubber, [-0.37, 0.42, -0.215], [-0.37, 0.42, -0.255], 0.013);
  b.add(m.rubber, tube([[-0.42, 0.34, -0.1], [-0.35, 0.44, -0.06], [-0.2, 0.42, -0.05]], 0.02, 24)); // air duct

  // rear shock absorber: damper and a coil spring
  const foot = V(-0.665, 0.3, -0.13);
  const head = V(-0.54, 0.6, -0.13);
  b.rod(m.chrome, foot.toArray(), head.toArray(), 0.011);
  b.rod(m.gunmetal, foot.clone().lerp(head, 0.55).toArray(), head.toArray(), 0.022);
  const axis = head.clone().sub(foot).normalize();
  const u = V(0, 0, 1);
  const w = axis.clone().cross(u).normalize();
  const coil = Array.from({ length: 160 }, (_, i) => {
    const t = i / 159;
    const a = t * Math.PI * 2 * 9;
    return foot.clone().lerp(head, 0.07 + t * 0.72).addScaledVector(u, Math.cos(a) * 0.027).addScaledVector(w, Math.sin(a) * 0.027).toArray();
  });
  b.add(m.spring, tube(coil, 0.0058, 220));
  for (const p of [foot, head]) b.add(m.steel, torus(0.016, 0.008, 8, 20), p.toArray());

  // exhaust on the right: header pipe, silencer, heat shield and tail tip
  b.add(m.steel, tube([[-0.12, 0.25, 0.04], [-0.24, 0.205, 0.1], [-0.4, 0.23, 0.165], [-0.52, 0.29, 0.175]], 0.022, 32));
  const can = lathe(
    [[0.001, 0], [0.025, 0], [0.038, 0.05], [0.049, 0.12], [0.054, 0.36], [0.047, 0.395], [0.03, 0.405], [0.001, 0.405]].map(([r, y]) => new THREE.Vector2(r, y)),
    36,
  );
  b.add(m.silencer, can, [-0.52, 0.29, 0.178], [0, 0, Math.PI / 2 - 0.14]);
  const axisX = -Math.cos(0.14);
  const axisY = Math.sin(0.14);
  const along = (d) => [-0.52 + axisX * d, 0.29 + axisY * d, 0.178];
  b.add(m.guard, cylinder(0.0605, 0.0605, 0.2, 36, 1, true, -1.05, 2.1), along(0.235), [0, 0, Math.PI / 2 - 0.14]);
  for (const d of [0.15, 0.32]) {
    const [x, y, z] = along(d);
    b.add(m.chrome, cylinder(0.008, 0.008, 0.006, 12), [x, y, z + 0.062], [Math.PI / 2, 0, 0]); // guard screws
  }
  b.add(m.chrome, cylinder(0.03, 0.033, 0.06, 28, 1, true), along(0.428), [0, 0, Math.PI / 2 - 0.14]); // chrome tip
  b.add(m.chrome, torus(0.03, 0.004, 8, 28), along(0.458), [0, Math.PI / 2, -0.14]);
  b.add(m.chrome, torus(0.052, 0.004, 8, 32), along(0.37), [0, Math.PI / 2, -0.14]); // weld band
  b.add(m.gap, circle(0.027, 20), along(0.45), [0, -Math.PI / 2, 0]);

  // stands folded up under the floor
  b.add(m.steel, tube([[0.06, 0.26, -0.13], [-0.14, 0.225, -0.17], [-0.32, 0.2, -0.17]], 0.012, 24));
  b.rod(m.steel, [-0.08, 0.27, -0.09], [-0.08, 0.27, 0.09], 0.016);
  if (sideStand) {
    // parked: the scooter leans on its side stand
    b.rod(m.steel, [-0.08, 0.27, -0.1], [-0.13, 0.03, -0.3], 0.013);
    b.round(m.rubber, 0.07, 0.016, 0.05, -0.14, 0.008, -0.31, 0.006);
  }
}

/** number plate, instrument dial and badges, as separate textured pieces */
function decals(group, { plate: lines = ['MH 12', 'RD 2025'], badge = 'Anup Ashtankar', dial: showDial = true } = {}) {
  const add = (texture, width, height, position, rotation, o = {}) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.35, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...o }),
    );
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    group.add(mesh);
    return mesh;
  };
  const plate = canvasTexture(256, 136, (g) => {
    g.fillStyle = '#F6F4EE';
    g.fillRect(0, 0, 256, 136);
    g.strokeStyle = '#111';
    g.lineWidth = 6;
    g.strokeRect(5, 5, 246, 126);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.font = 'bold 48px sans-serif';
    g.fillText(lines[0], 128, 62);
    g.fillText(lines[1], 128, 116);
  });
  const plateMesh = add(plate, 0.205, 0.11, [-0.977, 0.522, 0], [0, -Math.PI / 2, 0]);
  plateMesh.rotateX(-0.25);
  plateMesh.name = 'plate';
  if (showDial) {
    const dial = canvasTexture(256, 256, (g) => {
      g.fillStyle = '#0B0D10';
      g.beginPath();
      g.arc(128, 128, 126, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#E8ECEF';
      g.fillStyle = '#E8ECEF';
      g.font = 'bold 20px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
        g.lineWidth = i % 2 ? 2 : 5;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
        g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118);
        g.stroke();
        if (i % 2 === 0) g.fillText(String(i * 10), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
      }
      g.fillStyle = '#C6F432';
      g.fillText('km/h', 128, 176);
      g.strokeStyle = '#FF4B3A';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(128, 128);
      g.lineTo(78, 94);
      g.stroke();
    });
    add(dial, 0.07, 0.07, [0.529 + BAR, 1.15, 0], [-Math.PI / 2, 0, -Math.PI / 2], { emissive: '#ffffff', emissiveMap: dial, emissiveIntensity: 0.5 });
  }
  if (badge) {
    const mark = canvasTexture(512, 128, (g) => {
      g.font = 'italic bold 74px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#E9EDF1';
      g.fillText(badge, 256, 66, 480);
    });
    for (const side of [-1, 1]) add(mark, 0.2, 0.05, [-0.47, 0.745, side * 0.209], [0, side > 0 ? 0 : Math.PI, 0], { metalness: 0.7, roughness: 0.25 });
  }
}

let shadowMap = null;
/** dark patches where the tyres meet the road, and a soft one under the body */
export function contactShadows({ front = FRONT, rear = REAR, tyreWidth = 0.17, body = 1.9, bodyWidth = 0.62 } = {}) {
  shadowMap ??= canvasTexture(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.45, 'rgba(0,0,0,.62)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  });
  const group = new THREE.Group();
  for (const [x, length, width, opacity] of [[front, 0.26, tyreWidth, 0.85], [rear, 0.28, tyreWidth + 0.02, 0.85], [(front + rear) / 2, body, bodyWidth, 0.42]]) {
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(length, width),
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0, 0);
    group.add(patch);
  }
  return group;
}

/**
 * @param lamp material of the headlamp bulb and light bar (the scene fades its glow)
 * @param options colour (paint), detail (2 hero, 1 near, 0 far), badge (side text or null), plate (two lines),
 *   sideStand, attachShadows (put the contact shadows inside the group, for parked scooters)
 * @returns {{ group: THREE.Group, wheels: THREE.Group[], shadows: THREE.Group | null }}
 */
export function createScooter(lamp, options = {}) {
  const { colour = null, detail = 2, badge = 'Anup Ashtankar', plate = ['MH 12', 'RD 2025'], sideStand = false, attachShadows = false } = options;
  return withDetail(detail, () => {
    const base = getMaterials();
    const m = colour ? { ...base, paint: base.paintFor(colour) } : base;
    const b = builder({ turn: false, detail });
    bodywork(b, m, lamp);
    running(b, m, { sideStand });
    const group = b.build();
    decals(group, { plate, badge: detail >= 1 ? badge : null, dial: detail >= 1 });

    const wheels = [FRONT, REAR].map((x, i) => {
      const wheel = createWheel(m, i === 0);
      wheel.position.set(x, WHEEL, 0);
      group.add(wheel);
      return wheel;
    });
    const shadows = contactShadows();
    if (attachShadows) {
      shadows.position.y = 0.004;
      group.add(shadows);
      return { group, wheels, shadows: null };
    }
    return { group, wheels, shadows };
  });
}

// helpers other bikes reuse
export { hull, smooth, tube, fender, canvasTexture, dusty };

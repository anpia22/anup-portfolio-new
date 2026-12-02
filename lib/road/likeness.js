// Hair and glasses that make the rider look like the site owner: thick jet-black hair with
// volume on top and a loose fringe, short sides, and thick black rectangular frames.
// Hair is built from "hair cards": curved ribbons carrying a texture of many fine strands.
// Everything is made in the character's rest pose (x forward, y up, z his right, metres)
// and then attached to the head bone.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = THREE.MathUtils.smoothstep;

// The open edge of this head model where the cap was, measured from the file:
// [degrees round from the forehead, height, distance from the head's vertical axis]
const EDGE = [[0, 1.6995, 0.0875], [15, 1.699, 0.088], [30, 1.694, 0.0885], [45, 1.687, 0.0855], [60, 1.674, 0.081], [75, 1.657, 0.0795], [90, 1.647, 0.0805], [105, 1.641, 0.0805], [120, 1.628, 0.0815], [135, 1.621, 0.083], [150, 1.627, 0.0815], [165, 1.623, 0.078], [180, 1.621, 0.0775]];
const AXIS = 0.015; // x of that axis
const APEX = 1.747; // top of the head

/** repeatable pseudo-random numbers, so the hairstyle is the same on every visit */
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * The crown of the head. Removing the cap leaves the head mesh open; this surface starts
 * exactly on that edge and closes over it, so there is no ledge or gap.
 * at(a, t): a is the direction round the head (0 = forehead), t from 0 (edge) to 1 (top).
 */
function createCrown() {
  const sample = (a) => {
    const around = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    const degrees = (around * 180) / Math.PI;
    const i = Math.min(EDGE.length - 2, Math.floor(degrees / 15));
    const k = (degrees - EDGE[i][0]) / 15;
    // the owner's hairline sits lower on the forehead than where the cap ended, with temples set back
    const forehead = smooth(Math.cos(a), 0.45, 0.9);
    const temple = 0.0045 * Math.exp(-(((around - 0.68) / 0.2) ** 2));
    const ragged = (Math.sin(a * 29) * 0.0008 + Math.sin(a * 47 + 1.3) * 0.0006) * forehead;
    return {
      y: EDGE[i][1] + (EDGE[i + 1][1] - EDGE[i][1]) * k - 0.0095 * forehead + temple + ragged,
      r: EDGE[i][2] + (EDGE[i + 1][2] - EDGE[i][2]) * k + 0.0024 * forehead,
    };
  };
  const at = (a, t, lift = 0) => {
    const { y, r } = sample(a);
    const angle = THREE.MathUtils.clamp(t, 0, 1) * (Math.PI / 2);
    // bulges a little above the edge like a skull, then closes at the top
    const radius = r * Math.cos(angle) ** 0.68 * (1 + 0.025 * Math.sin(angle * 2)) + lift * Math.cos(angle);
    return V(AXIS + Math.cos(a) * radius, y + (APEX - y) * Math.sin(angle) ** 0.92 + lift * Math.sin(angle), Math.sin(a) * radius);
  };
  const middle = V(AXIS, 1.66, 0);
  const normal = (p) => V(p.x - middle.x, (p.y - middle.y) * 1.2, p.z - middle.z).normalize();
  return { at, normal };
}

/** four columns of strand clumps: roots at the top of the canvas, tapering tips at the bottom */
function strandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const rnd = random(7);
  g.lineCap = 'round';
  for (let column = 0; column < 4; column++) {
    const left = column * 256;
    const strand = (count, widthMin, widthMax, lengthMin) => {
      for (let i = 0; i < count; i++) {
        const x = left + 22 + rnd() * 212;
        const length = 512 * (lengthMin + (1 - lengthMin) * rnd());
        const drift = (rnd() - 0.5) * 28 + (left + 128 - x) * 0.3; // strands gather toward the tip
        const tone = rnd();
        const light = tone > 0.9 ? 112 : tone > 0.62 ? 62 : 30; // black, with sheen that shows the locks
        g.strokeStyle = `rgb(${light}, ${light * 0.94}, ${light * 0.96})`;
        // each strand is drawn in pieces so that it thins toward the tip
        const bend = (rnd() - 0.5) * 12; // nearly straight
        const wave = 5 + rnd() * 6;
        const phase = rnd() * 6.28;
        let px = x;
        let py = 0;
        for (let s = 1; s <= 6; s++) {
          const t = s / 6;
          const nx = x + drift * t * t * 0.5 + Math.sin(t * Math.PI) * bend + Math.sin(t * 5.2 + phase) * wave * t;
          const ny = length * t;
          g.lineWidth = (widthMin + rnd() * (widthMax - widthMin)) * (1 - 0.7 * t);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(nx, ny);
          g.stroke();
          px = nx;
          py = ny;
        }
      }
    };
    strand(46, 5, 9, 0.5); // body of the lock
    strand(260, 1.6, 3.6, 0.65); // fine hairs
  }
  g.globalCompositeOperation = 'source-atop';
  const sheen = g.createLinearGradient(0, 0, 0, 512);
  for (const [stop, colour] of [[0, 'rgba(0,0,0,.5)'], [0.3, 'rgba(150,128,118,.28)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]) sheen.addColorStop(stop, colour);
  g.fillStyle = sheen;
  g.fillRect(0, 0, 1024, 512);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

const bezier = (a, b, c, d, t) => {
  const s = 1 - t;
  return a.clone().multiplyScalar(s * s * s).addScaledVector(b, 3 * s * s * t).addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t);
};

/** cards: [{ curve: [a, b, c, d], width, column }] */
function cardGeometry(cards, crown) {
  const pos = [];
  const nor = [];
  const uv = [];
  const index = [];
  const STEPS = 9;
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (const { curve, width, column } of cards) {
    const base = pos.length / 3;
    const points = Array.from({ length: STEPS }, (_, i) => bezier(...curve, i / (STEPS - 1)));
    points.forEach((p, i) => {
      const t = i / (STEPS - 1);
      tangent.copy(points[Math.min(i + 1, STEPS - 1)]).sub(points[Math.max(i - 1, 0)]).normalize();
      const out = crown.normal(p);
      side.crossVectors(tangent, out).normalize();
      const w = (width / 2) * (1 - 0.6 * t * t);
      for (let k = 0; k < 3; k++) {
        // the middle of the card is lifted, so the lock has some roundness
        const v = p.clone().addScaledVector(side, (k - 1) * w).addScaledVector(out, k === 1 ? w * 0.18 : 0);
        pos.push(v.x, v.y, v.z);
        const n = out.clone().addScaledVector(side, (k - 1) * 0.45).normalize();
        nor.push(n.x, n.y, n.z);
        uv.push((column + 0.04 + k * 0.46) / 4, 1 - t);
      }
    });
    for (let i = 0; i < STEPS - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const a = base + i * 3 + k;
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function hairCards(crown) {
  const rnd = random(1234);
  const cards = [];
  const jitter = (n) => (rnd() - 0.5) * n;
  const add = (curve, width) => cards.push({ curve, width, column: Math.floor(rnd() * 4) });

  // ---- thick top: long strands combed up off the forehead, back and over to his right ----
  const comb = V(-0.55, 0.45, 0.55).normalize();
  for (let i = 0; i < 320; i++) {
    const a = rnd() * Math.PI * 2;
    const t = 0.3 + 0.7 * rnd();
    const front = smooth(Math.cos(a), -0.3, 0.9) * (1 - smooth(t, 0.5, 1)); // near the hairline
    const root = crown.at(a, t, -0.002);
    const out = crown.normal(root);
    const along = comb.clone().addScaledVector(out, -comb.dot(out)).normalize(); // lies along the skull
    const shorter = 0.55 + 0.45 * smooth(t, 0.35, 0.8);
    const length = (0.075 + 0.025 * rnd() + 0.02 * front) * (front > 0.1 ? 1 : shorter);
    const rise = 0.006 + 0.016 * front + 0.006 * rnd();
    const wave = V(jitter(0.004), jitter(0.003), jitter(0.004));
    add(
      [
        root,
        root.clone().addScaledVector(out, rise * 0.9).addScaledVector(along, length * 0.27).add(wave),
        root.clone().addScaledVector(out, rise * 1.1 + 0.006).addScaledVector(along, length * 0.62).addScaledVector(wave, -1),
        root.clone().addScaledVector(out, rise * 0.45).addScaledVector(along, length).add(V(0, -0.008 * rnd(), 0)),
      ],
      0.02 + rnd() * 0.012,
    );
  }

  // ---- volume at the front: up off the hairline, then back and over to his right ----
  for (let i = 0; i < 80; i++) {
    const a = jitter(2.2);
    const root = crown.at(a, 0.04 + rnd() * 0.3, -0.001);
    const rise = 0.026 + 0.022 * Math.cos(a) * rnd() + 0.008 * rnd();
    const right = 0.03 + 0.02 * rnd();
    add(
      [
        root,
        root.clone().add(V(0.012 + jitter(0.008), rise * 0.9, right * 0.1 + jitter(0.008))),
        root.clone().add(V(-0.008 + jitter(0.014), rise * 1.15, right * 0.6 + jitter(0.01))),
        root.clone().add(V(-0.034 + jitter(0.018), rise * (0.55 + jitter(0.3)), right + jitter(0.012))),
      ],
      0.012 + rnd() * 0.01,
    );
  }

  // ---- loose fringe: lifts off the hairline, then falls toward the forehead and to his right ----
  for (let i = 0; i < 18; i++) {
    const a = -0.85 + (1.7 * i) / 18 + jitter(0.14);
    const root = crown.at(a, 0.16 + rnd() * 0.3, -0.001);
    const out = crown.normal(root);
    const hairline = crown.at(a, 0);
    const forward = V(Math.cos(a), 0, Math.sin(a));
    // how far below the hairline the tip falls; longest just right of centre, over the temple
    const drop = rnd() * rnd() * 0.012 + 0.018 * Math.exp(-(((a - 0.5) / 0.3) ** 2)) * (0.4 + 0.6 * rnd());
    const tip = hairline.clone().addScaledVector(forward, 0.007 + rnd() * 0.008).add(V(0, -drop, 0.022 + rnd() * 0.02));
    add(
      [
        root,
        root.clone().addScaledVector(out, 0.022 + rnd() * 0.016).add(V(0.008, 0.004, 0.004)),
        tip.clone().addScaledVector(forward, 0.012 + jitter(0.008)).add(V(0, 0.026 + jitter(0.012), -0.006)),
        tip,
      ],
      0.007 + rnd() * 0.008,
    );
  }

  // ---- messy flyaway locks that break up the outline ----
  for (let i = 0; i < 7; i++) {
    const a = jitter(4.2);
    const root = crown.at(a, 0.4 + rnd() * 0.55, 0.004);
    const out = crown.normal(root);
    const end = root.clone().addScaledVector(out, 0.016 + rnd() * 0.016).add(V(0.008 + jitter(0.02), jitter(0.008), 0.016 + jitter(0.02)));
    add([root, root.clone().addScaledVector(out, 0.02), end.clone().addScaledVector(out, 0.006), end], 0.004 + rnd() * 0.004);
  }

  // ---- short sides and back, lying close to the head ----
  for (let i = 0; i < 620; i++) {
    const a = 0.8 + rnd() * (Math.PI * 2 - 1.6);
    const t = rnd() * 0.62 - 0.04;
    const root = crown.at(a, Math.max(0, t), 0.0004);
    if (t < 0) root.y += t * 0.1; // a few millimetres below the edge
    const out = crown.normal(root);
    const length = 0.03 + rnd() * 0.014 + 0.014 * smooth(t, 0.2, 0.55);
    const along = V(-0.55, -0.7 + 0.8 * smooth(t, 0.15, 0.55), 0).normalize();
    const puff = 0.0016 + 0.005 * smooth(t, 0.15, 0.55);
    add(
      [
        root,
        root.clone().addScaledVector(along, length * 0.33).addScaledVector(out, puff),
        root.clone().addScaledVector(along, length * 0.66).addScaledVector(out, puff),
        root.clone().addScaledVector(along, length).addScaledVector(out, puff * 0.5),
      ],
      0.009 + rnd() * 0.006,
    );
  }
  return cards;
}

/** the scalp under the hair: dark, fading to skin along the forehead */
function scalpGeometry(crown) {
  const around = 144;
  const up = 40;
  const pos = [];
  const col = [];
  const index = [];
  const dark = new THREE.Color('#0B0908');
  const skin = new THREE.Color('#6C4031');
  const c = new THREE.Color();
  const rnd = random(99);
  for (let j = 0; j <= up; j++) {
    const t = j / up;
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const p = crown.at(a, t, 0.0003);
      pos.push(p.x, p.y, p.z);
      const forehead = smooth(Math.cos(a), 0.35, 0.75);
      const grain = (rnd() - 0.5) * 0.7;
      const hair = THREE.MathUtils.clamp(smooth(t, 0, 0.18) + grain * (1 - smooth(t, 0.07, 0.24)), 0, 1);
      c.copy(skin).lerp(dark, THREE.MathUtils.lerp(1, hair, forehead));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < up; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i;
      index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createHair() {
  const crown = createCrown();
  const group = new THREE.Group();
  // diffuse only: shiny hair turned blond in the low sun
  const strands = strandTexture();
  const cards = new THREE.Mesh(
    cardGeometry(hairCards(crown), crown),
    new THREE.MeshLambertMaterial({ map: strands, emissive: '#ffffff', emissiveMap: strands, emissiveIntensity: 0.22, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide }),
  );
  const base = new THREE.Mesh(scalpGeometry(crown), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  cards.castShadow = base.castShadow = true;
  group.add(base, cards);
  return group;
}

/** @param eye position of one eye's surface: { x: front, y, z: half the distance between eyes } */
export function createGlasses(eye) {
  const group = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: '#0C0C0E', roughness: 0.35, metalness: 0.15, envMapIntensity: 0.7 });
  const lens = new THREE.MeshPhysicalMaterial({ color: '#DCEBF2', roughness: 0.02, transparent: true, opacity: 0.08, depthWrite: false, envMapIntensity: 1.8 });
  const x = eye.x + 0.0262;
  const halfW = 0.026;
  const halfH = 0.0192;
  // rounded rectangle, slightly wider at the top
  const outline = (side) =>
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const k = (v) => Math.sign(v) * Math.abs(v) ** 0.42;
      const z = side * (eye.z + 0.0028) + k(c) * halfW * (1 + 0.05 * k(s));
      return V(x - 0.006 * (k(c) * side) ** 2, eye.y - 0.001 + k(s) * halfH, z);
    });
  const tube = (points, radius, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), points.length * 3, radius, 10, closed), frame);
  for (const side of [-1, 1]) {
    group.add(tube(outline(side), 0.002, true));
    const shape = new THREE.Shape(outline(side).map((p) => new THREE.Vector2(p.z, p.y)));
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateY(-Math.PI / 2), lens);
    glass.position.x = x - 0.001;
    group.add(glass);
    // hinge and temple arm back over the ear
    const hinge = V(x - 0.006, eye.y + 0.01, side * (eye.z + 0.0028 + halfW));
    group.add(tube([hinge, V(x - 0.016, eye.y + 0.009, side * 0.072), V(0.03, eye.y + 0.007, side * 0.083), V(-0.004, eye.y + 0.001, side * 0.0855), V(-0.022, eye.y - 0.015, side * 0.081)], 0.0019));
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.006), frame);
    lug.position.copy(hinge);
    group.add(lug);
  }
  group.add(tube([V(x - 0.001, eye.y + 0.009, -(eye.z - halfW + 0.001)), V(x + 0.003, eye.y + 0.013, 0), V(x - 0.001, eye.y + 0.009, eye.z - halfW + 0.001)], 0.0018));
  return group;
}

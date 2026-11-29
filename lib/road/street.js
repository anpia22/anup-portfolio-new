// Street furniture: lamp posts, and festival bunting strung between them.
import * as THREE from 'three';
import { builder } from './vehicles';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMapIntensity: 0.6, ...o });

function canvasTexture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Concrete electricity poles with crossarms, insulators and a transformer on some, joined
 * by sagging wires. `poles` are { position, yaw } in order along one side of the road.
 */
export function createUtilityPoles(poles) {
  const concrete = std('#A8A29A', { roughness: 0.95 });
  const steel = std('#55585C', { roughness: 0.5, metalness: 0.7 });
  const ceramic = std('#7A3B24', { roughness: 0.25 });
  const box = std('#8E9498', { roughness: 0.6, metalness: 0.4 });
  const wire = std('#1B1B1D', { roughness: 0.7 });
  const b = builder({ turn: false });
  const matrix = new THREE.Matrix4();
  const tops = [];
  poles.forEach(({ position, yaw }, i) => {
    matrix.makeRotationY(yaw).setPosition(position.x, 0, position.z);
    b.place(matrix.clone());
    b.add(concrete, new THREE.CylinderGeometry(0.1, 0.17, 8.4, 10), [0, 4.2, 0]);
    for (const y of [8.15, 7.45]) {
      b.box(steel, 1.5, 0.08, 0.08, 0, y, 0);
      for (const x of [-0.66, -0.3, 0.3, 0.66]) b.add(ceramic, new THREE.CylinderGeometry(0.035, 0.05, 0.13, 8), [x, y + 0.1, 0]);
    }
    b.box(box, 0.32, 0.44, 0.2, 0, 1.9, 0.2); // meter box
    b.rod(steel, [0.1, 2.1, 0.17], [0.1, 7.4, 0.1], 0.018);
    if (i % 4 === 1) {
      b.round(box, 0.75, 0.9, 0.55, 0, 5.4, 0.42, 0.12); // transformer
      for (let k = -3; k <= 3; k++) b.box(steel, 0.02, 0.7, 0.07, k * 0.1, 5.4, 0.72);
      b.box(steel, 1.0, 0.07, 0.6, 0, 4.9, 0.32);
    }
    tops.push([-0.66, -0.3, 0.3, 0.66].map((x) => new THREE.Vector3(x, 8.28, 0).applyMatrix4(matrix)));
  });
  b.place(null);
  const group = b.build();
  for (let i = 0; i < tops.length - 1; i++) {
    if (tops[i][0].distanceTo(tops[i + 1][0]) > 34) continue; // no wire across a gap
    for (let k = 0; k < 4; k++) {
      const a = tops[i][k];
      const c = tops[i + 1][k];
      const mid = a.clone().add(c).multiplyScalar(0.5);
      mid.y -= 0.45 + (k % 2) * 0.18;
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, c), 20, 0.012, 4, false), wire));
    }
  }
  return group;
}

// made-up businesses, matching the shop signs along the road
const BOARDS = [
  ['PG AVAILABLE', 'चांदणी निवास', '#F4E3B5', '#7A1F1F'],
  ['PALASH MEDICOS', '24 तास सेवा', '#0F4C81', '#FFFFFF'],
  ['2 BHK FLATS', 'मधुबन हाइट्स', '#14532D', '#FFE9A8'],
  ['नो पार्किंग', 'NO PARKING', '#FFFFFF', '#B3262D'],
  ['TUITION CLASSES', 'वर्ग ५ ते १०', '#312E81', '#FFFFFF'],
  ['FIXPOINT MOBILES', 'रिपेअर · रिचार्ज', '#1F2937', '#C6F432'],
];

/** Signboards on two posts and the odd pile of boxes and a bin, to break up empty verges. */
export function createClutter(spots) {
  const steel = std('#4A4D52', { roughness: 0.55, metalness: 0.6 });
  const carton = std('#9C7650', { roughness: 0.9 });
  const tape = std('#7A5A3A', { roughness: 0.8 });
  const green = std('#2F6B4A', { roughness: 0.55 });
  const blue = std('#2C5C8A', { roughness: 0.45 });
  const sack = std('#C9BFA6', { roughness: 0.95 });
  const boards = BOARDS.map(([top, bottom, background, ink]) =>
    std('#ffffff', {
      roughness: 0.6,
      map: canvasTexture(512, 320, (g, w, h) => {
        g.fillStyle = background;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = ink;
        g.lineWidth = 10;
        g.strokeRect(14, 14, w - 28, h - 28);
        g.fillStyle = ink;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 62px "Nirmala UI", sans-serif';
        g.fillText(top, w / 2, h * 0.4, w - 60);
        g.font = '48px "Nirmala UI", sans-serif';
        g.fillText(bottom, w / 2, h * 0.68, w - 60);
      }),
    }),
  );
  const b = builder({ turn: false });
  const matrix = new THREE.Matrix4();
  const group = new THREE.Group();
  spots.forEach(({ position, yaw }, i) => {
    matrix.makeRotationY(yaw).setPosition(position.x, 0, position.z);
    b.place(matrix.clone());
    const kind = i % 3;
    if (kind === 0) {
      for (const x of [-0.55, 0.55]) b.rod(steel, [x, 0, 0], [x, 2.3, 0], 0.035);
      b.box(steel, 1.5, 0.94, 0.05, 0, 2.2, 0);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.88), boards[(i / 3) % boards.length | 0]);
      face.position.set(0, 2.2, 0.03).applyMatrix4(matrix);
      face.rotation.y = yaw;
      face.castShadow = true;
      group.add(face);
    } else if (kind === 1) {
      for (const [x, y, z, s, r] of [[0, 0.25, 0, 0.5, 0.1], [0.55, 0.2, 0.1, 0.4, -0.3], [0.1, 0.68, 0.02, 0.36, 0.35]]) {
        b.box(carton, s, s, s, x, y, z, [0, r, 0]);
        b.box(tape, s * 1.01, s * 0.08, s * 0.2, x, y + s / 2, z, [0, r, 0]);
      }
      b.add(sack, new THREE.SphereGeometry(0.3, 12, 9).scale(1, 0.8, 0.85), [-0.55, 0.22, 0]);
    } else {
      for (const [x, m] of [[-0.35, green], [0.35, blue]]) {
        b.add(m, new THREE.CylinderGeometry(0.28, 0.23, 0.8, 18), [x, 0.4, 0]);
        b.add(m, new THREE.CylinderGeometry(0.3, 0.3, 0.07, 18), [x, 0.84, 0]);
        b.add(steel, new THREE.TorusGeometry(0.26, 0.012, 6, 24), [x, 0.6, 0], [Math.PI / 2, 0, 0]);
      }
    }
  });
  b.place(null);
  group.add(b.build());
  return group;
}

/** Tufts of grass as crossed alpha cards, instanced. `spots` are Vector3 positions. */
export function createGrass(spots) {
  const map = canvasTexture(128, 128, (g) => {
    for (let i = 0; i < 90; i++) {
      const x = 14 + Math.random() * 100;
      const h = 34 + Math.random() * 78;
      const lean = (Math.random() - 0.5) * 38;
      g.strokeStyle = `hsl(${62 + Math.random() * 30}, ${34 + Math.random() * 22}%, ${24 + Math.random() * 26}%)`;
      g.lineWidth = 1.2 + Math.random() * 2;
      g.beginPath();
      g.moveTo(x, 128);
      g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h);
      g.stroke();
    }
  });
  const card = new THREE.PlaneGeometry(0.55, 0.3).translate(0, 0.14, 0);
  const geometry = new THREE.BufferGeometry();
  const parts = [0, 1, 2].map((k) => card.clone().rotateY((k * Math.PI) / 3));
  for (const name of ['position', 'normal', 'uv']) {
    const size = card.attributes[name].itemSize;
    const data = new Float32Array(parts.length * card.attributes[name].count * size);
    parts.forEach((part, k) => data.set(part.attributes[name].array, k * part.attributes[name].array.length));
    geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  const index = [];
  parts.forEach((_, k) => card.index.array.forEach((i) => index.push(i + k * card.attributes.position.count)));
  geometry.setIndex(index);
  // light from above, so the cards do not go dark edge-on
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.35 });
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const object = new THREE.Object3D();
  spots.forEach((p, i) => {
    object.position.copy(p);
    object.rotation.y = i * 2.4;
    object.scale.setScalar(0.65 + ((i * 37) % 100) / 110);
    object.updateMatrix();
    mesh.setMatrixAt(i, object.matrix);
  });
  mesh.receiveShadow = true;
  return mesh;
}

export const LAMP = { height: 6.6, reach: 1.7, stringHeight: 5.1 };

/**
 * Single-arm street light with an LED head. Drawn with the arm reaching toward -x,
 * so a post on the right of the road (local +x) leans over the carriageway.
 * `head` is the lens position, for a glow sprite.
 */
export function createStreetLamp() {
  const paint = std('#3B3F45', { roughness: 0.45, metalness: 0.55 });
  const galvanised = std('#8E9399', { roughness: 0.4, metalness: 0.8 });
  const concrete = std('#B5AEA4', { roughness: 0.95 });
  const lens = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFE7B8', emissiveIntensity: 1.6 });
  const b = builder({ turn: false });
  const H = LAMP.height;

  b.add(concrete, new THREE.CylinderGeometry(0.3, 0.34, 0.35, 16), [0, 0.17, 0]);
  b.add(paint, new THREE.CylinderGeometry(0.17, 0.2, 0.9, 16), [0, 0.8, 0]); // base door section
  b.box(galvanised, 0.02, 0.36, 0.14, 0.18, 0.8, 0); // access door
  b.add(paint, new THREE.CylinderGeometry(0.075, 0.13, H - 1.25, 16), [0, 1.25 + (H - 1.25) / 2, 0]);
  b.add(paint, new THREE.SphereGeometry(0.08, 12, 8), [0, H, 0]);

  // arm: one smooth curve from the top of the post out to the head, so they meet
  const end = new THREE.Vector3(-LAMP.reach, H + 0.45, 0);
  const arm = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, H - 0.5, 0),
    new THREE.Vector3(0, H + 0.35, 0),
    new THREE.Vector3(-LAMP.reach * 0.35, H + 0.5, 0),
    end,
  );
  b.add(paint, new THREE.TubeGeometry(arm, 24, 0.05, 10, false));
  b.add(paint, new THREE.SphereGeometry(0.05, 10, 8), [end.x, end.y, end.z]);

  // LED luminaire, fixed onto the arm's end and tilted slightly up
  const tilt = [0, 0, -0.08];
  const head = [end.x - 0.34, end.y - 0.02, 0];
  b.round(paint, 0.78, 0.13, 0.32, head[0], head[1], 0, 0.05, tilt);
  b.round(galvanised, 0.2, 0.08, 0.2, end.x - 0.02, end.y, 0, 0.03, tilt); // spigot clamp
  b.round(lens, 0.6, 0.02, 0.24, head[0] - 0.02, head[1] - 0.07, 0, 0.01, tilt);
  for (let i = 0; i < 5; i++) b.box(galvanised, 0.03, 0.03, 0.26, head[0] - 0.2 + i * 0.1, head[1] + 0.075, 0, tilt); // cooling fins

  return { group: b.build(), head: [head[0], head[1] - 0.12, 0] };
}

const COLOURS = ['#FF7A1A', '#FFD43B', '#2E9E5B', '#E23D6E', '#2D6FB7', '#F7F1E3'];
let flagMaterials = null;
let flagGeometry = null;

/**
 * Bunting tied between two posts at x = -half and x = +half (local), sagging in the middle.
 * Flags hang from the string by their top edge; animate `flags` by rotating about x.
 */
export function createBunting(half) {
  flagMaterials ??= COLOURS.map((color) => std(color, { roughness: 0.8, side: THREE.DoubleSide }));
  if (!flagGeometry) {
    // pennant with its top edge on the string (y = 0), hem folded slightly back
    flagGeometry = new THREE.BufferGeometry();
    flagGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.19, 0, 0, 0.19, 0, 0, 0, -0.46, 0.04, -0.19, 0, 0, 0.19, 0, 0, 0.19, -0.03, 0.01, -0.19, 0, 0, 0.19, -0.03, 0.01, -0.19, -0.03, 0.01], 3));
    flagGeometry.computeVertexNormals();
  }
  const y = LAMP.stringHeight;
  const sag = 0.85;
  const at = (x) => new THREE.Vector3(x, y - sag * (1 - (x / half) ** 2), 0);

  const group = new THREE.Group();
  const points = Array.from({ length: 25 }, (_, i) => at(-half + (i / 24) * 2 * half));
  const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.014, 5, false), std('#2B2826', { roughness: 0.9 }));
  group.add(string);
  // knots where the string is tied round each post
  for (const x of [-half, half]) {
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), string.material);
    knot.position.set(x, y, 0);
    knot.rotation.x = Math.PI / 2;
    group.add(knot);
  }

  const flags = [];
  const count = Math.round((half * 2) / 0.46);
  for (let i = 1; i < count; i++) {
    const x = -half + (i / count) * 2 * half;
    const p = at(x);
    const slope = (2 * sag * x) / (half * half); // dy/dx of the sag curve
    const holder = new THREE.Group();
    holder.position.copy(p);
    holder.rotation.z = Math.atan(slope); // top edge follows the string
    const flag = new THREE.Mesh(flagGeometry, flagMaterials[i % COLOURS.length]);
    flag.castShadow = true;
    holder.add(flag);
    group.add(holder);
    flags.push(flag);
  }
  return { group, flags };
}

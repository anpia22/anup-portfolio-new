// Landmarks along the road: river bridge, letter sculptures, the Connect360 office
// tower, the speed tower and the metro viaduct. Static parts are merged per material.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { builder, materials } from './vehicles';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, envMapIntensity: 0.5, ...o });

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function speckle(g, w, h, count, colours, size) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colours[i % colours.length];
    const s = 0.5 + Math.random() * size;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

/** Box with its side faces textured every `cellW` x `cellH` metres (top and bottom left alone). */
function texturedBox(w, h, d, cellW, cellH) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  // faces: +x, -x, +y, -y, +z, -z (4 vertices each)
  [[d, h], [d, h], null, null, [w, h], [w, h]].forEach((size, face) => {
    if (!size) return;
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      uv.setXY(i, (uv.getX(i) * size[0]) / cellW, (uv.getY(i) * size[1]) / cellH);
    }
  });
  return geometry;
}

const masonry = () => {
  const map = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#9C7F68';
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      for (let x = -48; x < 256; x += 96) {
        const px = x + (row % 2) * 48;
        g.fillStyle = ['#C9A88C', '#BF9C80', '#D1B196', '#B89478'][(row * 3 + x / 48 + 8) % 4 | 0];
        g.fillRect(px + 3, row * 43 + 3, 90, 37);
      }
    }
    speckle(g, 256, 256, 3500, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)', 'rgba(70,90,60,.08)'], 2.5);
  });
  map.repeat.set(0.35, 0.35);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.92, envMapIntensity: 0.4 });
};

/**
 * Stone arch bridge, built along local z (the road), centred on the river.
 * Returns the group and where its four lamps are, for glow sprites.
 */
export function createBridge() {
  const stone = masonry();
  const light = std('#D9C2A8', { roughness: 0.85 });
  const iron = std('#26272A', { roughness: 0.5, metalness: 0.6 });
  const lamp = std('#FFF6DE', { emissive: '#FFD58A', emissiveIntensity: 1.4 });
  const b = builder({ turn: false });
  const LENGTH = 30;
  const HALF = 4.6;

  // three segmental arches, drawn in the side elevation then turned to run along z
  const arches = new THREE.Shape();
  arches.moveTo(-15, -0.53);
  arches.lineTo(15, -0.53);
  arches.lineTo(15, -3.4);
  for (const [centre, foot] of [[10, 14.4], [0, 4.4], [-10, -5.6]]) {
    arches.lineTo(foot, -3.4);
    arches.lineTo(foot, -2.0);
    arches.absellipse(centre, -2.0, 4.4, 1.15, 0, Math.PI, false);
    arches.lineTo(centre - 4.4, -3.4);
  }
  arches.lineTo(-15, -3.4);
  arches.closePath();
  const wall = new THREE.ExtrudeGeometry(arches, { depth: HALF * 2 - 0.4, bevelEnabled: false, curveSegments: 28 });
  wall.translate(0, 0, -(HALF * 2 - 0.4) / 2);
  b.add(stone, wall, [0, 0, 0], [0, Math.PI / 2, 0]);

  // deck edge, cornice and parapet with turned balusters
  b.box(light, HALF * 2, 0.5, LENGTH, 0, -0.28, 0);
  for (const side of [-1, 1]) {
    const x = side * (HALF - 0.22);
    b.box(light, 0.62, 0.14, LENGTH, side * (HALF - 0.1), -0.03, 0); // cornice
    b.box(light, 0.42, 0.22, LENGTH, x, 0.11, 0); // plinth
    b.box(light, 0.5, 0.14, LENGTH, x, 1.06, 0); // handrail
    for (let z = -LENGTH / 2 + 0.6; z < LENGTH / 2 - 0.4; z += 0.34) {
      if (Math.abs(((z + LENGTH / 2) % 7.5) - 0) < 0.4) continue; // room for the pillars
      const baluster = new THREE.LatheGeometry(
        [[0.001, 0], [0.075, 0], [0.07, 0.06], [0.045, 0.12], [0.09, 0.3], [0.05, 0.5], [0.075, 0.6], [0.075, 0.62], [0.001, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)),
        10,
      );
      b.add(light, baluster, [x, 0.22, z]);
    }
    for (let z = -LENGTH / 2; z <= LENGTH / 2 + 0.01; z += 7.5) {
      b.box(light, 0.6, 1.2, 0.6, x, 0.6, z); // pillar
      b.box(light, 0.72, 0.12, 0.72, x, 1.26, z);
    }
    // cutwaters on the river face of each pier
    for (const z of [-5, 5]) {
      b.box(stone, 0.9, 3.0, 1.2, side * (HALF - 0.2), -2.0, z);
      b.add(stone, new THREE.CylinderGeometry(0.85, 0.85, 3.0, 3), [side * (HALF + 0.2), -2.0, z], [0, side > 0 ? 0 : Math.PI, 0]);
      b.add(light, new THREE.ConeGeometry(0.9, 0.8, 3), [side * (HALF + 0.2), -0.1, z], [0, side > 0 ? 0 : Math.PI, 0]);
    }
  }

  // cast-iron lamp posts on the end pillars
  const lamps = [];
  for (const x of [-(HALF - 0.22), HALF - 0.22]) {
    for (const z of [-LENGTH / 2, LENGTH / 2]) {
      b.add(iron, new THREE.CylinderGeometry(0.06, 0.1, 2.6, 12), [x, 2.6, z]);
      b.add(iron, new THREE.CylinderGeometry(0.16, 0.2, 0.25, 12), [x, 1.45, z]);
      b.add(lamp, new THREE.CylinderGeometry(0.17, 0.12, 0.42, 6), [x, 4.1, z]);
      b.add(iron, new THREE.ConeGeometry(0.26, 0.24, 6), [x, 4.43, z]);
      b.add(iron, new THREE.SphereGeometry(0.05, 8, 6), [x, 4.58, z]);
      lamps.push([x, 4.1, z]);
    }
  }
  return { group: b.build(), lamps };
}

let font = null;
/**
 * Painted 3D letters on a concrete plinth, centred on x, standing on y = 0, facing +z.
 * userData.width gives the overall width.
 */
export function createWordSign(text, { size = 2.2, plinth = true } = {}) {
  font ??= new FontLoader().parse(fontData);
  const group = new THREE.Group();
  const letters = new TextGeometry(text, {
    font,
    size,
    height: size * 0.42,
    curveSegments: 8,
    bevelEnabled: true,
    bevelThickness: size * 0.03,
    bevelSize: size * 0.022,
    bevelSegments: 3,
  });
  letters.computeBoundingBox();
  const box = letters.boundingBox;
  const width = box.max.x - box.min.x;
  letters.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -size * 0.21);
  const paint = new THREE.MeshPhysicalMaterial({ color: '#E35D4A', roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
  const mesh = new THREE.Mesh(letters, paint);
  mesh.castShadow = mesh.receiveShadow = true;
  const lift = plinth ? 0.62 : 0;
  mesh.position.y = lift;
  group.add(mesh);
  if (plinth) {
    const concrete = std('#BDB5AA', { roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 0.6, size * 0.42 + 1.1), concrete);
    base.position.y = 0.3;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width + 1.24, 0.06, size * 0.42 + 1.14), std('#C6F432', { emissive: '#C6F432', emissiveIntensity: 0.15 }));
    edge.position.y = 0.56;
    [base, edge].forEach((m) => {
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    });
  }
  group.userData.width = width + (plinth ? 1.2 : 0);
  return group;
}

/** Glass office tower on a podium. Returns the glass material so its lights can brighten. */
export function createOfficeTower() {
  const FLOOR = 3.6;
  const BAY = 1.5;
  // four floors x four bays of curtain wall, with blinds and the odd lit office
  const lit = [];
  const glassMap = canvasTexture(512, 1024, (g, W, H) => {
    const floorH = H / 4;
    for (let f = 0; f < 4; f++) {
      const top = f * floorH;
      for (let bay = 0; bay < 4; bay++) {
        const x = bay * (W / 4);
        const sky = g.createLinearGradient(x, top, x + W / 4, top + floorH);
        sky.addColorStop(0, '#A9C2DC');
        sky.addColorStop(0.5, '#6F8CAE');
        sky.addColorStop(1, '#3B5473');
        g.fillStyle = sky;
        g.fillRect(x, top, W / 4, floorH * 0.76);
        const on = (f * 5 + bay * 3) % 7 === 0;
        if (on) {
          lit.push([x, top]);
          g.fillStyle = 'rgba(255,214,150,.55)';
          g.fillRect(x + 8, top + 30, W / 4 - 16, floorH * 0.6);
        }
        const blinds = ((f * 7 + bay * 11) % 5) / 5;
        g.fillStyle = 'rgba(225,226,222,.55)';
        g.fillRect(x, top, W / 4, floorH * 0.76 * blinds * 0.6);
      }
      // spandrel panel and floor slab line
      g.fillStyle = '#2E3640';
      g.fillRect(0, top + floorH * 0.76, W, floorH * 0.24);
      g.fillStyle = 'rgba(255,255,255,.08)';
      for (let y = top + floorH * 0.78; y < top + floorH; y += 9) g.fillRect(0, y, W, 2);
      g.fillStyle = '#C9CED4';
      g.fillRect(0, top + floorH * 0.755, W, 7);
    }
    // a soft diagonal reflection across the facade
    const streak = g.createLinearGradient(0, 0, W, H);
    streak.addColorStop(0.35, 'rgba(255,255,255,0)');
    streak.addColorStop(0.45, 'rgba(255,255,255,.14)');
    streak.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.fillStyle = streak;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#D3D8DE';
    for (let bay = 0; bay <= 4; bay++) g.fillRect(bay * (W / 4) - 5, 0, 10, H); // mullions
  });
  const litMap = canvasTexture(512, 1024, (g, W, H) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    for (const [x, top] of lit) g.fillRect(x + 8, top + 30, W / 4 - 16, (H / 4) * 0.6);
  });
  const glass = new THREE.MeshPhysicalMaterial({
    map: glassMap,
    roughness: 0.08,
    metalness: 0.5,
    clearcoat: 0.6,
    envMapIntensity: 1.5,
    emissive: '#FFD9A0',
    emissiveMap: litMap,
    emissiveIntensity: 0.15,
  });
  const alu = std('#C3C8CE', { roughness: 0.35, metalness: 0.8, envMapIntensity: 0.9 });
  const concrete = std('#D9D4CC', { roughness: 0.9 });
  const dark = std('#1E2328', { roughness: 0.3, metalness: 0.4 });

  const b = builder({ turn: false });
  const PODIUM = 4.8;
  const TOWER = 22;
  b.add(glass, texturedBox(12.4, PODIUM - 0.8, 12.4, BAY * 4, FLOOR * 4 * 0.9), [0, (PODIUM - 0.8) / 2, 0]);
  b.box(concrete, 13, 0.8, 13, 0, PODIUM - 0.4, 0); // podium cornice
  b.box(concrete, 13.4, 0.2, 13.4, 0, 0.1, 0); // plinth
  b.add(glass, texturedBox(10, TOWER, 10, BAY * 4, FLOOR * 4), [0, PODIUM + TOWER / 2, 0]);
  for (let f = 1; f <= TOWER / FLOOR; f++) b.box(alu, 10.12, 0.06, 10.12, 0, PODIUM + f * FLOOR - 0.86, 0); // slab edges
  for (const x of [-5.02, 5.02]) {
    for (const z of [-5.02, 5.02]) b.box(alu, 0.22, TOWER + 0.3, 0.22, x, PODIUM + TOWER / 2, z); // corner fins
    for (let i = 1; i < 6; i++) b.box(alu, 0.08, TOWER, 0.18, x, PODIUM + TOWER / 2, -5 + i * (10 / 6)); // vertical fins
  }
  for (const z of [-5.02, 5.02]) for (let i = 1; i < 6; i++) b.box(alu, 0.18, TOWER, 0.08, -5 + i * (10 / 6), PODIUM + TOWER / 2, z);
  // crown and rooftop plant
  const top = PODIUM + TOWER;
  b.box(alu, 10.4, 1.4, 10.4, 0, top + 0.7, 0);
  b.box(concrete, 9.6, 0.2, 9.6, 0, top + 0.1, 0);
  b.box(concrete, 3.4, 2.2, 3.2, 1.6, top + 1.1, 1.2);
  for (let i = 0; i < 3; i++) b.add(dark, new THREE.CylinderGeometry(0.55, 0.55, 0.9, 16), [-2.6, top + 0.6, -2.4 + i * 1.6]);
  b.rod(alu, [-3, top, 3], [-3, top + 5, 3], 0.05);
  // entrance canopy facing the road (-x)
  b.box(alu, 2.6, 0.22, 5, -7.4, 3.6, 0);
  for (const z of [-2.2, 2.2]) b.rod(alu, [-8.5, 0.2, z], [-8.5, 3.5, z], 0.08);
  b.box(dark, 0.1, 2.6, 2.4, -6.22, 1.5, 0); // doors
  b.box(concrete, 3.2, 0.12, 6.2, -7.6, 0.06, 0); // steps
  return { group: b.build(), glass };
}

/** Observation tower with a lime LED ring and a red aircraft light on the mast. */
export function createSpeedTower() {
  const form = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#CFC9BF';
    g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, 5000, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.1)'], 2);
    g.fillStyle = 'rgba(0,0,0,.12)';
    for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 256);
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 2);
    const streaks = g.createLinearGradient(0, 0, 0, 256);
    streaks.addColorStop(0, 'rgba(80,70,60,0)');
    streaks.addColorStop(1, 'rgba(80,70,60,.12)');
    g.fillStyle = streaks;
    g.fillRect(0, 0, 256, 256);
  });
  form.repeat.set(4, 6);
  const concrete = new THREE.MeshStandardMaterial({ map: form, bumpMap: form, bumpScale: 0.8, roughness: 0.92, envMapIntensity: 0.4 });
  const white = std('#F1EEE8', { roughness: 0.6 });
  const glass = std('#22303E', { roughness: 0.06, metalness: 0.8, envMapIntensity: 1.6 });
  const steel = std('#6F747A', { roughness: 0.45, metalness: 0.8 });
  const led = new THREE.MeshStandardMaterial({ color: '#C6F432', emissive: '#C6F432', emissiveIntensity: 0.4 });
  const red = new THREE.MeshStandardMaterial({ color: '#FF3B30', emissive: '#FF3B30', emissiveIntensity: 2 });
  const m = materials();

  const b = builder({ turn: false });
  b.add(std('#B8B1A6', { roughness: 0.95 }), new THREE.CylinderGeometry(5, 5.2, 0.3, 40), [0, 0.15, 0]); // plaza
  b.add(white, new THREE.CylinderGeometry(2.4, 2.6, 2.6, 32), [0, 1.6, 0]); // entrance drum
  b.add(glass, new THREE.CylinderGeometry(2.42, 2.42, 1.6, 32, 1, true), [0, 1.5, 0]);
  const shaft = new THREE.LatheGeometry([[1.35, 0], [1.25, 6], [1.05, 13], [0.95, 16.2]].map(([r, y]) => new THREE.Vector2(r, y)), 36);
  b.add(concrete, shaft, [0, 2.9, 0]);
  for (let y = 5; y < 18; y += 2.6) b.add(dark(), new THREE.BoxGeometry(0.2, 1.1, 0.5), [1.2 - (y / 19) * 0.35, y, 0]); // lift windows
  // observation pod
  const POD = 19;
  b.add(white, new THREE.CylinderGeometry(3.3, 1.2, 1.4, 40), [0, POD - 0.7, 0]);
  b.add(glass, new THREE.CylinderGeometry(3.15, 3.3, 2.2, 40, 1, true), [0, POD + 1.1, 0]);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.rod(m.trim, [Math.cos(a) * 3.28, POD, Math.sin(a) * 3.28], [Math.cos(a) * 3.14, POD + 2.2, Math.sin(a) * 3.14], 0.03);
  }
  b.add(led, new THREE.CylinderGeometry(3.32, 3.32, 0.18, 40, 1, true), [0, POD + 0.05, 0]);
  b.add(white, new THREE.CylinderGeometry(2.4, 3.35, 0.9, 40), [0, POD + 2.65, 0]);
  b.add(led, new THREE.TorusGeometry(3.34, 0.06, 6, 48), [0, POD + 2.22, 0], [Math.PI / 2, 0, 0]);
  b.add(white, new THREE.CylinderGeometry(0.6, 1.4, 1.0, 24), [0, POD + 3.6, 0]);
  // antenna mast
  b.add(steel, new THREE.CylinderGeometry(0.12, 0.28, 6, 12), [0, POD + 7, 0]);
  for (const y of [POD + 5.4, POD + 7.6]) b.add(steel, new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16), [0, y, 0]);
  b.add(red, new THREE.SphereGeometry(0.13, 12, 10), [0, POD + 10.1, 0]);
  return { group: b.build(), led, beacon: [0, POD + 10.1, 0] };

  function dark() {
    return glass;
  }
}

/**
 * A building going up: a concrete frame with its upper floor still bare columns and rebar, green
 * safety netting, scaffolding, a yellow tower crane with a load on its hook, a blue sheet-metal
 * site fence with a gate, stacked bricks and cement, a sand heap and a site cabin.
 * Local frame: +x toward the road, -z forward along it, y up; about 18 m wide and 15 m deep.
 */
export function createConstructionSite() {
  const concrete = std('#A8A49C', { roughness: 0.95 });
  const slabMat = std('#B9B5AC', { roughness: 0.95 });
  const steel = std('#6F747A', { roughness: 0.5, metalness: 0.8 });
  const rust = std('#7A4A32', { roughness: 0.85, metalness: 0.4 });
  const yellow = std('#EDB014', { roughness: 0.55, metalness: 0.2 });
  const blue = std('#2C5C8A', { roughness: 0.6, metalness: 0.3 });
  const net = std('#3E8F4F', { roughness: 0.9, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const brick = std('#A5532F', { roughness: 0.95 });
  const sand = std('#B79A6A', { roughness: 1 });
  const bag = std('#BDB8AC', { roughness: 0.95 });
  const cabin = std('#E6E1D4', { roughness: 0.7 });
  const dirt = std('#B49C7E', { roughness: 1 });
  const glass = std('#22303E', { roughness: 0.1, metalness: 0.7 });
  const weight = std('#7D7A74', { roughness: 0.9 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#FF3B30', emissive: '#FF3B30', emissiveIntensity: 1.6 });
  const b = builder({ turn: false });
  const box = (m, w, h, d, x, y, z, r) => b.add(m, new THREE.BoxGeometry(w, h, d), [x, y, z], r);

  b.add(dirt, new THREE.BoxGeometry(18, 0.08, 15), [0, 0.04, 0]);

  // ---- the frame: 4 columns by 3, three finished floors, the fourth only columns and rebar ----
  const FX = [-6.6, -3.6, -0.6, 2.4], FZ = [-4.4, -1.2, 2.0], FLOOR = 3, BX = -2.1, BZ = -1.2;
  const floors = 3;
  for (let level = 0; level < 4; level++) {
    for (const x of FX) for (const z of FZ) {
      box(concrete, 0.38, FLOOR, 0.38, x, level * FLOOR + FLOOR / 2 + 0.08, z);
      if (level === 3) for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) b.rod(rust, [x + dx, level * FLOOR + 0.08 + FLOOR, z + dz], [x + dx, level * FLOOR + 0.08 + FLOOR + 1.1, z + dz], 0.012);
    }
    if (level < floors) {
      box(slabMat, 9.9, 0.3, 7.2, BX + 0.6, (level + 1) * FLOOR + 0.08, BZ + 0.2); // slab
      for (const z of FZ) box(concrete, 9.6, 0.4, 0.3, BX + 0.6, (level + 1) * FLOOR - 0.2 + 0.08, z); // beams
    }
  }
  box(slabMat, 9.9, 0.3, 7.2, BX + 0.6, 0.08, BZ + 0.2); // plinth
  // brick infill on the ground floor, two bays still open
  for (const [x, z, w, d] of [[-5.1, 2.0, 2.6, 0.22], [-2.1, 2.0, 2.6, 0.22], [2.4, -2.8, 0.22, 3.0]]) box(brick, w, 2.2, d, x, 1.2, z);
  // safety netting on the road face and the near end, scaffolding in front of it
  box(net, 9.8, 7.5, 0.02, BX + 0.6, 4.6, 3.1);
  box(net, 0.02, 7.5, 7.2, 3.6, 4.6, BZ + 0.2);
  for (const x of [-6.8, -4.1, -1.4, 1.3, 3.9]) b.rod(steel, [x, 0.08, 3.5], [x, 10.6, 3.5], 0.035);
  for (const y of [2.5, 5.0, 7.5, 10.0]) {
    b.rod(steel, [-6.8, y, 3.5], [3.9, y, 3.5], 0.03);
    box(slabMat, 10.7, 0.06, 0.8, -1.45, y - 0.06, 3.1); // planked working platform
  }
  for (let i = 0; i < 4; i++) b.rod(steel, [-6.8 + i * 2.7, 0.08, 3.5], [-4.1 + i * 2.7, 5.0, 3.5], 0.02);

  // ---- tower crane ----
  const MX = 5.2, MZ = -3.2, MAST = 22;
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.rod(yellow, [MX + dx, 0.08, MZ + dz], [MX + dx, MAST, MZ + dz], 0.07);
  for (let y = 0; y < MAST; y += 1.2) {
    b.rod(yellow, [MX - 0.6, y, MZ + 0.6], [MX + 0.6, y + 1.2, MZ + 0.6], 0.03);
    b.rod(yellow, [MX + 0.6, y, MZ - 0.6], [MX - 0.6, y + 1.2, MZ - 0.6], 0.03);
    b.rod(yellow, [MX - 0.6, y, MZ - 0.6], [MX - 0.6, y + 1.2, MZ + 0.6], 0.03);
    b.rod(yellow, [MX + 0.6, y + 1.2, MZ - 0.6], [MX + 0.6, y, MZ + 0.6], 0.03);
  }
  box(concrete, 3.2, 0.9, 3.2, MX, 0.08, MZ); // base block
  box(yellow, 1.7, 1.0, 1.7, MX, MAST, MZ); // slewing unit
  box(std('#2B2B2B', { roughness: 0.6 }), 1.0, 1.1, 0.9, MX - 0.8, MAST + 1.0, MZ + 1.2); // operator cab
  box(glass, 1.02, 0.6, 0.92, MX - 0.8, MAST + 1.15, MZ + 1.2);
  const JY = MAST + 1.3; // jib: a triangular lattice running over the building
  const jibEnd = MX - 17, counter = MX + 6;
  b.rod(yellow, [MX, JY, MZ], [jibEnd, JY, MZ], 0.06);
  b.rod(yellow, [MX, JY - 0.8, MZ - 0.5], [jibEnd, JY - 0.1, MZ - 0.05], 0.045);
  b.rod(yellow, [MX, JY - 0.8, MZ + 0.5], [jibEnd, JY - 0.1, MZ + 0.05], 0.045);
  for (let x = MX; x > jibEnd + 1; x -= 1.6) {
    const y0 = JY - 0.8 + ((MX - x) / (MX - jibEnd)) * 0.7, y1 = JY - 0.8 + ((MX - x + 1.6) / (MX - jibEnd)) * 0.7;
    b.rod(yellow, [x, y0, MZ - 0.5], [x - 0.8, JY - 0.02, MZ], 0.02);
    b.rod(yellow, [x - 0.8, JY - 0.02, MZ], [x - 1.6, y1, MZ - 0.5], 0.02);
  }
  b.rod(yellow, [MX, JY, MZ], [counter, JY, MZ], 0.06);
  b.rod(yellow, [MX, JY - 0.7, MZ], [counter, JY - 0.2, MZ], 0.045);
  box(weight, 1.4, 1.3, 1.6, counter - 0.6, JY - 1.35, MZ); // counterweights
  box(weight, 1.4, 1.3, 1.6, counter - 2.0, JY - 1.35, MZ);
  b.rod(steel, [MX, MAST + 4.4, MZ], [jibEnd, JY + 0.02, MZ], 0.012); // tie rods from the apex
  b.rod(steel, [MX, MAST + 4.4, MZ], [counter, JY + 0.02, MZ], 0.012);
  b.rod(yellow, [MX, MAST + 0.5, MZ], [MX, MAST + 4.4, MZ], 0.07);
  b.add(lamp, new THREE.SphereGeometry(0.14, 10, 8), [MX, MAST + 4.55, MZ]);
  // trolley, hoist cable and a pallet of bricks hanging from it
  const HX = MX - 9.5;
  box(steel, 0.9, 0.3, 0.7, HX, JY - 0.65, MZ);
  b.rod(steel, [HX - 0.25, JY - 0.65, MZ], [HX - 0.25, 7.6, MZ], 0.012);
  b.rod(steel, [HX + 0.25, JY - 0.65, MZ], [HX + 0.25, 7.6, MZ], 0.012);
  box(yellow, 0.6, 0.35, 0.5, HX, 7.2, MZ); // hook block
  for (const [dx, dz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) b.rod(steel, [HX, 7.2, MZ], [HX + dx, 6.1, MZ + dz], 0.01);
  box(rust, 1.4, 0.14, 1.2, HX, 5.95, MZ); // pallet
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(brick, 0.42, 0.28, 0.5, HX - 0.46 + j * 0.46, 6.09 + i * 0.28, MZ);

  // ---- site fence along the road, with a gate ----
  for (let z = -7.2; z <= 7.2; z += 1.2) {
    if (z > -1.6 && z < 1.6) continue; // the gate
    box(blue, 0.05, 2.1, 1.16, 8.6, 0.05, z);
    box(steel, 0.08, 0.1, 1.2, 8.6, 2.1, z);
  }
  for (const z of [-1.7, 1.7]) box(steel, 0.18, 2.4, 0.18, 8.6, 0.05, z);
  box(steel, 0.12, 0.12, 3.5, 8.6, 2.4, 0);
  for (const z of [-7.4, 7.4]) box(steel, 0.18, 2.3, 0.18, 8.6, 0.05, z);
  box(blue, 0.05, 2.1, 15, -8.6 + 0, 0.05, 0);

  // ---- materials on the ground ----
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) box(brick, 0.23, 0.075, 0.11, 6.2 + (j % 3) * 0.24, 0.12 + i * 0.077, 5.4 + Math.floor(j / 3) * 0.12);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) box(bag, 0.55, 0.14, 0.34, 3.3 + (j % 2) * 0.58, 0.15 + i * 0.145, 6.2 + Math.floor(j / 2) * 0.36, [0, (i % 2) * 0.1, 0]);
  b.add(sand, new THREE.ConeGeometry(1.5, 1.0, 12), [-5.6, 0.58, 6.1]);
  for (let i = 0; i < 6; i++) b.rod(rust, [-8.0, 0.2 + (i % 3) * 0.04, -6.2 + i * 0.05], [-8.0 + 0.0, 0.2 + (i % 3) * 0.04, -3.2 + i * 0.05], 0.016); // rebar bundle
  for (let i = 0; i < 6; i++) b.rod(rust, [-7.0 + (i % 3) * 0.12, 0.1 + Math.floor(i / 3) * 0.1, -6.4], [-7.0 + (i % 3) * 0.12, 0.1 + Math.floor(i / 3) * 0.1, -3.6], 0.018);
  // cement mixer
  b.add(yellow, new THREE.CylinderGeometry(0.45, 0.3, 0.9, 14), [6.6, 1.0, 3.8], [0, 0, 0.6]);
  b.add(steel, new THREE.TorusGeometry(0.5, 0.03, 6, 14), [6.6, 1.0, 3.8], [Math.PI / 2, 0, 0.6]);
  for (const x of [6.1, 7.1]) b.rod(steel, [x, 0.08, 3.4], [6.6, 0.8, 3.8], 0.03);
  b.add(rust, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 12), [6.1, 0.3, 4.3], [0, 0, Math.PI / 2]);
  // site cabin with a window and a door
  box(cabin, 3.2, 2.4, 2.2, 6.4, 0.1, -6.4);
  box(blue, 3.26, 0.12, 2.26, 6.4, 2.5, -6.4);
  box(glass, 0.9, 0.7, 0.04, 5.6, 1.2, -5.28);
  box(steel, 0.8, 1.8, 0.04, 7.2, 0.1, -5.28);
  // a wheelbarrow beside the frame
  box(yellow, 0.9, 0.35, 0.55, -0.6, 0.5, 5.9);
  b.add(rust, new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12), [0.05, 0.22, 5.9], [Math.PI / 2, 0, 0]);
  b.rod(steel, [-1.0, 0.45, 5.7], [-1.9, 0.75, 5.62], 0.02);
  b.rod(steel, [-1.0, 0.45, 6.1], [-1.9, 0.75, 6.18], 0.02);
  const group = b.build();
  return { group, lamp };
}

/**
 * Sweep a closed 2D profile (x = sideways, y = up) along a path.
 * samples: [{ p: Vector3 on the centre line, R: unit Vector3 pointing sideways }].
 * Each profile edge gets its own vertices, so edges stay crisp while the length stays smooth.
 */
function sweep(profile, samples) {
  const pos = [];
  const index = [];
  const n = profile.length;
  let base = 0;
  for (let e = 0; e < n; e++) {
    const a = profile[e];
    const b = profile[(e + 1) % n];
    samples.forEach(({ p, R }) => {
      pos.push(p.x + R.x * a[0], p.y + a[1], p.z + R.z * a[0]);
      pos.push(p.x + R.x * b[0], p.y + b[1], p.z + R.z * b[0]);
    });
    for (let j = 0; j < samples.length - 1; j++) {
      const k = base + j * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); // profiles run clockwise, so faces point outward
    }
    base += samples.length * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** profile that makes the sweep face outward whichever way the path runs */
const box2 = (x, y, w, h) => [[x - w / 2, y - h / 2], [x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2]];

/**
 * Metro viaduct as one continuous structure: U-girder, two tracks, overhead wires,
 * and piers with hammerhead caps and OHE masts.
 * samples: dense centre-line samples at deck level 0; piers: [{ p, R }] on the ground.
 */
export function createMetroViaduct(samples, piers, deckY) {
  const concrete = std('#D8D2C8', { roughness: 0.9 });
  const underside = std('#B9B2A7', { roughness: 0.95 });
  const pierConcrete = std('#CEC7BC', { roughness: 0.95 });
  const steel = std('#7D8287', { roughness: 0.4, metalness: 0.8 });
  const rail = std('#A7ACB1', { roughness: 0.25, metalness: 0.9 });
  const plinth = std('#8F8A84', { roughness: 0.95 });
  const wire = std('#3A3D40', { roughness: 0.5, metalness: 0.6 });
  const raised = samples.map(({ p, R }) => ({ p: p.clone().setY(deckY), R }));

  const group = new THREE.Group();
  const add = (geometry, material, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  // U-girder: outer walls with a rounded soffit, inner deck
  const girder = [
    [-3.9, 1.1], [-3.5, 1.1], [-3.4, 0.15], [3.4, 0.15], [3.5, 1.1], [3.9, 1.1],
    [3.9, -0.2], [3.75, -0.62], [3.3, -0.9], [-3.3, -0.9], [-3.75, -0.62], [-3.9, -0.2],
  ];
  add(sweep(girder, raised), concrete);
  add(sweep([[-3.25, -0.92], [3.25, -0.92], [3.25, -0.95], [-3.25, -0.95]], raised), underside, false);
  add(sweep([[-3.92, 1.1], [-3.92, 1.18], [-3.48, 1.18], [-3.48, 1.1]], raised), underside); // coping
  add(sweep([[3.48, 1.1], [3.48, 1.18], [3.92, 1.18], [3.92, 1.1]], raised), underside);
  for (const track of [-1.6, 1.6]) {
    add(sweep(box2(track, 0.3, 2.2, 0.3), raised), plinth);
    for (const r of [-0.72, 0.72]) add(sweep(box2(track + r, 0.52, 0.08, 0.14), raised), rail);
    add(sweep(box2(track, 5.1, 0.025, 0.025), raised), wire, false);
  }

  for (const end of [raised[0], raised[raised.length - 1]]) {
    const shape = new THREE.Shape(girder.map(([x, y]) => new THREE.Vector2(x, y)));
    const cap = new THREE.ShapeGeometry(shape);
    const at = cap.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const y = at.getY(i);
      at.setXYZ(i, end.p.x + end.R.x * x, end.p.y + y, end.p.z + end.R.z * x);
    }
    cap.computeVertexNormals();
    add(cap, new THREE.MeshStandardMaterial({ color: '#D8D2C8', roughness: 0.9, side: THREE.DoubleSide }));
  }

  const b = builder({ turn: false });
  const matrix = new THREE.Matrix4();
  for (const { p, R } of piers) {
    b.place(matrix.clone().makeRotationY(Math.atan2(-R.z, R.x)).setPosition(p.x, 0, p.z));
    b.add(pierConcrete, new THREE.CylinderGeometry(0.95, 1.05, deckY - 2.2, 24), [0, (deckY - 2.2) / 2, 0]);
    b.add(pierConcrete, new THREE.CylinderGeometry(1.6, 1.7, 0.4, 24), [0, 0.2, 0]);
    b.profile(pierConcrete, (sh) => {
      sh.moveTo(-1.0, deckY - 2.5);
      sh.lineTo(1.0, deckY - 2.5);
      sh.quadraticCurveTo(2.6, deckY - 2.2, 3.6, deckY - 1.5);
      sh.lineTo(3.6, deckY - 0.95);
      sh.lineTo(-3.6, deckY - 0.95);
      sh.lineTo(-3.6, deckY - 1.5);
      sh.quadraticCurveTo(-2.6, deckY - 2.2, -1.0, deckY - 2.5);
    }, 2.2, 0.05);
    for (const x of [-2.8, 2.8]) b.box(steel, 0.9, 0.12, 0.9, x, deckY - 0.98, 0); // bearings
    for (const side of [-1, 1]) {
      b.rod(steel, [side * 3.7, deckY + 1.1, 0], [side * 3.7, deckY + 5.8, 0], 0.09);
      b.rod(steel, [side * 3.7, deckY + 5.45, 0], [side * 1.2, deckY + 5.45, 0], 0.045);
      b.rod(steel, [side * 3.7, deckY + 4.7, 0], [side * 1.4, deckY + 5.45, 0], 0.035);
      b.rod(steel, [side * 1.6, deckY + 5.45, 0], [side * 1.6, deckY + 5.12, 0], 0.02); // dropper
    }
  }
  group.add(b.build());
  return group;
}

/**
 * One metro car, 12 m long along z, standing on the rails at y = 0.
 * cab: 0 none, -1 cab at the -z end, 1 cab at the +z end.
 */
export function createMetroCar(cab) {
  const m = materials();
  const body = new THREE.MeshPhysicalMaterial({ color: '#F3F2EE', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.9 });
  const blue = std('#1F4E9C', { roughness: 0.35, metalness: 0.2 });
  const orange = std('#F27A1A', { roughness: 0.4 });
  const glass = std('#50667B', { roughness: 0.08, metalness: 0.35, envMapIntensity: 1.3 });
  const grey = std('#5E6368', { roughness: 0.5, metalness: 0.6 });
  const frame = std('#2F3438', { roughness: 0.4, metalness: 0.5 });
  const door = std('#C3C8CD', { roughness: 0.35, metalness: 0.6 });
  const under = std('#2A2C2F', { roughness: 0.7 });
  const lamp = std('#FFFFFF', { emissive: '#FFF2C8', emissiveIntensity: 1.6 });

  const b = builder({ turn: false });
  const LEN = 12;
  const W = 2.9;
  const FLOOR = 1.05;
  const H = 3.0;
  const half = LEN / 2;
  const cabZ = cab * half;
  // shell: rounded body, slightly shorter at a cab end to make room for the nose
  const shell = cab ? LEN - 0.9 : LEN - 0.2;
  const shift = cab ? -cab * 0.45 : 0;
  b.round(body, W, H, shell, 0, FLOOR + H / 2, shift, 0.32);
  b.round(blue, W + 0.02, 0.5, shell - 0.1, 0, FLOOR + 0.25, shift, 0.1); // skirt band
  b.box(orange, W + 0.03, 0.08, shell - 0.3, 0, FLOOR + 0.56, shift);
  b.round(grey, W - 0.5, 0.16, shell - 1.4, 0, FLOOR + H + 0.06, shift, 0.06); // roof AC

  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.005);
    // windows between the doors
    // windows sit between the doors, clear of the door frames (doors span 2.1 to 3.5 m from centre)
    for (const [z, wide] of [[-4.6, 1.2], [-0.95, 1.4], [0.95, 1.4], [4.6, 1.2]]) {
      b.round(frame, 0.03, 1.07, wide + 0.12, side * (W / 2 + 0.002), FLOOR + 1.9, z, 0.12);
      b.round(glass, 0.04, 0.95, wide, x, FLOOR + 1.9, z, 0.1);
    }
    // two sliding doors per side
    for (const z of [-2.8, 2.8]) {
      b.round(frame, 0.03, 2.2, 1.45, side * (W / 2 + 0.002), FLOOR + 1.12, z, 0.06);
      b.round(door, 0.04, 2.08, 1.32, x, FLOOR + 1.1, z, 0.05);
      for (const leaf of [-0.33, 0.33]) b.round(glass, 0.05, 0.95, 0.46, x, FLOOR + 1.8, z + leaf, 0.08);
      b.box(frame, 0.05, 2.08, 0.025, x, FLOOR + 1.1, z);
      b.round(orange, 0.05, 0.08, 0.5, x, FLOOR + 2.4, z, 0.02); // door indicator
    }
  }

  if (cab) {
    // nose: tapered front with a raked windscreen, headlights and destination display
    const nose = cabZ - cab * 0.2;
    b.add(body, new THREE.CylinderGeometry(1.45, 1.45, 0.8, 24, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.9), [0, FLOOR + 1.0, nose - cab * 0.2], [Math.PI / 2, 0, cab > 0 ? 0 : Math.PI]);
    b.round(body, W - 0.1, H - 0.9, 0.9, 0, FLOOR + 1.85, nose - cab * 0.25, 0.3, [cab * 0.28, 0, 0]);
    b.round(glass, W - 0.5, 1.25, 0.06, 0, FLOOR + 2.25, nose + cab * 0.08, 0.12, [cab * 0.28, 0, 0]);
    b.round(under, 1.2, 0.18, 0.05, 0, FLOOR + 2.98, nose - cab * 0.12, 0.04, [cab * 0.28, 0, 0]);
    b.round(blue, W - 0.1, 0.5, 0.95, 0, FLOOR + 0.25, nose - cab * 0.25, 0.12);
    for (const x of [-0.95, 0.95]) b.round(lamp, 0.34, 0.12, 0.05, x, FLOOR + 0.78, nose + cab * 0.2, 0.04);
  }

  for (const dir of [-1, 1]) {
    if (dir === cab) continue;
    const end = shift + (dir * shell) / 2;
    b.round(under, 2.3, 2.5, 0.42, 0, FLOOR + 1.45, end + dir * 0.18, 0.08);
    for (let i = 0; i < 4; i++) b.box(frame, 2.36, 2.56, 0.04, 0, FLOOR + 1.45, end + dir * (0.04 + i * 0.1));
  }
  // bogies with wheels, and underframe equipment
  b.box(under, W - 0.4, 0.45, shell - 3.6, 0, FLOOR - 0.35, shift);
  for (const z of [-4.2, 4.2]) {
    b.box(under, 2.2, 0.35, 2.6, 0, 0.55, z);
    for (const dz of [-0.9, 0.9]) {
      for (const x of [-0.72, 0.72]) b.add(m.chrome, new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20), [x, 0.42, z + dz], [0, 0, Math.PI / 2]);
    }
  }
  return b.build();
}

// The rider on an Activa-style scooter, at real scale: seat 0.8 m, handlebar 1.08 m,
// rider about 1.75 m tall. Everything is drawn in the bike's own frame
// (+x forward, y up, z to the rider's left/right) and merged per material.
import * as THREE from 'three';
import { builder, materials } from './vehicles';
import { cloth } from './fabric';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** tapered limb from a to b with rounded joints */
function segment(b, m, a, c, r1, r2) {
  const direction = V(...a).sub(V(...c));
  const geometry = new THREE.CylinderGeometry(r1, r2, direction.length(), 12);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.normalize()));
  b.add(m, geometry, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]);
  b.ball(m, r1, ...a);
  b.ball(m, r2, ...c);
}

/** surface of revolution, flattened front to back (x) */
function turned(b, m, points, depth, position, rotation) {
  const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  geometry.scale(depth, 1, 1);
  b.add(m, geometry, position, rotation);
}

export function createRider() {
  const m = materials();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...o });
  const paint = new THREE.MeshPhysicalMaterial({ color: '#A3182A', roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1 });
  const helmetPaint = new THREE.MeshPhysicalMaterial({ color: '#C6F432', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9 });
  const visor = std('#0E1114', { roughness: 0.05, metalness: 0.8, envMapIntensity: 1.6 });
  const seat = std('#1B1A1A', { roughness: 0.55 });
  const jacket = cloth('plain', ['#22304A'], { repeat: [4, 2] });
  const jeans = cloth('denim', ['#2E4566'], { repeat: [1, 1] });
  const reflective = std('#D9DEE3', { roughness: 0.2, metalness: 0.6, emissive: '#3A3F44', emissiveIntensity: 0.4 });
  const skin = std('#B07654', { roughness: 0.6 });
  const shoe = std('#EDEAE3', { roughness: 0.6 });
  const pack = cloth('plain', ['#2E3136'], { repeat: [2, 2], roughness: 0.9 });

  const rider = new THREE.Group();
  const bike = new THREE.Group();
  bike.rotation.y = Math.PI / 2; // bike +x becomes the road's forward (-z)
  rider.add(bike);

  // ---------- scooter ----------
  const s = builder({ turn: false });
  // rear body over the back wheel
  s.profile(paint, (p) => {
    p.moveTo(-0.12, 0.33);
    p.lineTo(-0.13, 0.62);
    p.quadraticCurveTo(-0.12, 0.74, -0.22, 0.76);
    p.lineTo(-0.8, 0.8);
    p.quadraticCurveTo(-0.97, 0.8, -0.94, 0.66);
    p.lineTo(-0.9, 0.54);
    p.quadraticCurveTo(-0.62, 0.72, -0.36, 0.46);
    p.lineTo(-0.3, 0.33);
    p.lineTo(-0.12, 0.33);
  }, 0.4, 0.1);
  // front apron and leg shield
  s.profile(paint, (p) => {
    p.moveTo(0.34, 0.3);
    p.quadraticCurveTo(0.45, 0.34, 0.47, 0.52);
    p.lineTo(0.52, 0.98);
    p.quadraticCurveTo(0.57, 1.03, 0.64, 0.99);
    p.lineTo(0.69, 0.6);
    p.quadraticCurveTo(0.69, 0.36, 0.56, 0.28);
    p.lineTo(0.34, 0.3);
  }, 0.46, 0.06);
  s.round(m.trim, 0.56, 0.08, 0.34, 0.13, 0.32, 0, 0.03); // floorboard
  s.round(m.rubber, 0.46, 0.02, 0.3, 0.14, 0.365, 0, 0.008);
  s.round(m.trim, 0.06, 0.26, 0.22, 0.695, 0.72, 0, 0.025); // apron grille
  for (let i = 0; i < 4; i++) s.box(m.chrome, 0.012, 0.012, 0.18, 0.727, 0.64 + i * 0.05, 0);
  for (const z of [-0.205, 0.205]) {
    s.round(m.chrome, 0.5, 0.018, 0.012, -0.48, 0.62, z, 0.006, [0, 0, 0.06]); // side strip
  }
  s.round(seat, 0.66, 0.11, 0.34, -0.47, 0.84, 0, 0.05, [0, 0, 0.03]);
  s.round(seat, 0.6, 0.02, 0.36, -0.47, 0.79, 0, 0.01, [0, 0, 0.03]); // seat piping
  s.rod(m.chrome, [-0.72, 0.84, -0.17], [-0.9, 0.86, -0.12], 0.016); // grab rail
  s.rod(m.chrome, [-0.72, 0.84, 0.17], [-0.9, 0.86, 0.12], 0.016);
  s.rod(m.chrome, [-0.9, 0.86, -0.12], [-0.9, 0.86, 0.12], 0.016);
  s.round(m.tail, 0.05, 0.06, 0.22, -0.95, 0.7, 0, 0.02);
  // engine on the left, exhaust on the right
  s.round(m.trim, 0.48, 0.18, 0.1, -0.45, 0.33, -0.18, 0.05);
  s.add(m.trim, new THREE.CylinderGeometry(0.05, 0.065, 0.46, 16), [-0.62, 0.32, 0.2], [0, 0, Math.PI / 2 - 0.1]);
  s.add(m.chrome, new THREE.CylinderGeometry(0.068, 0.068, 0.2, 16, 1, true), [-0.72, 0.33, 0.215], [0, 0, Math.PI / 2 - 0.1]);
  // front: fork, mudguard
  for (const z of [-0.07, 0.07]) s.rod(m.chrome, [0.64, 0.27, z], [0.57, 0.78, z], 0.024);
  s.add(paint, new THREE.TorusGeometry(0.27, 0.05, 10, 24, Math.PI * 0.8).scale(1, 1, 1.6), [0.64, 0.27, 0], [0, 0, 0.3]);
  // handlebar cowl with headlamp, speedo, grips, mirrors
  s.round(paint, 0.24, 0.14, 0.58, 0.55, 1.06, 0, 0.065);
  s.round(m.lamp, 0.03, 0.075, 0.24, 0.672, 1.06, 0, 0.03);
  s.round(m.chrome, 0.02, 0.09, 0.28, 0.666, 1.06, 0, 0.035);
  s.round(m.trim, 0.12, 0.03, 0.2, 0.5, 1.135, 0, 0.012, [0, 0, 0.2]); // speedo
  for (const z of [-0.29, 0.29]) {
    s.rod(m.rubber, [0.5, 1.07, z], [0.5, 1.07, z * 1.38], 0.022);
    s.rod(m.chrome, [0.53, 1.08, z * 1.08], [0.57, 1.06, z * 1.34], 0.006); // brake lever
    s.ball(m.amber, 0.03, 0.65, 1.06, z * 0.96);
    s.rod(m.chrome, [0.52, 1.12, z * 0.9], [0.47, 1.34, z * 1.12], 0.008);
    s.add(m.trim, new THREE.SphereGeometry(0.055, 14, 10).scale(0.4, 0.75, 1.2), [0.47, 1.37, z * 1.14]);
  }
  for (const mesh of s.build().children) bike.add(mesh);
  {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = '#F6F4EE';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#111';
    g.lineWidth = 6;
    g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.font = 'bold 44px sans-serif';
    g.fillText('MH 12', 128, 56);
    g.fillText('RD 2025', 128, 106);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.11), new THREE.MeshStandardMaterial({ map, roughness: 0.4 }));
    plate.position.set(-0.935, 0.53, 0);
    plate.rotation.set(0, -Math.PI / 2, -0.3); // faces back (-x), tilted like the bodywork
    bike.add(plate);
  }

  const wheels = [];
  for (const x of [0.64, -0.62]) {
    const w = builder({ turn: false });
    w.wheel(m, 0, 0, 0.2, 0.07);
    const group = w.build();
    group.children.forEach((mesh) => mesh.geometry.translate(0, -0.27, 0));
    group.position.set(x, 0.27, 0);
    bike.add(group);
    wheels.push(group);
  }

  // ---------- rider ----------
  const r = builder({ turn: false });
  // hips and legs: thighs forward along the seat, shins down to the floorboard
  r.round(jeans, 0.3, 0.2, 0.34, -0.42, 0.92, 0, 0.09);
  for (const side of [-1, 1]) {
    const z = side * 0.11;
    segment(r, jeans, [-0.36, 0.93, z], [0.1, 0.95, side * 0.15], 0.078, 0.06);
    segment(r, jeans, [0.1, 0.95, side * 0.15], [0.2, 0.47, side * 0.15], 0.058, 0.044);
    r.round(shoe, 0.27, 0.09, 0.11, 0.25, 0.42, side * 0.15, 0.04);
    r.round(m.trim, 0.27, 0.025, 0.115, 0.25, 0.38, side * 0.15, 0.01);
  }
  // torso leaning slightly forward
  turned(r, jacket, [[0.001, 0], [0.16, 0.02], [0.15, 0.15], [0.17, 0.32], [0.2, 0.46], [0.17, 0.54], [0.07, 0.59], [0.001, 0.6]], 0.7, [-0.4, 0.95, 0], [0, 0, -0.2]);
  r.add(jacket, new THREE.TorusGeometry(0.075, 0.03, 8, 20), [-0.29, 1.53, 0], [Math.PI / 2, 0.2, 0]); // collar
  r.rod(m.chrome, [-0.27, 1.0, 0], [-0.19, 1.49, 0], 0.006); // zip
  for (const z of [-0.12, 0.12]) r.box(m.trim, 0.02, 0.012, 0.09, -0.24, 1.1, z, [0, 0, -0.2]); // pocket welts
  // laptop backpack with shoulder straps
  r.round(pack, 0.16, 0.42, 0.32, -0.55, 1.22, 0, 0.06, [0, 0, -0.2]);
  r.box(reflective, 0.02, 0.03, 0.26, -0.636, 1.3, 0, [0, 0, -0.2]); // reflective strip
  for (const z of [-0.08, 0.08]) r.box(m.trim, 0.02, 0.36, 0.012, -0.632, 1.21, z, [0, 0, -0.2]); // zips
  r.round(pack, 0.06, 0.2, 0.24, -0.65, 1.12, 0, 0.03, [0, 0, -0.2]);
  for (const z of [-0.1, 0.1]) {
    r.rod(pack, [-0.42, 1.48, z], [-0.25, 1.45, z * 1.2], 0.022);
    r.rod(pack, [-0.25, 1.45, z * 1.2], [-0.24, 1.08, z * 1.3], 0.022);
  }
  // arms reaching to the grips
  for (const side of [-1, 1]) {
    segment(r, jacket, [-0.31, 1.38, side * 0.17], [0, 1.2, side * 0.26], 0.056, 0.046);
    segment(r, jacket, [0, 1.2, side * 0.26], [0.43, 1.08, side * 0.33], 0.044, 0.036);
    r.add(skin, new THREE.SphereGeometry(0.045, 12, 10).scale(1.3, 0.85, 1), [0.49, 1.08, side * 0.35]);
  }
  // neck and full-face helmet
  segment(r, skin, [-0.29, 1.52, 0], [-0.26, 1.6, 0], 0.048, 0.05);
  const HEAD = [-0.25, 1.68, 0];
  r.add(helmetPaint, new THREE.SphereGeometry(0.142, 32, 24).scale(1.12, 1.1, 0.96), HEAD);
  // visor over the face (+x is the face side: phi = PI), from brow to nose
  r.add(visor, new THREE.SphereGeometry(0.147, 32, 16, Math.PI - 1.0, 2.0, 0.78, 0.72).scale(1.12, 1.1, 0.96), HEAD);
  r.add(m.trim, new THREE.SphereGeometry(0.148, 32, 4, Math.PI - 1.02, 2.04, 0.76, 0.03).scale(1.12, 1.1, 0.96), HEAD); // visor seal
  r.add(m.trim, new THREE.SphereGeometry(0.148, 32, 4, Math.PI - 1.02, 2.04, 1.49, 0.03).scale(1.12, 1.1, 0.96), HEAD);
  r.add(m.trim, new THREE.SphereGeometry(0.1435, 4, 24, -0.12, 0.24, 0.05, 1.5).scale(1.12, 1.1, 0.96), HEAD); // centre stripe
  r.add(m.trim, new THREE.TorusGeometry(0.13, 0.014, 8, 32).scale(1.12, 0.96, 1), [-0.255, 1.545, 0], [Math.PI / 2, 0, 0]); // neck roll

  const person = r.build();
  bike.add(person);

  rider.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  // headlamp position in the bike's frame, for the glow sprite
  return { rider, bike, wheels, person, lamp: [0.7, 1.06, 0] };
}

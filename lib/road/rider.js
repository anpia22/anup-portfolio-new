// The rider on an Activa-style scooter, at real scale: seat 0.8 m, handlebar 1.08 m,
// rider about 1.75 m tall. Everything is drawn in the bike's own frame
// (+x forward, y up, z to the rider's left/right) and merged per material.
import * as THREE from 'three';
import { builder, materials } from './vehicles';
import { cloth } from './fabric';
import { addFaceParts, addHand, faceMaterial, hairMaterial, headGeometry, loft, shell, scalp } from './anatomy';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createRider() {
  const m = materials();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...o });
  const paint = new THREE.MeshPhysicalMaterial({ color: '#A3182A', roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1 });
  const helmetPaint = new THREE.MeshPhysicalMaterial({ color: '#C6F432', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9 });
  const visor = std('#2A3640', { roughness: 0.04, metalness: 0.5, envMapIntensity: 1.8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const seat = std('#1B1A1A', { roughness: 0.55 });
  const jacket = cloth('plain', ['#22304A'], { repeat: [4, 2] });
  const jeans = cloth('denim', ['#2E4566'], { repeat: [1, 1] });
  const reflective = std('#D9DEE3', { roughness: 0.2, metalness: 0.6, emissive: '#3A3F44', emissiveIntensity: 0.4 });
  const skin = std('#A66F4C', { roughness: 0.52, emissive: '#0F0A07' });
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

  // ---------- rider: same anatomy as the pedestrians, posed on the scooter ----------
  const r = builder({ turn: false });
  const folds = (angle, v) => 1 + Math.sin(angle * 7 + v * 11) * 0.02 + Math.sin(angle * 13 - v * 19) * 0.012;
  // hips, then legs: thighs forward along the seat, shins down to the floorboard
  r.add(jeans, loft([[-0.52, 0.91, 0, 0.07, 0.12], [-0.43, 0.94, 0, 0.115, 0.165], [-0.36, 0.99, 0, 0.1, 0.145]], 24, folds));
  for (const side of [-1, 1]) {
    r.add(jeans, loft([[-0.45, 0.93, side * 0.088, 0.078, 0.078], [-0.24, 0.935, side * 0.115, 0.076, 0.072], [-0.02, 0.945, side * 0.14, 0.058, 0.056], [0.09, 0.945, side * 0.148, 0.052, 0.05]], 18, folds));
    r.ball(jeans, 0.05, 0.092, 0.93, side * 0.15); // knee
    r.add(jeans, loft([[0.1, 0.95, side * 0.148, 0.05, 0.049], [0.13, 0.82, side * 0.15, 0.056, 0.05], [0.175, 0.64, side * 0.15, 0.043, 0.042], [0.2, 0.52, side * 0.15, 0.043, 0.042]], 18, folds));
    r.add(skin, loft([[0.198, 0.53, side * 0.15, 0.03, 0.029], [0.21, 0.455, side * 0.15, 0.028, 0.027]], 12));
    // sneakers flat on the floorboard
    const z = side * 0.15;
    r.add(shoe, loft([[0.14, 0.45, z, 0.034, 0.032], [0.175, 0.462, z, 0.046, 0.046], [0.24, 0.452, z, 0.042, 0.05], [0.32, 0.43, z, 0.023, 0.05], [0.375, 0.423, z, 0.012, 0.028]], 16));
    r.add(m.trim, loft([[0.132, 0.4, z, 0.012, 0.034], [0.19, 0.398, z, 0.012, 0.05], [0.32, 0.399, z, 0.012, 0.053], [0.386, 0.403, z, 0.008, 0.028]], 16));
    for (let i = 0; i < 4; i++) r.rod(m.trim, [0.235 + i * 0.018, 0.494 - i * 0.007, z - 0.022], [0.243 + i * 0.018, 0.492 - i * 0.007, z + 0.022], 0.0035); // laces
  }
  // jacket: waist, chest, sloped shoulders, leaning a little toward the handlebar
  r.add(jacket, loft([[-0.43, 0.94, 0, 0.11, 0.152], [-0.42, 1.04, 0, 0.098, 0.138], [-0.39, 1.17, 0, 0.11, 0.156], [-0.355, 1.3, 0, 0.122, 0.178], [-0.33, 1.39, 0, 0.102, 0.2], [-0.318, 1.44, 0, 0.08, 0.19], [-0.31, 1.475, 0, 0.062, 0.12], [-0.3, 1.505, 0, 0.056, 0.066]], 32, folds));
  r.add(jacket, loft([[-0.302, 1.49, 0, 0.062, 0.07], [-0.292, 1.535, 0, 0.056, 0.062]], 24)); // stand collar
  r.rod(m.chrome, [-0.318, 1.04, 0], [-0.228, 1.39, 0], 0.004); // zip
  r.ball(m.chrome, 0.0045, -0.227, 1.395, 0);
  for (const z of [-0.1, 0.1]) r.box(m.trim, 0.012, 0.008, 0.08, -0.262, 1.13, z, [0, 0, -0.2]); // pocket welts
  // laptop backpack with straps over the shoulders
  r.add(pack, loft([[-0.5, 1.05, 0, 0.04, 0.12], [-0.53, 1.18, 0, 0.082, 0.148], [-0.505, 1.34, 0, 0.078, 0.142], [-0.45, 1.45, 0, 0.036, 0.108]], 20, folds));
  r.add(pack, loft([[-0.59, 1.08, 0, 0.012, 0.07], [-0.615, 1.17, 0, 0.026, 0.098], [-0.59, 1.26, 0, 0.012, 0.08]], 16)); // front pocket
  r.box(reflective, 0.012, 0.022, 0.2, -0.62, 1.31, 0, [0, 0, -0.25]);
  for (const side of [-1, 1]) {
    r.add(pack, loft([[-0.43, 1.45, side * 0.1, 0.008, 0.024], [-0.32, 1.5, side * 0.105, 0.008, 0.026], [-0.225, 1.43, side * 0.112, 0.008, 0.024], [-0.225, 1.28, side * 0.125, 0.007, 0.022], [-0.31, 1.15, side * 0.165, 0.006, 0.018]], 8));
    // arm: shoulder, elbow, wrist, then a hand wrapped round the grip
    r.add(jacket, loft([[-0.335, 1.42, side * 0.15, 0.04, 0.04], [-0.31, 1.395, side * 0.21, 0.06, 0.056], [-0.17, 1.3, side * 0.245, 0.048, 0.046], [-0.02, 1.2, side * 0.268, 0.038, 0.037]], 18, folds));
    r.ball(jacket, 0.037, -0.012, 1.195, side * 0.27);
    r.add(jacket, loft([[-0.025, 1.205, side * 0.268, 0.037, 0.037], [0.14, 1.17, side * 0.29, 0.036, 0.034], [0.33, 1.115, side * 0.322, 0.027, 0.026], [0.395, 1.1, side * 0.33, 0.028, 0.027]], 18, folds));
    r.add(skin, loft([[0.385, 1.103, side * 0.329, 0.022, 0.022], [0.445, 1.092, side * 0.336, 0.021, 0.019]], 12));
    addHand(r, skin, [0.443, 1.094, side * 0.337], { side, curl: 0.85, tilt: 1.35 });
  }

  // head: the face shows under an open-face helmet
  const HEAD = [-0.272, 1.628, 0];
  const jaw = 0.3;
  r.add(skin, loft([[-0.3, 1.49, 0, 0.052, 0.054], [-0.29, 1.55, 0, 0.046, 0.048], [-0.276, 1.6, 0, 0.048, 0.05]], 16));
  const source = headGeometry(jaw, 96, 72);
  r.add(faceMaterial({ skin: '#A66F4C', lips: '#8A4A40', jaw, stubble: true }), source.clone(), HEAD);
  addFaceParts(r, { skin, white: std('#D9D3CC', { roughness: 0.25 }), iris: std('#2E1B10', { roughness: 0.1 }), dark: std('#050303', { roughness: 0.08 }) }, HEAD, jaw);
  r.add(hairMaterial('#130E0B'), shell(source, scalp, 0.004, 0.0004), HEAD);
  r.add(hairMaterial('#150F0C'), shell(source, (x, y, z) => x > 0 && y < -0.064 + Math.max(0, Math.abs(z) - 0.034) * 1.1 && !(y > -0.074 && Math.abs(z) < 0.025), 0.0022, 0.0008), HEAD); // short beard
  // helmet: a shell fitted over the head, open over the face
  const crown = new THREE.SphereGeometry(1, 64, 48).scale(0.128, 0.134, 0.108);
  const open = (x, y, z) => (x > 0.03 && y < 0.05 && Math.abs(z) < 0.082) || y < -0.085 || (x > 0.07 && y < -0.02);
  const helmetAt = [HEAD[0] - 0.012, HEAD[1] + 0.022, 0];
  r.add(helmetPaint, shell(crown, (x, y, z) => !open(x, y, z), 0), helmetAt);
  r.add(m.trim, shell(crown, (x, y, z) => !open(x, y, z), -0.006), helmetAt); // lining
  r.add(m.trim, new THREE.SphereGeometry(1, 6, 40, -0.11, 0.22, 0.12, 1.35).scale(0.13, 0.136, 0.11), helmetAt); // racing stripe, back to front
  r.add(m.trim, new THREE.SphereGeometry(1, 6, 24, Math.PI - 0.11, 0.22, 0.05, 0.9).scale(0.13, 0.136, 0.11), helmetAt);
  // rim round the face opening
  const rim = new THREE.CatmullRomCurve3(
    [[0.024, -0.082, 0.083], [0.05, -0.03, 0.093], [0.085, 0.034, 0.075], [0.116, 0.054, 0.034], [0.122, 0.056, 0], [0.116, 0.054, -0.034], [0.085, 0.034, -0.075], [0.05, -0.03, -0.093], [0.024, -0.082, -0.083]].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  r.add(m.trim, new THREE.TubeGeometry(rim, 64, 0.0036, 8, false), helmetAt);
  // short peak and the visor pushed up
  r.add(helmetPaint, loft([[0.098, 0.056, 0, 0.006, 0.07], [0.145, 0.062, 0, 0.004, 0.05]], 20), helmetAt);
  r.add(visor, new THREE.SphereGeometry(1, 40, 8, Math.PI - 0.85, 1.7, 0.62, 0.42).scale(0.137, 0.143, 0.115), helmetAt);
  for (const side of [-1, 1]) {
    r.add(m.trim, new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16), [helmetAt[0] + 0.03, helmetAt[1] + 0.012, side * 0.108], [Math.PI / 2, 0, 0]); // visor pivot
    r.rod(m.trim, [HEAD[0] - 0.008, HEAD[1] - 0.052, side * 0.079], [HEAD[0] + 0.045, HEAD[1] - 0.112, side * 0.012], 0.003); // chin strap
  }
  r.box(m.trim, 0.018, 0.012, 0.03, HEAD[0] + 0.048, HEAD[1] - 0.113, 0); // buckle
  const person = r.build();
  bike.add(person);

  rider.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  // headlamp position in the bike's frame, for the glow sprite
  return { rider, bike, wheels, person, lamp: [0.7, 1.06, 0], lampMaterial: m.lamp };
}

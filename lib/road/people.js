// Pedestrians and shopkeepers. Each is a body plus four limbs that pivot at hip and shoulder,
// so walkers can swing them. Outfits use cloth textures (lib/road/fabric.js) and vary:
// shirts in checks and stripes, kurta-pyjama, T-shirts and jeans, sarees, salwar kameez.
// Clones share geometry and materials.
import * as THREE from 'three';
import { builder } from './vehicles';
import { cloth } from './fabric';

const HIP = 0.92;
const SHOULDER = 1.45;
const SKIN = ['#B57B58', '#9C6544', '#C48E6B', '#8A5A3E', '#A86F4F'];

// one entry per model; colours are [base, line/motif, accent/border]
const OUTFITS = [
  { kind: 'shirt', top: ['checks', ['#E9E4D8', '#3A5F8F', '#B3362D']], legs: ['plain', ['#2E3440']], hair: 'short', extras: ['moustache'] },
  { kind: 'saree', top: ['saree', ['#B8235A', '#F2C14E', '#D4A017']], blouse: '#2D5F8B', hair: 'braid', extras: ['bindi', 'bag'] },
  { kind: 'tee', top: ['plain', ['#2F6F73']], legs: ['denim', ['#33507A']], hair: 'short', extras: ['backpack', 'phone'] },
  { kind: 'kurta', top: ['kurta', ['#F1EEE7', '#C9A227']], legs: ['plain', ['#F4F1EA']], hair: 'cap', extras: ['glasses', 'moustache'] },
  { kind: 'salwar', top: ['kurta', ['#E07A2E', '#7A1F4B']], legs: ['plain', ['#F1E6C8']], dupatta: '#7A1F4B', hair: 'braid', extras: ['bindi'] },
  { kind: 'shirt', top: ['stripes', ['#D8E3EE', '#4D6E9A']], legs: ['plain', ['#4A5568']], hair: 'short', extras: ['glasses'] },
  { kind: 'saree', top: ['saree', ['#0E7C7B', '#F6E7B0', '#B8860B']], blouse: '#8E1B3A', hair: 'bun', extras: ['bindi'] },
  { kind: 'tee', top: ['plain', ['#B33D36']], legs: ['plain', ['#6B5B45']], hair: 'short', extras: ['beard'] },
  { kind: 'kurti', top: ['kurta', ['#5B3A8E', '#F2C14E']], legs: ['denim', ['#3B5683']], hair: 'long', extras: ['bag', 'phone'] },
  { kind: 'shirt', top: ['checks', ['#D69A2D', '#7A4A12', '#2E3A4A']], legs: ['denim', ['#2B3E5C']], hair: 'short', extras: ['moustache'] },
  { kind: 'saree', top: ['saree', ['#C2531C', '#FBE3B0', '#7A1F1F']], blouse: '#14532D', hair: 'braid', extras: ['bindi'] },
  { kind: 'kurta', top: ['kurta', ['#C8D8E4', '#25476A']], legs: ['plain', ['#EDE8DD']], hair: 'short', extras: ['beard'] },
  { kind: 'shirt', top: ['plain', ['#F4F2EC']], legs: ['plain', ['#1F2D4A']], hair: 'short', extras: ['phone', 'glasses'] },
  { kind: 'salwar', top: ['kurta', ['#2E9E5B', '#F7E7A6']], legs: ['plain', ['#F7E7A6']], dupatta: '#F2C14E', hair: 'long', extras: ['bag'] },
  { kind: 'tee', top: ['stripes', ['#1F2937', '#E5E7EB']], legs: ['denim', ['#33507A']], hair: 'short', extras: ['backpack'] },
  { kind: 'saree', top: ['saree', ['#5B3A8E', '#F2C14E', '#C9A227']], blouse: '#C2531C', hair: 'bun', extras: ['bindi', 'glasses'] },
];

export function createPeople() {
  const cache = new Map();
  const mat = (color, roughness = 0.8, o = {}) => {
    const key = color + roughness + JSON.stringify(o);
    if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.45, ...o }));
    return cache.get(key);
  };
  const hair = mat('#14100F', 0.5);
  const shoe = mat('#2B211C', 0.45);
  const sandal = mat('#6B4A2E', 0.6);
  const sole = mat('#1B1918', 0.8);
  const white = mat('#F4F1EA', 0.4);
  const pupil = mat('#1A120E', 0.2);
  const metal = mat('#C9A227', 0.3, { metalness: 0.8 });

  /** tapered limb segment from a to c, with rounded joints */
  function segment(b, m, a, c, r1, r2) {
    const direction = new THREE.Vector3(...a).sub(new THREE.Vector3(...c));
    const geometry = new THREE.CylinderGeometry(r1, r2, direction.length(), 12);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    b.add(m, geometry, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]);
    b.ball(m, r1, ...a);
    b.ball(m, r2, ...c);
  }

  /** surface of revolution (torso, kurta, skirt), flattened front to back */
  function turned(b, m, points, depth) {
    const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 24);
    geometry.scale(depth, 1, 1);
    b.add(m, geometry);
  }

  const TORSO = [[0.15, 0.92], [0.135, 1.06], [0.165, 1.26], [0.195, 1.4], [0.17, 1.49], [0.07, 1.54], [0.001, 1.55]];

  function head(b, skin, outfit, index) {
    const { hair: style, extras } = outfit;
    b.add(skin, new THREE.CylinderGeometry(0.046, 0.054, 0.13, 12), [0, 1.57, 0]);
    b.add(skin, new THREE.SphereGeometry(0.106, 24, 18).scale(0.98, 1.16, 0.88), [0.005, 1.71, 0]);
    b.add(skin, new THREE.SphereGeometry(0.06, 14, 10).scale(1, 0.75, 1.15), [0.04, 1.635, 0]); // jaw
    b.add(skin, new THREE.ConeGeometry(0.019, 0.05, 10), [0.108, 1.7, 0], [0, 0, -0.45]); // nose
    b.add(mat('#7A3B2E', 0.5), new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), [0.098, 1.655, 0], [Math.PI / 2, 0, 0]); // lips
    for (const z of [-0.036, 0.036]) {
      b.add(white, new THREE.SphereGeometry(0.014, 10, 8).scale(0.6, 0.8, 1.2), [0.093, 1.722, z]);
      b.ball(pupil, 0.0075, 0.101, 1.722, z);
      b.box(hair, 0.012, 0.008, 0.036, 0.103, 1.748, z, [0, 0, 0]); // eyebrow
      b.add(skin, new THREE.SphereGeometry(0.022, 8, 8).scale(0.7, 1.2, 0.5), [0, 1.705, z * 2.7]); // ear
    }
    if (extras.includes('moustache')) b.round(hair, 0.014, 0.014, 0.07, 0.102, 1.672, 0, 0.006);
    if (extras.includes('beard')) b.add(mat('#211915', 0.9), new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55).scale(0.9, 0.95, 1.12), [0.03, 1.66, 0]);
    if (extras.includes('bindi')) b.ball(mat('#B0101C', 0.4), 0.007, 0.106, 1.755, 0);
    if (extras.includes('glasses')) {
      const frame = mat('#1E1E1E', 0.3);
      for (const z of [-0.036, 0.036]) b.add(frame, new THREE.TorusGeometry(0.019, 0.003, 6, 16), [0.104, 1.722, z], [0, Math.PI / 2, 0]);
      b.rod(frame, [0.104, 1.725, -0.017], [0.104, 1.725, 0.017], 0.0025);
      for (const z of [-0.055, 0.055]) b.rod(frame, [0.1, 1.725, z], [0.01, 1.728, z * 1.55], 0.0025);
    }
    // hair
    const cap = new THREE.SphereGeometry(0.113, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.99, 1.14, 0.93);
    if (style === 'cap') {
      b.add(white, new THREE.CylinderGeometry(0.1, 0.106, 0.07, 20).scale(1, 1, 0.8), [-0.005, 1.81, 0], [0, 0, 0.12]); // Gandhi topi
      b.add(white, new THREE.ConeGeometry(0.1, 0.06, 4).scale(1, 1, 0.25), [-0.01, 1.865, 0], [0, Math.PI / 2, 0.12]);
      b.add(mat('#7D7570', 0.6), cap.clone().scale(0.99, 0.6, 1), [-0.006, 1.705, 0], [0, 0, 0.45]); // grey hair under it
    } else {
      b.add(hair, cap, [-0.004, 1.718, 0], [0, 0, 0.38]);
      b.add(hair, new THREE.SphereGeometry(0.05, 12, 10).scale(1, 0.5, 1.6), [0.06, 1.8, 0.02], [0, 0, 0.3]); // fringe / side part
    }
    if (style === 'braid' || style === 'long') {
      b.add(hair, new THREE.SphereGeometry(0.11, 20, 14).scale(0.9, 1.05, 1), [-0.03, 1.7, 0]);
      if (style === 'braid') {
        for (let i = 0; i < 7; i++) b.add(hair, new THREE.SphereGeometry(0.032 - i * 0.002, 10, 8).scale(1, 1.3, 1), [-0.115 - i * 0.004, 1.6 - i * 0.065, 0]);
        for (let i = 0; i < 6; i++) b.ball(white, 0.014, -0.14, 1.69 + Math.sin(i) * 0.02, -0.05 + i * 0.02); // gajra
      } else {
        b.add(hair, new THREE.CylinderGeometry(0.1, 0.085, 0.3, 16, 1, true, Math.PI * 0.35, Math.PI * 1.3).scale(1, 1, 1.05), [-0.035, 1.57, 0], [0, 0, 0.05]);
      }
    }
    if (style === 'bun') b.add(hair, new THREE.SphereGeometry(0.058, 14, 12), [-0.115, 1.66, 0]);
    void index;
  }

  function create(index) {
    const outfit = OUTFITS[index % OUTFITS.length];
    const skin = mat(SKIN[index % SKIN.length], 0.6);
    const [topKind, topColours] = outfit.top;
    const top = cloth(topKind, topColours, { repeat: topKind === 'saree' ? [4, 1] : [3, 1] });
    const woman = ['saree', 'salwar', 'kurti'].includes(outfit.kind);
    const legsCloth = outfit.legs ? cloth(outfit.legs[0], outfit.legs[1], { repeat: [1, 1] }) : top;
    const person = new THREE.Group();
    const body = builder();

    switch (outfit.kind) {
      case 'shirt':
        turned(body, top, TORSO, 0.68);
        body.add(mat('#1C1A19', 0.5), new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24).scale(0.7, 1, 1), [0, 0.95, 0]); // belt
        body.box(metal, 0.012, 0.035, 0.05, 0.106, 0.95, 0);
        turned(body, legsCloth, [[0.001, 0.82], [0.12, 0.86], [0.15, 0.93], [0.001, 0.94]], 0.7);
        body.rod(white, [0.117, 1.0, 0], [0.134, 1.46, 0], 0.007); // placket
        body.add(top, new THREE.TorusGeometry(0.06, 0.02, 6, 16, Math.PI), [0.03, 1.535, 0], [Math.PI / 2, 0, -Math.PI / 2]); // collar
        break;
      case 'tee':
        turned(body, top, [[0.001, 0.84], [0.155, 0.86], ...TORSO.slice(1)], 0.68);
        turned(body, legsCloth, [[0.001, 0.82], [0.12, 0.86], [0.15, 0.9], [0.001, 0.91]], 0.7);
        break;
      case 'kurta':
      case 'salwar':
      case 'kurti': {
        const hem = outfit.kind === 'kurti' ? 0.74 : 0.52;
        turned(body, top, [[0.001, hem], [0.2, hem], [0.18, 0.78], [0.16, 0.95], ...TORSO.slice(1)], 0.8);
        if (outfit.dupatta) {
          const scarf = mat(outfit.dupatta, 0.85, { side: THREE.DoubleSide });
          // over both shoulders, meeting in a V at the chest
          for (const z of [-0.13, 0.13]) {
            body.round(scarf, 0.11, 0.02, 0.09, 0.02, 1.53, z, 0.008);
            body.rod(scarf, [0.1, 1.5, z], [0.17, 1.24, z * 0.15], 0.024);
          }
          for (const z of [-0.15, 0.15]) body.round(scarf, 0.02, 0.6, 0.1, -0.08, 1.2, z, 0.01, [0, 0, -0.08]);
        }
        break;
      }
      case 'saree': {
        const blouse = mat(outfit.blouse, 0.7);
        turned(body, blouse, TORSO, 0.68);
        body.add(skin, new THREE.CylinderGeometry(0.14, 0.15, 0.08, 20).scale(0.68, 1, 1), [0, 1.08, 0]); // midriff
        turned(body, top, [[0.001, 0.12], [0.215, 0.12], [0.19, 0.45], [0.17, 0.75], [0.155, 1.0], [0.001, 1.04]], 0.8);
        // pleats down the front, and the pallu over the left shoulder
        for (let i = 0; i < 5; i++) body.round(top, 0.02, 0.85, 0.03, 0.15, 0.55, -0.06 + i * 0.03, 0.01);
        body.round(top, 0.03, 0.78, 0.13, 0.1, 1.2, -0.04, 0.012, [-0.55, 0, 0]);
        body.round(top, 0.03, 0.75, 0.2, -0.14, 1.12, -0.1, 0.012);
        break;
      }
    }
    // necklace and bangles for women
    if (woman) body.add(metal, new THREE.TorusGeometry(0.06, 0.006, 6, 20), [0.03, 1.5, 0], [Math.PI / 2, 0.4, 0]);
    head(body, skin, outfit, index);
    if (outfit.extras.includes('backpack')) {
      const pack = mat('#3A3D42', 0.85);
      body.round(pack, 0.14, 0.38, 0.28, -0.2, 1.24, 0, 0.05);
      body.round(pack, 0.05, 0.16, 0.2, -0.285, 1.14, 0, 0.03);
      for (const z of [-0.09, 0.09]) body.rod(pack, [-0.12, 1.46, z], [0.11, 1.44, z], 0.016);
    }
    if (outfit.extras.includes('bag')) {
      const bag = mat('#6B3A24', 0.5);
      body.rod(bag, [-0.02, 1.48, 0.14], [0.04, 1.05, 0.2], 0.008);
      body.round(bag, 0.16, 0.2, 0.08, 0.02, 0.98, 0.22, 0.04);
    }
    person.add(body.build());

    for (const side of [-1, 1]) {
      const leg = builder();
      if (outfit.kind === 'saree') {
        segment(leg, skin, [0, -0.7, 0], [0, -0.86, 0], 0.036, 0.03);
      } else {
        const trousers = outfit.kind === 'kurta' || outfit.kind === 'salwar' ? legsCloth : legsCloth;
        segment(leg, trousers, [0, -0.02, 0], [0.012, -0.43, 0], 0.08, 0.058);
        segment(leg, trousers, [0.012, -0.43, 0], [0, -0.83, 0], outfit.kind === 'salwar' ? 0.07 : 0.058, outfit.kind === 'salwar' ? 0.045 : 0.046);
      }
      if (woman || outfit.kind === 'kurta') {
        leg.add(skin, new THREE.CapsuleGeometry(0.035, 0.12, 4, 10), [0.04, -HIP + 0.035, 0], [0, 0, Math.PI / 2]); // foot
        leg.round(sandal, 0.25, 0.022, 0.095, 0.045, -HIP + 0.011, 0, 0.01);
        leg.rod(sandal, [0.09, -HIP + 0.05, -0.04], [0.09, -HIP + 0.05, 0.04], 0.01);
        if (woman) leg.add(metal, new THREE.TorusGeometry(0.036, 0.005, 6, 16), [0, -HIP + 0.1, 0], [Math.PI / 2, 0, 0]); // anklet
      } else {
        leg.round(shoe, 0.26, 0.08, 0.105, 0.05, -HIP + 0.05, 0, 0.035);
        leg.round(sole, 0.27, 0.02, 0.11, 0.05, -HIP + 0.01, 0, 0.008);
      }
      const legGroup = leg.build();
      legGroup.name = side < 0 ? 'legL' : 'legR';
      legGroup.position.set(side * 0.082, HIP, 0);
      person.add(legGroup);

      const arm = builder();
      const sleeve = outfit.kind === 'saree' ? mat(outfit.blouse, 0.7) : top;
      const shortSleeve = outfit.kind === 'tee' || outfit.kind === 'saree';
      segment(arm, sleeve, [0, 0, side * 0.005], [-0.006, shortSleeve ? -0.14 : -0.27, side * 0.025], 0.054, shortSleeve ? 0.048 : 0.04);
      if (shortSleeve) segment(arm, skin, [-0.006, -0.14, side * 0.025], [-0.008, -0.27, side * 0.04], 0.038, 0.034);
      segment(arm, skin, [-0.008, -0.27, side * 0.04], [0.02, -0.52, side * 0.058], 0.033, 0.025);
      // hand: palm and a thumb
      arm.add(skin, new THREE.SphereGeometry(0.034, 12, 10).scale(1, 1.55, 0.6), [0.022, -0.58, side * 0.06]);
      arm.add(skin, new THREE.CapsuleGeometry(0.01, 0.03, 4, 8), [0.045, -0.56, side * 0.05], [0, 0, -0.5]);
      if (woman) arm.add(side < 0 ? metal : mat('#B0101C', 0.4), new THREE.TorusGeometry(0.034, 0.006, 6, 16), [0.016, -0.5, side * 0.056], [Math.PI / 2, 0, 0]); // bangles
      else if (side > 0 && index % 2) arm.add(mat('#202020', 0.3), new THREE.TorusGeometry(0.032, 0.008, 6, 16), [0.014, -0.5, side * 0.056], [Math.PI / 2, 0, 0]); // watch
      if (side > 0 && outfit.extras.includes('phone')) arm.round(mat('#151515', 0.2, { metalness: 0.5 }), 0.08, 0.15, 0.012, 0.05, -0.6, side * 0.05, 0.008);
      const armGroup = arm.build();
      armGroup.name = side < 0 ? 'armL' : 'armR';
      armGroup.position.set(side * 0.185, SHOULDER, 0); // after the turn, sideways (z) becomes x
      person.add(armGroup);
    }
    return person;
  }

  const models = OUTFITS.map((_, i) => create(i));
  let next = 0;
  return () => {
    const person = models[next++ % models.length].clone();
    person.userData.limbs = ['legL', 'legR', 'armL', 'armR'].map((name) => person.getObjectByName(name));
    return person;
  };
}

/** Swing legs and arms; phase advances with distance walked. */
export function walk(person, phase) {
  const [legL, legR, armL, armR] = person.userData.limbs;
  const swing = Math.sin(phase) * 0.42;
  legL.rotation.x = swing;
  legR.rotation.x = -swing;
  armL.rotation.x = -swing * 0.7;
  armR.rotation.x = swing * 0.7;
  person.position.y = Math.abs(Math.cos(phase)) * 0.025;
}

/** A shopkeeper standing behind the counter, hands forward on it (positive x swings limbs forward). */
export function serve(person) {
  const [, , armL, armR] = person.userData.limbs;
  armL.rotation.x = 0.55;
  armR.rotation.x = 0.7;
}

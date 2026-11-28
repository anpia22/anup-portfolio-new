// Pedestrians. Each is a body plus four limbs that pivot at hip and shoulder,
// so walkers can swing them. Clones share geometry and materials.
import * as THREE from 'three';
import { builder } from './vehicles';

const HIP = 0.92;
const SHOULDER = 1.45;

const SKIN = ['#B57B58', '#9C6544', '#C48E6B'];
const SHIRT = ['#E8E2D0', '#35699F', '#B33D36', '#D69A2D', '#4D8256', '#F1EEE7', '#6E5196', '#2F6F73'];
const TROUSERS = ['#2E3440', '#4A5568', '#6B5B45', '#1F2D4A'];
const SAREE = ['#B8235A', '#0E7C7B', '#C2531C', '#5B3A8E', '#1E6B3A'];

export function createPeople() {
  const cache = new Map();
  const mat = (color, roughness = 0.8) => {
    if (!cache.has(color)) cache.set(color, new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.45 }));
    return cache.get(color);
  };
  const hair = mat('#171312', 0.55);
  const shoe = mat('#2B211C', 0.5);
  const eye = mat('#201512', 0.3);

  /** tapered limb segment hanging from `a` down to `b`, with rounded ends */
  function segment(b, m, a, c, r1, r2) {
    const from = new THREE.Vector3(...a);
    const direction = from.clone().sub(new THREE.Vector3(...c));
    const geometry = new THREE.CylinderGeometry(r1, r2, direction.length(), 10);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    b.add(m, geometry, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]);
    b.ball(m, r1, ...a);
    b.ball(m, r2, ...c);
  }

  /** a surface of revolution (torso, skirt), flattened front to back */
  function turned(b, m, points, depth) {
    const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 20);
    geometry.scale(depth, 1, 1);
    b.add(m, geometry);
  }

  function create(index) {
    const woman = index % 3 === 1;
    const skin = mat(SKIN[index % SKIN.length], 0.65);
    const top = mat(woman ? SAREE[index % SAREE.length] : SHIRT[index % SHIRT.length]);
    const bottom = mat(woman ? SAREE[index % SAREE.length] : TROUSERS[index % TROUSERS.length]);
    const person = new THREE.Group();

    // body: faces +x while drawn
    const body = builder();
    turned(body, top, [[0.001, 0.9], [0.15, 0.92], [0.135, 1.06], [0.165, 1.26], [0.195, 1.4], [0.17, 1.49], [0.07, 1.54], [0.001, 1.55]], 0.68);
    if (woman) {
      turned(body, bottom, [[0.001, 0.14], [0.21, 0.12], [0.185, 0.45], [0.17, 0.75], [0.155, 0.98], [0.001, 0.99]], 0.8);
      // pallu over the left shoulder
      const pallu = mat('#E9B949');
      body.round(pallu, 0.03, 0.72, 0.1, 0.12, 1.23, 0, 0.012, [-0.55, 0, 0]);
      body.round(pallu, 0.03, 0.62, 0.14, -0.13, 1.2, -0.12, 0.012);
    } else {
      body.add(mat('#1C1A19'), new THREE.CylinderGeometry(0.148, 0.148, 0.05, 20).scale(0.7, 1, 1), [0, 0.95, 0]);
      turned(body, bottom, [[0.001, 0.82], [0.11, 0.86], [0.148, 0.93], [0.001, 0.94]], 0.7);
      body.rod(mat('#EDE7DA'), [0.115, 1.0, 0], [0.133, 1.46, 0], 0.008); // button placket
    }

    body.add(skin, new THREE.CylinderGeometry(0.046, 0.052, 0.12, 10), [0, 1.57, 0]);
    body.add(skin, new THREE.SphereGeometry(0.108, 20, 16).scale(0.95, 1.14, 0.9), [0.005, 1.71, 0]);
    body.add(skin, new THREE.ConeGeometry(0.018, 0.045, 8), [0.108, 1.7, 0], [0, 0, -0.5]);
    for (const z of [-0.036, 0.036]) {
      body.ball(eye, 0.011, 0.098, 1.725, z);
      body.box(hair, 0.012, 0.008, 0.032, 0.103, 1.752, z);
    }
    for (const z of [-0.097, 0.097]) body.add(skin, new THREE.SphereGeometry(0.022, 8, 8).scale(0.7, 1.2, 0.5), [0, 1.705, z]);
    body.add(hair, new THREE.SphereGeometry(0.115, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.98, 1.14, 0.94), [-0.004, 1.718, 0], [0, 0, 0.38]);
    if (woman) {
      body.add(hair, new THREE.SphereGeometry(0.062, 14, 12), [-0.115, 1.655, 0]);
      body.ball(mat('#C1121F'), 0.008, 0.108, 1.752, 0); // bindi
    } else if (index % 2 === 0) {
      body.box(hair, 0.012, 0.014, 0.06, 0.1, 1.668, 0); // moustache
    }
    if (index % 4 === 2) body.round(mat('#7A4A2B'), 0.13, 0.36, 0.26, -0.19, 1.24, 0, 0.05); // backpack
    person.add(body.build());

    for (const side of [-1, 1]) {
      const leg = builder();
      if (woman) {
        segment(leg, skin, [0, -0.62, 0], [0, -0.84, 0], 0.042, 0.032);
      } else {
        segment(leg, bottom, [0, -0.02, 0], [0.012, -0.43, 0], 0.078, 0.056);
        segment(leg, bottom, [0.012, -0.43, 0], [0, -0.83, 0], 0.056, 0.042);
      }
      leg.round(shoe, 0.23, 0.075, 0.1, 0.045, -HIP + 0.038, 0, 0.032);
      const legGroup = leg.build();
      legGroup.name = side < 0 ? 'legL' : 'legR';
      legGroup.position.set(side * 0.082, HIP, 0);
      person.add(legGroup);

      const arm = builder();
      segment(arm, top, [0, 0, side * 0.005], [-0.008, -0.27, side * 0.04], 0.052, 0.038);
      segment(arm, skin, [-0.008, -0.27, side * 0.04], [0.02, -0.52, side * 0.058], 0.033, 0.025);
      arm.add(skin, new THREE.SphereGeometry(0.034, 10, 10).scale(1, 1.5, 0.65), [0.022, -0.58, side * 0.06]);
      const armGroup = arm.build();
      armGroup.name = side < 0 ? 'armL' : 'armR';
      // after the turn, the sideways draw axis (z) becomes x
      armGroup.position.set(side * 0.185, SHOULDER, 0);
      person.add(armGroup);
    }
    return person;
  }

  const models = Array.from({ length: 12 }, (_, i) => create(i));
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

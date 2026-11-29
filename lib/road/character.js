// The rider as a skinned 3D character (public/models/rider.glb), posed on the scooter with
// our own helmet, blinking, and a rim light so he reads well in shade.
//
// Model: Male_Adult_17 from the Microsoft Rocketbox avatar library, MIT License,
// Copyright (c) 2020 Microsoft. See public/models/LICENSE-Microsoft-Rocketbox.txt.
// Converted for the web: textures reduced, brand mark removed, unused face shapes dropped.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const URL = '/models/rider.glb';
const SCALE = 0.0097; // the source is in centimetres; this makes him about 1.75 m
const GRIP = { x: 0.445, y: 1.098, z: 0.31 }; // wrist target on the handlebar, bike frame
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// helmet half-sizes, and its lower edge (cosine of the polar angle) by direction:
// high over the face, low at the back
const SHELL = V(0.121, 0.128, 0.108);
const edge = (phi) => THREE.MathUtils.lerp(-0.55, 0.3, THREE.MathUtils.smoothstep(Math.max(0, Math.cos(phi)), 0.45, 0.85));
const shellPoint = (phi, t, k) => V(SHELL.x * k * Math.sin(t) * Math.cos(phi), SHELL.y * k * Math.cos(t), SHELL.z * k * Math.sin(t) * Math.sin(phi));

function createHelmet() {
  const paint = new THREE.MeshPhysicalMaterial({ color: '#C6F432', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: '#17181A', roughness: 0.55, side: THREE.DoubleSide });
  const dome = (k) => {
    const cols = 96;
    const rows = 40;
    const pos = [];
    const index = [];
    for (let i = 0; i <= cols; i++) {
      const phi = (i / cols) * Math.PI * 2;
      const max = Math.acos(edge(phi));
      for (let j = 0; j <= rows; j++) pos.push(...shellPoint(phi, (j / rows) * max, k).toArray());
    }
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const q = i * (rows + 1) + j;
        index.push(q, q + rows + 1, q + 1, q + 1, q + rows + 1, q + rows + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  };
  const rim = new THREE.CatmullRomCurve3(
    Array.from({ length: 64 }, (_, i) => {
      const phi = (i / 64) * Math.PI * 2;
      return shellPoint(phi, Math.acos(edge(phi)), 0.99);
    }),
    true,
  );
  const stripe = (phi, start, length) =>
    new THREE.SphereGeometry(1, 6, 40, phi - 0.11, 0.22, start, length).scale(SHELL.x * 1.012, SHELL.y * 1.012, SHELL.z * 1.012);

  const helmet = new THREE.Group();
  for (const [geometry, material] of [
    [dome(1), paint],
    [dome(0.965), dark], // lining
    [new THREE.TubeGeometry(rim, 160, 0.005, 8, true), dark],
    [stripe(0, 0.12, 1.35), dark],
    [stripe(Math.PI, 0.05, 0.9), dark],
  ]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    helmet.add(mesh);
  }
  return helmet;
}

/** The model wears a cap: press whatever the helmet covers inside its shell. */
function tuckUnderHelmet(meshes, centre, headHeight) {
  const point = new THREE.Vector3();
  const inner = 0.94;
  for (const mesh of meshes) {
    const position = mesh.geometry.attributes.position;
    const toStage = mesh.matrixWorld;
    const toMesh = toStage.clone().invert();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(toStage);
      if (point.y < headHeight) continue;
      const u = point.clone().sub(centre).divide(SHELL).divideScalar(inner);
      const r = u.length();
      if (r <= 1 || u.y / r < edge(Math.atan2(u.z, u.x)) - 0.05) continue; // already inside, or the open face
      point.copy(u.divideScalar(r).multiplyScalar(inner).multiply(SHELL)).add(centre).applyMatrix4(toMesh);
      position.setXYZ(i, point.x, point.y, point.z);
    }
    position.needsUpdate = true;
  }
}

/** soft fill from the model's own colours, plus a warm rim on the outline */
function light(material, uniforms) {
  material.envMapIntensity = 0.7;
  material.emissive.set('#ffffff');
  material.emissiveMap = material.map;
  material.emissiveIntensity = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rimStrength = uniforms.rimStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float rimStrength;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight += vec3(1.0, 0.72, 0.45) * rimStrength * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>',
      );
  };
}

/** Pose the character in the bike's frame (+x forward, y up, z sideways). */
function pose(stage, model) {
  const bone = (name) => model.getObjectByName(`Bip01_${name}`);
  const refresh = () => stage.updateMatrixWorld(true);
  const at = (o) => o.getWorldPosition(new THREE.Vector3()); // stage is unparented, so this is bike space
  const turn = (o, q) => {
    const world = o.getWorldQuaternion(new THREE.Quaternion());
    const parent = o.parent.getWorldQuaternion(new THREE.Quaternion());
    o.quaternion.copy(parent.invert().multiply(q.multiply(world)));
    refresh();
  };
  const rotate = (o, axis, angle) => turn(o, new THREE.Quaternion().setFromAxisAngle(axis, angle));
  /** swing `o` so that its child ends up toward `target` */
  const aim = (o, child, target) => {
    const from = at(o);
    turn(o, new THREE.Quaternion().setFromUnitVectors(at(child).sub(from).normalize(), target.clone().sub(from).normalize()));
  };
  /** two-bone reach: where the middle joint goes, bending toward `pole` */
  const middle = (root, target, l1, l2, pole) => {
    const d = target.clone().sub(root);
    const distance = Math.min(d.length(), l1 + l2 - 0.002);
    d.normalize();
    const along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance);
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const side = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
    return root.clone().addScaledVector(d, along).addScaledVector(side, out);
  };
  const lateral = V(0, 0, 1);
  const sideOf = (S) => Math.sign(at(bone(`${S}_Thigh`)).z) || 1;
  const reachOf = (a, b, c) => at(bone(a)).distanceTo(at(bone(b))) + at(bone(b)).distanceTo(at(bone(c)));

  // hips on the seat, back leaning toward the bars
  model.position.add(V(-0.28, 0.955, 0).sub(at(bone('Pelvis'))));
  refresh();
  for (const [name, lean] of [['Spine', 0.17], ['Spine1', 0.16], ['Spine2', 0.12]]) rotate(bone(name), lateral, -lean);
  rotate(bone('Neck'), lateral, 0.18);
  rotate(bone('Head'), lateral, 0.2);

  // lean a little further, then slide forward, until both hands can reach the grips
  const shortfall = () =>
    Math.max(
      ...['L', 'R'].map((S) => at(bone(`${S}_UpperArm`)).distanceTo(V(GRIP.x, GRIP.y, sideOf(S) * GRIP.z)) - reachOf(`${S}_UpperArm`, `${S}_Forearm`, `${S}_Hand`) * 0.97),
    );
  for (let extra = 0; shortfall() > 0 && extra < 0.22; extra += 0.02) {
    rotate(bone('Spine'), lateral, -0.01);
    rotate(bone('Spine1'), lateral, -0.01);
    rotate(bone('Head'), lateral, 0.016); // keep looking at the road
  }
  for (let slide = 0; shortfall() > 0 && slide < 0.09; slide += 0.005) {
    model.position.x += 0.005;
    refresh();
  }

  for (const S of ['L', 'R']) {
    const side = sideOf(S);
    // legs, feet flat on the floorboard
    const ankle = V(0.22, 0.47, side * 0.14);
    const thigh = at(bone(`${S}_Thigh`)).distanceTo(at(bone(`${S}_Calf`)));
    const shin = at(bone(`${S}_Calf`)).distanceTo(at(bone(`${S}_Foot`)));
    aim(bone(`${S}_Thigh`), bone(`${S}_Calf`), middle(at(bone(`${S}_Thigh`)), ankle, thigh, shin, V(1, 0.7, side * 0.1)));
    aim(bone(`${S}_Calf`), bone(`${S}_Foot`), ankle);
    aim(bone(`${S}_Foot`), bone(`${S}_Toe0`), at(bone(`${S}_Foot`)).add(V(0.12, -0.065, 0)));

    // arms out to the grips
    const wrist = V(GRIP.x, GRIP.y, side * GRIP.z);
    const upper = at(bone(`${S}_UpperArm`)).distanceTo(at(bone(`${S}_Forearm`)));
    const fore = at(bone(`${S}_Forearm`)).distanceTo(at(bone(`${S}_Hand`)));
    aim(bone(`${S}_UpperArm`), bone(`${S}_Forearm`), middle(at(bone(`${S}_UpperArm`)), wrist, upper, fore, V(-0.2, -1, side * 0.7)));
    aim(bone(`${S}_Forearm`), bone(`${S}_Hand`), wrist);

    // palm down on the grip, little finger outward
    const hand = bone(`${S}_Hand`);
    aim(hand, bone(`${S}_Finger2`), at(hand).add(V(0.09, -0.02, side * 0.012)));
    const axis = at(bone(`${S}_Finger2`)).sub(at(hand)).normalize();
    const flat = (v) => v.sub(axis.clone().multiplyScalar(v.dot(axis))).normalize();
    const knuckles = () => at(bone(`${S}_Finger4`)).sub(at(bone(`${S}_Finger1`)));
    const now = flat(knuckles());
    const want = flat(V(0, 0, side));
    rotate(hand, axis, Math.atan2(now.clone().cross(want).dot(axis), now.dot(want)));

    // curl the fingers round it (try one way to learn which direction is "down")
    const line = knuckles().normalize();
    const before = at(bone(`${S}_Finger11`)).y;
    rotate(bone(`${S}_Finger1`), line, 0.2);
    const sign = at(bone(`${S}_Finger11`)).y < before ? 1 : -1;
    rotate(bone(`${S}_Finger1`), line, -0.2);
    for (let finger = 1; finger <= 4; finger++) {
      for (const [joint, bend] of [['', 0.55], ['1', 0.95], ['2', 0.7]]) rotate(bone(`${S}_Finger${finger}${joint}`), line, sign * bend);
    }
  }
}

/**
 * Load and seat the character. Resolves to { root, update(time, daylight) };
 * add `root` to the bike's frame.
 */
export async function loadRiderCharacter() {
  const { scene: model } = await new GLTFLoader().loadAsync(URL);
  const stage = new THREE.Group();
  model.scale.setScalar(SCALE);
  model.rotation.y = Math.PI / 2; // the model faces +z, the bike's forward is +x
  stage.add(model);
  stage.updateMatrixWorld(true);

  const uniforms = { rimStrength: { value: 0 } };
  const meshes = [];
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    meshes.push(o);
    o.frustumCulled = false; // the posed body leaves its bind-pose bounds
    o.castShadow = o.receiveShadow = true;
    light(o.material, uniforms);
  });

  // fit the helmet to the head while he still stands in the rest pose
  const head = model.getObjectByName('Bip01_Head');
  const headHeight = head.getWorldPosition(new THREE.Vector3()).y;
  const bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      point.fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld);
      if (point.y > headHeight + 0.07) bounds.expandByPoint(point);
    }
  }
  const centre = bounds.getCenter(new THREE.Vector3());
  centre.set(centre.x - 0.026, centre.y - 0.027, 0); // the cap's peak pulls the middle forward
  tuckUnderHelmet(meshes, centre, headHeight);

  const helmet = createHelmet();
  helmet.position.copy(centre);
  stage.add(helmet);
  stage.updateMatrixWorld(true);
  head.attach(helmet);
  pose(stage, model);

  // expression: a relaxed half smile, with blinking
  const set = (name, value) => {
    for (const mesh of meshes) {
      const i = mesh.morphTargetDictionary?.[name];
      if (i !== undefined) mesh.morphTargetInfluences[i] = value;
    }
  };
  for (const side of ['Left', 'Right']) {
    set(`MouthSmile${side}`, 0.22);
    set(`EyeSquint${side}`, 0.22);
    set(`EyeBlink${side}`, 0.1);
  }
  let nextBlink = 1.5;

  return {
    root: stage,
    update(time, daylight = 1) {
      if (time > nextBlink + 0.18) nextBlink = time + 2 + Math.random() * 3.5;
      const phase = (time - nextBlink) / 0.18;
      const closed = phase > 0 && phase < 1 ? Math.sin(phase * Math.PI) : 0;
      set('EyeBlinkLeft', 0.1 + 0.9 * closed);
      set('EyeBlinkRight', 0.1 + 0.9 * closed);
      for (const mesh of meshes) mesh.material.emissiveIntensity = 0.01 + 0.055 * daylight;
      uniforms.rimStrength.value = 0.03 + 0.13 * daylight;
    },
  };
}

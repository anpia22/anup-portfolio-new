// The people on the street as skinned 3D characters (public/models/people.glb).
//
// Models: adult avatars from the Microsoft Rocketbox library, MIT License, Copyright (c)
// 2020 Microsoft (see public/models/LICENSE-Microsoft-Rocketbox.txt). Converted for the web:
// textures reduced, fine hair and facial shapes dropped, skin tones retinted for the street.
//
// Each avatar is cloned with its own skeleton and posed in code: a walk cycle, a relaxed
// stand, and a shopkeeper's lean on the counter. Bones are turned about fixed axes of the
// avatar's rest pose (up, forward, sideways), so every pose is a few lines of angles.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const URL = '/models/people.glb?v=2'; // bump the number when the file changes: models are cached for a year
const SCALE = 0.0097; // the source is in centimetres: this makes a tall man about 1.8 m
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// bones that get posed, parents first
const POSED = ['Pelvis', 'Spine1', 'Spine2', 'Head', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot', 'L_UpperArm', 'L_Forearm', 'R_UpperArm', 'R_Forearm'];
const IDENTITY = new THREE.Quaternion();

// the loader renames repeated node names (Bip01, Bip01_1, ...), so bones are found by their plain name
const plain = (name) => name.replace(/_\d+$/, '').replace('Bip01_', '');
function bonesOf(avatar) {
  const found = new Map();
  avatar.traverse((o) => {
    if (/^Bip01/.test(o.name) && !found.has(plain(o.name))) found.set(plain(o.name), o);
  });
  return found;
}

/** Everything that does not change between clones of one avatar. */
function analyse(avatar) {
  avatar.updateMatrixWorld(true);
  const bones = bonesOf(avatar);
  const bone = (n) => bones.get(n);
  const at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const up = V(0, 1, 0);
  const forward = at('L_Toe0').sub(at('L_Foot'));
  forward.y = 0;
  forward.normalize();
  const side = new THREE.Vector3().crossVectors(up, forward); // towards the avatar's left
  const rest = {};
  for (const name of POSED) {
    const b = bone(name);
    let parent = b.parent;
    while (parent && !POSED.includes(plain(parent.name))) parent = parent.parent;
    rest[name] = {
      before: b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),
      after: b.getWorldQuaternion(new THREE.Quaternion()),
      parent: parent ? plain(parent.name) : null,
    };
  }
  // arms hang from the A-pose: turn each upper arm to point down and a little outward
  const hang = {};
  for (const S of ['L', 'R']) {
    const along = at(`${S}_Forearm`).sub(at(`${S}_UpperArm`)).normalize();
    const out = S === 'L' ? side : side.clone().negate();
    hang[S] = new THREE.Quaternion().setFromUnitVectors(along, up.clone().negate().addScaledVector(out, 0.12).normalize());
  }
  // lowest point of the soles, so feet can be set on the ground
  let ground = Infinity;
  const point = new THREE.Vector3();
  avatar.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      point.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld);
      ground = Math.min(ground, point.y);
    }
  });
  return {
    rest,
    hang,
    ground,
    side,
    forward,
    up,
    thigh: at('L_Thigh').distanceTo(at('L_Calf')),
    calf: at('L_Calf').distanceTo(at('L_Foot')),
    yaw: Math.atan2(forward.z, forward.x), // turns the avatar's front to +x, the way the street's people face
  };
}

export async function loadCrowd() {
  const gltf = await new GLTFLoader().loadAsync(URL);
  let root = gltf.scene;
  if (root.children.length === 1 && root.children[0].children.length > 3) root = root.children[0];
  const avatars = { men: [], women: [] };
  for (const a of root.children) {
    a.traverse((o) => {
      if (o.isSkinnedMesh) {
        for (const m of [].concat(o.material)) m.envMapIntensity = 0.5;
      }
    });
    const info = { name: a.name, avatar: a, ...analyse(a) };
    (/^Female/.test(a.name) ? avatars.women : avatars.men).push(info);
  }
  if (!avatars.men.length || !avatars.women.length) throw new Error('people.glb has no avatars');
  const count = { men: 0, women: 0 };

  /** Replace a code-built figure with a skinned one of the same kind. */
  function upgrade(person, { woman, role = 'stand', seed = 0 }) {
    const pool = woman ? avatars.women : avatars.men;
    const key = woman ? 'women' : 'men';
    const info = pool[count[key]++ % pool.length];
    const model = clone(info.avatar);
    const height = 0.965 + (((count[key] * 7 + seed * 13) % 7) / 7) * 0.075; // people are not one height
    model.scale.setScalar(SCALE * height);
    model.position.y = -info.ground * SCALE * height;
    const wrapper = new THREE.Group();
    wrapper.rotation.y = info.yaw;
    wrapper.add(model);
    const meshes = [];
    model.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.receiveShadow = true;
        meshes.push(o);
      }
    });
    const all = bonesOf(model);
    const bones = {};
    for (const name of POSED) bones[name] = all.get(name);
    const abs = {};
    for (const name of POSED) abs[name] = new THREE.Quaternion();
    person.children.forEach((c) => (c.visible = false)); // the code-built figure stays as the fallback
    person.scale.setScalar(1);
    person.add(wrapper);
    const rig = (person.userData.rig = { info, model, wrapper, meshes, vis: true, shade: false, bones, abs, role, seed: seed + count[key] * 1.7, scale: SCALE * height });
    // posed straight away, so nobody shows the model's stiff A-pose before they are first updated
    if (role === 'walk') walkPose(rig, seed * 1.3);
    else if (role === 'serve') servePose(rig, 0);
    else standPose(rig, 0);
    return person;
  }
  return { upgrade };
}

/** How much of a person is worth drawing at this squared distance from the camera. */
export function lod(person, d2) {
  const rig = person.userData.rig;
  if (!rig) return;
  const visible = d2 < 95 * 95;
  if (visible !== rig.vis) {
    rig.vis = visible;
    rig.wrapper.visible = visible;
  }
  const shade = visible && d2 < 48 * 48; // the sun's shadow only reaches that far
  if (shade !== rig.shade) {
    rig.shade = shade;
    for (const mesh of rig.meshes) mesh.castShadow = shade;
  }
}

// ---------- posing ----------
const Q = new THREE.Quaternion();
const R = new THREE.Quaternion();
const T = new THREE.Quaternion();
const turn = (out, axis, angle) => out.setFromAxisAngle(axis, angle);

/** Set a bone from the rotation it should have in the avatar's frame (about fixed axes), given its parent's. */
function place(rig, name, world) {
  const d = rig.info.rest[name];
  const above = d.parent ? rig.abs[d.parent] : IDENTITY;
  rig.abs[name].copy(world);
  T.copy(above).invert().multiply(world);
  rig.bones[name].quaternion.copy(d.before).multiply(T).multiply(d.after);
}

/**
 * Pose a whole body. Angles are in radians; `forward` angles swing a hanging limb ahead of the body.
 * p: { yaw, roll, lean, spine, head: [yaw, pitch], thigh: [l, r], knee: [l, r], toe: [l, r],
 *      arm: [l, r], elbow: [l, r], twist }
 */
function pose(rig, p) {
  const { side, forward, up, hang, thigh, calf } = rig.info;
  const a = rig.abs;
  const swing = (out, angle) => turn(out, side, -angle);

  // hips: turn and tilt, with the upper body counter-turning
  turn(Q, up, p.yaw);
  turn(R, forward, p.roll);
  Q.multiply(R);
  place(rig, 'Pelvis', Q);
  // forward lean is a turn about the sideways axis that tips the spine towards the front
  turn(Q, up, p.spine * 0.45);
  turn(R, side, p.lean * 0.6);
  Q.multiply(R).multiply(a.Pelvis);
  place(rig, 'Spine1', Q);
  turn(Q, up, p.spine * 0.55);
  turn(R, side, p.lean * 0.4);
  Q.multiply(R).multiply(a.Spine1);
  place(rig, 'Spine2', Q);
  turn(Q, up, p.head[0]);
  turn(R, side, p.head[1]);
  Q.multiply(R).multiply(a.Spine2);
  place(rig, 'Head', Q);

  let drop = 0;
  ['L', 'R'].forEach((S, i) => {
    const th = p.thigh[i];
    const kn = p.knee[i];
    swing(Q, th);
    Q.multiply(a.Pelvis);
    place(rig, `${S}_Thigh`, Q);
    turn(R, side, kn); // the shin folds back
    Q.copy(R).multiply(a[`${S}_Thigh`]);
    place(rig, `${S}_Calf`, Q);
    turn(Q, side, p.toe[i]); // heel lifts and toes drop; the foot stays level otherwise
    place(rig, `${S}_Foot`, Q);
    drop = Math.max(drop, thigh * Math.cos(th) + calf * Math.cos(th - kn));

    swing(Q, p.arm[i]);
    Q.multiply(hang[S]).multiply(a.Spine2);
    place(rig, `${S}_UpperArm`, Q);
    swing(R, p.elbow[i]);
    Q.copy(R).multiply(a[`${S}_UpperArm`]);
    place(rig, `${S}_Forearm`, Q);
  });
  // lower the hips so the lowest foot is on the ground
  rig.model.position.y = (-rig.info.ground + drop - (thigh + calf)) * rig.scale;
}

const POSE = {
  yaw: 0,
  roll: 0,
  lean: 0,
  spine: 0,
  head: [0, 0],
  thigh: [0, 0],
  knee: [0, 0],
  toe: [0, 0],
  arm: [0, 0],
  elbow: [0, 0],
};
const reset = () => {
  Object.assign(POSE, { yaw: 0, roll: 0, lean: 0, spine: 0 });
  POSE.head[0] = POSE.head[1] = 0;
  for (const k of ['thigh', 'knee', 'toe', 'arm', 'elbow']) POSE[k][0] = POSE[k][1] = 0;
  return POSE;
};

/** A walking person; phase advances with distance walked. */
export function walkPose(rig, phase) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const p = reset();
  p.thigh[0] = s * 0.38;
  p.thigh[1] = -s * 0.38;
  p.knee[0] = 0.08 + Math.max(0, c) * 0.9;
  p.knee[1] = 0.08 + Math.max(0, -c) * 0.9;
  p.toe[0] = 0.5 * Math.max(0, -s) - 0.2 * Math.max(0, s) * (c < 0 ? 1 : 0);
  p.toe[1] = 0.5 * Math.max(0, s) - 0.2 * Math.max(0, -s) * (-c < 0 ? 1 : 0);
  p.arm[0] = -s * 0.34;
  p.arm[1] = s * 0.34;
  p.elbow[0] = 0.28 + Math.max(0, s) * 0.3;
  p.elbow[1] = 0.28 + Math.max(0, -s) * 0.3;
  p.yaw = -s * 0.07;
  p.spine = s * 0.1;
  p.roll = Math.cos(phase * 0.5) * 0.02;
  p.lean = 0.04;
  p.head[0] = -s * 0.03;
  pose(rig, p);
}

/** Standing about: weight on one leg, arms hanging, an occasional look around. */
export function standPose(rig, time) {
  const { seed } = rig;
  const breath = Math.sin(time * 1.5 + seed);
  const shift = Math.sin(time * 0.3 + seed * 2.1);
  const p = reset();
  p.thigh[0] = 0.03 + 0.03 * shift;
  p.thigh[1] = -0.02 - 0.03 * shift;
  p.knee[0] = 0.03 + Math.max(0, -shift) * 0.1;
  p.knee[1] = 0.03 + Math.max(0, shift) * 0.1;
  p.arm[0] = 0.04 + 0.01 * breath;
  p.arm[1] = 0.05 - 0.01 * breath;
  p.elbow[0] = 0.22 + 0.03 * Math.sin(time * 0.5 + seed);
  p.elbow[1] = 0.26;
  p.roll = 0.03 * shift;
  p.lean = 0.02 + 0.006 * breath;
  p.head[0] = 0.3 * Math.sin(time * 0.31 + seed) * Math.max(0, Math.sin(time * 0.13 + seed * 3));
  p.head[1] = 0.04;
  pose(rig, p);
}

/** Behind a counter: forearms resting forward, shifting weight, glancing at the street. */
export function servePose(rig, time) {
  const { seed } = rig;
  const breath = Math.sin(time * 1.5 + seed);
  const shift = Math.sin(time * 0.35 + seed * 2.1);
  const p = reset();
  p.thigh[0] = 0.02 * shift;
  p.thigh[1] = -0.02 * shift;
  p.knee[0] = p.knee[1] = 0.02;
  p.arm[0] = 0.25 + 0.05 * Math.sin(time * 0.6 + seed) + 0.012 * breath;
  p.arm[1] = 0.35 + 0.05 * Math.sin(time * 0.6 + seed + 1.7) + 0.012 * breath;
  p.elbow[0] = 0.9 + 0.14 * Math.sin(time * 0.9 + seed * 1.3) * Math.max(0, Math.sin(time * 0.23 + seed));
  p.elbow[1] = 1.0 + 0.14 * Math.sin(time * 0.9 + seed * 1.3 + 1.7) * Math.max(0, Math.sin(time * 0.23 + seed));
  p.roll = 0.015 * shift;
  p.lean = 0.07 + 0.006 * breath;
  p.head[0] = 0.35 * Math.sin(time * 0.27 + seed) * Math.max(0, Math.sin(time * 0.11 + seed * 2));
  p.head[1] = 0.05 * Math.sin(time * 0.4 + seed);
  pose(rig, p);
}

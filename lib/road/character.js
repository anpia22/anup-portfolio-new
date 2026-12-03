// The rider as a skinned 3D character (public/models/rider.glb), made to look like the site
// owner: face shape and head texture from their own photo, plus their hairstyle and glasses.
// He is posed on the scooter, blinks, and has a rim light so he reads well in shade.
//
// Model: Male_Adult_17 from the Microsoft Rocketbox avatar library, MIT License,
// Copyright (c) 2020 Microsoft. See public/models/LICENSE-Microsoft-Rocketbox.txt.
// Converted for the web: textures reduced, brand mark and cap removed, unused face shapes
// dropped, head reshaped and retextured to the site owner's likeness.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createGlasses, createHair } from './likeness';

const URL = '/models/rider.glb?v=2'; // bump the number when the file changes: models are cached for a year
const SCALE = 0.0097; // the source is in centimetres; this makes him about 1.75 m
const HEAD_SIZE = 1.09;
const GRIP = { x: 0.285, y: 1.095, z: 0.3 }; // wrist target on the handlebar, bike frame
export const STAND_TILT = 0.16; // how far the scooter tips onto the left foot when stopped
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Soft fill from the model's own colours, a warm rim on the outline, and a key light that
 * travels with the camera (above and to one side) so the face stays readable against the sun.
 */
function light(material, rimStrength, keyStrength) {
  material.envMapIntensity = 0.7;
  material.emissive.set('#ffffff');
  material.emissiveMap = material.map;
  material.emissiveIntensity = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rimStrength = rimStrength;
    shader.uniforms.keyStrength = keyStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float rimStrength;\nuniform float keyStrength;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        [
          'outgoingLight += diffuseColor.rgb * vec3(1.0, 0.9, 0.82) * keyStrength * max(dot(normal, normalize(vec3(0.4, 0.45, 0.8))), 0.0);',
          'outgoingLight += vec3(1.0, 0.72, 0.45) * rimStrength * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);',
          '#include <opaque_fragment>',
        ].join('\n'),
      );
  };
  material.customProgramCacheKey = () => 'rider';
}

// Riding posture, matched to a real seated rider: hips resting on the seat, back about 15
// degrees forward, knees about 105 degrees, soles flat on the floorboard, elbows relaxed.
const SEAT_TOP = 0.894;
const FLOOR_TOP = 0.373;
const HIP_X = -0.2;
const ANKLE = { x: 0.13, z: 0.125 }; // on the floorboard, knees a little in front of the hips
const ELBOW_BEND = 0.5; // radians away from a straight arm
const ROLL = 0.16; // when stopped he leans over toward the foot that goes down...
const SLIDE = 0.05; // ...and slides that way a little on the seat

/** Pose the character in the bike's frame (+x forward, y up, z sideways). */
function pose(stage, model, meshes) {
  const bone = (name) => model.getObjectByName(`Bip01_${name}`);
  const refresh = () => stage.updateMatrixWorld(true);
  const at = (o) => o.getWorldPosition(new THREE.Vector3()); // stage is unparented, so this is bike space
  const orient = (o, world) => {
    o.quaternion.copy(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
    refresh();
  };
  const turn = (o, q) => orient(o, q.multiply(o.getWorldQuaternion(new THREE.Quaternion())));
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
  const span = (a, b) => at(bone(a)).distanceTo(at(bone(b)));
  const lateral = V(0, 0, 1);

  // measured while he still stands: ankle height above the sole, and the flat-foot orientation
  let ground = Infinity;
  const point = new THREE.Vector3();
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      point.fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld);
      ground = Math.min(ground, point.y);
    }
  }
  const ankleHeight = at(bone('L_Foot')).y - ground;
  const flat = { L: bone('L_Foot').getWorldQuaternion(new THREE.Quaternion()), R: bone('R_Foot').getWorldQuaternion(new THREE.Quaternion()) };
  const sideOf = (S) => Math.sign(at(bone(`${S}_Thigh`)).z) || 1;

  const hips = () => at(bone('L_Thigh')).add(at(bone('R_Thigh'))).multiplyScalar(0.5);
  const spine = ['Spine', 'Spine1', 'Spine2'].map(bone);
  const upright = spine.map((b) => b.quaternion.clone());
  const wristOf = (S) => V(GRIP.x, GRIP.y, sideOf(S) * GRIP.z);
  const relaxed = (S) => {
    const a = span(`${S}_UpperArm`, `${S}_Forearm`);
    const b = span(`${S}_Forearm`, `${S}_Hand`);
    return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(ELBOW_BEND));
  };

  // The thighs are children of the spine in this skeleton, so the back is set first (leaning
  // only as far as needed to reach the grips with relaxed elbows), then the hips are put back
  // over the seat, and only then are the legs placed.
  let lean = 0;
  let hipHeight = 0.97;
  const seatBack = () => {
    const centre = () => {
      model.position.add(V(HIP_X, hipHeight, 0).sub(hips()));
      refresh();
    };
    for (lean = 0; lean < 0.9; lean += 0.01) {
      spine.forEach((b, i) => b.quaternion.copy(upright[i]));
      refresh();
      for (const b of spine) rotate(b, lateral, -lean / 3);
      centre();
      if (['L', 'R'].every((S) => at(bone(`${S}_UpperArm`)).distanceTo(wristOf(S)) <= relaxed(S))) break;
    }
  };

  const leg = (S) => {
    const side = sideOf(S);
    const ankle = V(ANKLE.x, FLOOR_TOP + ankleHeight, side * ANKLE.z);
    const hip = at(bone(`${S}_Thigh`));
    const knee = middle(hip, ankle, span(`${S}_Thigh`, `${S}_Calf`), span(`${S}_Calf`, `${S}_Foot`), V(0.6, 1, side * 0.12));
    aim(bone(`${S}_Thigh`), bone(`${S}_Calf`), knee);
    aim(bone(`${S}_Calf`), bone(`${S}_Foot`), ankle);
    orient(bone(`${S}_Foot`), flat[S].clone()); // sole flat on the floor, toes forward
  };
  const legs = () => {
    leg('L');
    leg('R');
  };

  // arms: elbows down and slightly out, hands on the grips
  const reachArm = (S) => {
    const wrist = wristOf(S);
    const elbow = middle(at(bone(`${S}_UpperArm`)), wrist, span(`${S}_UpperArm`, `${S}_Forearm`), span(`${S}_Forearm`, `${S}_Hand`), V(-0.25, -1, sideOf(S) * 0.55));
    aim(bone(`${S}_UpperArm`), bone(`${S}_Forearm`), elbow);
    aim(bone(`${S}_Forearm`), bone(`${S}_Hand`), wrist);
  };

  // settle the hips so the buttocks rest on the seat (a slight give in the cushion)
  const lowest = () => {
    const hip = hips();
    let low = Infinity;
    for (const mesh of meshes) {
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        if (point.x > hip.x - 0.14 && point.x < hip.x - 0.02 && Math.abs(point.z) < 0.14 && point.y > hip.y - 0.24 && point.y < hip.y) low = Math.min(low, point.y);
      }
    }
    return low;
  };
  for (let pass = 0; pass < 3; pass++) {
    seatBack();
    legs();
    const low = lowest();
    if (!Number.isFinite(low)) break;
    hipHeight += THREE.MathUtils.clamp(SEAT_TOP - 0.012 - low, -0.06, 0.06);
  }
  seatBack();
  legs();

  // head up, looking at the road
  rotate(bone('Neck'), lateral, lean * 0.55);
  rotate(bone('Head'), lateral, lean * 0.5 - 0.04);

  for (const S of ['L', 'R']) {
    const side = sideOf(S);
    reachArm(S);

    // palm down on the grip, little finger outward
    const hand = bone(`${S}_Hand`);
    aim(hand, bone(`${S}_Finger2`), at(hand).add(V(0.09, -0.022, side * 0.012)));
    const axis = at(bone(`${S}_Finger2`)).sub(at(hand)).normalize();
    const across = (v) => v.sub(axis.clone().multiplyScalar(v.dot(axis))).normalize();
    const knuckles = () => at(bone(`${S}_Finger4`)).sub(at(bone(`${S}_Finger1`)));
    const now = across(knuckles());
    const want = across(V(0, 0, side));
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

  // A second pose for when the scooter stands still. The seat is too tall for a flat foot to
  // reach the road, so he leans over toward the left, slides a little that way, and puts that
  // foot down; the right foot stays on the floorboard and both hands stay on the grips.
  const bones = ['L', 'R'].flatMap((S) => ['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm'].map((n) => bone(`${S}_${n}`)));
  const snapshot = () => bones.map((b) => b.quaternion.clone());
  const riding = snapshot();
  const home = { position: model.position.clone(), quaternion: model.quaternion.clone() };
  const pivot = V(HIP_X, SEAT_TOP, 0.12);
  const settle = (amount) => {
    const roll = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -ROLL * amount);
    model.quaternion.copy(roll).multiply(home.quaternion);
    model.position.copy(home.position).sub(pivot).applyQuaternion(roll).add(pivot).add(V(0, 0, -SLIDE * amount));
    refresh();
  };
  settle(1);
  reachArm('L');
  reachArm('R');
  leg('R');
  const left = ['L_Thigh', 'L_Calf', 'L_Foot'].map(bone);
  const down = V(-0.05, ankleHeight + 0.004 + 0.25 * STAND_TILT, sideOf('L') * 0.25); // the road, tipped by STAND_TILT
  const knee = middle(at(left[0]), down, span('L_Thigh', 'L_Calf'), span('L_Calf', 'L_Foot'), V(1, 0.2, sideOf('L') * 0.5));
  aim(left[0], left[1], knee);
  aim(left[1], left[2], down);
  const short = at(left[2]).y - down.y; // if the leg cannot quite reach, the heel lifts
  const toeDown = new THREE.Quaternion().setFromAxisAngle(lateral, -THREE.MathUtils.clamp(short * 7, 0, 0.5));
  orient(left[2], new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), STAND_TILT).multiply(toeDown).multiply(flat.L));
  const standing = snapshot();
  bones.forEach((b, i) => b.quaternion.copy(riding[i]));
  settle(0);

  // the head stays level while the scooter leans: remember its axis for that
  const headBone = bone('Head');
  const forward = V(1, 0, 0).applyQuaternion(headBone.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  return { bones, riding, standing, settle, head: headBone, headBase: headBone.quaternion.clone(), forward };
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

  const rim = { value: 0 };
  const faceKey = { value: 0 };
  const clothesKey = { value: 0 };
  const meshes = [];
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    meshes.push(o);
    o.frustumCulled = false; // the posed body leaves its bind-pose bounds
    o.castShadow = o.receiveShadow = true;
    if (/head/i.test(o.material.name)) light(o.material, { value: 0 }, faceKey);
    else light(o.material, rim, clothesKey);
  });

  // hair and glasses, fitted while he still stands in the rest pose, then carried by the head
  const head = model.getObjectByName('Bip01_Head');
  const eyeAt = model.getObjectByName('Bip01_LEye').getWorldPosition(new THREE.Vector3());
  // the eye surface sits a little in front of the eye bone
  const extras = [createHair(), createGlasses({ x: eyeAt.x + 0.011, y: eyeAt.y, z: Math.abs(eyeAt.z) })];
  for (const piece of extras) stage.add(piece);
  stage.updateMatrixWorld(true);
  for (const piece of extras) head.attach(piece);
  head.scale.multiplyScalar(HEAD_SIZE); // face, hair and glasses together
  stage.updateMatrixWorld(true);
  const rig = pose(stage, model, meshes);
  const tilt = new THREE.Quaternion();

  // expression: an easy open smile, with blinking
  const set = (name, value) => {
    for (const mesh of meshes) {
      const i = mesh.morphTargetDictionary?.[name];
      if (i !== undefined) mesh.morphTargetInfluences[i] = value;
    }
  };
  for (const side of ['Left', 'Right']) {
    set(`MouthSmile${side}`, 0.55);
    set(`MouthDimple${side}`, 0.2);
    set(`MouthUpperUp${side}`, 0.24);
    set(`MouthLowerDown${side}`, 0.17);
    set(`CheekSquint${side}`, 0.4);
    set(`EyeSquint${side}`, 0.3);
    set(`EyeBlink${side}`, 0.12);
  }
  set('JawOpen', 0.035);
  let nextBlink = 1.5;

  return {
    root: stage,
    /** stand: 0 riding, 1 stopped with a foot down. lean: scooter roll in radians, positive left. */
    update(time, daylight = 1, { stand = 0, lean = 0 } = {}) {
      rig.settle(stand);
      rig.bones.forEach((bone, i) => bone.quaternion.copy(rig.riding[i]).slerp(rig.standing[i], stand));
      rig.head.quaternion.copy(tilt.setFromAxisAngle(rig.forward, lean * 0.7 + stand * ROLL * 0.8)).multiply(rig.headBase);
      if (time > nextBlink + 0.18) nextBlink = time + 2 + Math.random() * 3.5;
      const phase = (time - nextBlink) / 0.18;
      const closed = phase > 0 && phase < 1 ? Math.sin(phase * Math.PI) : 0;
      set('EyeBlinkLeft', 0.12 + 0.88 * closed);
      set('EyeBlinkRight', 0.12 + 0.88 * closed);
      // the face gets a little more fill than the clothes, so it stays readable in shade
      for (const mesh of meshes) mesh.material.emissiveIntensity = /head/i.test(mesh.material.name) ? 0.07 + 0.13 * daylight : 0.01 + 0.055 * daylight;
      rim.value = 0.03 + 0.13 * daylight;
      faceKey.value = 0.2 + 0.7 * daylight;
      clothesKey.value = 0.14 * daylight;
    },
  };
}

// Pedestrians and shopkeepers with real human proportions (about 7.5 heads tall), sculpted
// faces, hands with fingers, and knees and elbows that bend when they walk.
// Each person has two levels of detail: the full figure up close, a light one far away.
// Clones share geometry and materials.
import * as THREE from 'three';
import { builder } from './vehicles';
import { cloth } from './fabric';
import { servePose, standPose, walkPose } from './crowd';
import { addFaceParts, addHand, faceMaterial, faceX, hairMaterial, headGeometry, loft, scalp, shell } from './anatomy';

const HIP = 0.93;
const KNEE = 0.5;
const SHOULDER = 1.415;
const ELBOW = -0.29; // below the shoulder
const HEAD = [0.008, 1.628, 0];

const SKIN = ['#A9714F', '#8F5C40', '#B98460', '#7E5038', '#9C6647'];
const LIPS = ['#8E4A42', '#74382F', '#9C5650', '#683226', '#844038'];

// colours are [base, line/motif, accent/border]
const OUTFITS = [
  { kind: 'shirt', top: ['checks', ['#E9E4D8', '#3A5F8F', '#B3362D']], legs: ['plain', ['#2E3440']], hair: 'short', extras: ['moustache', 'stubble'] },
  { kind: 'saree', top: ['saree', ['#B8235A', '#F2C14E', '#D4A017']], blouse: '#2D5F8B', hair: 'braid', extras: ['bindi', 'bag'] },
  { kind: 'tee', top: ['plain', ['#2F6F73']], legs: ['denim', ['#33507A']], hair: 'short', extras: ['backpack', 'phone', 'stubble'] },
  { kind: 'kurta', top: ['kurta', ['#F1EEE7', '#C9A227']], legs: ['plain', ['#F4F1EA']], hair: 'cap', extras: ['glasses', 'moustache'] },
  { kind: 'salwar', top: ['kurta', ['#E07A2E', '#7A1F4B']], legs: ['plain', ['#F1E6C8']], dupatta: '#7A1F4B', hair: 'braid', extras: ['bindi'] },
  { kind: 'shirt', top: ['stripes', ['#D8E3EE', '#4D6E9A']], legs: ['plain', ['#4A5568']], hair: 'short', extras: ['glasses'] },
  { kind: 'saree', top: ['saree', ['#0E7C7B', '#F6E7B0', '#B8860B']], blouse: '#8E1B3A', hair: 'bun', extras: ['bindi'] },
  { kind: 'tee', top: ['plain', ['#B33D36']], legs: ['plain', ['#6B5B45']], hair: 'short', extras: ['beard'] },
  { kind: 'kurti', top: ['kurta', ['#5B3A8E', '#F2C14E']], legs: ['denim', ['#3B5683']], hair: 'long', extras: ['bag', 'phone'] },
  { kind: 'shirt', top: ['checks', ['#D69A2D', '#7A4A12', '#2E3A4A']], legs: ['denim', ['#2B3E5C']], hair: 'short', extras: ['moustache', 'stubble'] },
  { kind: 'saree', top: ['saree', ['#C2531C', '#FBE3B0', '#7A1F1F']], blouse: '#14532D', hair: 'braid', extras: ['bindi'] },
  { kind: 'kurta', top: ['kurta', ['#C8D8E4', '#25476A']], legs: ['plain', ['#EDE8DD']], hair: 'short', extras: ['beard'] },
  { kind: 'shirt', top: ['plain', ['#F4F2EC']], legs: ['plain', ['#1F2D4A']], hair: 'short', extras: ['phone', 'glasses'] },
  { kind: 'salwar', top: ['kurta', ['#2E9E5B', '#F7E7A6']], legs: ['plain', ['#F7E7A6']], dupatta: '#F2C14E', hair: 'long', extras: ['bag'] },
  { kind: 'tee', top: ['stripes', ['#1F2937', '#E5E7EB']], legs: ['denim', ['#33507A']], hair: 'short', extras: ['backpack', 'stubble'] },
  { kind: 'saree', top: ['saree', ['#5B3A8E', '#F2C14E', '#C9A227']], blouse: '#C2531C', hair: 'bun', extras: ['bindi', 'glasses'] },
];

const WOMEN = ['saree', 'salwar', 'kurti'];

/** torso rings [x, y, z, depth radius, width radius] */
function torsoRings(woman, from = 0.93) {
  const rings = woman
    ? [[0, 0.9, 0, 0.1, 0.158], [0, 0.97, 0, 0.098, 0.152], [0.004, 1.07, 0, 0.076, 0.112], [0.008, 1.18, 0, 0.088, 0.128], [0.022, 1.28, 0, 0.116, 0.142], [0.006, 1.37, 0, 0.09, 0.158]]
    : [[0, 0.9, 0, 0.098, 0.145], [0, 0.97, 0, 0.096, 0.14], [0.004, 1.07, 0, 0.092, 0.132], [0.006, 1.2, 0, 0.108, 0.152], [0.01, 1.31, 0, 0.118, 0.17], [0.004, 1.38, 0, 0.102, 0.184]];
  // shoulders slope into the neck
  rings.push([-0.004, 1.43, 0, 0.082, woman ? 0.158 : 0.188], [-0.006, 1.465, 0, 0.064, woman ? 0.106 : 0.124], [-0.004, 1.495, 0, 0.05, 0.064], [0, 1.515, 0, 0.044, 0.048]);
  return rings.filter((r) => r[1] >= from - 0.001);
}

const creases = (angle, v) => 1 + Math.sin(angle * 7 + v * 9) * 0.016 + Math.sin(angle * 13 - v * 17) * 0.009;
const pleats = (angle, v) => 1 + (Math.cos(angle) > 0.25 ? Math.sin(angle * 26) * 0.07 : Math.sin(angle * 9) * 0.03) * (1 - v * 0.7);

export function createPeople({ detailDistance = 24 } = {}) {
  const cache = new Map();
  const mat = (color, roughness = 0.8, o = {}) => {
    const key = color + roughness + JSON.stringify(o);
    if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.45, ...o }));
    return cache.get(key);
  };
  const hair = hairMaterial('#17110E');
  const greyHair = hairMaterial('#6A6360');
  const shoe = mat('#2A1D17', 0.35);
  const sandal = mat('#5E3F28', 0.55);
  const sole = mat('#191716', 0.85);
  const white = mat('#EFEDE8', 0.55);
  const eyeWhite = mat('#D9D3CC', 0.25);
  const iris = mat('#2E1B10', 0.12);
  const pupil = mat('#050303', 0.08);
  const metal = mat('#C9A227', 0.3, { metalness: 0.85 });
  const heads = new Map();
  const headFor = (jaw) => {
    if (!heads.has(jaw)) heads.set(jaw, headGeometry(jaw));
    return heads.get(jaw);
  };

  function addHead(b, look) {
    const { outfit, woman, skinTone, lipTone } = look;
    const jaw = woman ? 0.42 : 0.3;
    const skin = mat(skinTone, 0.52, { emissive: new THREE.Color(skinTone).multiplyScalar(0.09).getHex() });
    const face = faceMaterial({
      skin: skinTone,
      lips: woman ? '#97383A' : lipTone,
      woman,
      jaw,
      stubble: outfit.extras.includes('stubble') || outfit.extras.includes('beard'),
      bindi: outfit.extras.includes('bindi'),
    });
    const source = headFor(jaw);
    b.add(face, source.clone(), HEAD);
    addFaceParts(b, { skin, white: eyeWhite, iris, dark: pupil }, HEAD, jaw);
    b.add(skin, loft([[-0.006, 1.485, 0, 0.05, woman ? 0.042 : 0.052], [-0.002, 1.54, 0, 0.044, woman ? 0.037 : 0.047], [0.004, 1.6, 0, 0.046, woman ? 0.04 : 0.049]], 14));

    const style = outfit.hair;
    const hairTone = style === 'cap' ? greyHair : hair;
    b.add(hairTone, shell(source, scalp, style === 'short' || style === 'cap' ? 0.006 : 0.009, 0.0005), HEAD);
    if (style === 'short') b.add(hair, shell(source, (x, y) => y > 0.078 && x > -0.04, 0.01, 0.0008), HEAD);
    if (style === 'cap') {
      b.add(white, loft([[-0.002, 1.708, 0, 0.083, 0.075], [-0.004, 1.738, 0, 0.073, 0.062], [-0.006, 1.762, 0, 0.056, 0.022], [-0.008, 1.768, 0, 0.04, 0.006]], 20)); // Gandhi topi, snug on the head
    }
    if (style === 'braid' || style === 'bun' || style === 'long') b.add(hair, new THREE.SphereGeometry(0.068, 20, 14).scale(0.85, 1.05, 1.1), [HEAD[0] - 0.046, HEAD[1] + 0.012, 0]);
    if (style === 'braid') {
      for (let i = 0; i < 12; i++) {
        const r = 0.027 - i * 0.0012;
        b.add(hair, new THREE.SphereGeometry(r, 10, 8).scale(0.8, 1.25, 1), [-0.095 - Math.min(i, 3) * 0.012, 1.575 - i * 0.036, (i % 2 ? 1 : -1) * 0.006]);
      }
      for (let i = 0; i < 9; i++) b.ball(white, 0.009, -0.094 - Math.sin((i / 8) * Math.PI) * 0.012, 1.645 + Math.sin((i / 8) * Math.PI) * 0.012, -0.05 + i * 0.0125); // gajra
    }
    if (style === 'bun') b.add(hair, new THREE.TorusKnotGeometry(0.028, 0.017, 40, 8, 2, 3), [-0.105, 1.59, 0], [0, Math.PI / 2, 0]);
    if (style === 'long') {
      b.add(hair, loft([[-0.04, 1.66, 0, 0.07, 0.084], [-0.074, 1.56, 0, 0.042, 0.092], [-0.1, 1.45, 0, 0.026, 0.09], [-0.106, 1.31, 0, 0.012, 0.062]], 18, (a, v) => 1 + Math.sin(a * 20 + v * 3) * 0.05));
    }
    if (outfit.extras.includes('beard')) b.add(hairMaterial('#15100D'), shell(source, (x, y, z) => x > 0 && y < -0.062 + Math.max(0, Math.abs(z) - 0.034) * 1.1 && !(y > -0.073 && Math.abs(z) < 0.025), 0.0045, 0.0012), HEAD);
    if (outfit.extras.includes('moustache') || outfit.extras.includes('beard')) {
      const mx = HEAD[0] + faceX(-0.045, 0, jaw);
      for (const side of [-1, 1]) {
        b.add(hair, loft([[mx - 0.0012, HEAD[1] - 0.0435, side * 0.0025, 0.002, 0.0026], [mx - 0.0048, HEAD[1] - 0.046, side * 0.014, 0.002, 0.0025], [mx - 0.0115, HEAD[1] - 0.053, side * 0.025, 0.0008, 0.0008]], 8));
      }
    }
    if (outfit.extras.includes('glasses')) {
      const frame = mat('#1C1C1E', 0.25, { metalness: 0.6 });
      const gx = HEAD[0] + faceX(0.005, 0.031, jaw) + 0.012;
      for (const side of [-1, 1]) {
        b.add(frame, new THREE.TorusGeometry(0.019, 0.0016, 6, 24).scale(1.1, 0.85, 1), [gx, HEAD[1] + 0.004, side * 0.031], [0, Math.PI / 2, 0]);
        b.rod(frame, [gx, HEAD[1] + 0.009, side * 0.052], [HEAD[0] - 0.006, HEAD[1] + 0.002, side * 0.078], 0.0016);
      }
      b.rod(frame, [gx + 0.003, HEAD[1] + 0.012, -0.012], [gx + 0.003, HEAD[1] + 0.012, 0.012], 0.0016);
    }
    if (woman) {
      for (const side of [-1, 1]) b.ball(metal, 0.0065, HEAD[0] - 0.004, HEAD[1] - 0.045, side * 0.075); // earrings
    }
    return skin;
  }

  /** the detailed figure: body group plus limbs that pivot at hip, knee, shoulder and elbow */
  function detailed(look) {
    const { outfit, woman, top, legsCloth } = look;
    const person = new THREE.Group();
    const body = builder();
    const skin = addHead(body, look);

    switch (outfit.kind) {
      case 'shirt': {
        body.add(top, loft(torsoRings(false, 0.97), 24, creases));
        body.add(legsCloth, loft([[0, 0.86, 0, 0.07, 0.1], [0, 0.9, 0, 0.1, 0.148], [0, 0.975, 0, 0.099, 0.143]], 24));
        body.add(mat('#17120F', 0.4), loft([[0, 0.955, 0, 0.101, 0.145], [0, 0.995, 0, 0.1, 0.143]], 24)); // belt
        body.round(metal, 0.01, 0.028, 0.042, 0.102, 0.975, 0, 0.004);
        body.add(top, loft([[0.1, 1.0, 0, 0.004, 0.012], [0.113, 1.2, 0, 0.004, 0.012], [0.128, 1.31, 0, 0.004, 0.012], [0.082, 1.44, 0, 0.004, 0.012]], 6)); // placket
        for (const y of [1.08, 1.17, 1.26]) body.ball(white, 0.005, y > 1.2 ? 0.124 : y > 1.1 ? 0.113 : 0.103, y, 0);
        for (const side of [-1, 1]) body.add(top, loft([[0.052, 1.495, side * 0.008, 0.005, 0.018], [0.064, 1.47, side * 0.04, 0.004, 0.022], [0.07, 1.45, side * 0.062, 0.002, 0.004]], 8)); // collar points
        break;
      }
      case 'tee':
        body.add(top, loft(torsoRings(false, 0.9), 24, creases));
        body.add(legsCloth, loft([[0, 0.86, 0, 0.07, 0.1], [0, 0.92, 0, 0.096, 0.142]], 24));
        body.add(top, new THREE.TorusGeometry(0.05, 0.007, 6, 24).scale(1, 1.05, 1), [-0.002, 1.503, 0], [Math.PI / 2, -0.12, 0]); // neck rib
        break;
      case 'kurta':
      case 'salwar':
      case 'kurti': {
        const hem = outfit.kind === 'kurti' ? 0.74 : 0.52;
        const rings = torsoRings(woman, 1.06);
        body.add(top, loft([[0, hem, 0, 0.145, 0.19], [0, (hem + 0.92) / 2, 0, 0.122, 0.17], [0, 0.93, 0, 0.104, 0.158], ...rings], 28, creases));
        body.add(mat('#C9A227', 0.5), new THREE.TorusGeometry(0.05, 0.0045, 6, 24), [-0.002, 1.5, 0], [Math.PI / 2, -0.2, 0]);
        if (outfit.dupatta) {
          const scarf = mat(outfit.dupatta, 0.85, { side: THREE.DoubleSide });
          for (const side of [-1, 1]) {
            body.add(scarf, loft([[-0.105, 0.86, side * 0.1, 0.005, 0.05], [-0.115, 1.22, side * 0.11, 0.006, 0.055], [-0.078, 1.43, side * 0.115, 0.012, 0.042], [0.0, 1.488, side * 0.112, 0.008, 0.032], [0.095, 1.42, side * 0.075, 0.007, 0.03], [0.128, 1.29, side * 0.014, 0.006, 0.024]], 10, creases));
          }
        }
        break;
      }
      case 'saree': {
        const blouse = mat(outfit.blouse, 0.7);
        body.add(blouse, loft(torsoRings(true, 1.17), 24));
        body.add(skin, loft([[0.002, 1.02, 0, 0.082, 0.122], [0.006, 1.1, 0, 0.074, 0.11], [0.008, 1.19, 0, 0.087, 0.127]], 24)); // midriff
        body.add(top, loft([[0, 0.07, 0, 0.14, 0.17], [0, 0.35, 0, 0.12, 0.152], [0, 0.65, 0, 0.11, 0.16], [0, 0.92, 0, 0.106, 0.166], [0.002, 1.035, 0, 0.084, 0.126]], 64, pleats));
        // pallu: from the right hip, across the chest, over the left shoulder and down the back
        body.add(top, loft([[0.1, 1.02, 0.09, 0.008, 0.07], [0.125, 1.16, 0.02, 0.008, 0.075], [0.13, 1.3, -0.05, 0.008, 0.07], [0.07, 1.44, -0.11, 0.01, 0.055], [-0.02, 1.485, -0.12, 0.01, 0.05], [-0.1, 1.4, -0.115, 0.008, 0.065], [-0.125, 1.12, -0.11, 0.006, 0.08], [-0.13, 0.82, -0.105, 0.004, 0.085]], 14, creases));
        break;
      }
    }
    if (woman) body.add(metal, new THREE.TorusGeometry(0.058, 0.0035, 6, 32), [0.022, 1.47, 0], [Math.PI / 2, 0.55, 0]); // necklace
    if (outfit.extras.includes('backpack')) {
      const pack = cloth('plain', ['#34383E'], { repeat: [2, 2] });
      body.add(pack, loft([[-0.15, 1.04, 0, 0.045, 0.11], [-0.175, 1.18, 0, 0.082, 0.138], [-0.172, 1.34, 0, 0.074, 0.132], [-0.13, 1.45, 0, 0.034, 0.1]], 18, creases));
      for (const side of [-1, 1]) body.add(pack, loft([[-0.1, 1.45, side * 0.1, 0.006, 0.024], [0.0, 1.488, side * 0.1, 0.006, 0.024], [0.092, 1.42, side * 0.108, 0.006, 0.022], [0.122, 1.28, side * 0.118, 0.006, 0.02], [0.02, 1.14, side * 0.152, 0.005, 0.016]], 8));
    }
    if (outfit.extras.includes('bag')) {
      const bag = mat('#5A3020', 0.4);
      body.add(bag, loft([[0.03, 0.9, 0.2, 0.082, 0.04], [0.03, 0.99, 0.2, 0.09, 0.047], [0.028, 1.06, 0.195, 0.066, 0.026]], 18));
      body.rod(bag, [-0.02, 1.47, 0.12], [0.02, 1.05, 0.192], 0.006);
      body.rod(bag, [-0.02, 1.47, 0.12], [-0.09, 1.2, 0.16], 0.006);
    }
    const bodyGroup = body.build();
    person.add(bodyGroup);

    const bare = outfit.kind === 'saree';
    const salwar = outfit.kind === 'salwar';
    const open = woman || outfit.kind === 'kurta'; // sandals rather than shoes
    for (const side of [-1, 1]) {
      const thigh = builder();
      const shin = builder();
      if (!bare) {
        thigh.add(legsCloth, loft([[0, 0.02, 0, 0.074, 0.074], [0.004, -0.12, 0, 0.075, 0.07], [0.006, -0.28, 0, 0.056, 0.054], [0.004, -(HIP - KNEE) - 0.02, 0, 0.049, 0.048]], 16, creases));
        const loose = salwar ? 1.18 : 1;
        shin.add(legsCloth, loft([[0.004, 0.025, 0, 0.049, 0.048], [-0.006, -0.1, 0, 0.056 * loose, 0.051 * loose], [-0.004, -0.24, 0, 0.044 * loose, 0.043 * loose], [0, -0.35, 0, 0.041, 0.04], [0, -0.385, 0, 0.044, 0.043]], 16, creases));
      }
      const ankle = -KNEE + 0.085;
      if (bare) shin.add(skin, loft([[0.004, 0.03, 0, 0.046, 0.045], [0, ankle + 0.3, 0, 0.04, 0.038], [-0.004, ankle + 0.18, 0, 0.034, 0.032]], 12));
      shin.add(skin, loft([[-0.004, ankle + 0.18, 0, 0.034, 0.032], [0, ankle + 0.03, 0, 0.026, 0.025], [0.004, ankle - 0.02, 0, 0.03, 0.028]], 12));
      const ground = -KNEE;
      if (open) {
        // bare foot on a sandal: heel, arch, ball and toes
        shin.add(skin, loft([[-0.045, ground + 0.045, 0, 0.026, 0.028], [0.0, ground + 0.05, 0, 0.036, 0.033], [0.07, ground + 0.035, 0, 0.022, 0.038], [0.125, ground + 0.027, 0, 0.012, 0.036]], 12));
        for (let t = 0; t < 4; t++) shin.add(skin, new THREE.CapsuleGeometry(0.0085, 0.018, 4, 8), [0.136 - t * 0.004, ground + 0.025, side * (-0.022 + t * 0.016)], [0, 0, Math.PI / 2]);
        shin.add(sandal, loft([[-0.075, ground + 0.012, 0, 0.012, 0.022], [-0.03, ground + 0.012, 0, 0.012, 0.042], [0.07, ground + 0.012, 0, 0.011, 0.047], [0.15, ground + 0.012, 0, 0.01, 0.026]], 12));
        shin.add(sandal, new THREE.TorusGeometry(0.033, 0.006, 6, 18, Math.PI).scale(1, 0.8, 1), [0.07, ground + 0.026, 0], [0, Math.PI / 2, 0]);
        if (woman) shin.add(metal, new THREE.TorusGeometry(0.029, 0.0035, 6, 20), [0, ankle + 0.015, 0], [Math.PI / 2, 0, 0]);
      } else {
        shin.add(shoe, loft([[-0.074, ground + 0.055, 0, 0.034, 0.03], [-0.04, ground + 0.068, 0, 0.046, 0.044], [0.02, ground + 0.06, 0, 0.042, 0.048], [0.1, ground + 0.04, 0, 0.023, 0.048], [0.155, ground + 0.033, 0, 0.012, 0.028]], 14));
        shin.add(sole, loft([[-0.082, ground + 0.01, 0, 0.011, 0.032], [-0.03, ground + 0.01, 0, 0.011, 0.048], [0.1, ground + 0.011, 0, 0.012, 0.051], [0.164, ground + 0.014, 0, 0.007, 0.028]], 14));
      }
      const legGroup = thigh.build();
      legGroup.name = side < 0 ? 'legL' : 'legR';
      legGroup.position.set(side * (woman ? 0.078 : 0.082), HIP, 0);
      const shinGroup = shin.build();
      shinGroup.name = 'shin';
      shinGroup.position.set(0, -(HIP - KNEE), 0);
      legGroup.add(shinGroup);
      person.add(legGroup);

      const upper = builder();
      const fore = builder();
      const sleeve = bare ? mat(outfit.blouse, 0.7) : top;
      const half = outfit.kind === 'tee' || bare;
      const zo = side * 0.022;
      const slim = woman ? 0.86 : 1;
      if (half) {
        upper.add(sleeve, loft([[0, 0.03, -side * 0.025, 0.022, 0.022], [0, 0.005, -side * 0.004, 0.05 * slim, 0.047 * slim], [0, -0.07, zo * 0.5, 0.05 * slim, 0.046 * slim], [0, -0.15, zo, 0.045 * slim, 0.042 * slim]], 16, creases));
        upper.add(skin, loft([[0, -0.13, zo, 0.038 * slim, 0.036 * slim], [-0.004, -0.2, zo * 1.2, 0.036 * slim, 0.033 * slim], [-0.006, ELBOW, zo * 1.5, 0.029 * slim, 0.028 * slim]], 14));
      } else {
        upper.add(sleeve, loft([[0, 0.03, -side * 0.025, 0.022, 0.022], [0, 0.005, -side * 0.004, 0.05 * slim, 0.047 * slim], [0, -0.1, zo * 0.7, 0.046 * slim, 0.043 * slim], [-0.006, ELBOW - 0.015, zo * 1.5, 0.036 * slim, 0.035 * slim]], 16, creases));
      }
      const cuff = !half && outfit.kind === 'shirt';
      if (half || cuff) {
        if (cuff) fore.add(sleeve, loft([[0, 0.015, 0, 0.036, 0.035], [0.004, -0.06, side * 0.002, 0.038, 0.036], [0.006, -0.085, side * 0.003, 0.036, 0.034]], 14, creases));
        fore.add(skin, loft([[0, 0.012, 0, 0.029 * slim, 0.028 * slim], [0.006, -0.06, side * 0.003, 0.033 * slim, 0.029 * slim], [0.014, -0.17, side * 0.008, 0.025 * slim, 0.021 * slim], [0.02, -0.255, side * 0.012, 0.022 * slim, 0.016 * slim]], 14));
      } else {
        fore.add(sleeve, loft([[0, 0.015, 0, 0.036 * slim, 0.035 * slim], [0.012, -0.12, side * 0.006, 0.032 * slim, 0.03 * slim], [0.018, -0.23, side * 0.01, 0.027 * slim, 0.024 * slim]], 14, creases));
        fore.add(skin, loft([[0.017, -0.21, side * 0.009, 0.022 * slim, 0.017 * slim], [0.02, -0.255, side * 0.012, 0.022 * slim, 0.016 * slim]], 12));
      }
      addHand(fore, skin, [0.02, -0.252, side * 0.012], { side, curl: 0.3 });
      if (woman) {
        for (let i = 0; i < 3; i++) fore.add(i % 2 ? metal : mat('#A30F1B', 0.25), new THREE.TorusGeometry(0.0225 * slim + 0.001, 0.003, 6, 20), [0.019, -0.235 + i * 0.008, side * 0.011], [Math.PI / 2, 0, 0]);
      } else if (side > 0) fore.add(mat('#161616', 0.25, { metalness: 0.7 }), new THREE.TorusGeometry(0.022, 0.006, 6, 20), [0.019, -0.235, side * 0.011], [Math.PI / 2, 0, 0]); // watch
      if (side > 0 && outfit.extras.includes('phone')) fore.round(mat('#101012', 0.12, { metalness: 0.6 }), 0.072, 0.15, 0.009, 0.026, -0.34, side * 0.03, 0.004);
      const armGroup = upper.build();
      armGroup.name = side < 0 ? 'armL' : 'armR';
      // after the turn, the sideways draw axis (z) becomes x
      armGroup.position.set(side * (woman ? 0.168 : 0.19), SHOULDER, 0);
      const foreGroup = fore.build();
      foreGroup.name = 'forearm';
      foreGroup.position.set(side * 0.033, ELBOW, 0.006);
      foreGroup.rotation.x = 0.1;
      armGroup.add(foreGroup);
      person.add(armGroup);
    }
    return person;
  }

  /** the far figure: same colours and silhouette, a few hundred triangles, no joints */
  function distant(look) {
    const { outfit, woman, top, legsCloth, skinTone } = look;
    const skin = mat(skinTone, 0.6);
    const b = builder();
    b.add(skin, new THREE.SphereGeometry(1, 10, 8).scale(0.09, 0.115, 0.075), HEAD);
    b.add(hair, new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.1, 0.122, 0.084), HEAD, [0, 0, 0.45]);
    const long = outfit.kind === 'saree' ? 0.08 : outfit.kind === 'kurti' ? 0.74 : outfit.kind === 'salwar' || outfit.kind === 'kurta' ? 0.52 : 0.9;
    const rings = torsoRings(woman, 1.06);
    b.add(top, loft([[0, long, 0, 0.13, 0.17], [0, 0.95, 0, 0.1, 0.15], rings[0], rings[2], rings[4], rings[rings.length - 1]], 8));
    for (const side of [-1, 1]) {
      if (long > 0.2) b.add(legsCloth, loft([[0, 0.93, side * 0.082, 0.07, 0.07], [0, 0.5, side * 0.082, 0.05, 0.05], [0, 0.08, side * 0.082, 0.04, 0.04]], 6));
      b.add(shoe, new THREE.BoxGeometry(0.22, 0.07, 0.095), [0.03, 0.035, side * 0.082]);
      b.add(outfit.kind === 'saree' ? skin : top, loft([[0, 1.41, side * 0.19, 0.045, 0.045], [0, 1.12, side * 0.215, 0.033, 0.033]], 6));
      b.add(skin, loft([[0, 1.12, side * 0.215, 0.028, 0.028], [0.02, 0.84, side * 0.23, 0.022, 0.018]], 6));
    }
    return b.build();
  }

  function create(index) {
    const outfit = OUTFITS[index % OUTFITS.length];
    const woman = WOMEN.includes(outfit.kind);
    const [topKind, topColours] = outfit.top;
    const top = cloth(topKind, topColours, { repeat: topKind === 'saree' ? [4, 1] : [3, 1] });
    const look = {
      outfit,
      woman,
      top,
      legsCloth: outfit.legs ? cloth(outfit.legs[0], outfit.legs[1], { repeat: [1, 1] }) : top,
      skinTone: SKIN[index % SKIN.length],
      lipTone: LIPS[index % LIPS.length],
    };
    const lod = new THREE.LOD();
    lod.addLevel(detailed(look), 0);
    lod.addLevel(distant(look), detailDistance);
    const person = new THREE.Group();
    person.add(lod);
    // small natural differences in height
    person.userData.stride = outfit.kind === 'saree' ? 0.1 : outfit.kind === 'kurti' ? 0.8 : 1;
    person.userData.woman = woman;
    person.scale.setScalar((woman ? 0.945 : 1) * (0.97 + ((index * 7) % 6) * 0.012));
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

/** Swing legs and arms, bending knees and elbows; phase advances with distance walked. */
export function walk(person, phase) {
  if (person.userData.rig) return walkPose(person.userData.rig, phase);
  const [legL, legR, armL, armR] = person.userData.limbs;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const stride = person.userData.stride ?? 1;
  legL.rotation.x = s * 0.4 * stride;
  legR.rotation.x = -s * 0.4 * stride;
  // a knee bends most while its leg swings forward (negative x folds the shin back)
  legL.children.find((o) => o.name === 'shin').rotation.x = -0.06 - Math.max(0, c) * 0.85 * stride;
  legR.children.find((o) => o.name === 'shin').rotation.x = -0.06 - Math.max(0, -c) * 0.85 * stride;
  armL.rotation.x = -s * 0.3;
  armR.rotation.x = s * 0.3;
  armL.children.find((o) => o.name === 'forearm').rotation.x = 0.2 + Math.max(0, -s) * 0.3;
  armR.children.find((o) => o.name === 'forearm').rotation.x = 0.2 + Math.max(0, s) * 0.3;
  person.position.y = Math.abs(c) * 0.022;
}

/** Standing about with weight on one leg (skinned figures only; the code-built ones keep their pose). */
export function loiter(person, time) {
  if (person.userData.rig) standPose(person.userData.rig, time);
}

/** A shopkeeper standing behind the counter, forearms resting forward on it. */
export function serve(person) {
  person.userData.serving = { seed: person.position.x * 1.7 + person.position.z * 2.3 };
  idle(person, 0);
}

/** Breathing, a shifting of weight and small movements of the hands: shopkeepers are never quite still. */
export function idle(person, time) {
  if (person.userData.rig) return servePose(person.userData.rig, time);
  const { seed } = person.userData.serving;
  const [legL, legR, armL, armR] = person.userData.limbs;
  const breath = Math.sin(time * 1.5 + seed);
  for (const [arm, reach, bend, k] of [[armL, 0.25, 0.9, 0], [armR, 0.35, 1.0, 1.7]]) {
    arm.rotation.x = reach + 0.05 * Math.sin(time * 0.6 + seed + k) + 0.012 * breath;
    arm.children.find((o) => o.name === 'forearm').rotation.x = bend + 0.14 * Math.sin(time * 0.9 + seed * 1.3 + k) * Math.max(0, Math.sin(time * 0.23 + seed));
  }
  const shift = Math.sin(time * 0.35 + seed * 2.1);
  legL.rotation.z = 0.02 * shift;
  legR.rotation.z = -0.02 * shift;
  person.scale.y = (person.userData.baseY ??= person.scale.y) * (1 + 0.0035 * breath);
}

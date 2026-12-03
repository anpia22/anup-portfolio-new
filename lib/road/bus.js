// A PMPML city bus: red lower body, cream roof, a continuous band of tinted windows with
// seats and passengers inside, folding doors on the kerb side, dual rear tyres.
// Frame: +x forward, y up, z sideways (-z is the kerb side, where the doors are), metres;
// the finished vehicle faces -z.
import * as THREE from 'three';
import { builder } from './vehicles';
import { addTyre, canvasTexture, contactShadows, cylinder, getMaterials, hull, sphere, torus, tube, withDetail } from './scooter';
import { flatten } from './bikes';
import { windscreen, windscreenFrame } from './auto';

const HALF = 1.25;
const FRONT = 3.7; // axle positions
const REAR = -3.3;
const R = 0.52;
const WHEEL_Y = R;
const BUS_DUST = { arches: [[FRONT, R], [REAR, R]], size: 2.1, height: 1.15 };

let kit = null;
function busKit(base) {
  kit ??= {
    lettering: new THREE.MeshStandardMaterial({
      map: canvasTexture(2048, 128, (g, W, H) => {
        g.fillStyle = '#8d8d8d';
        g.font = 'bold 62px sans-serif';
        g.textBaseline = 'middle';
        for (const [text, x] of [['10.00 R20  16PR', 40], ['TUBELESS', 560], ['HIGHWAY RIB', 900], ['10.00 R20  16PR', 1260], ['RADIAL', 1790]]) g.fillText(text, x, H / 2, 440);
      }),
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
    }),
    glass: base.physical({ color: '#3A4955', metalness: 0, roughness: 0.04, clearcoat: 0, transparent: true, opacity: 0.5, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    windscreen: base.physical({ color: '#6F8797', metalness: 0, roughness: 0.03, clearcoat: 0, transparent: true, opacity: 0.32, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }),
    wheel: base.std('#C8CCD1', { metalness: 0.7, roughness: 0.45 }),
    wall: base.std('#C9C2B2', { roughness: 0.9, envMapIntensity: 0.2, side: THREE.DoubleSide }),
    ceiling: base.std('#E9E5D8', { roughness: 0.9, emissive: '#FFF6DA', emissiveIntensity: 0.25, side: THREE.DoubleSide }),
    seat: base.std('#244E78', { roughness: 0.8, envMapIntensity: 0.3 }),
    seatBack: base.std('#1B2F44', { roughness: 0.85, envMapIntensity: 0.3 }),
    floor: base.std('#2D2B29', { roughness: 0.95, envMapIntensity: 0.1, side: THREE.DoubleSide }),
    uniform: base.std('#8C8A7E', { roughness: 0.92, envMapIntensity: 0.2 }),
    skin: base.std('#8F5C41', { roughness: 0.62, envMapIntensity: 0.4 }),
    hair: base.std('#18120F', { roughness: 0.8 }),
    shirts: ['#C85C3E', '#E9E4D6', '#3A6FA0', '#5F8F5A', '#C9A33C', '#7B3F6B', '#2E3A4A', '#B33A4A'].map((c) => base.std(c, { roughness: 0.9, envMapIntensity: 0.2 })),
    rail: base.std('#D4D8DC', { metalness: 1, roughness: 0.25, envMapIntensity: 0.9 }),
    stripe: base.std('#E9A21F', { roughness: 0.6 }),
    mirror: base.std('#7C8C9A', { metalness: 1, roughness: 0.12, envMapIntensity: 0.8 }),
  };
  return kit;
}

const plateTexture = (lines) =>
  canvasTexture(256, 72, (g) => {
    g.fillStyle = '#F3C21A';
    g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#161616';
    g.lineWidth = 4;
    g.strokeRect(3, 3, 250, 66);
    g.fillStyle = '#161616';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 36px sans-serif';
    g.fillText(`${lines[0]} ${lines[1]}`, 128, 38, 236);
  });

const logo = (text, w, h, ground, ink, font = 'bold') =>
  canvasTexture(w, h, (g) => {
    if (ground) {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${font} ${Math.round(h * 0.62)}px sans-serif`;
    g.fillText(text, w / 2, h / 2 + 2, w * 0.94);
  });

const boardTexture = canvasTexture(1024, 192, (g, W, H) => {
  g.fillStyle = '#0A0A0A';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#FFB22B';
  g.textBaseline = 'middle';
  g.font = 'bold 120px sans-serif';
  g.textAlign = 'left';
  g.fillText('64', 36, 100);
  g.font = 'bold 74px sans-serif';
  g.fillText('SWARGATE', 270, 62, 700);
  g.font = 'bold 50px sans-serif';
  g.fillStyle = '#E8E1C8';
  g.fillText('PUNE STATION →', 270, 144, 700);
});

const sideAd = canvasTexture(1024, 192, (g, W, H) => {
  g.fillStyle = '#F4EFE2';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#1D5E8F';
  g.fillRect(0, 0, W, 22);
  g.fillStyle = '#E3772B';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = 'italic bold 92px sans-serif';
  g.fillText('Swad Sweets', 40, 92);
  g.fillStyle = '#2A2A2A';
  g.font = 'bold 40px sans-serif';
  g.fillText('Fresh every morning  •  Kothrud, Pune', 44, 156, 900);
});

function makeWheel(m, k, detail, dual) {
  const w = builder({ turn: false, detail });
  addTyre(w, m, { R, rim: 0.282, half: 0.125, lettering: k.lettering });
  w.add(m.steel, cylinder(0.275, 0.275, 0.22, 36, 1, true), [0, 0, 0], [Math.PI / 2, 0, 0]);
  // steel wheel face with ten hand holes
  const face = new THREE.Shape();
  face.absarc(0, 0, 0.27, 0, Math.PI * 2);
  for (let i = 0; i < 10; i++) {
    const hole = new THREE.Path();
    hole.absarc(Math.cos((i / 10) * Math.PI * 2) * 0.18, Math.sin((i / 10) * Math.PI * 2) * 0.18, 0.04, 0, Math.PI * 2, true);
    face.holes.push(hole);
  }
  const bore = new THREE.Path();
  bore.absarc(0, 0, 0.085, 0, Math.PI * 2, true);
  face.holes.push(bore);
  w.add(k.wheel, new THREE.ExtrudeGeometry(face, { depth: 0.012, bevelEnabled: false, curveSegments: 24 }), [0, 0, 0.09]);
  w.add(m.steel, cylinder(0.1, 0.1, 0.14, 24), [0, 0, 0.1], [Math.PI / 2, 0, 0]);
  w.add(k.wheel, cylinder(0.13, 0.13, 0.03, 24), [0, 0, 0.12], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    w.add(m.chrome, cylinder(0.014, 0.014, 0.03, 6), [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.135], [Math.PI / 2, 0, 0]);
  }
  if (!dual) w.add(m.chrome, cylinder(0.07, 0.07, 0.05, 20), [0, 0, 0.15], [Math.PI / 2, 0, 0]); // front hub cap
  return w.build();
}

function build(detail, lines) {
  return withDetail(detail, () => {
    const base = getMaterials();
    const k = busKit(base);
    const red = base.paintFor('#B01F2B', 0.42, BUS_DUST);
    const cream = base.paintFor('#EAE2CF', 0.34, BUS_DUST);
    const m = { ...base, glass: k.glass };
    const b = builder({ turn: false, detail });
    const mirrored = (draw) => [-1, 1].forEach(draw);

    // ---- shell: red lower body, tinted window band, cream roof ----
    b.add(red, hull([[-5.2, 0.58, 1.7, 1.1], [-5.08, 0.52, 1.7, 1.2], [-4.7, 0.5, 1.7, HALF], [4.5, 0.5, 1.7, HALF], [5.0, 0.52, 1.66, 1.2], [5.24, 0.62, 1.52, 1.04]], { k: 5 }));
    b.add(k.glass, hull([[-5.14, 1.66, 2.84, 1.16], [-4.8, 1.66, 2.84, 1.2], [4.8, 1.66, 2.84, 1.2], [5.1, 1.66, 2.84, 1.12]], { k: 9 }));
    b.add(cream, hull([[-5.2, 2.8, 3.12, 0.9], [-5.04, 2.82, 3.28, 1.08], [-4.5, 2.84, 3.36, 1.19], [4.4, 2.84, 3.36, 1.19], [5.0, 2.82, 3.28, 1.1], [5.22, 2.78, 3.1, 0.9]], { k: 3.4 }));
    b.add(cream, hull([[-3.2, 3.32, 3.58, 0.8], [-2.9, 3.32, 3.66, 0.9], [-0.2, 3.32, 3.66, 0.9], [0.1, 3.32, 3.58, 0.8]], { k: 3 })); // roof unit
    b.add(cream, hull([[2.3, 3.33, 3.45, 0.5], [3.2, 3.33, 3.45, 0.5]], { k: 3 }));
    b.add(m.plastic, hull([[-5.2, 0.42, 0.62, 1.12], [-4.7, 0.4, 0.62, 1.22], [4.6, 0.4, 0.62, 1.22], [5.2, 0.42, 0.64, 1.05]], { k: 4 })); // black skirt

    // inside, so the windows have something behind them
    b.add(k.ceiling, hull([[-5.0, 2.74, 2.8, 1.12], [4.9, 2.74, 2.8, 1.12]], { k: 8 }));
    b.add(k.floor, hull([[-5.0, 1.0, 1.04, 1.1], [4.9, 1.0, 1.04, 1.1]], { k: 8 }));
    // two seats a side in each row, backs toward the front
    for (let row = 0; row < 8; row++) {
      const x = -4.3 + row * 0.82 + (row > 4 ? 1.0 : 0);
      for (const s of [-1, 1]) {
        for (const lane of [0.95, 0.55]) {
          b.add(k.seat, hull([[x - 0.18, 1.08, 1.3, 0.19], [x + 0.2, 1.08, 1.3, 0.19]], { k: 3 }), [0, 0, s * lane]);
          b.add(k.seatBack, hull([[x - 0.24, 1.3, 1.95, 0.2], [x - 0.17, 1.3, 1.95, 0.2]], { k: 3 }), [0, 0, s * lane]);
        }
      }
    }
    mirrored((s) => {
      b.rod(k.rail, [-4.8, 2.62, s * 0.4], [4.4, 2.62, s * 0.4], 0.022);
      for (let i = 0; i < 6; i++) b.rod(k.rail, [-4.0 + i * 1.7, 2.62, s * 0.4], [-4.0 + i * 1.7, 1.2, s * 0.4], 0.02);
    });
    // passengers: heads and shoulders behind the glass
    const people = [[-4.2, 1.0, 0, 1.92], [-3.9, -0.88, 1, 1.92], [-2.7, 0.94, 2, 1.92], [-2.0, -0.55, 3, 2.35], [-1.2, 0.5, 4, 2.4], [-0.3, -0.93, 5, 1.92], [0.5, 0.92, 6, 1.92], [1.2, -0.5, 7, 2.38], [2.0, 0.55, 0, 2.36], [2.9, -0.9, 1, 1.92], [-3.4, 0.45, 2, 2.4], [0.9, -0.92, 3, 1.92]];
    for (const [x, z, shirt, y] of people) {
      b.add(k.shirts[shirt], hull([[0, -0.06, 0.1, 0.17], [0.2, -0.07, 0.1, 0.2], [0.34, -0.05, 0.07, 0.18]], { axis: 'y', k: 2.5 }), [x, y - 0.5, z]);
      b.add(k.skin, sphere(0.1, 12, 9).scale(0.95, 1.12, 0.9), [x, y - 0.1, z]);
      b.add(k.hair, sphere(0.104, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.97, 1, 0.92), [x - 0.01, y - 0.08, z]);
    }

    // ---- pillars, rails and the trim round the windows ----
    mirrored((s) => {
      const z = s * (HALF - 0.012);
      b.box(cream, 10.2, 0.08, 0.04, 0, 1.68, z);
      b.box(cream, 10.2, 0.1, 0.04, 0, 2.84, z);
      b.box(red, 10.2, 0.05, 0.03, 0, 1.74, z * 1.001);
      b.box(m.chrome, 10.2, 0.016, 0.03, 0, 2.795, z);
      b.add(k.stripe, hull([[-5.1, 1.62, 1.665, 0.02], [5.0, 1.62, 1.665, 0.02]], { k: 6 }), [0, 0, s * (HALF + 0.004)]);
      for (let i = 0; i <= 9; i++) b.box(m.plastic, 0.08, 1.14, 0.045, -4.55 + i * 1.0, 2.25, z);
      // window frames and sliding-glass top rail
      for (let i = 0; i < 9; i++) {
        b.box(m.chrome, 0.9, 0.012, 0.03, -4.05 + i * 1.0, 2.32, z * 1.001);
        b.box(m.plastic, 0.9, 0.02, 0.03, -4.05 + i * 1.0, 2.07, z);
      }
      // wheel arches: black disc, red lip
      for (const x of [FRONT, REAR]) {
        b.add(m.gap, new THREE.CircleGeometry(0.69, lod(detail)), [x, WHEEL_Y, s * (HALF + 0.002)], [0, s > 0 ? 0 : Math.PI, 0]);
        b.add(red, torus(0.71, 0.03, 8, 40, Math.PI), [x, WHEEL_Y, s * (HALF + 0.004)]);
        b.add(m.plastic, new THREE.RingGeometry(0.69, 0.78, 36, 1, 0, Math.PI), [x, WHEEL_Y, s * (HALF + 0.003)], [0, s > 0 ? 0 : Math.PI, 0]);
      }
      b.box(m.steel, 1.7, 0.12, 0.05, 0.1, 0.38, s * 1.1); // fuel tank strap / underbody detail
      b.round(m.plastic, 0.4, 0.3, 0.03, -1.6, 0.9, s * (HALF + 0.003), 0.01); // fuel flap
      b.ball(m.amberLens, 0.04, 1.9, 0.78, s * (HALF + 0.01)); // marker lights
      b.ball(m.amberLens, 0.04, -3.2, 1.55, s * (HALF + 0.01));
    });

    // doors on the kerb side
    for (const x of [4.15, -1.7]) {
      for (const [w, h, dx, y] of [[1.12, 0.07, 0, 2.86], [1.12, 0.1, 0, 0.8], [0.06, 2.1, -0.55, 1.83], [0.06, 2.1, 0.55, 1.83], [0.05, 2.0, 0, 1.83]]) b.box(m.plastic, w, h, 0.06, x + dx, y, -HALF - 0.012);
      for (const dx of [-0.27, 0.27]) {
        b.add(k.glass, new THREE.BoxGeometry(0.46, 1.9, 0.03), [x + dx, 1.84, -HALF - 0.05]);
        b.box(m.plastic, 0.5, 0.04, 0.05, x + dx, 1.56, -HALF - 0.052);
        b.rod(m.chrome, [x + dx * 0.15, 1.15, -HALF - 0.08], [x + dx * 0.15, 2.4, -HALF - 0.08], 0.02);
      }
      b.box(m.chrome, 1.14, 0.06, 0.06, x, 0.74, -HALF - 0.05); // kick plate
      b.box(k.stripe, 1.1, 0.04, 0.3, x, 0.86, -HALF + 0.12); // step edge, painted yellow
    }

    // ---- front ----
    b.add(k.windscreen, windscreen([5.14, 1.64], [5.02, 2.82], 2.26, 2.26, 0.07, 18, 6));
    b.add(m.plastic, tube(windscreenFrame([5.14, 1.64], [5.02, 2.82], 2.26, 2.26, 0.07), 0.025, 80, true));
    b.box(m.plastic, 0.07, 1.18, 0.07, 5.185, 2.23, 0); // centre post
    mirrored((s) => {
      b.rod(m.plastic, [5.12, 1.9, s * 0.62], [5.0, 2.82, s * 0.7], 0.012);
      b.rod(m.gap, [5.14, 1.68, s * 0.5], [5.02, 2.7, s * 0.6], 0.008); // wiper
      b.rod(m.gap, [5.14, 1.68, s * 0.5], [5.14, 1.66, s * 0.1], 0.01);
      b.round(m.gap, 0.14, 0.4, 0.46, 5.32, 1.78 + 0.5, s * 1.46, 0.03); // mirror
      b.round(k.mirror, 0.012, 0.36, 0.42, 5.395, 2.28, s * 1.46, 0.01);
      b.rod(m.plastic, [5.2, 2.5, s * 1.2], [5.34, 2.4, s * 1.42], 0.025);
      b.rod(m.plastic, [5.2, 2.2, s * 1.2], [5.34, 2.22, s * 1.42], 0.025);
      // headlamp: bezel, reflector, bulb, indicator beside it
      b.round(m.chrome, 0.06, 0.26, 0.5, 5.2, 1.05, s * 0.88, 0.05);
      b.round(m.drl, 0.05, 0.2, 0.42, 5.23, 1.05, s * 0.88, 0.04);
      b.round(m.lens, 0.04, 0.24, 0.46, 5.25, 1.05, s * 0.88, 0.04);
      b.round(m.amberLens, 0.05, 0.2, 0.18, 5.18, 1.05, s * 1.14, 0.03);
      b.round(m.redLens, 0.05, 0.12, 0.2, 5.2, 0.76, s * 0.55, 0.03); // fog lamp (off)
    });
    b.add(m.plastic, hull([[5.0, 0.44, 0.84, 1.2], [5.2, 0.46, 0.82, 1.22], [5.34, 0.5, 0.78, 1.1]], { k: 4 })); // bumper
    b.add(m.gap, hull([[5.14, 1.0, 1.4, 0.5], [5.22, 1.0, 1.4, 0.5]], { k: 4 })); // grille recess
    for (let i = 0; i < 5; i++) b.box(m.chrome, 0.02, 0.02, 0.9, 5.255, 1.0 + i * 0.08, 0);
    b.add(red, hull([[5.0, 1.54, 1.62, 1.1], [5.2, 1.54, 1.62, 1.08]], { k: 5 }));

    // ---- driver's cabin ----
    b.add(m.plastic, hull([[4.65, 1.58, 1.82, 1.1], [5.05, 1.62, 1.86, 1.08]], { k: 4 }), [0, 0, 0]); // dash
    b.add(m.gap, torus(0.19, 0.016, 8, 28), [4.78, 1.98, 0.62], [Math.PI / 2 - 0.5, 0, 0]);
    b.rod(m.gap, [4.8, 1.84, 0.62], [4.9, 1.7, 0.62], 0.02);
    b.add(k.seat, hull([[4.05, 1.2, 1.4, 0.25], [4.4, 1.2, 1.4, 0.25]], { k: 3 }), [0, 0, 0.62]);
    b.add(k.seatBack, hull([[1.4, 3.96, 4.08, 0.24], [1.95, 3.9, 4.02, 0.24]], { axis: 'y', k: 3 }), [0, 0, 0.62]);
    b.add(k.uniform, hull([[1.42, 4.08, 4.34, 0.21], [1.68, 4.1, 4.36, 0.22], [1.95, 4.12, 4.32, 0.21], [2.08, 4.2, 4.28, 0.09]], { axis: 'y', k: 2.6 }), [0, 0, 0.62]);
    b.add(k.skin, sphere(0.1, 12, 9).scale(0.95, 1.12, 0.9), [4.26, 2.2, 0.62]);
    b.add(k.hair, sphere(0.104, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.97, 1, 0.92), [4.25, 2.22, 0.62]);
    b.add(k.uniform, tube([[4.18, 1.95, 0.8], [4.5, 1.9, 0.72], [4.78, 1.98, 0.74]], 0.04, 10));
    b.add(k.uniform, tube([[4.18, 1.95, 0.44], [4.5, 1.9, 0.5], [4.78, 1.98, 0.48]], 0.04, 10));

    // ---- rear ----
    b.add(k.windscreen, windscreen([-5.2, 1.82], [-5.2, 2.78], 1.8, 1.8, -0.02, 10, 4));
    b.box(red, 0.03, 0.86, 1.74, -5.205, 1.2, 0); // engine hatch, in body colour
    b.box(m.steel, 0.025, 0.74, 1.54, -5.222, 1.2, 0); // grey metal behind the slats
    for (let i = 0; i < 9; i++) b.box(m.plastic, 0.03, 0.034, 1.5, -5.238, 0.88 + i * 0.075, 0); // louvre slats
    mirrored((s) => {
      b.round(m.redLens, 0.06, 0.5, 0.2, -5.21, 1.34, s * 0.95, 0.03);
      b.round(m.amberLens, 0.06, 0.12, 0.2, -5.21, 1.68, s * 0.95, 0.03);
      b.round(m.drl, 0.05, 0.1, 0.16, -5.2, 0.92, s * 0.7, 0.02);
    });
    b.add(m.plastic, hull([[-5.34, 0.44, 0.78, 1.1], [-5.2, 0.46, 0.8, 1.2], [-5.0, 0.5, 0.8, 1.22]], { k: 4 }));

    const group = b.build();
    const wheels = [];
    const place = (x, z, dual) => {
      const wheel = makeWheel(m, k, detail, dual);
      wheel.position.set(x, WHEEL_Y, z);
      if (z < 0) wheel.rotation.y = Math.PI; // faces outward
      wheel.name = 'wheel';
      wheel.userData.radius = R;
      wheel.userData.direction = z < 0 ? -1 : 1;
      group.add(wheel);
      wheels.push(wheel);
    };
    for (const s of [-1, 1]) {
      place(FRONT, s * 1.14, false);
      place(REAR, s * 1.14, true);
      place(REAR, s * 0.84, true);
    }

    // lettering, plates, destination board
    const decal = (texture, width, height, position, rotation, name, o = {}) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...o }));
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      if (name) mesh.name = name;
      group.add(mesh);
    };
    const front = [0, Math.PI / 2, 0];
    decal(boardTexture, 1.9, 0.34, [5.235, 3.0, 0], front, null, { emissive: '#ffffff', emissiveMap: boardTexture, emissiveIntensity: 0.65 });
    for (const s of [-1, 1]) decal(boardTexture, 0.74, 0.14, [3.0, 2.56, s * (HALF + 0.03)], [0, s > 0 ? 0 : Math.PI, 0], null, { emissive: '#ffffff', emissiveMap: boardTexture, emissiveIntensity: 0.4 });
    decal(plateTexture(lines), 0.62, 0.17, [5.345, 0.62, 0], front, 'plate');
    decal(plateTexture(lines), 0.62, 0.17, [-5.345, 0.62, 0], [0, -Math.PI / 2, 0], 'plate');
    const pmpml = logo('PMPML', 512, 110, null, '#F6F1E6', 'italic bold');
    for (const s of [-1, 1]) {
      decal(pmpml, 1.5, 0.32, [-0.2, 1.1, s * (HALF + 0.012)], [0, s > 0 ? 0 : Math.PI, 0]);
      decal(sideAd, 2.3, 0.43, [1.9, 1.1, s * (HALF + 0.012)], [0, s > 0 ? 0 : Math.PI, 0]);
    }
    decal(logo('PMPML', 512, 110, null, '#F6F1E6', 'italic bold'), 1.1, 0.24, [5.26, 1.5, 0.0], front);
    decal(logo('STAND CLEAR', 512, 70, null, '#F2E8C8'), 0.9, 0.12, [-5.225, 2.0, 0], [0, -Math.PI / 2, 0]);
    const shadows = contactShadows({ front: FRONT, rear: REAR, tyreWidth: 0.26, body: 10.2, bodyWidth: 2.3 });
    shadows.position.y = 0.004;
    group.add(shadows);
    return { group, paints: [red, cream] };
  });
}

function lod(detail) {
  return detail >= 1 ? 36 : 12;
}

const PLATES = [['MH 12', 'QG 1087'], ['MH 14', 'CW 5520'], ['MH 12', 'HB 3318']];

/** returns a function giving a bus each call (geometry is shared between copies) */
export function createBuses() {
  const near = build(1, PLATES[0]);
  const far = build(0, PLATES[0]);
  const design = { near: near.group, far: flatten(far.group, far.paints) };
  let next = 0;
  return () => {
    const lines = PLATES[next++ % PLATES.length];
    const level = new THREE.LOD();
    for (const [source, distance] of [[design.near, 0], [design.far, 45]]) {
      const copy = source.clone(true);
      copy.traverse((o) => {
        if (o.name === 'plate') {
          o.material = o.material.clone();
          o.material.map = plateTexture(lines);
        }
      });
      level.addLevel(copy, distance);
    }
    level.addLevel(new THREE.Object3D(), 190);
    const turned = new THREE.Group();
    turned.add(level);
    turned.rotation.y = Math.PI / 2;
    const root = new THREE.Group();
    root.add(turned);
    return root;
  };
}

// The Pune auto-rickshaw: a three-wheeler with a single front wheel under a bulbous nose,
// a short windscreen, a canvas hood, an open passenger bench and a khaki-clad driver.
// Built with the same tools as the scooter (smooth hulls, clearcoat paint, real tyres), in a
// frame with +x forward, y up, z sideways, metres; the finished vehicle faces -z.
import * as THREE from 'three';
import { builder } from './vehicles';
import { addTyre, canvasTexture, contactShadows, cylinder, fender, getMaterials, hull, sphere, torus, tube, withDetail } from './scooter';
import { flatten } from './bikes';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R = 0.235; // tyre radius
const FRONT = 1.15; // x of the front wheel
const REAR = -0.85; // x of the rear axle
const TRACK = 0.58; // rear wheels sit this far from the centre line

export const AUTO_DUST = { arches: [[FRONT, R], [REAR, R]], size: 1.2, height: 0.62 };

// colour schemes: [lower body, upper panels]
const SCHEMES = [['#111214', '#EFB711'], ['#EFB711', '#111214'], ['#111214', '#1D7A44']];

let kit = null;
function autoKit(base) {
  kit ??= {
    lettering: new THREE.MeshStandardMaterial({
      map: canvasTexture(2048, 96, (g, W, H) => {
        g.fillStyle = '#8d8d8d';
        g.font = 'bold 40px sans-serif';
        g.textBaseline = 'middle';
        for (const [text, x] of [['4.00-8  4PR', 40], ['TUBELESS', 420], ['ROADKING', 760], ['4.00-8  4PR', 1060], ['NYLON', 1440], ['ROADKING', 1700]]) g.fillText(text, x, H / 2, 300);
      }),
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
    }),
    // pressed-steel wheel
    wheel: base.std('#B9BEC4', { metalness: 0.85, roughness: 0.42 }),
    hood: base.std('#17181B', {
      roughness: 0.96,
      bumpMap: canvasTexture(128, 128, (g) => {
        g.fillStyle = '#808080';
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 128; i += 2) {
          g.fillStyle = i % 4 ? '#8a8a8a' : '#757575';
          g.fillRect(0, i, 128, 1);
          g.fillRect(i, 0, 1, 128);
        }
      }, false),
      bumpScale: 0.8,
      envMapIntensity: 0.3,
    }),
    vinyl: base.std('#3A2118', { roughness: 0.55, bumpMap: base.leather.bumpMap, bumpScale: 1.4, envMapIntensity: 0.6 }),
    khaki: base.std('#A39468', { roughness: 0.92, envMapIntensity: 0.25 }),
    trousers: base.std('#7C7258', { roughness: 0.95, envMapIntensity: 0.2 }),
    skin: base.std('#8F5C41', { roughness: 0.62, envMapIntensity: 0.4 }),
    hair: base.std('#16110F', { roughness: 0.8 }),
    glass: base.physical({ color: '#7E95A5', metalness: 0, roughness: 0.03, clearcoat: 0, transparent: true, opacity: 0.3, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }),
    floor: base.std('#2A2623', { roughness: 0.95, envMapIntensity: 0.15 }),
    pedal: base.std('#2C2D30', { roughness: 0.5, metalness: 0.6 }),
  };
  return kit;
}

const plateTexture = (lines) =>
  canvasTexture(256, 96, (g) => {
    g.fillStyle = '#F3C21A';
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = '#161616';
    g.lineWidth = 5;
    g.strokeRect(4, 4, 248, 88);
    g.fillStyle = '#161616';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 40px sans-serif';
    g.fillText(`${lines[0]} ${lines[1]}`, 128, 50, 232);
  });

const rearText = canvasTexture(512, 128, (g) => {
  g.font = 'italic bold 58px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#E9E3CF';
  g.fillText('HORN OK PLEASE', 256, 52, 480);
  g.font = 'bold 28px sans-serif';
  g.fillText('PUNE  •  CNG', 256, 104, 400);
});

/** a windscreen: bottom/top are [x, y] of the lower and upper edge, widths across z, bulging forward in the middle */
function windscreen(bottom, top, widthBottom, widthTop, bulge, cols = 14, rows = 6) {
  const pos = [];
  const index = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5;
      const width = widthBottom + (widthTop - widthBottom) * v;
      pos.push(bottom[0] + (top[0] - bottom[0]) * v + bulge * (1 - (2 * u) ** 2), bottom[1] + (top[1] - bottom[1]) * v, u * width);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** the outline of that windscreen, for its rubber surround */
function windscreenFrame(bottom, top, widthBottom, widthTop, bulge) {
  const edge = (v, u) => {
    const width = widthBottom + (widthTop - widthBottom) * v;
    return [bottom[0] + (top[0] - bottom[0]) * v + bulge * (1 - (2 * u) ** 2), bottom[1] + (top[1] - bottom[1]) * v, u * width];
  };
  const points = [];
  for (let i = 0; i <= 8; i++) points.push(edge(0, -0.5 + i / 8));
  for (let j = 1; j <= 4; j++) points.push(edge(j / 4, 0.5));
  for (let i = 7; i >= 0; i--) points.push(edge(1, -0.5 + i / 8));
  for (let j = 3; j >= 1; j--) points.push(edge(j / 4, -0.5));
  return points;
}

/** a coil spring along a line */
function coil(from, to, radius, turns, wire) {
  const a = V(...from);
  const axis = V(...to).sub(a);
  const side = V(0, 0, 1).cross(axis).normalize();
  const other = axis.clone().normalize().cross(side);
  const points = [];
  for (let i = 0; i <= turns * 10; i++) {
    const t = i / (turns * 10);
    const angle = t * turns * Math.PI * 2;
    points.push(a.clone().addScaledVector(axis, t).addScaledVector(side, Math.cos(angle) * radius).addScaledVector(other, Math.sin(angle) * radius).toArray());
  }
  return tube(points, wire, turns * 10, false);
}

function makeWheel(m, k, detail) {
  const w = builder({ turn: false, detail });
  addTyre(w, m, { R, rim: 0.118, half: 0.056, lettering: k.lettering });
  // pressed-steel rim: barrel, dished face with four holes, hub and nuts
  w.add(k.wheel, cylinder(0.112, 0.112, 0.1, 32, 1, true), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const face = new THREE.Shape();
  face.absarc(0, 0, 0.112, 0, Math.PI * 2);
  for (let i = 0; i < 4; i++) {
    const hole = new THREE.Path();
    hole.absellipse(Math.cos((i / 4) * Math.PI * 2 + 0.4) * 0.066, Math.sin((i / 4) * Math.PI * 2 + 0.4) * 0.066, 0.026, 0.016, 0, Math.PI * 2, true, (i / 4) * Math.PI * 2 + 0.4);
    face.holes.push(hole);
  }
  for (const z of [-0.036, 0.04]) w.add(k.wheel, new THREE.ExtrudeGeometry(face, { depth: 0.004, bevelEnabled: false, curveSegments: 20 }), [0, 0, z]);
  w.add(m.steel, cylinder(0.062, 0.062, 0.1, 24), [0, 0, 0], [Math.PI / 2, 0, 0]); // drum
  w.add(m.chrome, cylinder(0.026, 0.026, 0.12, 14), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 1.1;
    w.add(m.chrome, cylinder(0.008, 0.008, 0.012, 6), [Math.cos(a) * 0.044, Math.sin(a) * 0.044, 0.05], [Math.PI / 2, 0, 0]);
  }
  w.add(m.rubber, torus(0.113, 0.004, 5, 36), [0, 0, 0.045]);
  return w.build();
}

function build(scheme, detail, lines) {
  return withDetail(detail, () => {
    const base = getMaterials();
    const k = autoKit(base);
    const lower = base.paintFor(scheme[0], 0.14, AUTO_DUST);
    const upper = base.paintFor(scheme[1], 0.2, AUTO_DUST);
    const m = { ...base, glass: k.glass };
    const b = builder({ turn: false, detail });
    const mirrored = (draw) => [-1, 1].forEach(draw);

    // ---- floor, side skirts and the engine cover behind the bench ----
    b.add(lower, hull([[-1.42, 0.4, 0.53, 0.5], [-1.25, 0.36, 0.52, 0.62], [0.5, 0.34, 0.5, 0.6], [0.56, 0.36, 0.5, 0.56]], { k: 3.2 }));
    b.add(k.floor, hull([[-1.2, 0.5, 0.515, 0.56], [0.45, 0.49, 0.505, 0.56]], { k: 6 }));
    mirrored((s) => {
      b.add(lower, hull([[-1.12, 0.4, 0.74, 0.03], [-0.9, 0.38, 0.8, 0.03], [-0.3, 0.38, 0.76, 0.03], [0.25, 0.4, 0.72, 0.03], [0.55, 0.42, 0.8, 0.03]], { k: 3 }), [0, 0, s * 0.61]);
      b.add(upper, hull([[-1.1, 0.755, 0.785, 0.034], [0.5, 0.74, 0.77, 0.034]], { k: 4 }), [0, 0, s * 0.61]); // painted sill band
    });
    // a squarer back: near-flat rear panel, a defined shoulder and a waist crease
    b.add(upper, hull([[-1.5, 0.47, 0.9, 0.5], [-1.485, 0.42, 1.0, 0.57], [-1.4, 0.39, 1.06, 0.62], [-1.1, 0.42, 1.06, 0.63], [-0.98, 0.46, 0.98, 0.6]], { k: 4.6 }));
    b.add(m.gap, hull([[-1.49, 0.69, 0.705, 0.575], [-1.4, 0.685, 0.7, 0.63], [-1.1, 0.685, 0.7, 0.64]], { k: 8 })); // waist seam
    b.box(m.gap, 0.014, 0.4, 0.46, -1.5, 0.82, 0); // engine grille recess
    for (let i = 0; i < 8; i++) b.box(m.steel, 0.02, 0.014, 0.44, -1.51, 0.64 + i * 0.048, 0); // engine vent louvres
    b.round(m.gap, 0.3, 0.012, 0.012, -1.505, 0.5, 0, 0.002);
    for (const s of [-1, 1]) b.box(m.redLens, 0.012, 0.05, 0.12, -1.505, 1.0, s * 0.42); // reflectors

    // ---- the nose: leg shield, dash, mudguard over the front wheel ----
    b.add(upper, hull([[0.5, 0.5, 0.98, 0.54], [0.7, 0.46, 1.08, 0.56], [0.96, 0.44, 1.12, 0.5], [1.2, 0.46, 0.98, 0.37], [1.38, 0.54, 0.8, 0.23], [1.45, 0.62, 0.73, 0.11]], { k: 2.5 }));
    b.add(lower, hull([[0.62, 0.34, 0.52, 0.56], [0.98, 0.36, 0.55, 0.52], [1.26, 0.4, 0.58, 0.4], [1.4, 0.5, 0.64, 0.25]], { k: 3 })); // black apron
    b.add(lower, fender(FRONT, R, R + 0.045, 0.1, Math.PI * 0.92, 0.095, 0.02)); // front mudguard
    b.add(m.gap, hull([[0.52, 0.99, 1.03, 0.5], [0.95, 1.12, 1.16, 0.46]], { k: 5 })); // dash pad
    // a crease down the middle of the nose, a trim line each side, the lamp bezel and a grille slot
    b.add(m.chrome, tube([[0.97, 1.118, 0], [1.1, 1.09, 0], [1.2, 0.99, 0], [1.3, 0.9, 0], [1.38, 0.8, 0], [1.425, 0.75, 0]], 0.0075, 24));
    for (const s of [-1, 1]) {
      b.add(m.chrome, tube([[0.7, 0.665, s * 0.565], [0.98, 0.64, s * 0.505], [1.2, 0.62, s * 0.385], [1.36, 0.64, s * 0.255]], 0.006, 24));
    }
    b.add(m.chrome, torus(0.118, 0.007, 8, 28), [1.434, 0.72, 0], [0, Math.PI / 2, 0]); // lamp bezel
    b.box(m.gap, 0.02, 0.025, 0.2, 1.445, 0.55, 0); // grille slot
    b.box(m.chrome, 0.012, 0.012, 0.22, 1.448, 0.585, 0);

    // ---- hood, visor and pillars ----
    b.add(k.hood, hull([[-1.5, 1.28, 1.4, 0.48], [-1.36, 1.5, 1.64, 0.6], [-0.95, 1.6, 1.73, 0.65], [-0.2, 1.62, 1.77, 0.65], [0.5, 1.62, 1.76, 0.63], [0.9, 1.6, 1.71, 0.58]], { k: 3.2 }));
    b.add(upper, hull([[0.66, 1.585, 1.665, 0.62], [0.92, 1.56, 1.645, 0.58], [1.04, 1.545, 1.6, 0.46], [1.08, 1.55, 1.58, 0.32]], { k: 3.4 })); // front visor
    mirrored((s) => {
      b.rod(m.gap, [0.84, 1.13, s * 0.52], [0.78, 1.6, s * 0.58], 0.019); // windscreen pillar
      b.rod(m.gap, [-0.18, 0.78, s * 0.62], [-0.2, 1.6, s * 0.64], 0.017);
      b.rod(m.gap, [-1.2, 1.12, s * 0.6], [-1.22, 1.55, s * 0.6], 0.02);
      // the side curtain, rolled up under the hood edge
      b.add(k.hood, cylinder(0.034, 0.034, 1.0, 10), [-0.7, 1.56, s * 0.66], [Math.PI / 2, 0, Math.PI / 2]);
      b.rod(m.chrome, [-0.22, 1.12, s * 0.63], [-1.18, 1.12, s * 0.63], 0.014); // grab rail
      b.rod(m.chrome, [-0.22, 1.12, s * 0.63], [-0.22, 0.95, s * 0.63], 0.012);
    });

    // ---- windscreen ----
    b.add(k.glass, windscreen([0.98, 1.13], [0.82, 1.62], 0.92, 1.08, 0.05));
    b.add(m.gap, tube(windscreenFrame([0.98, 1.13], [0.82, 1.62], 0.92, 1.08, 0.05), 0.014, 60, true));
    b.rod(m.gap, [0.9, 1.6, 0.34], [0.99, 1.2, 0.08], 0.006); // wiper arm
    b.rod(m.gap, [0.99, 1.2, 0.08], [0.98, 1.17, -0.2], 0.01);
    b.rod(m.gap, [0.9, 1.6, 0.34], [0.9, 1.6, 0.4], 0.01);

    // ---- headlamp, indicators, bumpers, plates ----
    b.add(m.chrome, cylinder(0.105, 0.115, 0.07, 28), [1.43, 0.72, 0], [0, 0, Math.PI / 2]);
    b.add(k.pedal, cylinder(0.092, 0.092, 0.06, 24), [1.445, 0.72, 0], [0, 0, Math.PI / 2]);
    b.add(m.drl, sphere(0.062, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 1, 1), [1.455, 0.72, 0], [0, 0, -Math.PI / 2]);
    b.add(m.lens, sphere(0.098, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.5, 1, 1), [1.463, 0.72, 0], [0, 0, -Math.PI / 2]);
    mirrored((s) => {
      b.add(m.amberLens, sphere(0.04, 12, 8), [1.24, 0.86, s * 0.4]);
      b.add(m.amberLens, sphere(0.034, 12, 8), [-1.4, 0.98, s * 0.55]);
      b.round(m.redLens, 0.05, 0.13, 0.06, -1.47, 0.82, s * 0.46, 0.02); // tail lamp
      b.round(m.redGlow, 0.01, 0.025, 0.035, -1.495, 0.78, s * 0.46, 0.003);
      b.rod(m.chrome, [1.44, 0.58, s * 0.3], [1.38, 0.58, s * 0.46], 0.018);
      b.rod(m.chrome, [-1.5, 0.52, s * 0.36], [-1.5, 0.52, s * 0.62], 0.02);
    });
    b.rod(m.chrome, [1.44, 0.58, -0.3], [1.44, 0.58, 0.3], 0.02); // front bumper
    b.rod(m.chrome, [-1.5, 0.52, -0.36], [-1.5, 0.52, 0.36], 0.02); // rear bumper

    // ---- rear mudguards over the two wheels ----
    mirrored((s) => b.add(lower, fender(REAR, R, R + 0.05, -0.15, Math.PI + 0.15, 0.085, 0.02), [0, 0, s * TRACK]));

    // ---- exhaust at the rear on the kerb side ----
    b.add(base.silencer, cylinder(0.05, 0.05, 0.42, 16), [-1.5, 0.24, -0.32], [0, 0, Math.PI / 2]);
    b.add(m.gunmetal, cylinder(0.053, 0.053, 0.03, 16), [-1.31, 0.24, -0.32], [0, 0, Math.PI / 2]);
    b.add(m.gap, cylinder(0.03, 0.03, 0.02, 12), [-1.715, 0.24, -0.32], [0, 0, Math.PI / 2]);
    b.add(m.steel, tube([[-1.1, 0.42, -0.32], [-1.2, 0.3, -0.32], [-1.3, 0.24, -0.32]], 0.026, 12));

    // ---- seats ----
    b.add(k.vinyl, hull([[-1.04, 0.54, 0.62, 0.56], [-0.7, 0.5, 0.66, 0.58], [-0.4, 0.52, 0.64, 0.56], [-0.36, 0.55, 0.62, 0.5]], { k: 3.4 }));
    b.add(k.vinyl, hull([[0.6, -1.09, -0.97, 0.56], [0.85, -1.12, -1.0, 0.58], [1.1, -1.16, -1.05, 0.54]], { axis: 'y', k: 3 }));
    b.add(k.vinyl, hull([[-0.12, 0.64, 0.74, 0.21], [0.12, 0.62, 0.76, 0.22], [0.34, 0.66, 0.74, 0.19]], { k: 3 }));
    b.add(k.vinyl, hull([[0.72, -0.22, -0.12, 0.2], [0.92, -0.25, -0.15, 0.21], [1.12, -0.28, -0.18, 0.19]], { axis: 'y', k: 3 }));
    b.add(m.stitch, tube([[-1.0, 0.64, -0.42], [-0.7, 0.665, -0.42]], 0.003, 12));
    b.add(m.stitch, tube([[-1.0, 0.64, 0.42], [-0.7, 0.665, 0.42]], 0.003, 12));

    // ---- handlebar, mirrors, switches ----
    const bar = [[0.8, 1.14, -0.4], [0.82, 1.2, -0.36], [0.86, 1.2, -0.22], [0.86, 1.2, 0.22], [0.82, 1.2, 0.36], [0.8, 1.14, 0.4]];
    b.add(m.gunmetal, tube(bar, 0.012, 36));
    mirrored((s) => {
      b.add(m.rubber, cylinder(0.019, 0.019, 0.12, 10), [0.8, 1.15, s * 0.36], [Math.PI / 2, 0, 0]);
      b.rod(m.gunmetal, [0.84, 1.2, s * 0.34], [0.84, 1.2, s * 0.4], 0.01);
      b.rod(m.gap, [0.86, 1.2, s * 0.34], [0.7, 1.2, s * 0.32], 0.007); // lever
      b.rod(m.gunmetal, [0.8, 1.22, s * 0.38], [0.78, 1.42, s * 0.42], 0.006); // mirror stalk
      b.add(m.gap, cylinder(0.058, 0.058, 0.014, 20), [0.78, 1.44, s * 0.42], [0.35, 0, 0]);
      b.add(m.mirror, cylinder(0.052, 0.052, 0.004, 20), [0.775, 1.4425, s * 0.42], [0.35, 0, 0]);
    });
    b.add(m.gap, cylinder(0.05, 0.055, 0.04, 20), [0.84, 1.17, 0], [0.2, 0, 0]); // speedo
    b.add(m.lens, cylinder(0.044, 0.044, 0.004, 20), [0.835, 1.19, 0], [0.2, 0, 0]);

    // ---- front fork: a single leading arm with its spring ----
    b.rod(m.gunmetal, [0.86, 1.12, 0.1], [FRONT, R, 0.1], 0.017);
    b.rod(m.gunmetal, [FRONT, R, 0], [FRONT, R, 0.1], 0.016);
    b.add(m.steel, coil([0.94, 1.0, 0.045], [1.1, 0.48, 0.045], 0.026, 7, 0.005));
    b.rod(m.gunmetal, [0.95, 1.0, 0.045], [1.1, 0.5, 0.045], 0.011);

    // ---- the driver ----
    const hip = V(0.12, 0.76, 0);
    const lean = -0.18;
    const body = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 0, 1), lean).add(hip);
    b.add(k.khaki, hull([[0, -0.12, 0.17, 0.2], [0.1, -0.13, 0.17, 0.205], [0.3, -0.12, 0.13, 0.215], [0.46, -0.1, 0.12, 0.235], [0.58, -0.07, 0.09, 0.2], [0.64, -0.04, 0.05, 0.08]], { axis: 'y', k: 2.5 }), hip.toArray(), [0, 0, lean]);
    const head = body(0.03, 0.78, 0);
    b.add(k.skin, sphere(0.11, 20, 14).scale(0.92, 1.12, 0.88), head.toArray());
    b.add(k.skin, sphere(0.032, 10, 8).scale(1.1, 1, 0.9), [head.x + 0.1, head.y - 0.02, 0]); // nose
    b.add(k.hair, sphere(0.114, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.94, 1.0, 0.9), [head.x - 0.01, head.y + 0.03, 0], [0, 0, 0.3]);
    b.add(k.skin, cylinder(0.05, 0.056, 0.1, 10), body(0.03, 0.68, 0).toArray());
    for (const s of [-1, 1]) {
      const shoulder = body(0.02, 0.58, s * 0.22);
      const hand = V(0.86, 1.18, s * 0.34);
      const elbow = shoulder.clone().lerp(hand, 0.5).add(V(-0.02, -0.16, s * 0.07));
      b.add(k.khaki, tube([shoulder.toArray(), elbow.toArray()], 0.048, 10));
      b.add(k.skin, tube([elbow.toArray(), hand.toArray()], 0.04, 10));
      b.add(k.skin, sphere(0.04, 10, 8).scale(1.2, 0.8, 1), hand.toArray());
      const knee = V(0.5, 0.88, s * 0.16);
      const foot = V(0.5, 0.42, s * 0.15);
      b.add(k.trousers, tube([[0.12, 0.76, s * 0.12], [0.3, 0.84, s * 0.14], knee.toArray()], 0.075, 14));
      b.add(k.trousers, tube([knee.toArray(), [0.55, 0.64, s * 0.155], foot.toArray()], 0.058, 14));
      b.add(k.pedal, hull([[0.43, 0.43, 0.49, 0.045], [0.52, 0.43, 0.5, 0.05], [0.64, 0.43, 0.47, 0.04]], { k: 2.6 }), [0, 0, s * 0.15]); // sandal
    }

    // ---- paper on the dash, a stick-on marker and a hanging charm ----
    b.add(m.amberLens, sphere(0.014, 8, 6), [0.9, 1.5, 0.04]);
    b.rod(m.gap, [0.9, 1.6, 0.04], [0.9, 1.51, 0.04], 0.002);

    const group = b.build();
    const wheels = [];
    for (const [x, z] of [[FRONT, 0], [REAR, -TRACK], [REAR, TRACK]]) {
      const wheel = makeWheel(m, k, detail);
      wheel.position.set(x, R, z);
      wheel.name = 'wheel';
      wheel.userData.radius = R;
      group.add(wheel);
      wheels.push(wheel);
    }

    // plates and lettering
    const decal = (texture, width, height, position, rotation, name, o = {}) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...o }));
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      if (name) mesh.name = name;
      group.add(mesh);
    };
    decal(plateTexture(lines), 0.3, 0.11, [-1.494, 0.44, 0], [0, -Math.PI / 2, 0], 'plate');
    decal(plateTexture(lines), 0.24, 0.09, [1.395, 0.47, 0], [0, Math.PI / 2, 0.0], 'plate');
    decal(rearText, 0.62, 0.155, [-1.455, 0.98, 0], [0, -Math.PI / 2, 0], null, { roughness: 0.6 });
    const shadows = contactShadows({ front: FRONT, rear: REAR, tyreWidth: 0.12, body: 2.7, bodyWidth: 1.25 });
    shadows.position.y = 0.004;
    group.add(shadows);
    return { group, paints: [lower, upper] };
  });
}

const PLATES = [['MH 12', 'QA 4721'], ['MH 14', 'JC 1180'], ['MH 12', 'RZ 7305'], ['MH 12', 'NE 2946'], ['MH 14', 'HT 5518'], ['MH 12', 'WB 0637']];

/** returns a function giving a different auto-rickshaw each call (geometry is shared between copies) */
export function createAutoRickshaws() {
  const designs = SCHEMES.map((scheme) => {
    const near = build(scheme, 1, PLATES[0]);
    const far = build(scheme, 0, PLATES[0]);
    return { near: near.group, far: flatten(far.group, far.paints) };
  });
  let next = 0;
  return () => {
    const i = next++;
    const design = designs[i % designs.length];
    const lines = PLATES[i % PLATES.length];
    const lod = new THREE.LOD();
    for (const [source, distance] of [[design.near, 0], [design.far, 30]]) {
      const copy = source.clone(true);
      copy.traverse((o) => {
        if (o.name === 'plate') {
          o.material = o.material.clone();
          o.material.map = plateTexture(lines);
        }
      });
      lod.addLevel(copy, distance);
    }
    lod.addLevel(new THREE.Object3D(), 140);
    const turned = new THREE.Group();
    turned.add(lod);
    turned.rotation.y = Math.PI / 2; // face -z, the road's forward
    const root = new THREE.Group(); // the scene steers this one
    root.add(turned);
    return root;
  };
}

export { windscreen, windscreenFrame };

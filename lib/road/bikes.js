// Parked two-wheelers, built to the same standard as the rider's scooter: a commuter
// motorcycle (wire-spoked wheels, tubular frame, finned engine, chain, twin shocks, chrome
// exhaust) and the scooter model in other colours on its side stand.
// Frame: +x forward, y up, z sideways (-z is the chain side, +z the exhaust side), metres.
// Each design is built twice (a detailed copy and a light one for distance, in a THREE.LOD)
// and colour variants share the geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { builder } from './vehicles';
import { addTyre, canvasTexture, circle, contactShadows, createScooter, cylinder, fender, getMaterials, hull, lathe, smooth, sphere, torus, tube, withDetail } from './scooter';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const R = 0.31; // wheel radius
const FRONT = 0.66;
const REAR = -0.64;
const RIM = 0.216; // 17 inch rim

// ---------- small shared pieces ----------

let kit = null;
function motoKit(m) {
  kit ??= {
    lettering: new THREE.MeshStandardMaterial({
      map: canvasTexture(2048, 96, (g, W, H) => {
        g.fillStyle = '#8d8d8d';
        g.font = 'bold 42px sans-serif';
        g.textBaseline = 'middle';
        for (const [text, x] of [['2.75-17  41P', 30], ['TUBELESS', 360], ['ROADKING', 640], ['2.75-17  41P', 1000], ['TUBE TYPE', 1340], ['ROADKING', 1660]]) g.fillText(text, x, H / 2, 300);
      }),
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
    }),
    bowl: Object.assign(m.chrome.clone(), { side: THREE.DoubleSide }),
    bulb: m.std('#F4F1E6', { roughness: 0.3 }),
    knee: m.std('#202124', { roughness: 0.85 }),
    chrome: m.std('#BFC4C9', { metalness: 1, roughness: 0.24, envMapIntensity: 0.55 }),
  };
  return kit;
}

/** white number plate texture, two lines */
export function plateTexture(lines) {
  return canvasTexture(256, 136, (g) => {
    g.fillStyle = '#F6F4EE';
    g.fillRect(0, 0, 256, 136);
    g.strokeStyle = '#111';
    g.lineWidth = 6;
    g.strokeRect(5, 5, 246, 126);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.font = 'bold 48px sans-serif';
    g.fillText(lines[0], 128, 62);
    g.fillText(lines[1], 128, 116);
  });
}

function label(text, width, height, ink, font) {
  return canvasTexture(width, height, (g, W, H) => {
    g.fillStyle = ink;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, W / 2, H / 2 + 2, W - 12);
  });
}

function dialTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#0B0D10';
    g.beginPath();
    g.arc(128, 128, 126, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = g.strokeStyle = '#E8ECEF';
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
      g.lineWidth = i % 2 ? 2 : 5;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118);
      g.stroke();
      if (i % 2 === 0) g.fillText(String(i * 10), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
    }
    g.fillStyle = '#FFB020';
    g.fillText('km/h', 128, 176);
    g.strokeStyle = '#FF4B3A';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(88, 84);
    g.stroke();
  });
}

/** crossed wire spokes between the hub flanges and the rim */
function spokes(w, m, count) {
  for (const s of [-1, 1]) {
    for (let j = 0; j < count; j++) {
      const hub = (j / count) * Math.PI * 2 + (s > 0 ? 0 : Math.PI / count);
      const rim = hub + (j % 2 ? -0.5 : 0.5);
      w.rod(m.steel, [Math.cos(hub) * 0.046, Math.sin(hub) * 0.046, s * 0.03], [Math.cos(rim) * (RIM - 0.004), Math.sin(rim) * (RIM - 0.004), s * 0.005], 0.0012);
    }
  }
}

function wheel(m, k, { half, front, hi, detail }) {
  const w = builder({ turn: false, detail });
  addTyre(w, m, { R, rim: RIM, half, lettering: k.lettering });
  w.add(m.chrome, torus(RIM - 0.003, 0.0085, hi ? 10 : 5, hi ? 72 : 32), [0, 0, 0]);
  w.add(m.alloy, cylinder(0.037, 0.037, 0.08, hi ? 24 : 12), [0, 0, 0], [Math.PI / 2, 0, 0]);
  spokes(w, m, hi ? 18 : 8);
  if (hi) {
    for (const z of [-0.032, 0.032]) w.add(m.alloy, cylinder(0.05, 0.05, 0.006, 28), [0, 0, z], [Math.PI / 2, 0, 0]); // flanges
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      for (const z of [-0.032, 0.032]) w.add(m.chrome, cylinder(0.0035, 0.0035, 0.008, 6), [Math.cos(a) * 0.046, Math.sin(a) * 0.046, z], [Math.PI / 2, 0, 0]);
    }
    w.add(m.chrome, cylinder(0.012, 0.012, 0.22, 14), [0, 0, 0], [Math.PI / 2, 0, 0]); // axle
    for (const z of [-0.112, 0.112]) w.add(m.chrome, cylinder(0.02, 0.02, 0.014, 6), [0, 0, z], [Math.PI / 2, 0, 0]); // nuts
    w.rod(m.chrome, [0, -(RIM - 0.01), 0.012], [0, -(RIM - 0.045), 0.02], 0.004); // valve
  }
  // drum brake on one side (right on the front wheel, so the chain side stays clear at the rear)
  const side = 1;
  w.add(m.gunmetal, cylinder(0.088, 0.09, 0.05, hi ? 36 : 16), [0, 0, side * 0.048], [Math.PI / 2, 0, 0]);
  w.add(m.alloy, cylinder(0.075, 0.075, 0.012, hi ? 32 : 12), [0, 0, side * 0.078], [Math.PI / 2, 0, 0]);
  if (hi) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      w.add(m.gunmetal, new THREE.BoxGeometry(0.012, 0.014, 0.05), [Math.cos(a) * 0.088, Math.sin(a) * 0.088, side * 0.048], [0, 0, a]); // cooling ribs
    }
    w.rod(m.gunmetal, [0.02, 0.04, side * 0.082], [front ? 0.1 : -0.12, front ? 0.1 : -0.09, side * 0.082], 0.008); // brake arm
  }
  if (!front) {
    w.add(m.steel, cylinder(0.078, 0.078, 0.007, hi ? 36 : 14), [0, 0, -0.07], [Math.PI / 2, 0, 0]); // rear sprocket
    if (hi) for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      w.add(m.steel, new THREE.BoxGeometry(0.01, 0.01, 0.007), [Math.cos(a) * 0.081, Math.sin(a) * 0.081, -0.07], [0, 0, a]);
    }
  }
  return w.build();
}

// ---------- the motorcycle ----------

function motorcycle(base, { detail, sideStand = true }) {
  return withDetail(detail, () => {
    const hi = detail >= 1;
    const k = motoKit(base);
    const m = { ...base, chrome: k.chrome };
    const b = builder({ turn: false, detail });
    const both = (draw) => [-1, 1].forEach(draw);
    const group = new THREE.Group();

    // ----- tank, seat, covers, tail -----
    const tank = [[-0.08, 0.8, 0.9, 0.07], [0.04, 0.77, 0.985, 0.125], [0.2, 0.76, 1.015, 0.15], [0.36, 0.775, 1.0, 0.135], [0.47, 0.81, 0.955, 0.09], [0.52, 0.85, 0.93, 0.045]];
    b.add(m.paint, hull(tank, { k: 2.8 }));
    both((s) => {
      b.add(k.knee, sphere(1, hi ? 24 : 10, hi ? 14 : 6).scale(0.085, 0.052, 0.012), [0.22, 0.86, s * 0.1445], [0, 0, -0.12]); // oval rubber knee pad
      b.add(m.chrome, torus(1, 0.035, 6, hi ? 36 : 14).scale(0.087, 0.054, 0.05), [0.22, 0.86, s * 0.1445], [0, 0, -0.12]);
      b.add(m.chrome, torus(0.02, 0.003, 6, 24), [0.1, 0.86, s * 0.131], [0, Math.PI / 2, 0]);
    });
    b.add(m.chrome, cylinder(0.036, 0.04, 0.012, hi ? 28 : 12), [0.2, 1.019, 0]); // filler cap
    b.add(m.gloss, cylinder(0.026, 0.026, 0.006, hi ? 20 : 10), [0.2, 1.026, 0]);
    b.rod(m.chrome, [0.2, 1.022, -0.036], [0.2, 1.022, -0.06], 0.004);

    const seat = [[-0.8, 0.83, 0.865, 0.07], [-0.74, 0.8, 0.875, 0.12], [-0.55, 0.775, 0.855, 0.15], [-0.3, 0.77, 0.85, 0.155], [-0.08, 0.78, 0.845, 0.14], [0.0, 0.8, 0.835, 0.1], [0.03, 0.81, 0.83, 0.05]];
    b.add(m.leather, hull(seat, { k: 2.8 }));
    both((s) => {
      b.add(m.chrome, tube(smooth(seat, 3).map(([x, low, high, half]) => [x, low + (high - low) * 0.2, s * (half + 0.002)]), 0.0032, 70));
      b.add(m.stitch, tube(smooth(seat.slice(1, 6), 3).map(([x, , high, half]) => [x, high - 0.005, s * half * 0.74]), 0.0016, 60));
    });
    for (let i = 0; i < (hi ? 6 : 0); i++) {
      const x = -0.72 + i * 0.12;
      b.add(m.gap, tube([[x, 0.842, -0.1], [x, 0.857, -0.04], [x, 0.86, 0], [x, 0.857, 0.04], [x, 0.842, 0.1]], 0.0017, 20));
    }
    b.add(m.gloss, hull([[-0.78, 0.74, 0.8, 0.07], [-0.55, 0.7, 0.78, 0.115], [-0.2, 0.7, 0.77, 0.12], [-0.02, 0.73, 0.78, 0.09]], { k: 3 })); // seat base

    // side covers: thin painted plates, a dark one for the tool box on the left
    both((s) => {
      const cover = hull([[-0.58, 0.62, 0.72, 0.008], [-0.5, 0.56, 0.745, 0.014], [-0.36, 0.5, 0.75, 0.017], [-0.24, 0.5, 0.74, 0.015], [-0.17, 0.57, 0.7, 0.008]], { k: 2.4 });
      cover.translate(0, 0, s * 0.13);
      b.add(m.paint, cover);
      b.add(m.chrome, tube(smooth([[-0.58, 0.67, 0.008], [-0.5, 0.645, 0.014], [-0.36, 0.625, 0.017], [-0.24, 0.62, 0.015], [-0.17, 0.635, 0.008]], 3).map(([x, y, h]) => [x, y, s * (0.13 + h + 0.001)]), 0.0022, 40)); // trim line
    });
    const tail = [[-1.0, 0.71, 0.77, 0.045], [-0.95, 0.68, 0.8, 0.095], [-0.8, 0.64, 0.81, 0.13], [-0.62, 0.62, 0.8, 0.135]];
    b.add(m.paint, hull(tail, { k: 3 }));
    b.add(m.chrome, tube([[-0.55, 0.862, -0.145], [-0.78, 0.905, -0.145], [-0.95, 0.885, -0.095], [-0.975, 0.885, 0], [-0.95, 0.885, 0.095], [-0.78, 0.905, 0.145], [-0.55, 0.862, 0.145]], 0.011, 64)); // grab rail
    b.add(m.paint, fender(REAR, R, 0.352, 0.28, 2.7, 0.078, 0.03));
    b.add(m.gloss, fender(REAR, R, 0.34, 0.3, 2.65, 0.07, 0.03));

    // tail lamp, indicators, reflectors, number plate holder
    b.add(m.chrome, torus(1, 0.07, 8, 36).scale(0.036, 0.036, 0.086), [-0.995, 0.745, 0], [0, Math.PI / 2, 0]);
    b.add(m.redLens, sphere(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.03, 0.03, 0.086), [-0.995, 0.745, 0], [0, 0, Math.PI / 2]);
    b.add(m.redGlow, sphere(0.014, 12, 8), [-0.99, 0.745, 0]);
    both((s) => {
      b.rod(m.gloss, [-0.93, 0.7, s * 0.1], [-0.97, 0.68, s * 0.17], 0.006);
      b.add(m.amberLens, sphere(1, 18, 12).scale(0.036, 0.026, 0.026), [-0.975, 0.68, s * 0.18]);
      b.add(m.gloss, cylinder(0.03, 0.03, 0.012, 14), [-0.955, 0.68, s * 0.18], [0, 0, Math.PI / 2]);
    });
    b.round(m.gloss, 0.012, 0.14, 0.23, -1.0, 0.585, 0, 0.005, [0, 0, -0.18]);
    b.add(m.gloss, tube([[-0.9, 0.66, 0], [-0.98, 0.62, 0], [-1.0, 0.56, 0]], 0.012, 20));
    b.add(m.redLens, sphere(1, 12, 8).scale(0.008, 0.012, 0.03), [-1.012, 0.49, 0]);

    // ----- frame, engine, gearing -----
    both((s) => {
      b.add(m.gloss, tube([[0.405, 0.93, s * 0.062], [0.33, 0.62, s * 0.065], [0.17, 0.36, s * 0.075], [-0.3, 0.29, s * 0.08], [-0.52, 0.46, s * 0.08], [-0.62, 0.7, s * 0.085]], 0.014, 60));
      b.add(m.gloss, tube([[-0.05, 0.76, s * 0.07], [-0.5, 0.75, s * 0.085], [-0.92, 0.79, s * 0.09]], 0.012, 40));
      // swing arm to the rear axle, with a cross brace
      b.add(m.gloss, tube([[-0.3, 0.31, s * 0.105], [-0.47, 0.315, s * 0.1], [REAR, R, s * 0.098]], 0.019, 30));
    });
    b.rod(m.gloss, [-0.36, 0.31, -0.105], [-0.36, 0.31, 0.105], 0.016);
    b.rod(m.gloss, [0.33, 0.62, -0.065], [0.33, 0.62, 0.065], 0.012);

    b.add(m.alloy, hull([[-0.3, 0.27, 0.43, 0.088], [-0.2, 0.24, 0.46, 0.102], [-0.02, 0.235, 0.46, 0.102], [0.12, 0.25, 0.44, 0.09], [0.2, 0.29, 0.41, 0.062]], { k: 2.6 })); // crankcase
    // cylinder, tilted forward, with cooling fins, head and plug
    const lean = -0.3;
    const up = V(Math.sin(0.3), Math.cos(0.3), 0);
    const at = (h) => V(0.075, 0.46, 0).addScaledVector(up, h);
    for (let i = 0; i < (hi ? 9 : 4); i++) {
      const p = at(0.02 + i * (hi ? 0.0185 : 0.042));
      b.add(m.gunmetal, cylinder(0.058 - i * 0.001, 0.058 - i * 0.001, hi ? 0.008 : 0.03, hi ? 24 : 12), p.toArray(), [0, 0, lean]);
    }
    b.add(m.gunmetal, cylinder(0.047, 0.047, 0.19, hi ? 20 : 10), at(0.1).toArray(), [0, 0, lean]); // barrel core
    for (let i = 0; i < (hi ? 5 : 2); i++) b.add(m.alloy, cylinder(0.064, 0.064, hi ? 0.008 : 0.025, hi ? 24 : 12), at(0.2 + i * (hi ? 0.018 : 0.04)).toArray(), [0, 0, lean]);
    b.add(m.alloy, cylinder(0.05, 0.056, 0.05, hi ? 20 : 10), at(0.31).toArray(), [0, 0, lean]); // head cover
    b.rod(m.gloss, at(0.33).toArray(), at(0.4).add(V(-0.02, 0, 0.0)).toArray(), 0.008); // plug cap
    b.add(m.gloss, cylinder(0.014, 0.014, 0.03, 10), at(0.42).add(V(-0.02, 0, 0)).toArray(), [0, 0, lean]);
    both((s) => {
      b.add(m.alloy, cylinder(s < 0 ? 0.078 : 0.062, s < 0 ? 0.078 : 0.062, 0.02, hi ? 32 : 14), [s < 0 ? -0.02 : -0.2, 0.37, s * 0.118], [Math.PI / 2, 0, 0]);
      b.add(m.chrome, torus(s < 0 ? 0.06 : 0.046, 0.004, 6, 28), [s < 0 ? -0.02 : -0.2, 0.37, s * 0.129]);
      if (hi) for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cx = s < 0 ? -0.02 : -0.2;
        b.add(m.chrome, cylinder(0.006, 0.006, 0.006, 8), [cx + Math.cos(a) * (s < 0 ? 0.068 : 0.052), 0.37 + Math.sin(a) * (s < 0 ? 0.068 : 0.052), s * 0.13], [Math.PI / 2, 0, 0]);
      }
    });
    // chain (left), front sprocket, chain guard
    b.add(m.steel, cylinder(0.036, 0.036, 0.008, hi ? 20 : 10), [-0.3, 0.31, -0.086], [Math.PI / 2, 0, 0]);
    b.add(m.steel, tube([[-0.3, 0.346, -0.086], [-0.64, 0.388, -0.086], [-0.716, 0.31, -0.086], [-0.64, 0.232, -0.086], [-0.3, 0.274, -0.086], [-0.264, 0.31, -0.086]], 0.0052, hi ? 60 : 18, true));
    b.add(m.gloss, tube([[-0.3, 0.372, -0.092], [-0.5, 0.396, -0.092], [-0.66, 0.416, -0.092]], 0.009, 18));
    // pedals and pegs
    b.rod(m.alloy, [-0.2, 0.33, -0.12], [-0.12, 0.3, -0.2], 0.008);
    b.add(m.rubber, cylinder(0.012, 0.012, 0.04, 8), [-0.115, 0.298, -0.205], [Math.PI / 2, 0, 0]);
    b.rod(m.alloy, [-0.3, 0.33, 0.12], [-0.42, 0.2, 0.2], 0.008);
    b.add(m.rubber, cylinder(0.014, 0.014, 0.03, 8), [-0.425, 0.195, 0.205], [Math.PI / 2, 0, 0]);
    b.rod(m.alloy, [-0.24, 0.285, 0.11], [-0.04, 0.23, 0.21], 0.009);
    b.round(m.rubber, 0.05, 0.012, 0.05, -0.03, 0.225, 0.215, 0.004);
    both((s) => {
      b.rod(m.chrome, [-0.02, 0.28, s * 0.11], [-0.02, 0.28, s * 0.245], 0.01);
      b.add(m.rubber, cylinder(0.017, 0.017, 0.075, 12), [-0.02, 0.28, s * 0.21], [Math.PI / 2, 0, 0]);
      b.rod(m.chrome, [-0.52, 0.34, s * 0.11], [-0.52, 0.34, s * 0.2], 0.008);
      b.add(m.rubber, cylinder(0.013, 0.013, 0.05, 10), [-0.52, 0.34, s * 0.185], [Math.PI / 2, 0, 0]);
    });

    // ----- exhaust (right) -----
    b.add(m.chrome, tube([[0.18, 0.55, 0.05], [0.23, 0.46, 0.14], [0.12, 0.3, 0.172], [-0.2, 0.235, 0.182], [-0.45, 0.28, 0.186]], 0.0215, 40));
    b.add(m.chrome, cylinder(0.03, 0.03, 0.026, 16), [0.183, 0.545, 0.05], [0, 0, 0.6]); // header flange nut
    const dir = V(-0.5, 0.09, 0).normalize();
    const can = lathe([[0.001, 0], [0.047, 0], [0.053, 0.02], [0.056, 0.45], [0.051, 0.5], [0.03, 0.512], [0.001, 0.512]].map(([r, y]) => new THREE.Vector2(r, y)), hi ? 40 : 14);
    can.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    b.add(m.silencer, can, [-0.45, 0.28, 0.186]);
    b.add(m.chrome, torus(0.056, 0.006, 8, 28), [-0.43, 0.282, 0.186], [0, Math.PI / 2 - 0.18, 0]);
    b.add(m.chrome, torus(0.053, 0.0045, 8, 28), [-0.64, 0.306, 0.186], [0, Math.PI / 2 - 0.18, 0]); // weld band
    b.add(m.gap, circle(0.03, 16), [-0.9525, 0.372, 0.186], [0, -Math.PI / 2 + 0.18, 0]); // tail opening
    b.add(m.chrome, cylinder(0.036, 0.04, 0.05, 20, 1, true), [-0.93, 0.366, 0.186], [0, 0, Math.PI / 2 + 0.18]); // tip
    b.add(m.chrome, tube([[-0.45, 0.278, 0.14], [-0.5, 0.36, 0.13], [-0.55, 0.43, 0.115]], 0.006, 16)); // stay

    // ----- rear suspension -----
    both((s) => {
      const foot = V(-0.605, 0.33, s * 0.122);
      const head = V(-0.49, 0.71, s * 0.116);
      b.rod(m.chrome, foot.toArray(), head.toArray(), 0.01);
      b.rod(m.gloss, foot.clone().lerp(head, 0.45).toArray(), head.toArray(), 0.02);
      const axis = head.clone().sub(foot).normalize();
      const across = axis.clone().cross(V(0, 0, 1)).normalize();
      const turns = hi ? 140 : 40;
      const coil = Array.from({ length: turns }, (_, i) => {
        const t = i / (turns - 1);
        const a = t * Math.PI * 2 * 9;
        return foot.clone().lerp(head, 0.06 + t * 0.7).addScaledVector(V(0, 0, 1), Math.cos(a) * 0.027).addScaledVector(across, Math.sin(a) * 0.027).toArray();
      });
      b.add(m.gloss, tube(coil, 0.0058, hi ? 200 : 60));
      for (const p of [foot, head]) b.add(m.steel, torus(0.015, 0.007, 8, 18), p.toArray(), [0, Math.PI / 2, 0]);
    });

    // ----- front end -----
    const top = V(0.385, 1.01, 0);
    const axle = V(FRONT, R, 0);
    const along = (t, z) => top.clone().lerp(axle, t).setZ(z);
    b.add(m.chrome, cylinder(0.03, 0.03, 0.05, 20), top.clone().add(V(0.0, -0.01, 0)).toArray(), [Math.PI / 2, 0, 0]); // upper yoke
    b.rod(m.gloss, [0.375, 1.0, -0.1], [0.375, 1.0, 0.1], 0.016);
    b.rod(m.gloss, [0.418, 0.89, -0.1], [0.418, 0.89, 0.1], 0.016); // lower yoke
    both((s) => {
      const z = s * 0.095;
      b.rod(m.chrome, along(0, z).toArray(), along(0.62, z).toArray(), 0.0155); // stanchion
      b.rod(m.gunmetal, along(0.5, z).toArray(), along(1, z).toArray(), 0.0215); // slider
      b.rod(m.rubber, along(0.14, z).toArray(), along(0.5, z).toArray(), 0.0245); // gaiter
      if (hi) for (let i = 0; i < 6; i++) {
        const p = along(0.16 + i * 0.058, z);
        b.add(m.rubber, torus(0.0255, 0.0042, 6, 18), p.toArray(), [Math.PI / 2, 0, 0.36], 'ZYX');
      }
      b.add(m.chrome, cylinder(0.025, 0.025, 0.02, 14), along(0.51, z).toArray(), [0, 0, 0.36]);
      b.add(m.gunmetal, cylinder(0.03, 0.03, 0.03, 14), along(1, z).toArray(), [Math.PI / 2, 0, 0]);
    });
    // headlamp bucket on brackets, chrome bezel, reflector bowl, lens
    both((s) => b.rod(m.gloss, [0.395, 0.985, s * 0.098], [0.53, 0.985, s * 0.083], 0.008));
    const bucket = lathe([[0.001, 0], [0.062, 0], [0.085, 0.03], [0.088, 0.07], [0.082, 0.11], [0.072, 0.135]].map(([r, h]) => new THREE.Vector2(r, h)), hi ? 40 : 16);
    b.add(m.gloss, bucket, [0.5, 0.985, 0], [0, 0, -Math.PI / 2]);
    b.add(m.chrome, torus(0.075, 0.0075, 10, hi ? 48 : 20), [0.636, 0.985, 0], [0, Math.PI / 2, 0]);
    b.add(k.bowl, lathe([[0.001, 0], [0.028, 0.012], [0.056, 0.042], [0.074, 0.084]].map(([r, h]) => new THREE.Vector2(r, h)), hi ? 36 : 16), [0.55, 0.985, 0], [0, 0, -Math.PI / 2]);
    b.add(k.bulb, sphere(0.018, 14, 10), [0.575, 0.985, 0]);
    b.add(m.lens, sphere(1, hi ? 44 : 18, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.082, 0.03, 0.082), [0.636, 0.985, 0], [0, 0, -Math.PI / 2]);
    both((s) => {
      b.rod(m.gloss, [0.53, 0.93, s * 0.085], [0.53, 0.89, s * 0.18], 0.006);
      b.add(m.gloss, cylinder(0.03, 0.03, 0.014, 14), [0.53, 0.89, s * 0.2], [Math.PI / 2, 0, 0]);
      b.add(m.amberLens, sphere(1, 18, 12).scale(0.03, 0.026, 0.034), [0.53, 0.89, s * 0.195]);
    });
    // front mudguard on stays
    b.add(m.paint, fender(FRONT, R, 0.345, 0.34, 2.75, 0.062, 0.028));
    both((s) => b.rod(m.gloss, along(0.9, s * 0.06).toArray(), [0.6, 0.6, s * 0.05], 0.007));

    // ----- handlebar, controls, mirrors, instruments -----
    b.add(m.chrome, tube([[0.345, 1.05, -0.37], [0.325, 1.075, -0.3], [0.31, 1.085, -0.12], [0.31, 1.085, 0.12], [0.325, 1.075, 0.3], [0.345, 1.05, 0.37]], 0.0115, 40));
    both((s) => {
      b.rod(m.rubber, [0.345, 1.05, s * 0.285], [0.345, 1.05, s * 0.375], 0.0185);
      b.add(m.rubber, cylinder(0.02, 0.02, 0.012, 12), [0.345, 1.05, s * 0.376], [Math.PI / 2, 0, 0]);
      b.round(m.gloss, 0.05, 0.045, 0.06, 0.32, 1.085, s * 0.245, 0.01); // switch cluster
      b.add(m.chrome, tube([[0.335, 1.08, s * 0.255], [0.385, 1.07, s * 0.31], [0.43, 1.062, s * 0.345]], 0.0045, 18)); // lever
      b.add(m.gloss, tube([[0.34, 1.07, s * 0.27], [0.45, 0.9, s * 0.13], [0.55, 0.6, s * 0.07], [FRONT - 0.02, 0.4, s * 0.075]], 0.0035, 30)); // cable
      // round mirror on a chrome stalk
      b.add(m.chrome, tube([[0.31, 1.09, s * 0.32], [0.285, 1.2, s * 0.34], [0.265, 1.3, s * 0.36], [0.26, 1.325, s * 0.37]], 0.0055, 20));
      b.add(m.gloss, cylinder(0.058, 0.058, 0.024, hi ? 28 : 12), [0.255, 1.345, s * 0.375], [0, 0, Math.PI / 2 - 0.15]);
      b.add(m.chrome, torus(0.057, 0.0045, 8, hi ? 32 : 14), [0.2445, 1.345, s * 0.375], [0, Math.PI / 2, -0.15], 'ZYX');
      b.add(m.mirror, circle(0.052, hi ? 32 : 14), [0.241, 1.345, s * 0.375], [0, -Math.PI / 2, -0.15], 'ZYX');
    });
    b.add(m.gloss, cylinder(0.055, 0.055, 0.045, hi ? 28 : 12), [0.428, 1.112, 0], [0, 0, 1.0]); // speedometer pod
    b.add(m.chrome, torus(0.054, 0.004, 8, hi ? 32 : 14), [0.4085, 1.1235, 0], [0, -Math.PI / 2, -0.57], 'ZYX');

    // ----- stand -----
    if (sideStand) {
      b.rod(m.gloss, [-0.12, 0.28, -0.11], [-0.22, 0.03, -0.31], 0.0135);
      b.round(m.rubber, 0.07, 0.016, 0.05, -0.23, 0.008, -0.322, 0.006);
    }
    // centre-stand lugs, frame brackets and the rear brake rod, so the underside is not empty
    b.rod(m.gloss, [-0.55, 0.34, 0.095], [-0.28, 0.27, 0.12], 0.0055);
    b.rod(m.steel, [-0.5, 0.2, 0.06], [-0.5, 0.2, -0.06], 0.01);

    const bike = b.build();
    group.add(bike);

    // wheels
    for (const [x, front, half] of [[FRONT, true, 0.045], [REAR, false, 0.055]]) {
      const w = wheel(m, k, { half, front, hi, detail });
      w.position.set(x, R, 0);
      group.add(w);
    }

    // flat, textured pieces: number plate, dial, side and tank lettering
    const flat = (map, width, height, position, facing, o = {}) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ map, roughness: 0.35, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...o }),
      );
      mesh.position.copy(position);
      mesh.lookAt(position.clone().add(facing));
      group.add(mesh);
      return mesh;
    };
    const plate = flat(plateTexture(['MH 12', 'RD 2025']), 0.2, 0.108, V(-1.0215, 0.586, 0), V(-1, 0.18, 0));
    plate.name = 'plate';
    if (hi) {
      const dial = dialTexture();
      flat(dial, 0.092, 0.092, V(0.4046, 1.1268, 0), V(-0.84, 0.54, 0), { emissive: '#ffffff', emissiveMap: dial, emissiveIntensity: 0.4 });
      const name = label('VAYU 110', 512, 96, '#E8ECEF', 'italic bold 66px sans-serif');
      for (const s of [-1, 1]) {
        flat(name, 0.13, 0.026, V(-0.36, 0.66, s * 0.1475), V(0, 0, s), { metalness: 0.7 });
        flat(label('VAYU', 256, 72, '#E8ECEF', 'italic bold 58px sans-serif'), 0.085, 0.024, V(0.3, 0.925, s * 0.1415), V(0.0, 0.1, s), { metalness: 0.7 });
      }
    }
    group.add(contactShadowsFor());
    return group;
  });
}

function contactShadowsFor() {
  const shadows = contactShadows({ front: FRONT, rear: REAR, tyreWidth: 0.12, body: 2.0, bodyWidth: 0.5 });
  shadows.position.y = 0.004;
  return shadows;
}

// ---------- variants and levels of detail ----------

/**
 * The distant copy: everything except the paint is baked into one vertex-coloured mesh, so a
 * bike far away costs three draw calls instead of thirty-odd.
 */
export function flatten(group, paintMaterial) {
  group.updateMatrixWorld(true);
  const paints = [].concat(paintMaterial);
  const paintParts = new Map(paints.map((p) => [p, []]));
  const otherParts = [];
  const decals = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (paintParts.has(o.material)) {
      paintParts.get(o.material).push(o);
      return;
    }
    if (o.material.transparent || o.name === 'plate') {
      decals.push(o);
      return;
    }
    otherParts.push(o);
  });
  const bake = (o, withColour) => {
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && !(withColour && name === 'color')) g.deleteAttribute(name);
    if (withColour) {
      // vertex colours (tyre tread) multiply the material colour, so bake the product
      const c = o.material.color || new THREE.Color('#888');
      const n = g.attributes.position.count;
      const old = g.attributes.color;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set(old ? [old.getX(i) * c.r, old.getY(i) * c.g, old.getZ(i) * c.b] : [c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    return g.index ? g.toNonIndexed() : g;
  };
  const out = new THREE.Group();
  const add = (parts, material, withColour) => {
    if (!parts.length) return null;
    const mesh = new THREE.Mesh(mergeGeometries(parts.map((o) => bake(o, withColour))), material);
    mesh.castShadow = false; // the contact shadow does the job from this distance
    out.add(mesh);
    return mesh;
  };
  for (const [material, parts] of paintParts) add(parts, material, false);
  add(otherParts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25 }), true);
  // keep decals (plate, contact shadow) as they are: they are cheap and carry their own textures
  for (const d of decals) {
    d.updateWorldMatrix(true, false);
    const kept = d.clone();
    kept.matrix.copy(d.matrixWorld).decompose(kept.position, kept.quaternion, kept.scale);
    kept.castShadow = false;
    out.add(kept);
  }
  return out;
}

const SCOOTER_COLOURS = ['#E8E6E0', '#7B8087', '#14151A', '#1F4E8C', '#2A6B5C', '#A4111D'];
const MOTORCYCLE_COLOURS = ['#14151A', '#A3182A', '#1B3F7A', '#4A4F57', '#6B1F28', '#E4E1D8'];
const PLATES = [['MH 12', 'AB 4821'], ['MH 14', 'KL 0377'], ['MH 12', 'PQ 9136'], ['MH 12', 'TC 2058'], ['MH 14', 'DX 7714'], ['MH 12', 'GN 5590'], ['MH 09', 'RK 1263'], ['MH 12', 'LS 3842'], ['MH 14', 'EV 6609'], ['MH 12', 'BW 4175'], ['MH 12', 'ZH 8036'], ['MH 42', 'AM 2917']];

/** copy a built bike, repainted and with its own number plate (geometry is shared) */
function variant(source, base, colour, lines, paintMaterial) {
  const copy = source.clone(true);
  const plate = plateTexture(lines);
  const paint = base.paintFor(colour, 0.42); // parked bikes are dustier at the sills, but not rusty
  copy.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === paintMaterial) o.material = paint;
    if (o.name === 'plate') {
      o.material = o.material.clone();
      o.material.map = plate;
    }
  });
  return copy;
}

export function createParkedBikes() {
  const base = getMaterials();
  const lamp = base.std('#E8EEF2', { roughness: 0.2 }); // headlamps are off when parked
  const levels = (build, paint = base.paint) => [build(1), flatten(build(0), paint)];
  const [scooterNear, scooterFar] = levels((detail) => createScooter(lamp, { detail, badge: 'ZEPHYR', plate: PLATES[0], sideStand: true, attachShadows: true }).group);
  const [bikeNear, bikeFar] = levels((detail) => motorcycle(base, { detail }));

  const make = (near, far, colour, lines) => {
    const lod = new THREE.LOD();
    lod.addLevel(variant(near, base, colour, lines, base.paint), 0);
    lod.addLevel(variant(far, base, colour, lines, base.paint), 16);
    lod.addLevel(new THREE.Object3D(), 110); // too small to see
    return lod;
  };
  const all = [];
  for (let i = 0; i < 12; i++) {
    const scooter = i % 2 === 0;
    all.push(scooter ? make(scooterNear, scooterFar, SCOOTER_COLOURS[(i / 2) | 0], PLATES[i]) : make(bikeNear, bikeFar, MOTORCYCLE_COLOURS[(i / 2) | 0], PLATES[i]));
  }
  let next = 0;
  return () => all[next++ % all.length].clone();
}

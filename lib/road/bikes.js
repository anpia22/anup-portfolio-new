// Parked two-wheelers: an Activa-style scooter and a commuter motorcycle.
// Drawn facing +x like the other vehicles; clones share geometry.
import * as THREE from 'three';
import { builder, materials } from './vehicles';

export function createParkedBikes() {
  const m = materials();
  const paints = new Map();
  const paint = (color) => {
    if (!paints.has(color)) {
      paints.set(color, new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 }));
    }
    return paints.get(color);
  };

  function handlebarAndLights(b, body, x, y) {
    b.rod(m.chrome, [x, y, -0.3], [x, y, 0.3], 0.018);
    for (const z of [-0.31, 0.31]) {
      b.rod(m.rubber, [x, y, z * 0.82], [x, y, z * 1.12], 0.027);
      b.rod(m.chrome, [x - 0.01, y + 0.02, z * 0.7], [x - 0.05, y + 0.2, z * 0.98], 0.008);
      b.add(m.trim, new THREE.SphereGeometry(0.05, 12, 10).scale(0.45, 0.8, 1.15), [x - 0.052, y + 0.22, z]);
    }
    b.add(body, new THREE.SphereGeometry(0.11, 18, 14).scale(1, 0.9, 1.05), [x + 0.03, y - 0.04, 0]);
    b.add(m.lamp, new THREE.SphereGeometry(0.07, 16, 12).scale(0.45, 0.85, 1.1), [x + 0.13, y - 0.04, 0]);
    for (const z of [-0.11, 0.11]) b.ball(m.amber, 0.025, x + 0.07, y - 0.08, z);
  }

  function scooter(color) {
    const b = builder();
    const body = paint(color);
    // rear body, floorboard and front apron in one side outline
    b.profile(body, (s) => {
      s.moveTo(-0.4, 0.3);
      s.quadraticCurveTo(-0.46, 0.52, -0.66, 0.52);
      s.quadraticCurveTo(-0.84, 0.52, -0.94, 0.68);
      s.quadraticCurveTo(-0.96, 0.82, -0.78, 0.82);
      s.lineTo(-0.14, 0.78);
      s.quadraticCurveTo(-0.02, 0.72, -0.04, 0.5);
      s.lineTo(0.02, 0.36);
      s.lineTo(0.36, 0.36);
      s.quadraticCurveTo(0.46, 0.4, 0.5, 0.58);
      s.lineTo(0.56, 0.98);
      s.quadraticCurveTo(0.62, 1.04, 0.68, 0.98);
      s.lineTo(0.66, 0.56);
      s.quadraticCurveTo(0.62, 0.3, 0.48, 0.26);
      s.lineTo(-0.4, 0.3);
    }, 0.34, 0.07);
    b.round(m.rubber, 0.46, 0.035, 0.32, 0.18, 0.39, 0, 0.012);
    for (const z of [-0.176, 0.176]) {
      b.round(m.chrome, 0.46, 0.022, 0.012, -0.46, 0.66, z, 0.005, [0, 0, 0.1]); // side panel strip
      b.round(m.trim, 0.3, 0.07, 0.02, -0.22, 0.42, z, 0.008); // lower cladding
    }
    b.round(m.trim, 0.06, 0.36, 0.2, 0.675, 0.74, 0, 0.025, [0, 0, 0.1]); // front apron vent
    b.add(body, new THREE.TorusGeometry(0.24, 0.045, 8, 20, Math.PI * 0.6), [-0.64, 0.27, 0], [0, 0, 0.7]); // rear mudguard
    b.round(m.trim, 0.78, 0.1, 0.3, -0.46, 0.86, 0, 0.045); // seat
    b.rod(m.chrome, [-0.82, 0.86, -0.15], [-0.96, 0.9, 0], 0.014);
    b.rod(m.chrome, [-0.82, 0.86, 0.15], [-0.96, 0.9, 0], 0.014);
    b.round(m.tail, 0.05, 0.07, 0.15, -0.97, 0.72, 0, 0.02);
    b.box(m.cream, 0.015, 0.1, 0.2, -0.93, 0.52, 0, [0, 0, -0.25]);
    for (const z of [-0.07, 0.07]) b.rod(m.chrome, [0.68, 0.28, z], [0.6, 0.98, z], 0.022);
    b.add(body, new THREE.TorusGeometry(0.25, 0.045, 8, 20, Math.PI * 0.8), [0.69, 0.27, 0], [0, 0, 0.2]);
    b.round(body, 0.16, 0.12, 0.2, 0.6, 1.02, 0, 0.05);
    handlebarAndLights(b, body, 0.6, 1.1);
    b.add(m.chrome, new THREE.CylinderGeometry(0.05, 0.06, 0.44, 12), [-0.62, 0.3, 0.19], [0, 0, Math.PI / 2 - 0.12]);
    b.rod(m.trim, [-0.05, 0.32, -0.1], [-0.12, 0.02, -0.27], 0.018); // side stand
    for (const x of [-0.64, 0.68]) b.wheel(m, x, 0, 0.19, 0.07);
    return b.build();
  }

  function motorcycle(color) {
    const b = builder();
    const body = paint(color);
    // tank and tail
    b.profile(body, (s) => {
      s.moveTo(-0.02, 0.74);
      s.quadraticCurveTo(0.02, 0.98, 0.26, 0.98);
      s.quadraticCurveTo(0.46, 0.96, 0.46, 0.78);
      s.quadraticCurveTo(0.24, 0.68, -0.02, 0.74);
    }, 0.28, 0.07);
    b.profile(body, (s) => {
      s.moveTo(-0.9, 0.84);
      s.quadraticCurveTo(-0.7, 0.86, -0.42, 0.78);
      s.lineTo(-0.1, 0.72);
      s.lineTo(-0.16, 0.56);
      s.quadraticCurveTo(-0.6, 0.66, -0.9, 0.84);
    }, 0.2, 0.03);
    b.round(m.trim, 0.66, 0.09, 0.22, -0.36, 0.85, 0, 0.04, [0, 0, -0.04]); // seat
    // engine with cooling fins, frame and exhaust
    b.round(m.trim, 0.34, 0.24, 0.22, 0.08, 0.46, 0, 0.07);
    for (let i = 0; i < 5; i++) b.box(m.chrome, 0.2, 0.016, 0.24, 0.13, 0.5 + i * 0.036, 0, [0, 0, -0.25]);
    b.add(m.chrome, new THREE.CylinderGeometry(0.09, 0.09, 0.26, 20), [-0.02, 0.4, 0], [Math.PI / 2, 0, 0]);
    b.rod(m.trim, [0.42, 0.86, 0], [0.2, 0.36, 0], 0.025);
    b.rod(m.trim, [-0.08, 0.72, 0], [0.04, 0.4, 0], 0.025);
    b.rod(m.chrome, [0.16, 0.34, 0.13], [-0.3, 0.3, 0.15], 0.024);
    b.add(m.chrome, new THREE.CylinderGeometry(0.045, 0.062, 0.52, 14), [-0.54, 0.34, 0.16], [0, 0, Math.PI / 2 - 0.16]);
    for (const z of [-0.12, 0.12]) {
      b.rod(m.chrome, [-0.66, 0.33, z], [-0.5, 0.78, z], 0.024); // rear shock
      b.rod(m.trim, [-0.66, 0.33, z], [-0.08, 0.44, z * 0.7], 0.022); // swing arm
      b.rod(m.chrome, [0.7, 0.33, z * 0.75], [0.48, 1.0, z * 0.75], 0.026); // fork
    }
    b.add(body, new THREE.TorusGeometry(0.34, 0.032, 8, 24, Math.PI * 0.62), [0.7, 0.33, 0], [0, 0, 0.55]);
    b.add(body, new THREE.TorusGeometry(0.35, 0.038, 8, 24, Math.PI * 0.66), [-0.66, 0.33, 0], [0, 0, 0.75]);
    b.round(m.tail, 0.05, 0.07, 0.12, -0.94, 0.82, 0, 0.02);
    b.box(m.cream, 0.015, 0.11, 0.2, -0.98, 0.68, 0);
    handlebarAndLights(b, body, 0.48, 1.06);
    b.rod(m.trim, [-0.12, 0.34, -0.1], [-0.2, 0.02, -0.28], 0.018);
    for (const x of [-0.66, 0.7]) b.wheel(m, x, 0, 0.27, 0.055);
    return b.build();
  }

  const colours = ['#1C4E8C', '#A61F26', '#17181A', '#DCD6CA', '#2E6B4A', '#5A5F68'];
  const models = colours.map((color, i) => (i % 2 ? motorcycle(color) : scooter(color)));
  const more = colours.map((color, i) => (i % 2 ? scooter(color) : motorcycle(color)));
  const all = [...models, ...more];
  let next = 0;
  return () => all[next++ % all.length].clone();
}

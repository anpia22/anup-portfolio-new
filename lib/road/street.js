// Street furniture: lamp posts, and festival bunting strung between them.
import * as THREE from 'three';
import { builder } from './vehicles';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMapIntensity: 0.6, ...o });

export const LAMP = { height: 6.6, reach: 1.7, stringHeight: 5.1 };

/**
 * Single-arm street light with an LED head. Drawn with the arm reaching toward -x,
 * so a post on the right of the road (local +x) leans over the carriageway.
 * `head` is the lens position, for a glow sprite.
 */
export function createStreetLamp() {
  const paint = std('#3B3F45', { roughness: 0.45, metalness: 0.55 });
  const galvanised = std('#8E9399', { roughness: 0.4, metalness: 0.8 });
  const concrete = std('#B5AEA4', { roughness: 0.95 });
  const lens = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFE7B8', emissiveIntensity: 1.6 });
  const b = builder({ turn: false });
  const H = LAMP.height;

  b.add(concrete, new THREE.CylinderGeometry(0.3, 0.34, 0.35, 16), [0, 0.17, 0]);
  b.add(paint, new THREE.CylinderGeometry(0.17, 0.2, 0.9, 16), [0, 0.8, 0]); // base door section
  b.box(galvanised, 0.02, 0.36, 0.14, 0.18, 0.8, 0); // access door
  b.add(paint, new THREE.CylinderGeometry(0.075, 0.13, H - 1.25, 16), [0, 1.25 + (H - 1.25) / 2, 0]);
  b.add(paint, new THREE.SphereGeometry(0.08, 12, 8), [0, H, 0]);

  // arm: one smooth curve from the top of the post out to the head, so they meet
  const end = new THREE.Vector3(-LAMP.reach, H + 0.45, 0);
  const arm = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, H - 0.5, 0),
    new THREE.Vector3(0, H + 0.35, 0),
    new THREE.Vector3(-LAMP.reach * 0.35, H + 0.5, 0),
    end,
  );
  b.add(paint, new THREE.TubeGeometry(arm, 24, 0.05, 10, false));
  b.add(paint, new THREE.SphereGeometry(0.05, 10, 8), [end.x, end.y, end.z]);

  // LED luminaire, fixed onto the arm's end and tilted slightly up
  const tilt = [0, 0, -0.08];
  const head = [end.x - 0.34, end.y - 0.02, 0];
  b.round(paint, 0.78, 0.13, 0.32, head[0], head[1], 0, 0.05, tilt);
  b.round(galvanised, 0.2, 0.08, 0.2, end.x - 0.02, end.y, 0, 0.03, tilt); // spigot clamp
  b.round(lens, 0.6, 0.02, 0.24, head[0] - 0.02, head[1] - 0.07, 0, 0.01, tilt);
  for (let i = 0; i < 5; i++) b.box(galvanised, 0.03, 0.03, 0.26, head[0] - 0.2 + i * 0.1, head[1] + 0.075, 0, tilt); // cooling fins

  return { group: b.build(), head: [head[0], head[1] - 0.12, 0] };
}

const COLOURS = ['#FF7A1A', '#FFD43B', '#2E9E5B', '#E23D6E', '#2D6FB7', '#F7F1E3'];
let flagMaterials = null;
let flagGeometry = null;

/**
 * Bunting tied between two posts at x = -half and x = +half (local), sagging in the middle.
 * Flags hang from the string by their top edge; animate `flags` by rotating about x.
 */
export function createBunting(half) {
  flagMaterials ??= COLOURS.map((color) => std(color, { roughness: 0.8, side: THREE.DoubleSide }));
  if (!flagGeometry) {
    // pennant with its top edge on the string (y = 0), hem folded slightly back
    flagGeometry = new THREE.BufferGeometry();
    flagGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.19, 0, 0, 0.19, 0, 0, 0, -0.46, 0.04, -0.19, 0, 0, 0.19, 0, 0, 0.19, -0.03, 0.01, -0.19, 0, 0, 0.19, -0.03, 0.01, -0.19, -0.03, 0.01], 3));
    flagGeometry.computeVertexNormals();
  }
  const y = LAMP.stringHeight;
  const sag = 0.85;
  const at = (x) => new THREE.Vector3(x, y - sag * (1 - (x / half) ** 2), 0);

  const group = new THREE.Group();
  const points = Array.from({ length: 25 }, (_, i) => at(-half + (i / 24) * 2 * half));
  const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.014, 5, false), std('#2B2826', { roughness: 0.9 }));
  group.add(string);
  // knots where the string is tied round each post
  for (const x of [-half, half]) {
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), string.material);
    knot.position.set(x, y, 0);
    knot.rotation.x = Math.PI / 2;
    group.add(knot);
  }

  const flags = [];
  const count = Math.round((half * 2) / 0.46);
  for (let i = 1; i < count; i++) {
    const x = -half + (i / count) * 2 * half;
    const p = at(x);
    const slope = (2 * sag * x) / (half * half); // dy/dx of the sag curve
    const holder = new THREE.Group();
    holder.position.copy(p);
    holder.rotation.z = Math.atan(slope); // top edge follows the string
    const flag = new THREE.Mesh(flagGeometry, flagMaterials[i % COLOURS.length]);
    flag.castShadow = true;
    holder.add(flag);
    group.add(holder);
    flags.push(flag);
  }
  return { group, flags };
}

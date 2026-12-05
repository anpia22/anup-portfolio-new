// Roadside hoardings that carry the skills. The text is read from the page's
// [data-crate] blocks, so page.tsx stays the only place the skills are written.
import * as THREE from 'three';
import { builder } from './vehicles';

const PRINT = [
  { background: '#C6F432', ink: '#111111' },
  { background: '#FF6B5B', ink: '#111111' },
  { background: '#5B8CFF', ink: '#111111' },
  { background: '#FFD43B', ink: '#111111' },
];
const DISPLAY = '"Space Grotesk Variable", "Space Grotesk", sans-serif';
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", monospace';

/** Read the skill groups the page renders. */
export function readSkills() {
  return [...document.querySelectorAll('[data-crate]')].map((block) => {
    const title = block.querySelector('b')?.textContent?.trim() ?? '';
    const rest = block.textContent.replace(title, '');
    return { title, items: rest.split(',').map((s) => s.trim()).filter(Boolean) };
  });
}

function drawPrint(g, W, H, { title, items }, index, total) {
  const { background, ink } = PRINT[index % PRINT.length];
  g.fillStyle = background;
  g.fillRect(0, 0, W, H);
  // printed sheen, light falloff toward the edges
  const light = g.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 0.9);
  light.addColorStop(0, 'rgba(255,255,255,.16)');
  light.addColorStop(1, 'rgba(0,0,0,.12)');
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);

  // tag
  g.font = `600 30px ${MONO}`;
  const tag = `SKILLS  ${String(index + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
  const tagWidth = g.measureText(tag).width + 40;
  g.fillStyle = ink;
  g.fillRect(56, 44, tagWidth, 52);
  g.fillStyle = background;
  g.textBaseline = 'middle';
  g.fillText(tag, 76, 71);

  // title
  g.fillStyle = ink;
  g.textBaseline = 'alphabetic';
  g.font = `700 128px ${DISPLAY}`;
  g.fillText(title.toUpperCase(), 50, 214, W - 100);

  // skills as chips, wrapped over the remaining space
  g.font = `600 36px ${MONO}`;
  let x = 56;
  let y = 252;
  const chipHeight = 62;
  for (const item of items) {
    const width = g.measureText(item).width + 44;
    if (x + width > W - 56) {
      x = 56;
      y += chipHeight + 20;
    }
    g.fillStyle = ink;
    g.fillRect(x + 6, y + 6, width, chipHeight);
    g.fillStyle = '#FFFFFF';
    g.fillRect(x, y, width, chipHeight);
    g.lineWidth = 4;
    g.strokeStyle = ink;
    g.strokeRect(x + 2, y + 2, width - 4, chipHeight - 4);
    g.fillStyle = ink;
    g.textBaseline = 'middle';
    g.fillText(item, x + 22, y + chipHeight / 2 + 2);
    x += width + 18;
  }

  // footer strip
  g.fillStyle = ink;
  g.fillRect(0, H - 58, W, 58);
  g.fillStyle = '#C6F432';
  g.font = `600 28px ${MONO}`;
  g.textBaseline = 'middle';
  g.fillText('Anup Ashtankar  ·  full-stack developer, Pune', 56, H - 28);

  // vinyl panel seams and road dust collected at the bottom
  g.fillStyle = 'rgba(0,0,0,.10)';
  for (let k = 1; k < 4; k++) g.fillRect((W * k) / 4, 0, 2, H);
  const dust = g.createLinearGradient(0, H * 0.55, 0, H);
  dust.addColorStop(0, 'rgba(90,70,50,0)');
  dust.addColorStop(1, 'rgba(90,70,50,.16)');
  g.fillStyle = dust;
  g.fillRect(0, 0, W, H);
}

function printMaterial(skill, index, total) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const paint = () => {
    drawPrint(g, canvas.width, canvas.height, skill, index, total);
    map.needsUpdate = true;
  };
  paint();
  // canvas text uses whichever font is ready; repaint once the page fonts arrive
  document.fonts?.ready.then(paint).catch(() => {});
  return new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.06, roughness: 0.55, envMapIntensity: 0.5 });
}

/**
 * A steel hoarding, facing +z. `bottom` is the height of the printed face's lower edge;
 * tall ones stand on a single pole (unipole), low ones on two.
 */
export function createHoarding(skill, index, total, { width, height, bottom }) {
  const steel = new THREE.MeshStandardMaterial({ color: '#3A3D42', roughness: 0.55, metalness: 0.6, envMapIntensity: 0.6 });
  const grey = new THREE.MeshStandardMaterial({ color: '#8E9094', roughness: 0.5, metalness: 0.7 });
  const concrete = new THREE.MeshStandardMaterial({ color: '#A9A39A', roughness: 0.95 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFF1C8', emissiveIntensity: 1.2 });

  const b = builder({ turn: false });
  const top = bottom + height;
  const mid = bottom + height / 2;

  // frame around the face and the box behind it
  b.box(steel, width + 0.3, 0.16, 0.32, 0, top + 0.08, -0.12);
  b.box(steel, width + 0.3, 0.16, 0.32, 0, bottom - 0.08, -0.12);
  for (const x of [-width / 2 - 0.08, width / 2 + 0.08]) b.box(steel, 0.16, height + 0.32, 0.32, x, mid, -0.12);
  b.box(steel, width, height, 0.12, 0, mid, -0.22);

  // truss on the back
  const bays = Math.round(width / 1.2);
  for (let i = 0; i <= bays; i++) {
    const x = -width / 2 + (i * width) / bays;
    b.rod(grey, [x, bottom, -0.55], [x, top, -0.55], 0.04);
    b.rod(grey, [x, bottom, -0.55], [x, bottom, -0.28], 0.03);
    b.rod(grey, [x, top, -0.55], [x, top, -0.28], 0.03);
    if (i < bays) b.rod(grey, [x, bottom, -0.55], [x + width / bays, top, -0.55], 0.03);
  }
  b.rod(grey, [-width / 2, mid, -0.55], [width / 2, mid, -0.55], 0.035);

  // service catwalk under the face, with a low rail
  b.box(steel, width + 0.4, 0.06, 0.8, 0, bottom - 0.42, 0.18);
  for (let i = 0; i <= 8; i++) b.rod(grey, [-width / 2 - 0.2 + (i * (width + 0.4)) / 8, bottom - 0.39, 0.56], [-width / 2 - 0.2 + (i * (width + 0.4)) / 8, bottom - 0.12, 0.56], 0.018);
  b.rod(grey, [-width / 2 - 0.2, bottom - 0.12, 0.56], [width / 2 + 0.2, bottom - 0.12, 0.56], 0.022);

  // floodlights on arms above the face
  for (let i = 0; i < 4; i++) {
    const x = -width / 2 + ((i + 0.5) * width) / 4;
    b.rod(steel, [x, top + 0.16, -0.1], [x, top + 0.55, 0.95], 0.03);
    b.round(steel, 0.42, 0.14, 0.26, x, top + 0.55, 1.0, 0.04, [-0.7, 0, 0]);
    b.box(lamp, 0.34, 0.02, 0.18, x, top + 0.49, 1.03, [-0.7, 0, 0]);
  }

  // support
  if (bottom > 6) {
    b.add(steel, new THREE.CylinderGeometry(0.3, 0.42, bottom - 0.4, 20), [0, (bottom - 0.4) / 2, -0.55]);
    b.box(steel, width * 0.7, 0.3, 0.4, 0, bottom - 0.42, -0.55);
    b.box(concrete, 1.6, 0.5, 1.6, 0, 0.25, -0.55);
    for (let y = 1; y < bottom - 1; y += 0.4) b.rod(grey, [-0.22, y, -0.2], [0.22, y, -0.2], 0.015); // ladder rungs
    for (const x of [-0.22, 0.22]) b.rod(grey, [x, 0.5, -0.2], [x, bottom - 0.5, -0.2], 0.02);
  } else {
    for (const x of [-width * 0.3, width * 0.3]) {
      b.add(steel, new THREE.CylinderGeometry(0.13, 0.16, bottom - 0.4, 14), [x, (bottom - 0.4) / 2, -0.4]);
      b.box(concrete, 0.7, 0.3, 0.7, x, 0.15, -0.4);
      b.rod(grey, [x, 0.8, -0.4], [x, bottom - 0.5, -0.9], 0.04); // back brace
    }
  }

  const group = b.build();
  const print = printMaterial(skill, index, total);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), print);
  face.position.set(0, mid, -0.09);
  face.castShadow = true;
  face.receiveShadow = true;
  group.add(face);
  return { group, print };
}

// Green Indian highway guide signs that carry the Experience timeline.
// Text is read from the page's Experience card, so page.tsx stays the single source.
import * as THREE from 'three';
import { builder } from './vehicles';

const DISPLAY = '"Space Grotesk Variable", "Space Grotesk", sans-serif';
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", monospace';

/** Read the jobs the page renders, oldest first (the card lists newest first). */
export function readJobs() {
  return [...document.querySelectorAll('#experience details')]
    .map((d) => {
      const summary = d.querySelector('summary');
      const company = summary?.querySelector('b')?.textContent.trim() ?? '';
      const period = summary?.querySelector('span')?.textContent.trim() ?? '';
      const role = (summary?.textContent ?? '').replace(company, '').replace(period, '').trim();
      const highlights = [...d.querySelectorAll('li')].map((li) => li.textContent.trim());
      return { company, role, period, highlights };
    })
    .reverse();
}

/** Lay out words into lines no wider than `width`. */
function wrap(g, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawSign(g, W, H, job, index, total, current) {
  const green = '#0E6B3B';
  g.fillStyle = green;
  g.fillRect(0, 0, W, H);
  // retroreflective sheeting: faint grain and a soft sheen
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  const sheen = g.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,.08)');
  sheen.addColorStop(1, 'rgba(0,0,0,.1)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#F4F4EE';
  g.lineWidth = 10;
  roundRect(g, 20, 20, W - 40, H - 40, 28);
  g.stroke();

  const left = 64;
  const right = W - 64;
  g.textBaseline = 'alphabetic';
  // shield with the stop number, like a route marker
  g.fillStyle = '#F4F4EE';
  roundRect(g, left, 56, 112, 84, 14);
  g.fill();
  g.fillStyle = green;
  g.font = `700 54px ${DISPLAY}`;
  g.textAlign = 'center';
  g.fillText(String(index + 1).padStart(2, '0'), left + 56, 118);
  g.textAlign = 'left';
  g.fillStyle = '#FFD43B';
  g.font = `600 34px ${MONO}`;
  g.fillText(job.period.toUpperCase(), left + 140, 112, right - left - 140 - (current ? 250 : 0));
  if (current) {
    g.fillStyle = '#C6F432';
    roundRect(g, right - 232, 66, 232, 62, 31);
    g.fill();
    g.fillStyle = '#111';
    g.font = `700 30px ${MONO}`;
    g.fillText('YOU ARE HERE', right - 210, 108);
  }

  g.fillStyle = '#FFFFFF';
  g.font = `700 104px ${DISPLAY}`;
  g.fillText(job.company, left, 250, right - left);
  g.font = `500 52px ${DISPLAY}`;
  g.fillStyle = '#E3F1E8';
  g.fillText(job.role, left, 320, right - left);

  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(left, 352, right - left, 4);

  // highlights as bullets, as many as fit
  g.font = `500 32px ${MONO}`;
  g.fillStyle = '#FFFFFF';
  let y = 408;
  for (const text of job.highlights) {
    const lines = wrap(g, text, right - left - 44);
    if (y + (lines.length - 1) * 42 > H - 70) break;
    g.fillStyle = '#FFD43B';
    g.fillRect(left, y - 20, 14, 14);
    g.fillStyle = '#FFFFFF';
    lines.forEach((line, k) => g.fillText(line, left + 36, y + k * 42));
    y += lines.length * 42 + 22;
  }
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.font = `600 26px ${MONO}`;
  g.textAlign = 'right';
  g.fillText(`MILESTONE ${index + 1} OF ${total}`, right, H - 46);
  g.textAlign = 'left';
}

function signMaterial(job, index, total, current, aspect) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = Math.round(1400 / aspect);
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const paint = () => {
    drawSign(g, canvas.width, canvas.height, job, index, total, current);
    map.needsUpdate = true;
  };
  paint();
  document.fonts?.ready.then(paint).catch(() => {});
  return new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.05, roughness: 0.45, envMapIntensity: 0.6 });
}

const steelMaterial = () => new THREE.MeshStandardMaterial({ color: '#9AA0A6', roughness: 0.35, metalness: 0.85, envMapIntensity: 0.8 });

function face(b, material, width, height, y, z) {
  const back = new THREE.MeshStandardMaterial({ color: '#8A9097', roughness: 0.5, metalness: 0.7 });
  b.round(back, width + 0.12, height + 0.12, 0.08, 0, y, z - 0.06, 0.04);
  for (const dy of [-height / 3, height / 3]) b.box(back, width - 0.4, 0.12, 0.12, 0, y + dy, z - 0.16); // stiffeners
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  plane.position.set(0, y, z - 0.015);
  plane.castShadow = plane.receiveShadow = true;
  return plane;
}

/** Roadside sign on two square posts, facing +z. */
export function createRoadsideSign(job, index, total, { width = 6.4, height = 4.2, bottom = 2.6 } = {}) {
  const steel = steelMaterial();
  const concrete = new THREE.MeshStandardMaterial({ color: '#B3ACA2', roughness: 0.95 });
  const b = builder({ turn: false });
  for (const x of [-width * 0.3, width * 0.3]) {
    b.box(concrete, 0.7, 0.25, 0.7, x, 0.12, -0.35);
    b.box(steel, 0.42, 0.04, 0.42, x, 0.27, -0.35);
    b.round(steel, 0.2, bottom + height - 0.1, 0.2, x, (bottom + height) / 2 + 0.2, -0.35, 0.03);
  }
  const material = signMaterial(job, index, total, false, width / height);
  const plane = face(b, material, width, height, bottom + height / 2, 0);
  const group = b.build();
  group.add(plane);
  return { group, print: material };
}

/** Overhead gantry spanning the road (local x), sign centred over the carriageway, facing +z. */
export function createGantrySign(job, index, total, { span = 13, width = 8.4, height = 4.4, clearance = 5.6 } = {}) {
  const steel = steelMaterial();
  const concrete = new THREE.MeshStandardMaterial({ color: '#B3ACA2', roughness: 0.95 });
  const b = builder({ turn: false });
  const top = clearance + height + 0.3;
  for (const x of [-span / 2, span / 2]) {
    b.box(concrete, 1.2, 0.5, 1.2, x, 0.25, -0.6);
    for (const z of [-0.95, -0.25]) b.add(steel, new THREE.CylinderGeometry(0.16, 0.18, top, 14), [x, top / 2 + 0.5, z]);
    for (let y = 1.4; y < top; y += 1.3) b.rod(steel, [x, y, -0.95], [x, y + 0.65, -0.25], 0.04); // lacing
  }
  // box truss across the road
  for (const y of [top - 0.2, top - 1.4]) {
    for (const z of [-0.95, -0.25]) b.rod(steel, [-span / 2, y + 0.5, z], [span / 2, y + 0.5, z], 0.08);
  }
  for (let x = -span / 2; x < span / 2 - 0.1; x += 1.1) {
    for (const z of [-0.95, -0.25]) b.rod(steel, [x, top - 0.9, z], [x + 1.1, top + 0.3, z], 0.035);
  }
  for (let x = -span / 2; x <= span / 2; x += 1.1) b.rod(steel, [x, top + 0.3, -0.95], [x, top + 0.3, -0.25], 0.03);
  for (const x of [-width * 0.3, width * 0.3]) b.rod(steel, [x, top - 0.9, -0.25], [x, clearance + height, -0.12], 0.05); // hangers
  const material = signMaterial(job, index, total, true, width / height);
  const plane = face(b, material, width, height, clearance + height / 2, 0);
  const group = b.build();
  group.add(plane);
  return { group, print: material };
}

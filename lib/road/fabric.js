// Cloth textures drawn on canvas: weave grain, checks, stripes, denim twill, kurta
// embroidery and saree prints with a zari border. Cached by kind and colours.
import * as THREE from 'three';

const cache = new Map();

function weave(g, s, strength = 0.06) {
  for (let y = 0; y < s; y += 2) {
    g.fillStyle = `rgba(0,0,0,${strength * (y % 4 ? 0.6 : 1)})`;
    g.fillRect(0, y, s, 1);
  }
  for (let x = 0; x < s; x += 2) {
    g.fillStyle = `rgba(255,255,255,${strength * 0.5})`;
    g.fillRect(x, 0, 1, s);
  }
  for (let i = 0; i < s * 6; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)';
    g.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5);
  }
}

const painters = {
  plain(g, s, [base]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    weave(g, s);
  },
  checks(g, s, [base, line, accent]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    g.globalAlpha = 0.55;
    g.fillStyle = line;
    for (let p = 0; p < s; p += 32) {
      g.fillRect(p, 0, 10, s);
      g.fillRect(0, p, s, 10);
    }
    g.fillStyle = accent;
    for (let p = 16; p < s; p += 64) {
      g.fillRect(p, 0, 3, s);
      g.fillRect(0, p, s, 3);
    }
    g.globalAlpha = 1;
    weave(g, s, 0.05);
  },
  stripes(g, s, [base, line]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    g.fillStyle = line;
    for (let x = 0; x < s; x += 16) g.fillRect(x, 0, 4, s);
    weave(g, s, 0.05);
  },
  denim(g, s, [base]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    g.lineWidth = 1.4;
    for (let k = -s; k < s * 2; k += 3) {
      g.strokeStyle = k % 6 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,10,.16)';
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + s * 0.4, s);
      g.stroke();
    }
    // fades at the thighs and knees
    for (const y of [0.3, 0.7]) {
      const fade = g.createRadialGradient(s / 2, s * y, 0, s / 2, s * y, s * 0.35);
      fade.addColorStop(0, 'rgba(210,225,245,.22)');
      fade.addColorStop(1, 'rgba(210,225,245,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, s, s);
    }
  },
  kurta(g, s, [base, thread]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    weave(g, s, 0.04);
    // embroidered yoke near the neckline (top of the texture) and a hem band
    g.fillStyle = thread;
    for (let x = 4; x < s; x += 14) {
      g.beginPath();
      g.arc(x, 18, 4, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 1, 26, 2, 10);
    }
    g.fillRect(0, 42, s, 3);
    g.fillRect(0, s - 14, s, 4);
  },
  saree(g, s, [base, motif, border]) {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    weave(g, s, 0.04);
    g.fillStyle = motif;
    for (let y = 20; y < s - 60; y += 34) {
      for (let x = (y / 34) % 2 ? 0 : 17; x < s; x += 34) {
        // small paisley: a teardrop
        g.beginPath();
        g.ellipse(x, y, 5, 8, 0.6, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(x + 4, y + 7, 2.5, 0, Math.PI * 2);
        g.fill();
      }
    }
    // zari border at the hem (bottom of the texture)
    g.fillStyle = border;
    g.fillRect(0, s - 54, s, 46);
    g.fillStyle = 'rgba(255,240,180,.75)';
    for (let x = 0; x < s; x += 12) g.fillRect(x, s - 44, 6, 6);
    g.fillRect(0, s - 54, s, 3);
    g.fillRect(0, s - 11, s, 3);
  },
};

/** A cloth material. kind: plain | checks | stripes | denim | kurta | saree. */
export function cloth(kind, colours, { repeat = [3, 1], roughness = 0.85 } = {}) {
  const key = `${kind}:${colours.join(',')}:${repeat}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  painters[kind](canvas.getContext('2d'), 256, colours);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(...repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, roughness, envMapIntensity: 0.4 });
  cache.set(key, material);
  return material;
}

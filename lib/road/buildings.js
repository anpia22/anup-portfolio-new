// Pune street buildings: painted facade textures plus real depth on the roadside houses
// (sunshades, balconies, shopfronts, roofs). Geometry is merged per material and per
// stretch of road, so the street stays cheap to draw.
import * as THREE from 'three';
import { builder } from './vehicles';

const FLOOR = 3.2;
const CELL = 3.2; // one texture cell: one floor, two windows

const PALETTE = [
  { wall: '#DDB49C', frame: '#EFE4D6', shutter: '#7C4632' },
  { wall: '#E9D3B4', frame: '#F7F4EE', shutter: '#4F6E63' },
  { wall: '#C98F78', frame: '#EBDCCD', shutter: '#5C4238' },
  { wall: '#E4C3A6', frame: '#F6EFE4', shutter: '#9C5532' },
  { wall: '#BFC6C4', frame: '#F1EEE8', shutter: '#42596B' },
];

function canvasTexture(width, height, paint, colour = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const rect = (g, colour, x, y, w, h) => {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
};

function speckle(g, w, h, count, colours, size) {
  for (let i = 0; i < count; i++) {
    const s = 0.5 + Math.random() * size;
    rect(g, colours[i % colours.length], Math.random() * w, Math.random() * h, s, s);
  }
}

// Window openings inside a 512px cell. Windows are centred at 1/4 and 3/4.
const WINDOW = { top: 140, height: 220, width: 132, centres: [128, 384] };

function facade({ wall, frame, shutter }, seed) {
  const map = canvasTexture(512, 512, (g) => {
    rect(g, wall, 0, 0, 512, 512);
    // paint fades and ages unevenly: big soft patches, lighter and darker
    for (let k = 0; k < 14; k++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = 50 + Math.random() * 130, light = k % 2;
      const patch = g.createRadialGradient(x, y, 0, x, y, r);
      const c = light ? '255,245,230' : '70,50,38';
      patch.addColorStop(0, `rgba(${c},${light ? 0.1 : 0.12})`);
      patch.addColorStop(1, `rgba(${c},0)`);
      rect(g, patch, x - r, y - r, r * 2, r * 2);
    }
    speckle(g, 512, 512, 9000, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.07)', 'rgba(90,70,50,.07)'], 2.5);
    // monsoon streaks and floor slab
    for (let k = 0; k < 22; k++) {
      const x = Math.random() * 512;
      const y = Math.random() * 300;
      const length = 60 + Math.random() * 180;
      const gradient = g.createLinearGradient(0, y, 0, y + length);
      gradient.addColorStop(0, 'rgba(60,45,35,.15)');
      gradient.addColorStop(1, 'rgba(60,45,35,0)');
      rect(g, gradient, x, y, 3 + Math.random() * 12, length);
    }
    // peeling paint, with plaster showing underneath, and hairline cracks
    for (let k = 0; k < 5; k++) {
      const x = Math.random() * 512, y = 40 + Math.random() * 420, r = 8 + Math.random() * 22;
      g.beginPath();
      for (let a = 0; a < 11; a++) {
        const t = (a / 11) * Math.PI * 2, rr = r * (0.45 + Math.random() * 0.9);
        g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr * 0.8);
      }
      g.closePath();
      g.fillStyle = 'rgba(188,170,150,.28)';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = 'rgba(60,40,30,.14)';
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,30,25,.4)';
    g.lineWidth = 1.1;
    for (let k = 0; k < 6; k++) {
      let x = Math.random() * 512, y = Math.random() * 400;
      g.beginPath();
      g.moveTo(x, y);
      for (let n = 0; n < 8; n++) {
        x += (Math.random() - 0.5) * 14;
        y += 6 + Math.random() * 12;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    rect(g, frame, 0, 0, 512, 22);
    rect(g, 'rgba(0,0,0,.28)', 0, 22, 512, 8);

    WINDOW.centres.forEach((cx, i) => {
      const { top, height, width } = WINDOW;
      const x = cx - width / 2;
      const lit = (seed + i) % 4 === 0;
      rect(g, 'rgba(0,0,0,.3)', x - 14, top - 14, width + 28, height + 30); // recess shadow
      rect(g, frame, x - 10, top - 12, width + 20, height + 22);
      const glass = g.createLinearGradient(x, top, x + width, top + height);
      glass.addColorStop(0, lit ? '#F6D48F' : '#6F8298');
      glass.addColorStop(0.55, lit ? '#C68E4A' : '#2B3745');
      glass.addColorStop(1, lit ? '#8E6234' : '#161D27');
      rect(g, glass, x, top, width, height);
      if ((seed + i) % 3 === 1) rect(g, 'rgba(214,196,170,.7)', x, top, width * 0.42, height); // curtain
      rect(g, shutter, cx - 4, top, 8, height);
      rect(g, shutter, x, top + 62, width, 7);
      // iron grill, as on most Indian windows
      g.strokeStyle = 'rgba(30,26,24,.75)';
      g.lineWidth = 2.5;
      for (let gx = x + 12; gx < x + width; gx += 18) g.strokeRect(gx, top, 0.1, height);
      for (let gy = top + 36; gy < top + height; gy += 56) g.strokeRect(x, gy, width, 0.1);
      rect(g, frame, x - 18, top + height + 8, width + 36, 14); // sill
      rect(g, 'rgba(0,0,0,.22)', x - 16, top + height + 22, width + 32, 10);
      // rain runs down from the sill
      for (let d = 0; d < 5; d++) {
        const dx = x - 8 + Math.random() * (width + 16), len = 50 + Math.random() * 90, y0 = top + height + 32;
        const drip = g.createLinearGradient(0, y0, 0, y0 + len);
        drip.addColorStop(0, 'rgba(55,40,30,.3)');
        drip.addColorStop(1, 'rgba(55,40,30,0)');
        rect(g, drip, dx, y0, 3 + Math.random() * 6, len);
      }
    });
  });

  const bump = canvasTexture(256, 256, (g) => {
    rect(g, '#808080', 0, 0, 256, 256);
    speckle(g, 256, 256, 2500, ['#767676', '#8a8a8a'], 2);
    rect(g, '#c8c8c8', 0, 0, 256, 11);
    for (const cx of WINDOW.centres) {
      const x = (cx - WINDOW.width / 2) / 2;
      const y = WINDOW.top / 2;
      rect(g, '#d0d0d0', x - 5, y - 6, WINDOW.width / 2 + 10, WINDOW.height / 2 + 11);
      rect(g, '#383838', x, y, WINDOW.width / 2, WINDOW.height / 2);
      rect(g, '#e8e8e8', x - 9, y + WINDOW.height / 2 + 4, WINDOW.width / 2 + 18, 7);
    }
  }, false);

  return withRooms(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 0.86, envMapIntensity: 0.45 }));
}

/**
 * Interior mapping: a ray is traced into an imaginary room behind each window, so windows
 * have depth that shifts as the camera moves. The painted frames and iron grills stay on top.
 */
function withRooms(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vRoomPos;\nvarying vec3 vRoomNormal;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        mat4 roomMatrix = modelMatrix;
        #ifdef USE_INSTANCING
          roomMatrix = modelMatrix * instanceMatrix;
        #endif
        vRoomPos = (roomMatrix * vec4(transformed, 1.0)).xyz;
        vRoomNormal = normalize(mat3(roomMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vRoomPos;
        varying vec3 vRoomNormal;
        float roomHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
        void main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float roomMask = 0.0;
        vec3 roomLight = vec3(0.0);
        if (abs(vRoomNormal.y) < 0.5) {
          vec2 cell = floor(vMapUv);
          vec2 f = fract(vMapUv);
          // two windows per cell, centred a quarter and three quarters across
          float half_ = step(0.5, f.x);
          vec2 p = vec2((f.x - (0.25 + 0.5 * half_)) / 0.122, ((1.0 - f.y) - 0.488) / 0.206);
          if (abs(p.x) < 1.0 && abs(p.y) < 1.0) {
            vec3 N = normalize(vRoomNormal);
            vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
            vec3 view = normalize(vRoomPos - cameraPosition);
            // ray in window units: x across, y up, z into the room
            vec3 ray = vec3(dot(view, T) / 0.39, view.y / 0.66, max(-dot(view, N), 0.04) / 0.9);
            vec3 start = vec3(p.x, -p.y, 0.0);
            vec3 t = (vec3(sign(ray.x), sign(ray.y), 1.0) * vec3(1.35, 1.2, 1.0) - start * vec3(1.0, 1.0, 1.0)) / ray;
            t.z = (1.9 - start.z) / ray.z;
            float hit = min(min(t.x, t.y), t.z);
            vec3 at = start + ray * hit;
            float seed = roomHash(cell * 7.0 + half_ * 3.0 + floor(vRoomPos.xz * 0.12));
            vec3 wall = mix(vec3(0.34, 0.27, 0.2), vec3(0.2, 0.25, 0.3), step(0.5, fract(seed * 7.0)));
            vec3 inside = wall;
            if (hit == t.y) inside = at.y < 0.0 ? wall * 0.45 : wall * 1.25; // floor and ceiling
            else if (hit == t.x) inside = wall * 0.7;
            else {
              // furniture, a picture and a doorway on the back wall
              if (at.y < -0.45 && abs(at.x - (seed - 0.5)) < 0.7) inside = wall * 0.35;
              if (abs(at.x + (seed - 0.5) * 1.4) < 0.3 && abs(at.y - 0.25) < 0.22) inside = vec3(0.45, 0.2, 0.12) + seed * 0.2;
              if (abs(at.x - 0.85) < 0.28 && at.y < 0.35) inside = wall * 0.22;
            }
            inside *= 1.0 - 0.22 * at.z; // darker further back
            float lit = step(0.72, seed);
            // curtain drawn part way on some windows
            float curtain = step(0.55, fract(seed * 13.0)) * step(p.x, -1.0 + 1.1 * fract(seed * 5.0));
            inside = mix(inside, mix(vec3(0.5, 0.2, 0.18), vec3(0.62, 0.55, 0.4), step(0.5, fract(seed * 3.0))) * (0.85 + 0.15 * sin(p.x * 40.0)), curtain);
            // keep the frame, mullion and grill painted on the texture
            float bars = smoothstep(0.02, 0.1, abs(p.x)) * smoothstep(0.015, 0.05, abs(p.y + 0.44));
            float grill = min(abs(fract((p.x + 1.0) * 3.6) - 0.5), abs(fract((p.y + 1.0) * 1.95) - 0.5));
            bars *= smoothstep(0.015, 0.06, grill);
            roomMask = bars * (1.0 - smoothstep(0.9, 1.0, max(abs(p.x), abs(p.y))));
            roomLight = inside * mix(0.25, 1.0, lit) * vec3(1.5, 1.15, 0.7);
            // faint sky reflection across the glass
            inside += vec3(0.1, 0.13, 0.18) * smoothstep(0.2, 1.0, p.x - p.y * 0.8) * (1.0 - lit * 0.6);
            diffuseColor.rgb = mix(diffuseColor.rgb, inside, roomMask);
          }
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += roomLight * roomMask * 0.8;');
  };
  material.customProgramCacheKey = () => 'rooms';
  return material;
}

/** One wall material per colour scheme. */
export const createFacades = () => PALETTE.map(facade);

/** A box for instanced background blocks: whole windows across, one cell per floor. */
export function blockGeometry(width, floors) {
  const geometry = new THREE.BoxGeometry(width, floors * FLOOR, width);
  const uv = geometry.attributes.uv;
  const bays = Math.round(width / CELL);
  for (let i = 0; i < uv.count; i++) {
    if (i >= 8 && i < 16) continue; // top and bottom faces keep one roof texture
    uv.setXY(i, uv.getX(i) * bays, uv.getY(i) * floors);
  }
  geometry.translate(0, (floors * FLOOR) / 2, 0);
  return geometry;
}

// made-up shop names, not based on any real business
const SHOPS = [
  ['चांदणी चहा', '#8E1B1B'],
  ['नवरंग किराणा', '#14532D'],
  ['PALASH MEDICOS', '#0F4C81'],
  ['मधुबन स्वीट्स', '#9A3412'],
  ['FIXPOINT MOBILES', '#312E81'],
  ['रंगरेखा साडी', '#831843'],
  ['VADA CORNER', '#854D0E'],
  ['BYTE CAFE', '#1F2937'],
];

function createShopMaterials() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, envMapIntensity: 0.5, ...o });

  const shutter = canvasTexture(128, 256, (g) => {
    rect(g, '#9A9DA2', 0, 0, 128, 256);
    for (let y = 0; y < 256; y += 12) {
      rect(g, '#C3C6CB', 0, y, 128, 4);
      rect(g, '#5F6267', 0, y + 9, 128, 3);
    }
    speckle(g, 128, 256, 600, ['rgba(90,60,40,.18)'], 3);
  });

  const interior = canvasTexture(256, 256, (g) => {
    rect(g, '#2A201A', 0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      rect(g, '#7A5B40', 0, 44 + row * 52, 256, 5);
      for (let x = 6; x < 250; x += 17) {
        const colour = ['#D9483B', '#E8B23A', '#3F8F6B', '#3B74B9', '#E7E0D2'][(x + row * 7) % 5];
        rect(g, colour, x, 16 + row * 52 + (x % 3) * 4, 12, 28 - (x % 3) * 4);
      }
    }
    const light = g.createLinearGradient(0, 0, 0, 256);
    light.addColorStop(0, 'rgba(255,214,140,.35)');
    light.addColorStop(1, 'rgba(0,0,0,.35)');
    rect(g, light, 0, 0, 256, 256);
  });

  // printed packaging: a label band with lines of print and a logo, so stock is not plain colour
  const packaging = (colour) =>
    canvasTexture(64, 64, (g) => {
      rect(g, colour, 0, 0, 64, 64);
      rect(g, 'rgba(255,255,255,.9)', 0, 20, 64, 22);
      rect(g, 'rgba(0,0,0,.7)', 6, 26, 34, 3);
      rect(g, 'rgba(0,0,0,.5)', 6, 33, 24, 2);
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.beginPath();
      g.arc(50, 31, 6, 0, 7);
      g.fill();
      rect(g, 'rgba(0,0,0,.25)', 0, 0, 64, 5);
      rect(g, 'rgba(0,0,0,.25)', 0, 58, 64, 6);
    });
  const crispsBag = (colour) =>
    canvasTexture(64, 96, (g) => {
      rect(g, colour, 0, 0, 64, 96);
      rect(g, 'rgba(0,0,0,.2)', 0, 0, 64, 8);
      rect(g, 'rgba(0,0,0,.2)', 0, 88, 64, 8);
      g.fillStyle = '#FFF4D6';
      g.beginPath();
      g.ellipse(32, 48, 22, 16, 0, 0, 7);
      g.fill();
      rect(g, 'rgba(180,30,20,.85)', 16, 44, 32, 6);
      rect(g, 'rgba(120,20,15,.7)', 20, 54, 24, 3);
    });

  const signs = SHOPS.map(([name, background]) => {
    const map = canvasTexture(512, 96, (g) => {
      rect(g, background, 0, 0, 512, 96);
      g.strokeStyle = '#F4D58D';
      g.lineWidth = 5;
      g.strokeRect(7, 7, 498, 82);
      g.fillStyle = '#FFF6E0';
      g.font = 'bold 52px "Nirmala UI", "Noto Sans Devanagari", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, 256, 51, 470);
    });
    return std('#ffffff', { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 });
  });

  const awnings = ['#B3362D', '#1F6AA5', '#2F7D4F', '#C77D1E'].map((colour) =>
    std('#ffffff', {
      map: canvasTexture(128, 32, (g) => {
        for (let x = 0; x < 128; x += 32) {
          rect(g, colour, x, 0, 16, 32);
          rect(g, '#EDE6D8', x + 16, 0, 16, 32);
        }
      }),
      side: THREE.DoubleSide,
    }),
  );

  const tiles = canvasTexture(256, 256, (g) => {
    rect(g, '#9E4A32', 0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let x = -16; x < 256; x += 32) {
        const px = x + (row % 2) * 16;
        rect(g, ['#AE5438', '#9A462E', '#B96042'][(row + x) % 3 === 0 ? 0 : Math.abs(x / 32) % 3 | 0], px + 2, row * 32, 28, 28);
        rect(g, 'rgba(255,220,190,.25)', px + 11, row * 32, 8, 28);
      }
      rect(g, 'rgba(40,15,8,.55)', 0, row * 32 + 28, 256, 4);
    }
    speckle(g, 256, 256, 1500, ['rgba(0,0,0,.18)', 'rgba(110,120,80,.18)'], 3);
  });
  tiles.repeat.set(16, 3);

  return {
    signs,
    awnings,
    shutter: std('#ffffff', { map: shutter, bumpMap: shutter, bumpScale: 1.5, roughness: 0.5, metalness: 0.45 }),
    interior: std('#ffffff', { map: interior, emissive: '#ffffff', emissiveMap: interior, emissiveIntensity: 0.25 }),
    tiles: std('#ffffff', { map: tiles, bumpMap: tiles, bumpScale: 2, roughness: 0.75 }),
    trim: std('#E9DFD0', { roughness: 0.85 }),
    plinth: std('#8B8178', { roughness: 0.9 }),
    roof: std('#9C9288', { roughness: 0.95 }),
    iron: std('#2C2A2B', { roughness: 0.55, metalness: 0.5 }),
    steel: std('#AEB3B8', { roughness: 0.4, metalness: 0.8 }),
    tank: std('#1E1E21', { roughness: 0.45 }),
    unit: std('#E4E2DC', { roughness: 0.5 }),
    wood: std('#5C3B25', { roughness: 0.7 }),
    laundry: ['#C9443B', '#3E6FA8', '#E8E2D0', '#D9A23A'].map((c) => std(c, { side: THREE.DoubleSide })),
    // stock: packets, tins and bottles in shop colours
    stock: ['#D9483B', '#E8B23A', '#3F8F6B', '#3B74B9', '#F1ECE0', '#7A3E8E', '#E86A2C'].map((c) => std('#ffffff', { map: packaging(c), roughness: 0.45 })),
    packets: ['#F2C230', '#D93B2B', '#2E7BCF', '#3FA34D'].map((c) => std('#ffffff', { map: crispsBag(c), roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide })),
    produce: ['#C8321F', '#7B3A6A', '#E8C547', '#5E8F2F'].map((c) => std(c, { roughness: 0.55 })),
    crate: std('#9A7048', { roughness: 0.85 }),
    tube: std('#FFFFFF', { emissive: '#F4FBFF', emissiveIntensity: 1.5 }),
    step: std('#9F978D', { roughness: 0.95 }),
    jar: std('#E4EEF2', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, envMapIntensity: 1.4 }),
  };
}

/** plane for one wall, textured with whole windows */
function wallGeometry(length, floors) {
  const bays = Math.max(1, Math.round(length / CELL));
  const geometry = new THREE.PlaneGeometry(length, floors * FLOOR);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * bays, uv.getY(i) * floors);
  return { geometry, bays };
}

function house(b, m, facades, { w, d, floors, side, seed }, keepers) {
  const wall = facades[seed % facades.length];
  const h = floors * FLOOR;
  const front = -side; // local x direction that faces the road
  const faceX = (front * w) / 2;
  const turnY = (front * Math.PI) / 2;

  // four walls and the roof slab
  const long = wallGeometry(d, floors);
  b.add(wall, long.geometry, [faceX, h / 2, 0], [0, turnY, 0]);
  b.add(wall, wallGeometry(d, floors).geometry, [-faceX, h / 2, 0], [0, -turnY, 0]);
  b.add(wall, wallGeometry(w, floors).geometry, [0, h / 2, d / 2]);
  b.add(wall, wallGeometry(w, floors).geometry, [0, h / 2, -d / 2], [0, Math.PI, 0]);
  b.box(m.roof, w - 0.05, 0.1, d - 0.05, 0, h - 0.03, 0);
  b.box(m.plinth, w + 0.24, 0.3, d + 0.24, 0, 0.15, 0);
  for (let floor = 1; floor <= floors; floor++) b.box(m.trim, w + 0.16, 0.14, d + 0.16, 0, floor * FLOOR - 0.07, 0);
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d / 2, d / 2]) b.box(m.trim, 0.22, h, 0.22, x, h / 2, z); // corner columns
  }

  // upper floors facing the road: balconies and sunshades lined up with the windows
  const bay = d / long.bays;
  for (let floor = 1; floor < floors; floor++) {
    const base = floor * FLOOR;
    for (let i = 0; i < long.bays * 2; i++) {
      const z = -d / 2 + (i + 0.5) * (bay / 2);
      const windowWidth = (bay * WINDOW.width) / 512;
      const balcony = (i + floor + seed) % 3 === 0;
      b.box(m.trim, 0.5, 0.08, windowWidth + 0.35, faceX + front * 0.25, base + FLOOR * 0.755, z); // chajja
      if (balcony) {
        const out = faceX + front * 0.92;
        const span = Math.min(bay / 2, windowWidth + 0.6);
        b.box(m.trim, 0.95, 0.12, span, faceX + front * 0.47, base + 0.06, z);
        b.box(m.iron, 0.06, 0.06, span, out, base + 1.05, z);
        for (let p = 0; p <= 8; p++) b.box(m.iron, 0.03, 0.95, 0.03, out, base + 0.58, z - span / 2 + (p * span) / 8);
        for (const end of [-span / 2, span / 2]) b.box(m.iron, 0.9, 0.05, 0.04, faceX + front * 0.47, base + 1.05, z + end);
        if ((i + seed) % 2 === 0) {
          const cloth = m.laundry[(i + floor) % m.laundry.length];
          b.add(cloth, new THREE.PlaneGeometry(span * 0.4, 0.55), [out + front * 0.05, base + 0.78, z], [0, turnY, 0]);
        }
      } else if ((i * 5 + floor + seed) % 7 === 0) {
        b.round(m.unit, 0.26, 0.4, 0.72, faceX + front * 0.14, base + 0.62, z, 0.04); // air conditioner
        b.box(m.iron, 0.02, 0.28, 0.5, faceX + front * 0.28, base + 0.62, z);
      }
    }
  }
  b.rod(m.steel, [faceX + front * 0.1, 0.3, d / 2 - 0.35], [faceX + front * 0.1, h, d / 2 - 0.35], 0.055); // drain pipe

  // ground floor shopfronts with signboard and awning
  const shops = d > 8 ? 3 : 2;
  const width = (d - 0.3) / shops;
  for (let i = 0; i < shops; i++) {
    const z = -d / 2 + 0.15 + (i + 0.5) * width;
    const open = (i + seed) % 4 !== 0;
    b.add(open ? m.interior : m.shutter, new THREE.PlaneGeometry(width - 0.3, 2.35), [faceX + front * 0.03, 1.48, z], [0, turnY, 0]);
    for (const end of [-width / 2, width / 2]) b.box(m.trim, 0.2, 2.7, 0.2, faceX + front * 0.06, 1.55, z + end * 0.97);
    b.add(m.signs[(seed + i * 3) % m.signs.length], new THREE.PlaneGeometry(width - 0.2, 0.55), [faceX + front * 0.17, 2.95, z], [0, turnY, 0]);
    b.box(m.iron, 0.1, 0.6, width - 0.16, faceX + front * 0.11, 2.95, z);
    if ((i + seed) % 2 === 0) {
      const awning = m.awnings[(seed + i) % m.awnings.length];
      b.add(awning, new THREE.PlaneGeometry(width - 0.25, 1.05).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), [faceX + front * 0.62, 2.48, z], [0, 0, -front * 0.28]);
    }
    // entrance step, and a tube light under the signboard
    b.box(m.step, 0.5, 0.16, width - 0.2, faceX + front * 0.25, 0.08, z);
    b.add(m.tube, new THREE.CylinderGeometry(0.025, 0.025, width * 0.55, 8), [faceX + front * 0.3, 2.6, z], [Math.PI / 2, 0, 0]);
    if (!open) continue;
    const at = (out) => faceX + front * out; // distance out from the wall
    // shelves of stock against the wall
    for (let shelf = 0; shelf < 3; shelf++) {
      const y = 0.75 + shelf * 0.5;
      b.box(m.wood, 0.3, 0.04, width - 0.5, at(0.18), y, z);
      for (let k = 0; k < Math.floor((width - 0.6) / 0.14); k++) {
        const kind = (k * 7 + shelf * 3 + seed) % 5;
        const material = m.stock[(k + shelf + seed) % m.stock.length];
        const pz = z - (width - 0.6) / 2 + k * 0.14 + 0.07;
        if (kind === 0) b.add(material, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), [at(0.18), y + 0.13, pz]); // bottle
        else if (kind === 1) b.add(material, new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), [at(0.18), y + 0.08, pz]); // tin
        else b.box(material, 0.14, 0.16 + (kind % 2) * 0.08, 0.1, at(0.18), y + 0.1 + (kind % 2) * 0.04, pz); // box
      }
    }
    // strips of snack packets hanging from a rod
    b.rod(m.iron, [at(0.5), 2.42, z - width * 0.38], [at(0.5), 2.42, z + width * 0.38], 0.012);
    for (let k = 0; k < 6; k++) {
      const pz = z - width * 0.33 + (k * width * 0.66) / 5;
      for (let p = 0; p < 5; p++) {
        b.add(m.packets[(k + seed) % m.packets.length], new THREE.PlaneGeometry(0.16, 0.2), [at(0.5), 2.28 - p * 0.21, pz], [0, turnY, 0.05 * (p % 2 ? 1 : -1)]);
      }
    }
    // counter with a glass jar display on top, the shopkeeper stands behind it
    b.box(m.wood, 0.5, 0.95, width * 0.6, at(1.0), 0.48, z);
    b.box(m.trim, 0.56, 0.04, width * 0.64, at(1.0), 0.97, z);
    for (let k = 0; k < 4; k++) {
      const pz = z - width * 0.22 + k * width * 0.15;
      b.add(m.jar, new THREE.CylinderGeometry(0.075, 0.08, 0.22, 12), [at(1.0), 1.1, pz]);
      b.add(m.iron, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), [at(1.0), 1.225, pz]); // lid
      b.add(m.stock[(k + seed) % m.stock.length], new THREE.CylinderGeometry(0.06, 0.065, 0.14, 12), [at(1.0), 1.06, pz]);
    }
    keepers.push([at(0.55), z, front]);
    // a crate of fruit and vegetables out front at every other open shop
    if ((i + seed) % 2) {
      for (const [dz, crop] of [[-0.35, 0], [0.35, 2]]) {
        const cz = z + dz;
        b.box(m.crate, 0.5, 0.3, 0.6, at(1.6), 0.15, cz);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 4; c++) {
            const fruit = m.produce[(crop + ((r + c) % 2)) % m.produce.length];
            if (crop === 2 && (r + c) % 2 === 0) b.add(fruit, new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), [at(1.48 + r * 0.12), 0.33, cz - 0.2 + c * 0.13], [0.3, 0, Math.PI / 2]); // bananas
            else b.add(fruit, new THREE.SphereGeometry(0.055, 10, 8), [at(1.48 + r * 0.12), 0.33, cz - 0.2 + c * 0.13]);
          }
        }
      }
    }
  }

  if (seed % 2) {
    // tiled hip roof with wide eaves
    const roof = new THREE.CylinderGeometry(0.06, 0.78, 2.3, 4, 1);
    roof.rotateY(Math.PI / 4);
    roof.scale(w * 0.98, 1, d * 0.98);
    b.add(m.tiles, roof, [0, h + 1.2, 0]);
    b.box(m.wood, w + 0.7, 0.1, d + 0.7, 0, h + 0.05, 0);
    return;
  }
  // flat roof: parapet, stair room, water tanks, antenna
  for (const [pw, pd, x, z] of [[w, 0.22, 0, d / 2 - 0.11], [w, 0.22, 0, -d / 2 + 0.11], [0.22, d, w / 2 - 0.11, 0], [0.22, d, -w / 2 + 0.11, 0]]) {
    b.box(wall === facades[1] ? m.plinth : m.trim, pw, 0.8, pd, x, h + 0.4, z);
    b.box(m.plinth, pw + 0.08, 0.08, pd + 0.08, x, h + 0.84, z);
  }
  b.box(m.trim, 2, 1.9, 2.2, -front * (w / 2 - 1.5), h + 0.95, d / 2 - 1.7);
  b.box(m.wood, 0.06, 1.5, 0.8, -front * (w / 2 - 1.5) + front * 1.01, h + 0.75, d / 2 - 1.7);
  for (const z of seed % 4 ? [-d / 4] : [-d / 4, -d / 4 + 1.5]) {
    for (let leg = -0.4; leg <= 0.4; leg += 0.8) b.box(m.iron, 0.9, 0.4, 0.08, w / 6, h + 0.2, z + leg);
    b.add(m.tank, new THREE.CylinderGeometry(0.62, 0.65, 1.15, 20), [w / 6, h + 0.98, z]);
    for (const y of [0.7, 1.05, 1.4]) b.add(m.tank, new THREE.TorusGeometry(0.64, 0.025, 6, 24), [w / 6, h + y, z], [Math.PI / 2, 0, 0]);
    b.add(m.tank, new THREE.SphereGeometry(0.62, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), [w / 6, h + 1.55, z]);
  }
  b.rod(m.steel, [-w / 4, h, -d / 3], [-w / 4, h + 2.1, -d / 3], 0.025);
  for (const y of [1.65, 1.85, 2.05]) b.rod(m.steel, [-w / 4 - 0.35, h + y, -d / 3], [-w / 4 + 0.35, h + y, -d / 3], 0.014);
}

/**
 * @param houses list of { x, z, yaw, w, d, floors, side, seed }
 * @returns group of merged meshes, split by stretch so off-screen streets are culled
 */
export function createStreetHouses(houses, facades) {
  const shopMaterials = createShopMaterials();
  const stretches = new Map();
  const matrix = new THREE.Matrix4();
  const shopkeepers = [];
  for (const spec of houses) {
    const key = Math.floor(spec.z / 70);
    if (!stretches.has(key)) stretches.set(key, builder({ turn: false }));
    const b = stretches.get(key);
    b.place(matrix.clone().makeRotationY(spec.yaw).setPosition(spec.x, 0, spec.z));
    const keepers = [];
    house(b, shopMaterials, facades, spec, keepers);
    for (const [x, z, front] of keepers) {
      const world = new THREE.Vector3(x, 0, z).applyMatrix4(matrix.clone().makeRotationY(spec.yaw).setPosition(spec.x, 0, spec.z));
      shopkeepers.push({ position: world, yaw: spec.yaw - (front * Math.PI) / 2 }); // faces out to the road
    }
  }
  const group = new THREE.Group();
  for (const b of stretches.values()) group.add(b.build());
  group.userData.shopkeepers = shopkeepers;
  return group;
}

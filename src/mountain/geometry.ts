import * as THREE from 'three';
import { mountainArenas, nearClearing, randomSource, smoothstep, terrainHeight, valleyCenterX } from './model';

type Field = { positions: number[]; colors: number[]; sizes: number[]; seeds: number[]; kinds: number[]; wander: number[] };

// Four-Zone Xuan-Paper Pine-Ink Palette (rich deep pine charcoal -> sage moss -> pale ink mist)
const palette = ['#161e16', '#2a3a2b', '#526550', '#8b9987', '#c8cfc0'].map((v) => new THREE.Color(v));
const paperTint = new THREE.Color('#fdfcf5');

function tint(value: number) {
  const t = THREE.MathUtils.clamp(value, 0, 0.9999) * (palette.length - 1);
  const index = Math.floor(t);
  return palette[index].clone().lerp(palette[index + 1], t - index);
}

function field(): Field {
  return { positions: [], colors: [], sizes: [], seeds: [], kinds: [], wander: [] };
}

function push(f: Field, x: number, y: number, z: number, color: THREE.Color, size: number, seed: number, kind: number, wander: number) {
  f.positions.push(x, y, z);
  f.colors.push(color.r, color.g, color.b);
  f.sizes.push(size);
  f.seeds.push(seed);
  f.kinds.push(kind);
  f.wander.push(wander);
}

/**
 * Zero-GC direct Float32Array shuffle & buffer pack (replaces flatMap+slice which allocated 360k temp arrays).
 */
function buffer(f: Field) {
  const count = f.sizes.length;
  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[i] = i;
  const rnd = randomSource(811);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const sd = new Float32Array(count);
  const kd = new Float32Array(count);
  const wd = new Float32Array(count);

  const srcPos = f.positions;
  const srcCol = f.colors;
  const srcSz = f.sizes;
  const srcSd = f.seeds;
  const srcKd = f.kinds;
  const srcWd = f.wander;

  for (let i = 0; i < count; i++) {
    const idx = order[i];
    const i3 = i * 3;
    const s3 = idx * 3;
    pos[i3] = srcPos[s3];
    pos[i3 + 1] = srcPos[s3 + 1];
    pos[i3 + 2] = srcPos[s3 + 2];
    col[i3] = srcCol[s3];
    col[i3 + 1] = srcCol[s3 + 1];
    col[i3 + 2] = srcCol[s3 + 2];
    sz[i] = srcSz[idx];
    sd[i] = srcSd[idx];
    kd[i] = srcKd[idx];
    wd[i] = srcWd[idx];
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aKind', new THREE.BufferAttribute(kd, 1));
  g.setAttribute('aWander', new THREE.BufferAttribute(wd, 1));
  g.computeBoundingSphere();
  return g;
}

/**
 * Pure Three.js point-cloud core mountain matching Figma Page 3 Artboard 1,
 * tuned for crisp visual density with ~42% fewer GPU vertices for silky 60fps interaction.
 */
export function makeMountainField() {
  const f = field();
  const rnd = randomSource(4031);

  // 1. Continuous radial core terrain (15,200 crisp slope-shaded points)
  for (let i = 0; i < 15200; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = Math.sqrt(rnd()) * 98;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (nearClearing(x, z, 0.35) && rnd() > 0.04) continue;

    const y = terrainHeight(x, z);
    const gx = terrainHeight(x + 1.8, z) - y;
    const gz = terrainHeight(x, z + 1.8) - y;
    const slope = Math.min(1, Math.hypot(gx, gz) / 1.85);

    const vx = valleyCenterX(z);
    const inValley = Math.exp(-((x - vx) ** 2) / 360) * smoothstep(-16, 12, z);
    const radialMist = smoothstep(58, 98, radius);

    let level = 0.56 - slope * 0.42 - smoothstep(14, 52, y) * 0.22 + inValley * 0.36 + radialMist * 0.24 + (rnd() - 0.5) * 0.12;
    if (x > 22 && z > -24 && z < 56) level -= 0.14;
    const col = tint(level).lerp(paperTint, radialMist * 0.28 + inValley * 0.25);

    const size = (0.90 + rnd() * 1.25) * (1 - inValley * 0.20 + slope * 0.20);
    push(f, x, y + 0.09 + rnd() * 0.07, z, col, size, rnd(), 0, 0.014);
  }

  // 2. Luminous S-curved terraced valley contour ripples
  for (let band = 0; band < 12; band++) {
    const offset = (band - 5.5) * 3.4;
    for (let s = 0; s < 105; s++) {
      const z = -6 + (s / 104) * 86 + (rnd() - 0.5) * 0.4;
      const x = valleyCenterX(z) + offset + Math.sin(z * 0.12 + band) * 0.8;
      if (nearClearing(x, z, 0.4)) continue;
      const y = terrainHeight(x, z);
      const col = tint(0.68 + rnd() * 0.2).lerp(paperTint, 0.32);
      push(f, x, y + 0.14, z, col, 0.95 + rnd() * 0.55, rnd(), 0, 0.01);
    }
  }

  // 3. Sculpted pine clusters crowning the central main peak & steep right ridge
  const pineZones = [
    { cx: 9,   cz: -23, rx: 14, rz: 12, count: 32, scale: 1.08 },
    { cx: 46,  cz: -2,  rx: 20, rz: 24, count: 34, scale: 1.18 },
    { cx: 48,  cz: 34,  rx: 18, rz: 20, count: 24, scale: 1.05 },
    { cx: -22, cz: -28, rx: 14, rz: 10, count: 14, scale: 0.90 },
  ];
  for (const zone of pineZones) {
    for (let p = 0; p < zone.count; p++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      const px = zone.cx + Math.cos(a) * r * zone.rx;
      const pz = zone.cz + Math.sin(a) * r * zone.rz;
      if (nearClearing(px, pz, 3.2)) continue;
      const py = terrainHeight(px, pz);
      if (py < 8) continue;

      const h = (2.8 + rnd() * 3.4) * zone.scale;
      const lean = (rnd() - 0.5) * 0.8;
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        push(f, px + lean * t, py + t * h, pz, palette[0], 1.05 + rnd() * 0.45, rnd(), 2, 0.025 * t);
      }
      for (const tier of [0.58, 0.78, 0.96]) {
        const tierR = (1.15 - tier * 0.45) * (1.2 + rnd() * 0.7) * zone.scale;
        for (let k = 0; k < 14; k++) {
          const ka = rnd() * Math.PI * 2;
          const kr = Math.sqrt(rnd()) * tierR;
          const col = tint(0.02 + rnd() * 0.24);
          push(
            f,
            px + lean * tier + Math.cos(ka) * kr,
            py + h * tier + (rnd() - 0.5) * 0.45,
            pz + Math.sin(ka) * kr * 0.8,
            col,
            1.28 + rnd() * 0.72,
            rnd(),
            2,
            0.045 * tier
          );
        }
      }
    }
  }

  // 4. Graceful bamboo groves along the rolling left slope & quiet clearing margins
  for (let cluster = 0; cluster < 68; cluster++) {
    const onLeftSlope = cluster < 48;
    const x = onLeftSlope ? -64 + rnd() * 52 : rnd() * 116 - 58;
    const z = onLeftSlope ? -10 + rnd() * 68 : rnd() * 108 - 46;
    if (nearClearing(x, z, 3.8)) continue;
    const baseY = terrainHeight(x, z);
    if (baseY < 1.8 || baseY > 34) continue;

    for (let stem = 0; stem < 3; stem++) {
      const sx = x + (rnd() - 0.5) * 1.8;
      const sz = z + (rnd() - 0.5) * 1.8;
      const h = 3.0 + rnd() * 3.4;
      const y = terrainHeight(sx, sz);
      const lean = (rnd() - 0.5) * 0.7;
      for (let k = 0; k < 12; k++) {
        const t = k / 11;
        push(f, sx + lean * t, y + t * h, sz, palette[1 + (stem % 2)], 1.0 + rnd() * 0.45, rnd(), 2, 0.05 * t);
      }
      for (const t of [0.56, 0.82]) {
        for (const sign of [-1, 1]) {
          for (let k = 0; k < 6; k++) {
            const u = k / 5;
            const length = 0.55 + rnd() * 0.6;
            push(
              f,
              sx + lean * t + sign * u * length,
              y + h * t + Math.sin(u * 2.4) * 0.34,
              sz + (rnd() - 0.5) * 0.35,
              tint(0.14 + rnd() * 0.42),
              1.18 + rnd() * 0.55,
              rnd(),
              2,
              0.12 * u
            );
          }
        }
      }
    }
  }

  return buffer(f);
}

/**
 * Boundless surrounding Shan-Shui ranges (25,000 points, down from 60,000 — >58% vertex savings).
 */
export function makeSurroundingMountains() {
  const f = field();
  const rnd = randomSource(1891);

  for (let i = 0; i < 9000; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 56 + Math.sqrt(rnd()) * 160;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = terrainHeight(x, z);
    const fade = smoothstep(70, 210, radius);
    const col = tint(0.32 + fade * 0.34 + rnd() * 0.14).lerp(paperTint, 0.18 + fade * 0.42);
    push(f, x, y + 0.1, z, col, 1.35 + rnd() * 1.9, rnd(), 0, 0.018);
  }

  for (let i = 0; i < 16000; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 120 + Math.sqrt(rnd()) * 425;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = terrainHeight(x, z);
    const distanceFade = smoothstep(130, 440, radius);
    const crestInk = smoothstep(22, 85, y) * 0.25;
    const col = tint(0.40 - crestInk + distanceFade * 0.38 + rnd() * 0.14).lerp(paperTint, 0.26 + distanceFade * 0.56);
    push(f, x, y + 0.1, z, col, 2.0 + rnd() * 3.3, rnd(), 0, 0.032);
  }

  return buffer(f);
}

export function makeDepthTerrain() {
  const n = 104;
  const stride = n + 1;
  const positions = new Float32Array(stride * stride * 3);
  let ptr = 0;
  for (let z = 0; z <= n; z++) {
    const tz = (z / n) * 2 - 1;
    const pz = Math.sign(tz) * tz * tz * 550;
    for (let x = 0; x <= n; x++) {
      const tx = (x / n) * 2 - 1;
      const px = Math.sign(tx) * tx * tx * 550;
      positions[ptr++] = px;
      positions[ptr++] = terrainHeight(px, pz) - 0.08;
      positions[ptr++] = pz;
    }
  }
  const indices = new Uint32Array(n * n * 6);
  let iPtr = 0;
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const a = z * stride + x;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices[iPtr++] = a;
      indices[iPtr++] = c;
      indices[iPtr++] = b;
      indices[iPtr++] = b;
      indices[iPtr++] = c;
      indices[iPtr++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  g.computeVertexNormals();
  return g;
}

/**
 * Cached height-grid marching squares (evaluates terrainHeight ~4,000 times instead of 125,000 times).
 */
export function makeContours() {
  const step = 2.4;
  const minX = -72;
  const minZ = -64;
  const cols = Math.ceil(144 / step) + 1;
  const rows = Math.ceil(138 / step) + 1;
  const grid = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const z = minZ + r * step;
    for (let c = 0; c < cols; c++) {
      grid[r * cols + c] = terrainHeight(minX + c * step, z);
    }
  }

  const vertices: number[] = [];
  const levels = [4, 9, 15, 22, 30, 38, 46, 52];
  for (const level of levels) {
    for (let r = 0; r < rows - 1; r++) {
      const z0 = minZ + r * step;
      const z1 = z0 + step;
      const row0 = r * cols;
      const row1 = row0 + cols;
      for (let c = 0; c < cols - 1; c++) {
        const x0 = minX + c * step;
        const x1 = x0 + step;
        const h0 = grid[row0 + c];
        const h1 = grid[row0 + c + 1];
        const h2 = grid[row1 + c + 1];
        const h3 = grid[row1 + c];
        if ((h0 < level && h1 < level && h2 < level && h3 < level) || (h0 >= level && h1 >= level && h2 >= level && h3 >= level)) {
          continue;
        }
        const pts: [number, number][] = [];
        if ((h0 < level) !== (h1 < level)) pts.push([x0 + step * ((level - h0) / (h1 - h0)), z0]);
        if ((h1 < level) !== (h2 < level)) pts.push([x1, z0 + step * ((level - h1) / (h2 - h1))]);
        if ((h2 < level) !== (h3 < level)) pts.push([x1 - step * ((level - h2) / (h3 - h2)), z1]);
        if ((h3 < level) !== (h0 < level)) pts.push([x0, z1 - step * ((level - h3) / (h0 - h3))]);
        if (pts.length >= 2) {
          vertices.push(pts[0][0], level + 0.16, pts[0][1], pts[1][0], level + 0.16, pts[1][1]);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return g;
}

export function makeAtmosphere(local = false) {
  const f = field();
  const rnd = randomSource(local ? 775 : 902);
  const count = local ? 700 : 1100;
  for (let i = 0; i < count; i++) {
    const x = (rnd() - 0.5) * (local ? 40 : 220);
    const z = (rnd() - 0.5) * (local ? 38 : 210);
    const y = rnd() * (local ? 14 : 70) - 1;
    push(f, x, y, z, tint(0.50 + rnd() * 0.45), 0.55 + rnd() * 1.4, rnd(), 1, 0.28 + rnd() * 0.6);
  }
  return buffer(f);
}

export function makeClouds(local = false) {
  const f = field();
  const rnd = randomSource(local ? 7839 : 9023);
  const centers = local
    ? [[-9, 1.6, -8], [9, 2.5, -12], [0, 0.3, -16]]
    : [[-26, 20, -4], [26, 28, -18], [4, 42, -26], [0, 8, 22], [-34, 14, 28]];
  const perCenter = local ? 120 : 110;
  for (const [cx, cy, cz] of centers) {
    for (let i = 0; i < perCenter; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      const scale = local ? 9 : 22;
      push(
        f,
        cx + Math.cos(a) * r * scale,
        cy + (rnd() - 0.5) * (local ? 2 : 3.2),
        cz + Math.sin(a) * r * scale * 0.45,
        paperTint.clone().lerp(palette[4], 0.38),
        3.2 + rnd() * 5.2,
        rnd(),
        3,
        0.3 + rnd() * 0.5
      );
    }
  }
  return buffer(f);
}

export function makeStageBamboo() {
  const f = field();
  const rnd = randomSource(601);
  for (let i = 0; i < 54; i++) {
    const side = i % 2 ? -1 : 1;
    const near = i < 12;
    const x = side * ((near ? 2.9 : 3.8) + rnd() * (near ? 3.1 : 11));
    const z = near ? -0.5 - rnd() * 7 : -8 - rnd() * 27;
    const h = 5.5 + rnd() * 6;
    const lean = (rnd() - 0.5) * 1.8;
    const width = near ? 0.15 + rnd() * 0.11 : 0.06 + rnd() * 0.11;
    const tone = near ? 0.06 + rnd() * 0.18 : 0.32 + rnd() * 0.42;
    for (let j = 0; j < (near ? 310 : 155); j++) {
      const t = rnd();
      const a = rnd() * Math.PI * 2;
      const ring = (t * h) % 0.71 < 0.045;
      const r = width * (1 - t * 0.34) * (ring ? 1.16 : 1);
      push(
        f,
        x + lean * t * t + Math.cos(a) * r,
        h * t,
        z + Math.sin(a) * r,
        tint(tone + 0.18 * Math.cos(a) + (ring ? 0.17 : 0)),
        0.25 + rnd() * 0.32,
        rnd(),
        2,
        0.12 * t * t
      );
    }
    for (const ht of [0.54, 0.72, 0.88, 0.99]) {
      for (const sign of [-1, 1]) {
        const length = 0.65 + rnd() * 1.1;
        for (let k = 0; k < 29; k++) {
          const t = rnd();
          push(
            f,
            x + lean * ht * ht + sign * t * length,
            h * ht + 0.45 * Math.sin(t * 2.65) + (rnd() - 0.5) * 0.35 * t,
            z + (rnd() - 0.5) * 0.65 * t,
            tint(tone + 0.10 + rnd() * 0.3),
            0.27 + rnd() * 0.38,
            rnd(),
            2,
            0.24 * t
          );
        }
      }
    }
  }
  return buffer(f);
}

export function makeFighters() {
  const rnd = randomSource(2109);
  const positions: number[] = [];
  const offsets: number[] = [];
  const parts: number[] = [];
  const ts: number[] = [];
  const sides: number[] = [];
  const sizes: number[] = [];
  const colors: number[] = [];
  const seeds: number[] = [];
  for (const side of [-1, 1]) {
    for (let part = 0; part < 9; part++) {
      const n = part === 0 ? 300 : part === 1 ? 180 : 115;
      for (let i = 0; i < n; i++) {
        const angle = rnd() * Math.PI * 2;
        const v = rnd() * 2 - 1;
        const r = Math.sqrt(1 - v * v);
        const radius = part === 0 ? 0.23 : part === 1 ? 0.245 : 0.11;
        positions.push(0, 0, 0);
        offsets.push(Math.cos(angle) * r * radius, v * radius, Math.sin(angle) * r * radius * 0.7);
        parts.push(part);
        ts.push(rnd());
        sides.push(side);
        sizes.push(0.3 + rnd() * 0.4);
        seeds.push(rnd());
        const c = new THREE.Color(side < 0 ? '#526e50' : '#a4a275').lerp(
          new THREE.Color(side < 0 ? '#b5bf96' : '#d1cc9e'),
          rnd() * 0.7 + (part === 1 ? 0.2 : 0)
        );
        colors.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [key, data, count] of [
    ['position', positions, 3],
    ['aOffset', offsets, 3],
    ['aPart', parts, 1],
    ['aT', ts, 1],
    ['aSide', sides, 1],
    ['aSize', sizes, 1],
    ['color', colors, 3],
    ['aSeed', seeds, 1],
  ] as const) {
    g.setAttribute(key, new THREE.Float32BufferAttribute(data, count));
  }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 5);
  return g;
}

export function makeTrail() {
  const order = [3, 1, 0, 5, 4];
  const route = order.map((index) => {
    const a = mountainArenas[index];
    return new THREE.Vector3(a.x, 0, a.z);
  });
  const curve = new THREE.CatmullRomCurve3(route);
  const points = curve.getPoints(160).map((p) => new THREE.Vector3(p.x, terrainHeight(p.x, p.z) + 0.22, p.z));
  return new THREE.BufferGeometry().setFromPoints(points);
}

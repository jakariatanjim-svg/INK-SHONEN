import * as THREE from 'three';

// Procedural surface textures, computed in the browser at start-up.
// No image files are read, so nothing is downloaded and no licence is needed.
// Each map is built from a height field: colour, normal and roughness all come from it.
// All noise wraps around, so each texture tiles without visible seams.

const SIZE = 512;
const N = SIZE * SIZE;

// Seeded random generator, so the textures look the same on every visit.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const wrapIndex = (v, n) => ((v % n) + n) % n;

// Smooth value noise on a wrapping lattice, returns a value in 0..1.
function lattice(random, cx, cy) {
  const grid = new Float32Array(cx * cy);
  for (let i = 0; i < grid.length; i++) grid[i] = random();
  return (u, v) => {
    const fx = u * cx;
    const fy = v * cy;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smoothstep(0, 1, fx - x0);
    const ty = smoothstep(0, 1, fy - y0);
    const xa = wrapIndex(x0, cx);
    const xb = wrapIndex(x0 + 1, cx);
    const ya = wrapIndex(y0, cy);
    const yb = wrapIndex(y0 + 1, cy);
    const a = grid[ya * cx + xa];
    const b = grid[ya * cx + xb];
    const c = grid[yb * cx + xa];
    const d = grid[yb * cx + xb];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

// Layers of noise at doubling frequency (fBm). Ridged mode folds each layer at its
// zero crossings, which gives sharp crests such as the ridges of bark plates.
// Output is stretched to the full 0..1 range.
function noiseField(random, w, h, cells, octaves, stretchY = 1, ridged = false) {
  const layers = [];
  for (let o = 0; o < octaves; o++) {
    const cx = cells * 2 ** o;
    const cy = Math.max(1, Math.round(cx * stretchY));
    layers.push({ fn: lattice(random, cx, cy), amp: 0.5 ** o });
  }
  const out = new Float32Array(w * h);
  let total = 0;
  for (const layer of layers) total += layer.amp;
  let min = Infinity;
  let max = -Infinity;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      let sum = 0;
      for (const layer of layers) {
        const n = layer.fn(u, v);
        sum += (ridged ? 1 - Math.abs(2 * n - 1) : n) * layer.amp;
      }
      out[y * w + x] = sum;
      if (sum < min) min = sum;
      if (sum > max) max = sum;
    }
  }
  const range = max - min || 1;
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - min) / range;
  return out;
}

// Voronoi (cellular) noise: distance to the nearest and second-nearest feature point,
// plus a random value per cell. Cells are used as stones, bark plates and rock pieces.
function voronoi(random, w, h, cells, stretchY = 1) {
  const cx = cells;
  const cy = Math.max(1, Math.round(cells * stretchY));
  const count = cx * cy;
  const jx = new Float32Array(count);
  const jy = new Float32Array(count);
  const rv = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    jx[i] = random();
    jy[i] = random();
    rv[i] = random();
  }
  const f1 = new Float32Array(w * h);
  const f2 = new Float32Array(w * h);
  const rnd = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x / w) * cx;
      const v = (y / h) * cy;
      const ix = Math.floor(u);
      const iy = Math.floor(v);
      let best = 9;
      let second = 9;
      let pick = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const gx = ix + dx;
          const gy = iy + dy;
          const idx = wrapIndex(gy, cy) * cx + wrapIndex(gx, cx);
          const px = gx + jx[idx];
          const py = gy + jy[idx];
          const d = Math.hypot(u - px, v - py);
          if (d < best) {
            second = best;
            best = d;
            pick = rv[idx];
          } else if (d < second) {
            second = d;
          }
        }
      }
      const i = y * w + x;
      f1[i] = best;
      f2[i] = second;
      rnd[i] = pick;
    }
  }
  return { f1, f2, rnd };
}

// Writes a colour canvas from linear 0..1 RGB values.
function colourCanvas(w, h, rgb) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    img.data[i * 4] = rgb[i * 3] * 255;
    img.data[i * 4 + 1] = rgb[i * 3 + 1] * 255;
    img.data[i * 4 + 2] = rgb[i * 3 + 2] * 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Writes a greyscale canvas (used for roughness; three.js reads its green channel).
function greyCanvas(w, h, values) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const g = values[i] * 255;
    img.data[i * 4] = g;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Tangent-space normal map from a height field (OpenGL convention, as glTF and three.js expect).
// Central differences wrap at the edges, so the normals tile seamlessly.
function normalCanvas(w, h, height, strength) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xl = height[y * w + wrapIndex(x - 1, w)];
      const xr = height[y * w + wrapIndex(x + 1, w)];
      const yu = height[wrapIndex(y - 1, h) * w + x];
      const yd = height[wrapIndex(y + 1, h) * w + x];
      // Image rows run top to bottom, which is the opposite direction to v.
      const nx = -(xr - xl) * strength;
      const ny = (yd - yu) * strength;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Turns the three computed fields into the three-map set used by MeshStandardMaterial.
function toMaps(rgb, height, roughness, normalStrength) {
  const make = (canvas, srgb) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  return {
    map: make(colourCanvas(SIZE, SIZE, rgb), true),
    normalMap: make(normalCanvas(SIZE, SIZE, height, normalStrength), false),
    roughnessMap: make(greyCanvas(SIZE, SIZE, roughness), false),
    heightMap: make(greyCanvas(SIZE, SIZE, height), false),
  };
}

// Dark asphalt: rounded aggregate stones in a darker binder, oil stains and hairline cracks.
export function createAsphaltTextures() {
  const random = mulberry32(11);
  const stones = voronoi(random, SIZE, SIZE, 26);
  const patch = noiseField(mulberry32(12), SIZE, SIZE, 4, 3);
  const fine = noiseField(mulberry32(13), SIZE, SIZE, 96, 2);
  const cracks = noiseField(mulberry32(14), SIZE, SIZE, 5, 3, 1, true);

  const rgb = new Float32Array(N * 3);
  const height = new Float32Array(N);
  const roughness = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    // Each stone is a dome: high in the middle, falling to the binder at its edge.
    const dome = clamp01(1 - stones.f1[i] * 1.5) ** 0.6;
    const tone = stones.rnd[i];
    const stoneColour = 0.1 + 0.16 * tone * tone;
    const binder = 0.085 + 0.02 * patch[i];
    const exposed = smoothstep(0.1, 0.5, dome);
    let colour = binder + (stoneColour - binder) * exposed;
    colour *= 0.82 + 0.36 * fine[i];
    colour *= 1 - smoothstep(0.68, 0.9, patch[i]) * 0.28;
    colour *= 1 - smoothstep(0.96, 0.995, cracks[i]) * 0.4;
    rgb[i * 3] = colour;
    rgb[i * 3 + 1] = colour * 1.0;
    rgb[i * 3 + 2] = colour * 1.05;
    height[i] = dome * 0.65 + fine[i] * 0.2 + stones.f2[i] * 0.05;
    roughness[i] = clamp01(0.8 + 0.12 * fine[i] - 0.06 * dome);
  }
  return toMaps(rgb, height, roughness, 3);
}

// Grass ground with grey rock outcrops (broken into pieces) and patches of dirt.
export function createGrassRockTextures() {
  const outcrop = noiseField(mulberry32(21), SIZE, SIZE, 4, 4);
  const pieces = voronoi(mulberry32(22), SIZE, SIZE, 12);
  const fine = noiseField(mulberry32(23), SIZE, SIZE, 128, 2);
  const blades = noiseField(mulberry32(24), SIZE, SIZE, 120, 1, 0.08);
  const dirt = noiseField(mulberry32(25), SIZE, SIZE, 6, 3);

  const rgb = new Float32Array(N * 3);
  const height = new Float32Array(N);
  const roughness = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const dome = clamp01(1 - pieces.f1[i] * 1.5) ** 0.6;
    const rockAmount = smoothstep(0.6, 0.72, outcrop[i]) * clamp01(dome * 1.4);

    // Grass: vertical blade streaks, a little lighter where the noise is high.
    const grassR = (0.13 + 0.09 * blades[i]) * (0.85 + 0.3 * fine[i]);
    const grassG = (0.3 + 0.2 * blades[i]) * (0.85 + 0.3 * fine[i]);
    const grassB = (0.08 + 0.05 * fine[i]) * (0.85 + 0.3 * fine[i]);
    const dirtAmount = smoothstep(0.7, 0.86, dirt[i]) * 0.75;
    const groundR = grassR + (0.32 - grassR) * dirtAmount;
    const groundG = grassG + (0.25 - grassG) * dirtAmount;
    const groundB = grassB + (0.15 - grassB) * dirtAmount;

    // Rock: each piece has its own grey tone.
    const t = (0.26 + 0.2 * pieces.rnd[i]) * (0.85 + 0.3 * fine[i]);
    rgb[i * 3] = groundR + (t - groundR) * rockAmount;
    rgb[i * 3 + 1] = groundG + (t * 0.97 - groundG) * rockAmount;
    rgb[i * 3 + 2] = groundB + (t * 0.92 - groundB) * rockAmount;

    height[i] = rockAmount * dome * 0.7 + blades[i] * 0.15 + fine[i] * 0.15;
    roughness[i] = clamp01(0.93 - 0.05 * rockAmount);
  }
  return toMaps(rgb, height, roughness, 4);
}

// Brown bark: long vertical plates with ridged grooves between them, plus fine grain.
export function createBarkTextures() {
  const plates = noiseField(mulberry32(31), SIZE, SIZE, 22, 3, 0.1, true);
  const grain = noiseField(mulberry32(32), SIZE, SIZE, 90, 2, 0.5);

  const rgb = new Float32Array(N * 3);
  const height = new Float32Array(N);
  const roughness = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const h = plates[i] * 0.7 + grain[i] * 0.3;
    const shade = (0.45 + 0.75 * h) * (0.9 + 0.2 * grain[i]);
    rgb[i * 3] = 0.24 * shade;
    rgb[i * 3 + 1] = 0.16 * shade;
    rgb[i * 3 + 2] = 0.095 * shade;
    height[i] = h;
    roughness[i] = 0.95;
  }
  return toMaps(rgb, height, roughness, 6);
}

import * as THREE from 'three';

// Procedural PBR-style textures drawn into canvases at start-up.
// No image files are loaded, so nothing is downloaded and nothing is licensed separately.
// Each texture tiles seamlessly, because all noise lattices wrap around.

const SIZE = 512;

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

const smooth = (t) => t * t * (3 - 2 * t);

// Smooth value noise on a wrapping lattice. cx and cy are cell counts across the tile.
function lattice(random, cx, cy) {
  const grid = new Float32Array(cx * cy);
  for (let i = 0; i < grid.length; i++) grid[i] = random();
  return (u, v) => {
    const fx = u * cx;
    const fy = v * cy;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smooth(fx - x0);
    const ty = smooth(fy - y0);
    const x1 = (x0 + 1) % cx;
    const y1 = (y0 + 1) % cy;
    const x0m = ((x0 % cx) + cx) % cx;
    const y0m = ((y0 % cy) + cy) % cy;
    const a = grid[y0m * cx + x0m];
    const b = grid[y0m * cx + x1];
    const c = grid[y1 * cx + x0m];
    const d = grid[y1 * cx + x1];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

// Several octaves of lattice noise, normalised to 0..1 across the tile.
function fbm(random, width, height, cells, octaves, stretchY = 1) {
  const out = new Float32Array(width * height);
  const layers = [];
  for (let o = 0; o < octaves; o++) {
    const scale = 2 ** o;
    layers.push({
      fn: lattice(random, cells * scale, Math.max(1, Math.round(cells * scale * stretchY))),
      amp: 0.5 ** o,
    });
  }
  let max = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      let sum = 0;
      for (const layer of layers) sum += layer.fn(u, v) * layer.amp;
      out[y * width + x] = sum;
      if (sum > max) max = sum;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= max;
  return out;
}

// Builds a colour canvas and a matching height canvas (used as a bump map).
function paint(width, height, fill) {
  const colour = document.createElement('canvas');
  colour.width = width;
  colour.height = height;
  const bump = document.createElement('canvas');
  bump.width = width;
  bump.height = height;
  const cctx = colour.getContext('2d');
  const bctx = bump.getContext('2d');
  const cimg = cctx.createImageData(width, height);
  const bimg = bctx.createImageData(width, height);
  const rgb = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const h = fill(x, y, i, rgb);
      cimg.data[i * 4] = rgb[0] * 255;
      cimg.data[i * 4 + 1] = rgb[1] * 255;
      cimg.data[i * 4 + 2] = rgb[2] * 255;
      cimg.data[i * 4 + 3] = 255;
      const g = h * 255;
      bimg.data[i * 4] = g;
      bimg.data[i * 4 + 1] = g;
      bimg.data[i * 4 + 2] = g;
      bimg.data[i * 4 + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return { colour, bump };
}

function toTexture(canvas, srgb) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function wrap(result) {
  return {
    map: toTexture(result.colour, true),
    bumpMap: toTexture(result.bump, false),
  };
}

// Dark asphalt: fine grain, faint darker patches and a few light aggregate stones.
export function createAsphaltTextures() {
  const random = mulberry32(11);
  const large = fbm(random, SIZE, SIZE, 6, 3);
  const grain = fbm(mulberry32(12), SIZE, SIZE, 64, 1);
  const stones = mulberry32(13);
  return wrap(paint(SIZE, SIZE, (x, y, i, rgb) => {
    const patch = large[i];
    const g = grain[i];
    const stone = stones() > 0.992 ? 0.22 : 0;
    const v = 0.16 + patch * 0.06 + g * 0.05 + stone;
    rgb[0] = v;
    rgb[1] = v * 1.01;
    rgb[2] = v * 1.06;
    return 0.5 * g + 0.5 * patch;
  }));
}

// Grass ground with grey rock outcrops where the low-frequency noise is high.
export function createGrassRockTextures() {
  const large = fbm(mulberry32(21), SIZE, SIZE, 4, 4);
  const fine = fbm(mulberry32(22), SIZE, SIZE, 96, 1);
  const blades = mulberry32(23);
  return wrap(paint(SIZE, SIZE, (x, y, i, rgb) => {
    const f = fine[i];
    const rock = smoothstep(0.58, 0.72, large[i]);
    const speck = blades() * 0.12;
    // Grass
    const gr = 0.18 + f * 0.1 + speck * 0.5;
    const gg = 0.36 + f * 0.2 + speck;
    const gb = 0.12 + f * 0.06;
    // Rock
    const rv = 0.36 + f * 0.2 + speck * 0.3;
    rgb[0] = gr + (rv - gr) * rock;
    rgb[1] = gg + (rv * 0.98 - gg) * rock;
    rgb[2] = gb + (rv * 0.94 - gb) * rock;
    return 0.4 * f + 0.6 * rock;
  }));
}

// Brown bark: long vertical streaks, made by stretching the noise along the trunk.
export function createBarkTextures() {
  const streaks = fbm(mulberry32(31), SIZE, SIZE, 28, 3, 0.12);
  const fine = fbm(mulberry32(32), SIZE, SIZE, 80, 1, 0.5);
  return wrap(paint(SIZE, SIZE, (x, y, i, rgb) => {
    const s = streaks[i];
    const f = fine[i];
    const v = 0.55 + s * 0.45 + f * 0.1;
    rgb[0] = 0.22 * v;
    rgb[1] = 0.15 * v;
    rgb[2] = 0.09 * v;
    return 0.6 * s + 0.4 * f;
  }));
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

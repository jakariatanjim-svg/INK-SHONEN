import * as THREE from 'three';
import { rnd, pick } from '../core/rng';
import { LAKE, STATION, Z, CROSS, addSolid, nearCross } from './layout';

// Materials are cached by colour so the scene shares them.
const materialCache = new Map<number, THREE.MeshStandardMaterial>();
function mat(color: number, roughness = 0.8, metalness = 0): THREE.MeshStandardMaterial {
  const key = color * 10 + Math.round(roughness * 10);
  let m = materialCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materialCache.set(key, m);
  }
  return m;
}

/** Add a box centred at (x, y, z) with size (w, h, d). */
function box(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  roughness = 0.8,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A flat rectangle on the ground between two x and z corners, at height y. */
function ground(
  parent: THREE.Object3D,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  color: number,
  roughness = 0.9,
): void {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(color, roughness));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function buildGround(root: THREE.Object3D): void {
  const { x0, x1, z0, z1 } = LAKE;
  // Grass base over the whole map, then concrete around the lake and the core.
  ground(root, -600, -980, 230, Z + 60, -0.05, 0xbbbbbb);
  ground(root, -290, -Z - 20, x0, Z + 60, -0.04, 0xdddddd, 0.7);
  // Lake water, sitting below the bank level.
  ground(root, x0, z0, x1, z1, -0.5, 0x3f6a55, 0.2);
  // Lake banks: two raised concrete walls along the long sides.
  box(root, x0, -0.35, 0, 0.6, 0.8, 320, 0x8a8176);
  box(root, x1, -0.35, 0, 0.6, 0.8, 320, 0x8a8176);
  // Main road, cross streets and the sidewalks beside the road.
  ground(root, -16, -Z, 16, Z, 0.0, 0x4a4a4e, 0.95);
  for (const z of CROSS) {
    ground(root, -90, z - 6, -16, z + 6, 0.001, 0x4a4a4e, 0.95);
    ground(root, 16, z - 6, 58, z + 6, 0.001, 0x4a4a4e, 0.95);
  }
  for (const s of [-1, 1]) {
    let a = -Z;
    for (const z of [...CROSS, Z + 6]) {
      const b = z - 6;
      box(root, s * 19, 0.08, (a + b) / 2, 6, 0.16, b - a, 0xe6e4dc, 0.9);
      a = z + 6;
    }
  }
  // Median with grass, and the metro viaduct down the middle.
  for (const [a, b] of [
    [-Z, -226],
    [-214, -6],
    [6, 214],
    [226, Z],
  ]) {
    box(root, 0, 0.12, (a + b) / 2, 6, 0.24, b - a, 0x777777, 0.9);
  }
}

function buildHatirjheelBridge(root: THREE.Object3D): void {
  // Arched footbridge across the lake, same spot and span as the original.
  const bz = -90;
  for (let i = 0; i < 44; i++) {
    const x = 62 + i * 2;
    const y = Math.sin((i / 44) * Math.PI) * 5;
    box(root, x + 1, y + 0.3, bz, 2.05, 0.5, 8, 0xc9c4b8, 0.9);
  }
}

function buildMetro(root: THREE.Object3D): void {
  // Viaduct deck along the median and its pillars.
  box(root, 0, 9.25, 0, 7.6, 0.7, Z * 2, 0xb8b2a6, 0.85);
  for (const x of [-3.7, 3.7]) {
    box(root, x, 9.95, 0, 0.25, 0.9, Z * 2, 0xc4beb2, 0.85);
  }
  for (let z = -405; z <= 405; z += 30) {
    box(root, 0, 4.4, z, 1.7, 8.8, 1.9, 0xaaa59a, 0.9);
    addSolid(0, z, 1.8, 2, 9);
  }
  // Station platform and its glass roof.
  for (const s of [-1, 1]) {
    box(root, s * 5.2, 9.5, STATION, 3, 0.5, 56, 0xb5aea0, 0.85);
    box(root, s * 6.6, 11.6, STATION, 0.2, 3.8, 26, 0x7d98a8, 0.2);
  }
  box(root, 0, 13.9, STATION, 14, 0.35, 58, 0x2f6f56, 0.9);
}

/** One building block: a tall box with a roof, plus a shop front on the street side. */
function building(
  root: THREE.Object3D,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  face: number,
  colorIndex: number,
): void {
  const palette = [0xffffff, 0xf3ecdf, 0xe8dcc4, 0xd8d0c0, 0xcbd3d9, 0xead6c0];
  const wall = palette[colorIndex % palette.length];
  box(root, x, h / 2 + 1.8, z, w, h, d, wall, 0.85);
  box(root, x, 1.8, z, w + 0.12, 3.6, d + 0.12, 0x5b534c, 0.9);
  box(root, x, h + 1.8 + 0.45, z, w, 0.9, d, 0xcfc6b4, 0.9);
  addSolid(x, z, w, d, h + 2);
  if (face) {
    // Shop front glass and a coloured awning on the side facing the road.
    const fx = x + face * (w / 2 + 0.08);
    box(root, fx, 1.35, z, 0.1, 2.7, Math.min(d * 0.9, 12), pick([0x2b3138, 0x3a2f28, 0x6d7a80, 0x222222]), 0.2);
    box(root, fx + face * 0.6, 3.05, z, 1.3, 0.14, d * 0.92, pick([0x9b2c2c, 0x23576b, 0x5a5a5a, 0xc08a2a]), 0.9);
    box(root, fx + face * 0.14, 3.95, z, 0.18, 1.45, Math.min(d * 0.85, 11), 0xffffff, 0.6);
  }
}

function buildStreetBlocks(root: THREE.Object3D): void {
  // Two rows of blocks along the main road, skipping the cross streets.
  // Old-town blocks (far -Z) are lower, the north end is taller.
  const strip = (x: number, face: number, z0: number, z1: number, depthW: number) => {
    let z = z0;
    let index = 0;
    while (z < z1) {
      const d = rnd(16, 9);
      const a = z;
      const b = z + d;
      z = b + rnd(1.6, 0.3);
      if (nearCross(a, b)) {
        z = a + 2;
        continue;
      }
      const old = a < -130;
      const up = a > 130;
      const h = old ? rnd(14, 8) : up ? rnd(34, 18) : rnd(27, 12);
      building(root, x, a + d / 2, depthW, d, h, face, index++);
    }
  };
  strip(-29, 1, -Z, Z, 12);
  strip(29, -1, -Z, -14, 12);
  strip(29, -1, 14, 42, 12);
  strip(29, -1, 128, Z, 12);
}

function buildSkyline(root: THREE.Object3D): void {
  // Taller towers further out, on the west and far east.
  const skyline = (x0: number, x1: number, z0: number, z1: number) => {
    for (let x = x0; x <= x1; x += 19) {
      for (let z = z0; z < z1; z += rnd(24, 16)) {
        if (nearCross(z - 8, z + 8) && x < 100 && x > -92) continue;
        const h = rnd(30, 9);
        const w = rnd(14, 9);
        const d = rnd(14, 9);
        box(root, x, h / 2, z, w, h, d, 0xd9d4c8, 0.85);
        box(root, x, h + 0.8, z, 2, 1.6, 2, 0x2a3644, 0.5);
        addSolid(x, z, w, d, h);
      }
    }
  };
  skyline(-84, -48, -Z, Z);
  skyline(46, 52, -Z, -170);
  skyline(46, 52, 170, Z);
  skyline(162, 200, -200, 200);
  skyline(70, 108, -300, -180);
  skyline(70, 108, 185, 300);
}

function buildTree(root: THREE.Object3D, x: number, z: number): void {
  const h = rnd(3.8, 2.8);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, h, 8), mat(0x5a4332, 0.9));
  trunk.position.set(x, h / 2, z);
  trunk.castShadow = true;
  root.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), mat(pick([0x477f35, 0x5a9a40, 0x3b6c2e]), 0.9));
  crown.position.set(x, h + 0.8, z);
  crown.castShadow = true;
  root.add(crown);
  addSolid(x, z, 0.5, 0.5, 4);
}

function buildTrees(root: THREE.Object3D): void {
  for (let z = -405; z < 410; z += 14) {
    if (nearCross(z - 2, z + 2)) continue;
    for (const s of [-1, 1]) {
      if (s > 0 && Math.abs(z - STATION) < 22) continue;
      buildTree(root, s * 21, z + rnd(3, -3));
    }
  }
  for (let z = -150; z < 158; z += 11) {
    if (Math.abs(z) > 9) buildTree(root, 59, z);
  }
}

function buildLamps(root: THREE.Object3D): void {
  // Street lamps on both kerbs.
  for (let z = -400; z < 400; z += 36) {
    if (nearCross(z - 1, z + 1)) continue;
    for (const s of [-1, 1]) {
      const x = s * 17;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 7, 6), mat(0x4c5258, 0.6, 0.4));
      pole.position.set(x, 3.5, z);
      pole.castShadow = true;
      root.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe8a0, emissiveIntensity: 0.6 }));
      lamp.position.set(x - s * 1.6, 6.92, z);
      root.add(lamp);
      addSolid(x, z, 0.3, 0.3, 7);
    }
  }
}

/** Build the whole city map and return its root object. */
export function buildCity(): THREE.Group {
  const root = new THREE.Group();
  buildGround(root);
  buildHatirjheelBridge(root);
  buildMetro(root);
  buildStreetBlocks(root);
  buildSkyline(root);
  buildTrees(root);
  buildLamps(root);
  return root;
}


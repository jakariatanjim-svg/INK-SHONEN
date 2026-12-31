import * as THREE from 'three';
import {
  createAsphaltTextures,
  createBarkTextures,
  createGrassRockTextures,
} from './procedural-textures.js';

// Control points of a closed circuit (x, z). The road is a smooth loop through them.
const CONTROL_POINTS = [
  [0, 0], [60, -10], [120, 0], [150, 40], [130, 90], [80, 110],
  [40, 90], [20, 130], [-30, 140], [-90, 120], [-120, 70], [-110, 20],
  [-150, -20], [-150, -80], [-100, -120], [-40, -100], [-20, -60], [-60, -40], [-40, -10],
];

export const ROAD_WIDTH = 14;
const KERB_WIDTH = 1.5;
// Distance from the centre line to the inner face of each barrier.
export const BARRIER_DISTANCE = ROAD_WIDTH / 2 + KERB_WIDTH + 0.6;
const SEGMENTS = 600;

export function createTrackCurve() {
  const points = CONTROL_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z));
  return new THREE.CatmullRomCurve3(points, true, 'centripetal');
}

// Poly Haven photoscan maps, written to public/textures/ by scripts/fetch-assets.js during the build.
// The procedural texture stays on the material until a photoscan file loads. If a file is
// missing (for example in the dev server), the procedural texture simply stays.
function loadPhotoscan(material, slug, repeat) {
  const loader = new THREE.TextureLoader();
  const prepare = (tex, srgb) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  const url = (suffix) => `/textures/${slug}_${suffix}_1k.jpg`;
  loader.load(url('diff'), (tex) => {
    material.map = prepare(tex, true);
    material.userData.pomEnabled = false;
    material.needsUpdate = true;
  }, undefined, () => {});
  loader.load(url('nor_gl'), (tex) => {
    material.normalMap = prepare(tex, false);
    material.needsUpdate = true;
  }, undefined, () => {});
  loader.load(url('rough'), (tex) => {
    material.roughnessMap = prepare(tex, false);
    material.needsUpdate = true;
  }, undefined, () => {});
}

// Small seeded random generator, so the scenery is the same on every visit.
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

// Trees just outside the barriers. Instanced, so many trees cost only a few draw calls.
const TREE_COUNT = 170;
function addRoadsideTrees(group, curve, frames) {
  const random = mulberry32(7);
  const dummy = new THREE.Object3D();
  const placements = [];
  for (let n = 0; n < TREE_COUNT; n++) {
    const t = random();
    const index = Math.min(SEGMENTS, Math.round(t * SEGMENTS));
    const p = curve.getPointAt(t);
    const side = frames.binormals[index].clone().normalize();
    const sign = random() < 0.5 ? -1 : 1;
    const distance = BARRIER_DISTANCE + 3 + random() * 22;
    placements.push({
      x: p.x + side.x * sign * distance,
      z: p.z + side.z * sign * distance,
      scale: 0.8 + random() * 0.6,
      turn: random() * Math.PI * 2,
      round: random() < 0.4,
      tint: random() * 0.25,
    });
  }

  const pineGeometry = new THREE.ConeGeometry(1.8, 5, 7);
  pineGeometry.translate(0, 4.7, 0);
  const roundGeometry = new THREE.IcosahedronGeometry(2.2, 1);
  roundGeometry.translate(0, 4.4, 0);
  const trunkGeometry = new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6);
  trunkGeometry.translate(0, 1.1, 0);

  const pines = placements.filter((tree) => !tree.round);
  const rounds = placements.filter((tree) => tree.round);

  const place = (mesh, list, tinted) => {
    list.forEach((tree, i) => {
      dummy.position.set(tree.x, 0, tree.z);
      dummy.rotation.set(0, tree.turn, 0);
      dummy.scale.setScalar(tree.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // Lighter or darker green per tree, so the rows do not look copied.
      if (tinted) {
        mesh.setColorAt(i, new THREE.Color().setRGB(0.12 + tree.tint, 0.32 + tree.tint, 0.14));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  const bark = createBarkTextures();
  const trunks = new THREE.InstancedMesh(
    trunkGeometry,
    new THREE.MeshStandardMaterial({
      map: bark.map,
      normalMap: bark.normalMap,
      roughnessMap: bark.roughnessMap,
      roughness: 1,
    }),
    placements.length,
  );
  trunks.castShadow = true;
  loadPhotoscan(trunks.material, 'bark_brown_02', [1, 1]);
  place(trunks, placements, false);
  group.add(trunks);

  const pineMesh = new THREE.InstancedMesh(
    pineGeometry,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    pines.length,
  );
  pineMesh.material.userData.leaf = true;
  pineMesh.castShadow = true;
  place(pineMesh, pines, true);
  group.add(pineMesh);

  const roundMesh = new THREE.InstancedMesh(
    roundGeometry,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }),
    rounds.length,
  );
  roundMesh.material.userData.leaf = true;
  roundMesh.castShadow = true;
  place(roundMesh, rounds, true);
  group.add(roundMesh);
}

// Builds road, kerbs, barriers and ground. Returns the scene group and the curve.
export function createTrack() {
  const group = new THREE.Group();
  const curve = createTrackCurve();

  // Ground
  const grass = createGrassRockTextures();
  for (const tex of [grass.map, grass.normalMap, grass.roughnessMap, grass.heightMap]) tex.repeat.set(80, 80);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 800),
    new THREE.MeshStandardMaterial({
      map: grass.map,
      normalMap: grass.normalMap,
      roughnessMap: grass.roughnessMap,
      roughness: 1,
    }),
  );
  ground.material.userData.pomHeight = grass.heightMap;
  ground.material.userData.pomScale = 0.02;
  loadPhotoscan(ground.material, 'aerial_grass_rock', [200, 200]);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  group.add(ground);

  const roadPositions = [];
  const roadNormals = [];
  const roadIndices = [];
  const roadUvs = [];
  const kerbColors = [];
  const kerbPositions = [];
  const kerbIndices = [];

  const frames = curve.computeFrenetFrames(SEGMENTS, true);
  const half = ROAD_WIDTH / 2;
  const kerbWidth = KERB_WIDTH;
  let kerbIndex = 0;

  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const p = curve.getPointAt(t);
    const side = frames.binormals[i].clone().normalize();
    // Frenet binormal points to the side; use it as the road's right-hand direction.
    const left = p.clone().addScaledVector(side, -half);
    const right = p.clone().addScaledVector(side, half);
    roadPositions.push(left.x, 0.02, left.z, right.x, 0.02, right.z);
    roadNormals.push(0, 1, 0, 0, 1, 0);
    roadUvs.push(0, t * 80, 1, t * 80);
    if (i < SEGMENTS) {
      const a = i * 2;
      roadIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }

    // Kerbs alternate red and white stripes along both edges.
    const striped = Math.floor(i / 6) % 2 === 0;
    const kerbColor = striped ? [0.89, 0.07, 0.07] : [0.95, 0.95, 0.95];
    const outerL = p.clone().addScaledVector(side, -(half + kerbWidth));
    const outerR = p.clone().addScaledVector(side, half + kerbWidth);
    kerbPositions.push(
      outerL.x, 0.04, outerL.z, left.x, 0.04, left.z,
      right.x, 0.04, right.z, outerR.x, 0.04, outerR.z,
    );
    kerbColors.push(...kerbColor, ...kerbColor, ...kerbColor, ...kerbColor);
    if (i < SEGMENTS) {
      const b = kerbIndex * 4;
      const n = (i + 1) * 4;
      kerbIndices.push(b, n, b + 1, b + 1, n, n + 1);
      kerbIndices.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
    }
    kerbIndex++;
  }

  const roadGeometry = new THREE.BufferGeometry();
  roadGeometry.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
  roadGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeometry.setIndex(roadIndices);
  const asphalt = createAsphaltTextures();
  const road = new THREE.Mesh(
    roadGeometry,
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      normalMap: asphalt.normalMap,
      roughnessMap: asphalt.roughnessMap,
      roughness: 1,
      side: THREE.DoubleSide,
    }),
  );
  road.material.userData.pomHeight = asphalt.heightMap;
  road.material.userData.pomScale = 0.012;
  asphalt.heightMap.repeat.set(1, 1);
  loadPhotoscan(road.material, 'asphalt_02', [1, 1]);
  group.add(road);

  // Dashed centre line
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = [];
  const lineIndices = [];
  for (let i = 0; i < SEGMENTS; i += 8) {
    const p = curve.getPointAt(i / SEGMENTS);
    const side = frames.binormals[i].clone().normalize();
    const a = p.clone().addScaledVector(side, -0.25);
    const b = p.clone().addScaledVector(side, 0.25);
    const base = linePositions.length / 3;
    linePositions.push(a.x, 0.03, a.z, b.x, 0.03, b.z);
    const next = curve.getPointAt(Math.min(1, (i + 4) / SEGMENTS));
    const nextSide = frames.binormals[Math.min(SEGMENTS, i + 4)].clone().normalize();
    const c = next.clone().addScaledVector(nextSide, 0.25);
    const d = next.clone().addScaledVector(nextSide, -0.25);
    linePositions.push(c.x, 0.03, c.z, d.x, 0.03, d.z);
    lineIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  lineGeometry.setIndex(lineIndices);
  group.add(new THREE.Mesh(
    lineGeometry,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
  ));

  const kerbGeometry = new THREE.BufferGeometry();
  kerbGeometry.setAttribute('position', new THREE.Float32BufferAttribute(kerbPositions, 3));
  kerbGeometry.setAttribute('color', new THREE.Float32BufferAttribute(kerbColors, 3));
  kerbGeometry.setIndex(kerbIndices);
  group.add(new THREE.Mesh(
    kerbGeometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
  ));

  // Concrete barriers: one continuous wall along each side of the road.
  const WALL_HEIGHT = 1.2;
  const barrierPositions = [];
  const barrierIndices = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const p = curve.getPointAt(i / SEGMENTS);
    const side = frames.binormals[i].clone().normalize();
    // Vertex layout per slice: [left foot, left top, right foot, right top]
    for (const sign of [-1, 1]) {
      const foot = p.clone().addScaledVector(side, sign * BARRIER_DISTANCE);
      barrierPositions.push(foot.x, 0, foot.z, foot.x, WALL_HEIGHT, foot.z);
    }
  }
  for (let i = 0; i < SEGMENTS; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (const o of [0, 2]) {
      barrierIndices.push(a + o, b + o, a + o + 1, a + o + 1, b + o, b + o + 1);
    }
  }
  const barrierGeometry = new THREE.BufferGeometry();
  barrierGeometry.setAttribute('position', new THREE.Float32BufferAttribute(barrierPositions, 3));
  barrierGeometry.setIndex(barrierIndices);
  barrierGeometry.computeVertexNormals();
  const barrier = new THREE.Mesh(
    barrierGeometry,
    new THREE.MeshStandardMaterial({ color: 0xbfc4c9, roughness: 0.8, side: THREE.DoubleSide }),
  );
  barrier.castShadow = true;
  group.add(barrier);

  // Start/finish line
  const start = curve.getPointAt(0);
  const startDir = curve.getTangentAt(0);
  const startGeometry = new THREE.PlaneGeometry(ROAD_WIDTH, 2);
  startGeometry.rotateX(-Math.PI / 2);
  const startLine = new THREE.Mesh(
    startGeometry,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
  );
  startLine.rotation.y = Math.atan2(startDir.x, startDir.z);
  startLine.position.set(start.x, 0.035, start.z);
  group.add(startLine);

  // Low sun from the side, so the car and barriers cast soft, long shadows.
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(80, 120, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -180;
  sun.shadow.camera.right = 180;
  sun.shadow.camera.top = 180;
  sun.shadow.camera.bottom = -180;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0005;
  sun.target.position.set(0, 0, 60);
  group.add(sun.target);
  group.add(sun);
  group.add(new THREE.HemisphereLight(0xdde8ff, 0x3f7d3a, 1.1));

  addRoadsideTrees(group, curve, frames);

  // Every track surface takes shadows from the sun and the car.
  group.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });

  return { group, curve, sun };
}

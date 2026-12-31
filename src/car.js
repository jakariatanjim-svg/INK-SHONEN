import * as THREE from 'three';
import { ROAD_WIDTH, BARRIER_DISTANCE } from './track.js';
import { loadPhotoscan } from './photo-textures.js';

// Tuning for an arcade feel. Units: metres and seconds.
const MAX_SPEED = 46;        // top forward speed
const MAX_REVERSE = 10;
const ACCEL = 26;            // throttle force
const BRAKE = 40;
const DRAG = 0.12;           // air + rolling resistance
const OFFROAD_LIMIT = 0.45;  // share of top speed kept on grass
const MAX_STEER = 0.62;      // radians at the wheels
const STEER_SPEED = 3.2;     // how fast the wheels turn toward input
const WHEELBASE = 2.6;
const MAX_YAW_RATE = 1.2;    // radians per second, the most the car can turn
const CAR_HALF_WIDTH = 1.0;
// The car centre may go this far from the centre line before the barrier stops it.
const WALL_HALF = BARRIER_DISTANCE - CAR_HALF_WIDTH;

// Deterministic random numbers, so the flake pattern is the same on every load.
function seededRandom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Metal flakes as a tangent-space normal map. Each flake is a tiny patch tilted at a random
// angle, so light catches it from some angles and not others, like sparkle under clear paint.
// It is used as the clear-coat normal map, so the flakes sit under the glossy top layer.
let flakeTexture = null;
function getFlakeTexture() {
  if (flakeTexture) return flakeTexture;
  const size = 512;
  const random = seededRandom(2024);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 128;
    data[i + 1] = 128;
    data[i + 2] = 255;
    data[i + 3] = 255;
  }
  const flakes = 7000;
  for (let f = 0; f < flakes; f++) {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    let nx = (random() * 2 - 1) * 0.9;
    let ny = (random() * 2 - 1) * 0.9;
    const len = Math.hypot(nx, ny);
    if (len > 0.95) {
      nx *= 0.95 / len;
      ny *= 0.95 / len;
    }
    const nz = Math.sqrt(1 - nx * nx - ny * ny);
    const r = Math.round(128 + nx * 127);
    const g = Math.round(128 + ny * 127);
    const b = Math.round(nz * 255);
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const o = (((y + dy) % size) * size + ((x + dx) % size)) * 4;
        data[o] = r;
        data[o + 1] = g;
        data[o + 2] = b;
      }
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  flakeTexture = texture;
  return texture;
}

// Side profile of the lower body, drawn in metres: u runs from tail (-2.15) to nose (2.2), v is height.
// Low nose, rising deck over the rear wheels, rounded sills.
function bodyProfile() {
  const shape = new THREE.Shape();
  shape.moveTo(-2.18, 0.34);
  shape.bezierCurveTo(-2.2, 0.5, -2.18, 0.72, -2.1, 0.86);
  shape.bezierCurveTo(-2.0, 0.95, -1.7, 0.98, -1.2, 0.98);
  shape.lineTo(0.9, 0.98);
  shape.bezierCurveTo(1.5, 0.98, 1.95, 0.8, 2.15, 0.64);
  shape.bezierCurveTo(2.27, 0.55, 2.28, 0.44, 2.2, 0.38);
  shape.bezierCurveTo(2.12, 0.32, 1.95, 0.3, 1.7, 0.3);
  shape.lineTo(-1.7, 0.3);
  shape.bezierCurveTo(-2.05, 0.3, -2.16, 0.32, -2.18, 0.34);
  return shape;
}

// Shoulder: the upper body, slightly narrower than the lower body (tumblehome), so the sides tuck in.
function shoulderProfile() {
  const shape = new THREE.Shape();
  shape.moveTo(-2.05, 0.9);
  shape.bezierCurveTo(-1.9, 0.99, -1.5, 1.02, -1.0, 1.0);
  shape.lineTo(0.8, 1.0);
  shape.bezierCurveTo(1.4, 1.0, 1.85, 0.9, 2.1, 0.7);
  shape.lineTo(2.1, 0.6);
  shape.lineTo(-2.05, 0.6);
  shape.closePath();
  return shape;
}

// Side profile of the glass cabin: a raked windscreen, a fastback roof and a short tail.
function cabinProfile() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.15, 0.98);
  shape.bezierCurveTo(-0.85, 1.12, -0.5, 1.26, -0.05, 1.3);
  shape.bezierCurveTo(0.35, 1.32, 0.7, 1.22, 0.95, 1.02);
  shape.lineTo(1.1, 0.98);
  shape.closePath();
  return shape;
}

// Extrude a side profile across the car's width and turn it to face along +z.
// The profile's u axis becomes the car's length and its extrusion becomes the width.
function extrudeAcross(shape, width, bevel, segments = 14) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: segments,
  });
  // The bevel adds to both ends of the depth, so the middle sits at width / 2 - bevel.
  geometry.translate(0, 0, -(width / 2 - bevel));
  geometry.rotateY(-Math.PI / 2);
  return geometry;
}

// A spoked wheel: a tyre, a rim face on each side, and five spokes on the outer face.
function createWheelParts(materials) {
  const tyreGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 36);
  tyreGeometry.rotateZ(Math.PI / 2);
  const faceGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 32);
  faceGeometry.rotateZ(Math.PI / 2);
  const spokeGeometry = new THREE.BoxGeometry(0.03, 0.26, 0.05);
  spokeGeometry.translate(0, 0.13, 0);

  const spin = new THREE.Group();
  spin.add(new THREE.Mesh(tyreGeometry, materials.rubber));
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(faceGeometry, materials.rim);
    face.position.x = side * 0.19;
    spin.add(face);
  }
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeometry, materials.rim);
    spoke.position.x = 0.2;
    spoke.rotation.x = (i / 5) * Math.PI * 2;
    spin.add(spoke);
  }
  return spin;
}

export function createCarModel() {
  const car = new THREE.Group();

  // Clear-coat paint: a glossy top layer, with metal flakes sitting under it.
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xb3121a,
    roughness: 0.4,
    metalness: 0.45,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    clearcoatNormalMap: getFlakeTexture(),
    clearcoatNormalScale: new THREE.Vector2(0.45, 0.45),
    envMapIntensity: 1.2,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.55 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.35, metalness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1a2a38, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.8 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.15, metalness: 1 });
  const headlight = new THREE.MeshStandardMaterial({ color: 0xfff5d0, emissive: 0xfff0c0, emissiveIntensity: 1.5 });
  const taillight = new THREE.MeshStandardMaterial({ color: 0x600000, emissive: 0xff1a1a, emissiveIntensity: 1.2 });

  const add = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    car.add(mesh);
    return mesh;
  };
  const box = (w, h, d, material, x, y, z) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z);

  // Body: lower body, shoulder, cabin. Each one is a real extrusion, so the curves are smooth.
  car.add(new THREE.Mesh(extrudeAcross(bodyProfile(), 1.94, 0.06), paint));
  car.add(new THREE.Mesh(extrudeAcross(shoulderProfile(), 1.8, 0.05), paint));
  car.add(new THREE.Mesh(extrudeAcross(cabinProfile(), 1.5, 0.05), glass));
  // Roof pillars and the dark cowl under the windscreen.
  for (const sx of [-1, 1]) box(0.07, 0.3, 0.1, trim, sx * 0.7, 1.16, -0.45).rotation.z = sx * -0.25;
  box(1.5, 0.05, 0.12, trim, 0, 1.0, 0.95);

  // Wheel arches: a dark liner in each well, so the wheels sit inside the body.
  const arch = new THREE.TorusGeometry(0.5, 0.05, 12, 40, Math.PI);
  for (const z of [1.5, -1.4]) {
    for (const sx of [-1, 1]) {
      const mesh = add(arch, trim, sx * 0.99, 0.42, z, 0, Math.PI / 2, 0);
      mesh.rotation.x = 0;
    }
  }

  // Nose: a dark grille, slim LED headlights, a front splitter.
  box(0.95, 0.2, 0.05, trim, 0, 0.5, 2.2);
  box(0.02, 0.1, 0.02, dark, 0, 0.5, 2.22);
  for (const sx of [-1, 1]) {
    box(0.5, 0.05, 0.06, headlight, sx * 0.62, 0.7, 2.08).rotation.z = sx * -0.12;
  }
  box(2.0, 0.04, 0.44, trim, 0, 0.2, 2.2);

  // Tail: slim light bar, diffuser, twin exhausts.
  for (const sx of [-1, 1]) box(0.6, 0.06, 0.06, taillight, sx * 0.6, 0.72, -2.17);
  box(1.7, 0.14, 0.32, trim, 0, 0.22, -2.1);
  for (const x of [-0.45, 0.45]) {
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16), chrome, x, 0.3, -2.22, Math.PI / 2, 0, 0);
  }

  // Spoiler on two posts.
  box(1.9, 0.07, 0.42, trim, 0, 1.1, -1.95);
  for (const sx of [-0.7, 0.7]) box(0.08, 0.36, 0.1, trim, sx, 0.92, -1.9);

  // Side details: mirrors, sill skirts, door shut lines and handles.
  for (const sx of [-1, 1]) {
    box(0.2, 0.12, 0.14, paint, sx * 1.07, 1.02, 0.6);
    box(0.08, 0.1, 2.9, trim, sx * 0.98, 0.3, 0);
    box(0.012, 0.015, 1.9, trim, sx * 0.975, 0.66, -0.15);
    box(0.012, 0.06, 0.2, trim, sx * 0.975, 0.78, 0.1);
  }

  // Wheels: steering pivots at the front, spin around the axle.
  // Photoscan maps for the tyres and rims. The procedural colours stay until the files load.
  loadPhotoscan(rubber, 'tyre', [2, 1]);
  loadPhotoscan(rim, 'rim', [1, 1]);
  const wheelMaterials = { rubber, rim };
  const wheels = [];
  const wheelPositions = [
    [-1.0, 0.42, 1.5, true],
    [1.0, 0.42, 1.5, true],
    [-1.0, 0.42, -1.4, false],
    [1.0, 0.42, -1.4, false],
  ];
  for (const [x, y, z, steers] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const spin = createWheelParts(wheelMaterials);
    pivot.add(spin);
    car.add(pivot);
    wheels.push({ pivot, spin, steers });
  }

  return { car, wheels };
}

export function createCar(scene, startPosition, startHeading) {
  const { car, wheels } = createCarModel();
  car.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  scene.add(car);

  const state = {
    position: new THREE.Vector2(startPosition.x, startPosition.z),
    heading: startHeading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    // Previous simulation step, used to blend the drawn pose between steps.
    prevX: startPosition.x,
    prevY: startPosition.z,
    prevHeading: startHeading,
    // Pose that is drawn this frame.
    renderX: startPosition.x,
    renderY: startPosition.z,
    renderHeading: startHeading,
    onRoad: true,
    touchingWall: false,
    gear: 1,
    auto: true,
    shiftTimer: 0,
    handbrake: false,
    wheels,
    mesh: car,
  };
  syncMesh(state);
  return state;
}

function syncMesh(state) {
  state.mesh.position.set(state.renderX, 0, state.renderY);
  // Pitch and roll give the body a slight lean under throttle, brake and in corners.
  state.mesh.rotation.set(state.pitch, state.renderHeading, state.roll, 'YXZ');
  for (const wheel of state.wheels) {
    if (wheel.steers) wheel.pivot.rotation.y = state.steerAngle;
    wheel.spin.rotation.x = state.wheelSpin;
  }
}

// Find the closest point on the sampled centre line. Samples are {x, z, tx, tz}.
function nearestSample(samples, px, pz) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const dx = s.x - px;
    const dz = s.z - pz;
    const d = dx * dx + dz * dz;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

// Gearbox. Forward gears 1..5; the upshift speed is the top of each gear's range.
const GEAR_UP = [11, 20, 30, 38, Infinity];   // m/s, shift up above this
const GEAR_DOWN = [0, 8, 16, 25, 33];         // m/s, shift down below this (gap gives hysteresis)
const GEAR_FORCE = [1.0, 0.85, 0.7, 0.58, 0.5]; // torque per gear: lower gears pull harder
const REVERSE_FORCE = 0.5;
const SHIFT_TIME = 0.35;     // seconds with no drive force while the gearbox changes gear
const STOP_SPEED = 0.5;      // below this the car counts as stopped
const HANDBRAKE_DECEL = 14;  // m/s^2 on the rear wheels; the rear loses grip, so the car slides
const HANDBRAKE_YAW = 1.35;  // extra turn while the handbrake is on

// Gear: -1 reverse, 0 neutral, 1..5 forward. Auto mode picks forward gears by speed.
// Reverse: when stopped, holding brake (S / down) selects reverse and then drives backward.
// Holding throttle while stopped in reverse selects first gear.
function setGear(state, gear) {
  if (gear === state.gear) return;
  // A change between forward gears takes time. Reverse and neutral change at once.
  if (gear > 0 && state.gear > 0) state.shiftTimer = SHIFT_TIME;
  state.gear = gear;
}

function updateGearbox(state, controls, dt) {
  if (state.shiftTimer > 0) state.shiftTimer = Math.max(0, state.shiftTimer - dt);
  if (controls.toggleAuto) state.auto = !state.auto;
  if (controls.shiftUp || controls.shiftDown) {
    state.auto = false;
    if (controls.shiftUp) setGear(state, Math.min(5, state.gear + 1));
    if (controls.shiftDown) setGear(state, Math.max(-1, state.gear - 1));
    return;
  }
  if (!state.auto) return;

  const v = state.speed;
  const stopped = Math.abs(v) <= STOP_SPEED;
  if (state.gear === 0) setGear(state, 1);
  if (stopped && controls.brake > 0 && controls.throttle === 0 && state.gear > 0) {
    setGear(state, -1);
  } else if (stopped && controls.throttle > 0 && state.gear === -1) {
    setGear(state, 1);
  }
  if (state.shiftTimer > 0 || state.gear <= 0) return;
  if (state.gear < 5 && v > GEAR_UP[state.gear - 1]) setGear(state, state.gear + 1);
  else if (state.gear > 1 && v < GEAR_DOWN[state.gear - 1]) setGear(state, state.gear - 1);
}

// Advance the car by dt seconds using the current controls.
// controls: { throttle: 0..1, brake: 0..1, steer: -1..1, handbrake: bool, shiftUp, shiftDown, toggleAuto: one-shot bools }
// samples: sampled centre line of the track, each {x, z}.
export function updateCar(state, controls, dt, samples) {
  state.prevX = state.position.x;
  state.prevY = state.position.y;
  state.prevHeading = state.heading;

  // Grass slows the car down, so top speed depends on where it is.
  const near = nearestSample(samples, state.position.x, state.position.y);
  state.onRoad = near.distance <= ROAD_WIDTH / 2;
  const topSpeed = state.onRoad ? MAX_SPEED : MAX_SPEED * OFFROAD_LIMIT;

  updateGearbox(state, controls, dt);
  const handbrake = !!controls.handbrake;
  state.handbrake = handbrake;
  const v = state.speed;
  const shifting = state.shiftTimer > 0;

  // Drive force by gear. In reverse the brake pedal drives backward and the throttle brakes.
  let accel = 0;
  if (state.gear === -1) {
    if (!shifting) accel -= controls.brake * ACCEL * REVERSE_FORCE;
  } else if (state.gear > 0 && !shifting) {
    const g = state.gear - 1;
    // Rev limiter: in a gear above its range, the engine stops pulling.
    const overRev = v > GEAR_UP[g] * 1.08;
    if (!overRev) accel += controls.throttle * ACCEL * GEAR_FORCE[g];
  }
  // Pedal that opposes motion: brake in forward gears, throttle in reverse.
  const opposing = state.gear === -1 ? controls.throttle : controls.brake;
  accel -= opposing * BRAKE * Math.sign(v);
  if (handbrake && Math.abs(v) > STOP_SPEED) accel -= HANDBRAKE_DECEL * Math.sign(v);
  // Air and rolling resistance.
  accel -= Math.sign(v) * (DRAG * v * v * 0.05 + 2);

  state.speed += accel * dt;
  if (state.speed > topSpeed) {
    state.speed = Math.max(topSpeed, state.speed - 20 * dt);
  }
  state.speed = Math.max(-MAX_REVERSE, Math.min(state.speed, MAX_SPEED));
  const idle = controls.throttle === 0 && controls.brake === 0 && !handbrake;
  if (idle && Math.abs(state.speed) < STOP_SPEED) state.speed = 0;

  // Steering: the wheels turn toward the input, the heading follows the wheels.
  // Negated: a positive heading change turns toward -x, which is screen right for the chase camera.
  const targetSteer = -controls.steer * MAX_STEER;
  const maxStep = STEER_SPEED * dt;
  const steerDelta = targetSteer - state.steerAngle;
  state.steerAngle += Math.max(-maxStep, Math.min(maxStep, steerDelta));

  // At speed the wheels turn less, and the yaw rate is capped. Without this the car spins at top speed.
  const speedFactor = Math.min(1, Math.abs(state.speed) / 6);
  const steerScale = 1 / (1 + Math.abs(state.speed) / 20);
  const slide = handbrake && Math.abs(state.speed) > STOP_SPEED ? HANDBRAKE_YAW : 1;
  const rawTurn = (state.speed / WHEELBASE) * Math.tan(state.steerAngle * steerScale) * speedFactor * slide;
  const turnRate = Math.max(-MAX_YAW_RATE * slide, Math.min(MAX_YAW_RATE * slide, rawTurn));
  state.heading += turnRate * dt;

  // Move along the heading.
  state.position.x += Math.sin(state.heading) * state.speed * dt;
  state.position.y += Math.cos(state.heading) * state.speed * dt;

  // Barrier collision: push the car back inside the walls and lose speed.
  const wasTouchingWall = state.touchingWall;
  state.touchingWall = false;
  const after = nearestSample(samples, state.position.x, state.position.y);
  if (after.distance > WALL_HALF) {
    const s = samples[after.index];
    const nx = state.position.x - s.x;
    const nz = state.position.y - s.z;
    const len = Math.hypot(nx, nz) || 1;
    state.position.x = s.x + (nx / len) * WALL_HALF;
    state.position.y = s.z + (nz / len) * WALL_HALF;
    // A hard hit costs speed once. Scraping along the wall costs a little each step.
    state.speed *= wasTouchingWall ? 0.995 : 0.6;
    state.touchingWall = true;
  }

  // Lean: lateral acceleration is speed times turn rate. Pitch follows throttle and brake.
  const lateral = state.speed * turnRate;
  const targetRoll = Math.max(-0.07, Math.min(0.07, -lateral * 0.006));
  const targetPitch = controls.throttle * 0.02 - controls.brake * 0.035;
  const lean = 1 - Math.exp(-8 * dt);
  state.roll += (targetRoll - state.roll) * lean;
  state.pitch += (targetPitch - state.pitch) * lean;

  state.wheelSpin += (state.speed * dt) / 0.42;
}

// Put the car back on the road at the nearest centre-line point, facing along the track, stopped.
export function resetCar(state, samples) {
  const near = nearestSample(samples, state.position.x, state.position.y);
  const n = samples.length;
  const before = samples[(near.index - 1 + n) % n];
  const after = samples[(near.index + 1) % n];
  const s = samples[near.index];
  const heading = Math.atan2(after.x - before.x, after.z - before.z);
  state.position.set(s.x, s.z);
  state.heading = heading;
  state.speed = 0;
  state.steerAngle = 0;
  state.gear = 1;
  state.shiftTimer = 0;
  state.roll = 0;
  state.pitch = 0;
  state.touchingWall = false;
  state.prevX = s.x;
  state.prevY = s.z;
  state.prevHeading = heading;
  state.renderX = s.x;
  state.renderY = s.z;
  state.renderHeading = heading;
}

// Draw the car between the last two simulation steps. alpha is 0..1.
// Heading is blended along the shortest turn, so it never spins the long way round.
export function renderCar(state, alpha) {
  state.renderX = state.prevX + (state.position.x - state.prevX) * alpha;
  state.renderY = state.prevY + (state.position.y - state.prevY) * alpha;
  let delta = state.heading - state.prevHeading;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  state.renderHeading = state.prevHeading + delta * alpha;
  syncMesh(state);
}

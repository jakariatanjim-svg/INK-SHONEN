import * as THREE from 'three';
import { ROAD_WIDTH, BARRIER_DISTANCE } from './track.js';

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
const CAR_HALF_WIDTH = 1.0;
// The car centre may go this far from the centre line before the barrier stops it.
const WALL_HALF = BARRIER_DISTANCE - CAR_HALF_WIDTH;

export function createCarModel() {
  const car = new THREE.Group();

  // Clear-coat paint: a thin glossy layer over the colour, like a real car.
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xe10600,
    roughness: 0.4,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1f3345, roughness: 0.1, metalness: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.2), paint);
  body.position.y = 0.55;
  car.add(body);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 0.9), paint);
  nose.position.set(0, 0.45, 2.45);
  nose.rotation.x = -0.2;
  car.add(nose);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.9), glass);
  cabin.position.set(0, 1.1, -0.2);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.6), paint);
  roof.position.set(0, 1.45, -0.2);
  car.add(roof);

  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.5), dark);
  spoiler.position.set(0, 1.05, -2.0);
  car.add(spoiler);
  for (const sx of [-0.7, 0.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.12), dark);
    post.position.set(sx, 0.8, -1.9);
    car.add(post);
  }

  // Number plate stripe in white for a simple racing look
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 4.2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  stripe.position.set(0, 0.86, 0);
  car.add(stripe);

  // Wheels rotate around X, so the group is turned for steering separately.
  const wheelGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 20);
  wheelGeometry.rotateZ(Math.PI / 2);
  const rimGeometry = new THREE.CylinderGeometry(0.24, 0.24, 0.38, 14);
  rimGeometry.rotateZ(Math.PI / 2);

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
    const spin = new THREE.Group();
    spin.add(new THREE.Mesh(wheelGeometry, rubber));
    spin.add(new THREE.Mesh(rimGeometry, rim));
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

// Advance the car by dt seconds using the current controls.
// controls: { throttle: 0..1, brake: 0..1, steer: -1..1 }
// samples: sampled centre line of the track, each {x, z}.
export function updateCar(state, controls, dt, samples) {
  state.prevX = state.position.x;
  state.prevY = state.position.y;
  state.prevHeading = state.heading;

  // Grass slows the car down, so top speed depends on where it is.
  const near = nearestSample(samples, state.position.x, state.position.y);
  state.onRoad = near.distance <= ROAD_WIDTH / 2;
  const topSpeed = state.onRoad ? MAX_SPEED : MAX_SPEED * OFFROAD_LIMIT;

  // Longitudinal speed: throttle pushes, brake slows, drag and rolling resistance pull back.
  let accel = controls.throttle * ACCEL;
  if (controls.brake > 0) {
    accel -= BRAKE * controls.brake * Math.sign(state.speed || 1);
  }
  accel -= Math.sign(state.speed) * (DRAG * state.speed * state.speed * 0.05 + 2);
  state.speed += accel * dt;
  if (state.speed > topSpeed) {
    state.speed = Math.max(topSpeed, state.speed - 20 * dt);
  }
  state.speed = Math.max(-MAX_REVERSE, Math.min(state.speed, MAX_SPEED));
  const idle = controls.throttle === 0 && controls.brake === 0;
  if (idle && Math.abs(state.speed) < 0.5) state.speed = 0;

  // Steering: the wheels turn toward the input, the heading follows the wheels.
  // Negated: a positive heading change turns toward -x, which is screen right for the chase camera.
  const targetSteer = -controls.steer * MAX_STEER;
  const maxStep = STEER_SPEED * dt;
  const steerDelta = targetSteer - state.steerAngle;
  state.steerAngle += Math.max(-maxStep, Math.min(maxStep, steerDelta));

  const speedFactor = Math.min(1, Math.abs(state.speed) / 6);
  const turnRate = (state.speed / WHEELBASE) * Math.tan(state.steerAngle) * speedFactor;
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

import * as THREE from 'three';
import { createTrack } from './track.js';
import { createCar, updateCar, renderCar, resetCar } from './car.js';
import { createControls, isTouchDevice } from './controls.js';
import { setupSunShadows, setupGraphics, updateGraphics } from './graphics.js';
import { Puddles, SmokePool } from './effects.js';
import { createCinematic } from './cinematic.js';
import './style.css';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
// Soft shadows and a filmic tone curve so bright areas do not burn out to flat white.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4ff);
scene.fog = new THREE.Fog(0x9fd4ff, 220, 520);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

const { group: trackGroup, curve, sun } = createTrack();
scene.add(trackGroup);

// Dense samples of the centre line, used for the car's track position and walls.
const samples = curve.getSpacedPoints(1500).map((p) => ({ x: p.x, z: p.z }));

const startPoint = curve.getPointAt(0);
const startTangent = curve.getTangentAt(0);
const startHeading = Math.atan2(startTangent.x, startTangent.z);
const car = createCar(scene, startPoint, startHeading);

// The car sits on layers 0 and 1. Layer 1 alone is drawn for the motion-blur pass.
car.mesh.traverse((o) => o.layers.enable(1));
camera.layers.enable(1);
setupSunShadows(sun);
setupGraphics(scene);
const sunDirection = sun.position.clone().sub(sun.target.position).normalize();

// Wet puddles beside the racing line, with rain and tyre splashes making rings.
const puddleCentres = [0.2, 0.47, 0.73].map((t) => {
  const p = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t);
  const side = t > 0.4 ? 3.5 : -3.5;
  return { x: p.x - tangent.z * side, z: p.z + tangent.x * side, radius: 2.6 };
});
const puddles = new Puddles(scene, puddleCentres);
const smoke = new SmokePool(scene);
const cinematic = createCinematic(renderer, scene, camera, sunDirection);

const controls = createControls(app);

// HUD
const hud = document.createElement('div');
hud.className = 'hud';
hud.innerHTML = '<div class="speed"><span class="value">0</span><span class="unit">km/h</span></div><div class="gear"><span class="g">N</span><span class="mode">AUTO</span></div><div class="handbrake" hidden>HAND</div><div class="surface">ON ROAD</div>';
app.appendChild(hud);
const speedEl = hud.querySelector('.value');
const surfaceEl = hud.querySelector('.surface');
const gearEl = hud.querySelector('.gear .g');
const modeEl = hud.querySelector('.gear .mode');
const handbrakeEl = hud.querySelector('.handbrake');
let shownGear = '';
let shownMode = '';

const hint = document.createElement('div');
hint.className = 'hint';
hint.textContent = isTouchDevice()
  ? 'Use the buttons to steer, accelerate and brake.'
  : 'Arrow keys or W A S D to drive. Down or S to brake, and to reverse from a stop. Space handbrake, Q E gears, C auto or manual, R reset.';
app.appendChild(hint);
setTimeout(() => hint.classList.add('fade'), 4000);

// Camera follows behind the car and eases toward it.
// Speed widens the field of view, and a barrier hit adds a short shake.
// The shake is kept out of the smoothed position, so it never drags the follow.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3(startPoint.x, 6, startPoint.z - 12);
const lookTarget = new THREE.Vector3();
const shakeOffset = new THREE.Vector3();
let trauma = 0;
let shakeTime = 0;
let baseFov = 60;

function addTrauma(amount) {
  trauma = Math.min(1, trauma + amount);
}

function updateCamera(dt) {
  const h = car.renderHeading;
  const speedRatio = Math.min(1, Math.abs(car.speed) / 46);
  const back = 9 + speedRatio * 4;
  const height = 4 + speedRatio * 1.5;
  cameraTarget.set(
    car.renderX - Math.sin(h) * back,
    height,
    car.renderY - Math.cos(h) * back,
  );
  const k = 1 - Math.exp(-6 * dt);
  cameraPosition.lerp(cameraTarget, k);

  // Shake: trauma decays over time, and the offset grows with trauma squared.
  trauma = Math.max(0, trauma - dt * 1.6);
  shakeTime += dt * 40;
  const shake = reducedMotion.matches ? 0 : trauma * trauma * 0.6;
  shakeOffset.set(Math.sin(shakeTime * 1.3) * shake, Math.sin(shakeTime * 1.9) * shake * 0.5, Math.cos(shakeTime * 1.7) * shake);
  camera.position.copy(cameraPosition).add(shakeOffset);

  // Field of view opens up with speed, which sells the feeling of pace.
  const targetFov = 60 + speedRatio * 12;
  baseFov += (targetFov - baseFov) * (1 - Math.exp(-3 * dt));
  if (Math.abs(camera.fov - baseFov) > 0.01) {
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
  }

  lookTarget.set(car.renderX + Math.sin(h) * 4, 1, car.renderY + Math.cos(h) * 4);
  camera.lookAt(lookTarget);
}
updateCamera(1);

// The HUD only touches the DOM when a value changes, not every frame.
let shownSpeed = -1;
let shownSurface = '';
function updateHud() {
  const gear = car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : String(car.gear);
  if (gear !== shownGear) {
    shownGear = gear;
    gearEl.textContent = gear;
  }
  const mode = car.auto ? 'AUTO' : 'MANUAL';
  if (mode !== shownMode) {
    shownMode = mode;
    modeEl.textContent = mode;
  }
  handbrakeEl.hidden = !car.handbrake;
  const speed = Math.round(Math.abs(car.speed) * 3.6);
  if (speed !== shownSpeed) {
    shownSpeed = speed;
    speedEl.textContent = speed;
  }
  const surface = car.touchingWall ? 'wall' : car.onRoad ? 'road' : 'grass';
  if (surface !== shownSurface) {
    shownSurface = surface;
    surfaceEl.textContent = car.touchingWall ? 'BARRIER' : car.onRoad ? 'ON ROAD' : 'OFF ROAD';
    surfaceEl.dataset.state = surface;
  }
}

// Fixed-step simulation keeps driving the same on any frame rate.
const STEP = 1 / 120;
let accumulator = 0;
let last = performance.now();

function frame(now) {
  const frameTime = Math.min((now - last) / 1000, 0.1);
  last = now;
  accumulator += frameTime;
  const input = controls.update();
  if (input.reset) {
    resetCar(car, samples);
    accumulator = 0;
  }
  // Gear pulses apply on the first fixed step of this frame only.
  let pulses = { shiftUp: input.shiftUp, shiftDown: input.shiftDown, toggleAuto: input.toggleAuto };
  while (accumulator >= STEP) {
    const wasTouchingWall = car.touchingWall;
    updateCar(car, { ...input, ...pulses }, STEP, samples);
    pulses = { shiftUp: false, shiftDown: false, toggleAuto: false };
    if (car.touchingWall && !wasTouchingWall) addTrauma(0.45);
    accumulator -= STEP;
  }
  renderCar(car, accumulator / STEP);
  updateCamera(frameTime);
  updateHud();

  // Tyre smoke when the car slides or brakes hard.
  const yawRate = (car.heading - car.prevHeading) / STEP;
  const lateral = car.speed * yawRate;
  const braking = controls.brake > 0 && Math.abs(car.speed) > 8;
  if ((Math.abs(lateral) > 6 || braking) && Math.random() < 0.6) {
    const h = car.renderHeading;
    smoke.emit(car.renderX - Math.sin(h) * 1.6, 0.4, car.renderY - Math.cos(h) * 1.6);
  }
  smoke.update(frameTime);
  puddles.update(frameTime, car.renderX, car.renderY, Math.abs(car.speed));
  updateGraphics();

  cinematic.render({
    dt: frameTime,
    carNow: [car.renderX, car.renderY],
    carPrev: [car.prevX, car.prevY],
    hazeOn: !reducedMotion.matches,
    blurOn: !reducedMotion.matches,
    raysOn: true,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  cinematic.setSize(window.innerWidth, window.innerHeight);
});


import * as THREE from 'three';
import { createTrack } from './track.js';
import { createCar, updateCar } from './car.js';
import { createControls, isTouchDevice } from './controls.js';
import './style.css';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
// Soft shadows and a filmic tone curve so bright areas do not burn out to flat white.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4ff);
scene.fog = new THREE.Fog(0x9fd4ff, 220, 520);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

const { group: trackGroup, curve } = createTrack();
scene.add(trackGroup);

// Dense samples of the centre line, used for the car's track position and walls.
const samples = curve.getSpacedPoints(1500).map((p) => ({ x: p.x, z: p.z }));

const startPoint = curve.getPointAt(0);
const startTangent = curve.getTangentAt(0);
const startHeading = Math.atan2(startTangent.x, startTangent.z);
const car = createCar(scene, startPoint, startHeading);

const controls = createControls(app);

// HUD
const hud = document.createElement('div');
hud.className = 'hud';
hud.innerHTML = '<div class="speed"><span class="value">0</span><span class="unit">km/h</span></div><div class="surface">ON ROAD</div>';
app.appendChild(hud);
const speedEl = hud.querySelector('.value');
const surfaceEl = hud.querySelector('.surface');

const hint = document.createElement('div');
hint.className = 'hint';
hint.textContent = isTouchDevice()
  ? 'Use the buttons to steer, accelerate and brake.'
  : 'Arrow keys or W A S D to drive. Down or S to brake.';
app.appendChild(hint);
setTimeout(() => hint.classList.add('fade'), 4000);

// Camera follows behind the car and eases toward it.
const cameraTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
function updateCamera(dt) {
  const h = car.heading;
  const back = 9 + Math.min(Math.abs(car.speed) * 0.08, 4);
  const height = 4 + Math.min(Math.abs(car.speed) * 0.02, 1.5);
  cameraTarget.set(
    car.position.x - Math.sin(h) * back,
    height,
    car.position.y - Math.cos(h) * back,
  );
  const k = 1 - Math.exp(-6 * dt);
  camera.position.lerp(cameraTarget, k);
  lookTarget.set(car.position.x + Math.sin(h) * 4, 1, car.position.y + Math.cos(h) * 4);
  camera.lookAt(lookTarget);
}
camera.position.set(startPoint.x, 6, startPoint.z - 12);
updateCamera(1);

function updateHud() {
  speedEl.textContent = Math.round(Math.abs(car.speed) * 3.6);
  surfaceEl.textContent = car.touchingWall ? 'BARRIER' : car.onRoad ? 'ON ROAD' : 'OFF ROAD';
  surfaceEl.dataset.state = car.touchingWall ? 'wall' : car.onRoad ? 'road' : 'grass';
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
  while (accumulator >= STEP) {
    updateCar(car, input, STEP, samples);
    accumulator -= STEP;
  }
  updateCamera(frameTime);
  updateHud();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


import * as THREE from 'three';
import './styles.css';
import { buildCity } from './world/city';
import { PlayerController } from './player/controller';

// First scratch build: the city map and the ninja player only.
// Other systems (shops, vehicles, NPCs, UI menus) come in later steps.

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const sky = new THREE.Color(0x93b8de);
scene.background = sky;
scene.fog = new THREE.Fog(sky, 60, 170);

const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 400);

scene.add(new THREE.HemisphereLight(0xdde8ff, 0x5a5448, 1.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(60, 120, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const shadowCam = sun.shadow.camera;
shadowCam.left = -70;
shadowCam.right = 70;
shadowCam.top = 70;
shadowCam.bottom = -70;
shadowCam.far = 320;
scene.add(sun);
scene.add(sun.target);

scene.add(buildCity());
const player = new PlayerController(scene, canvas);

function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  player.update(dt, camera);
  // Keep the sun's shadow box centred on the player.
  sun.position.set(player.position.x + 60, 120, player.position.z + 40);
  sun.target.position.copy(player.position);
  sun.target.updateMatrixWorld();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

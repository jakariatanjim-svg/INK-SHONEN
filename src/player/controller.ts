import * as THREE from 'three';
import { solids } from '../world/layout';
import { createNinja, poseNinja, type Look, type NinjaRig } from './ninja';

const WALK_SPEED = 4.2;
const RUN_SPEED = 7.2;
const RADIUS = 0.35;
const CAMERA_DISTANCE = 4.2;

/** Keeps the player inside the map area. */
const BOUNDS = { x0: -590, x1: 230, z0: -590, z1: 590 };

/** Keyboard, mouse-drag and camera state, owned by the controller. */
export class PlayerController {
  readonly rig: NinjaRig;
  readonly position = new THREE.Vector3(0, 0, -40);
  /** Direction the player faces, as a yaw angle around Y. */
  faceYaw = 0;
  /** Camera orbit angle around the player. */
  camYaw = 0;

  private keys = new Set<string>();
  private phase = 0;
  private animSpeed = 0;
  private dragging = false;
  private lastX = 0;

  constructor(scene: THREE.Scene, canvas: HTMLCanvasElement) {
    this.rig = createNinja('male');
    this.rig.root.position.copy(this.position);
    scene.add(this.rig.root);

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'KeyG' && !e.repeat) this.toggleLook();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
    });
    window.addEventListener('pointerup', () => (this.dragging = false));
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.camYaw -= (e.clientX - this.lastX) * 0.006;
      this.lastX = e.clientX;
    });
  }

  private look: Look = 'male';

  toggleLook(): void {
    this.look = this.look === 'male' ? 'female' : 'male';
    this.rig.setLook(this.look);
  }

  update(dt: number, camera: THREE.PerspectiveCamera): void {
    if (this.keys.has('KeyQ')) this.camYaw += dt * 1.8;
    if (this.keys.has('KeyE')) this.camYaw -= dt * 1.8;

    // Movement is relative to the camera: W goes away from the camera.
    const fx = -Math.sin(this.camYaw);
    const fz = -Math.cos(this.camYaw);
    const rx = -fz;
    const rz = fx;
    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) { mx += fx; mz += fz; }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) { mx -= fx; mz -= fz; }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) { mx += rx; mz += rz; }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) { mx -= rx; mz -= rz; }

    const len = Math.hypot(mx, mz);
    const moving = len > 0.001;
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = running ? RUN_SPEED : WALK_SPEED;

    if (moving) {
      mx /= len;
      mz /= len;
      this.position.x += mx * speed * dt;
      this.position.z += mz * speed * dt;
      // Turn smoothly towards the walking direction.
      const target = Math.atan2(mx, mz);
      this.faceYaw += wrapAngle(target - this.faceYaw) * Math.min(1, dt * 12);
      this.phase += dt * (running ? 10 : 6.5);
    }
    this.resolveCollisions();
    this.position.x = THREE.MathUtils.clamp(this.position.x, BOUNDS.x0, BOUNDS.x1);
    this.position.z = THREE.MathUtils.clamp(this.position.z, BOUNDS.z0, BOUNDS.z1);

    const targetAnim = moving ? (running ? 1 : 0.55) : 0;
    this.animSpeed += (targetAnim - this.animSpeed) * Math.min(1, dt * 8);
    poseNinja(this.rig, this.phase, this.animSpeed, performance.now() / 1000);

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.faceYaw;

    // Third-person camera behind the player.
    const target = new THREE.Vector3(this.position.x, 1.3, this.position.z);
    camera.position.set(
      target.x + Math.sin(this.camYaw) * CAMERA_DISTANCE,
      target.y + 1.5,
      target.z + Math.cos(this.camYaw) * CAMERA_DISTANCE,
    );
    camera.lookAt(target);
  }

  /** Push the player out of any solid box it overlaps (circle against box). */
  private resolveCollisions(): void {
    for (const s of solids) {
      if (s.y0 > 1.8 || s.top < 0.1) continue;
      const x0 = s.x0 - RADIUS;
      const x1 = s.x1 + RADIUS;
      const z0 = s.z0 - RADIUS;
      const z1 = s.z1 + RADIUS;
      const x = this.position.x;
      const z = this.position.z;
      if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue;
      // Push out along the axis with the least overlap.
      const left = x - x0;
      const right = x1 - x;
      const back = z - z0;
      const front = z1 - z;
      const min = Math.min(left, right, back, front);
      if (min === left) this.position.x = x0;
      else if (min === right) this.position.x = x1;
      else if (min === back) this.position.z = z0;
      else this.position.z = z1;
    }
  }
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

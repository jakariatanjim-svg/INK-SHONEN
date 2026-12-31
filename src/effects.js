import * as THREE from 'three';
import { registerMaterial } from './graphics.js';

// Ripple simulation on wet road puddles.
// Each puddle is a small grid where a damped wave equation runs every frame.
// The height field is turned into a normal map, so the surface shows the rings.
const GRID = 96;
const WAVE_SPEED = 0.18;
const DAMPING = 0.985;
const RAIN_RATE = 2.5; // drops per second per puddle

class Puddle {
  constructor(scene, { x, z, radius }) {
    this.x = x;
    this.z = z;
    this.radius = radius;
    this.h = new Float32Array(GRID * GRID);
    this.v = new Float32Array(GRID * GRID);
    this.data = new Uint8Array(GRID * GRID * 4);
    this.tex = new THREE.DataTexture(this.data, GRID, GRID, THREE.RGBAFormat);
    this.tex.wrapS = THREE.ClampToEdgeWrapping;
    this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    this.tex.needsUpdate = true;

    this.material = new THREE.MeshStandardMaterial({
      color: 0x0f1a24,
      roughness: 0.04,
      metalness: 0,
      normalMap: this.tex,
      normalScale: new THREE.Vector2(1.4, 1.4),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    registerMaterial(this.material);
    const geometry = new THREE.CircleGeometry(radius, 48);
    geometry.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.set(x, 0.06, z);
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  // Adds a drop at a world position. Used by rain and by tyres crossing the water.
  drop(px, pz, strength) {
    const dx = px - this.x;
    const dz = pz - this.z;
    if (Math.hypot(dx, dz) > this.radius * 0.95) return;
    // The circle's UV runs along x and -z, and row 0 of the texture is v = 0.
    const gx = Math.round(((dx / this.radius) + 1) * 0.5 * (GRID - 1));
    const gy = Math.round(((-dz / this.radius) + 1) * 0.5 * (GRID - 1));
    const radius = 3;
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        const x = gx + i;
        const y = gy + j;
        if (x < 1 || y < 1 || x > GRID - 2 || y > GRID - 2) continue;
        const d = Math.hypot(i, j) / radius;
        if (d > 1) continue;
        this.h[y * GRID + x] += strength * (1 - d) * (1 - d);
      }
    }
  }

  step() {
    const h = this.h;
    const v = this.v;
    for (let y = 1; y < GRID - 1; y++) {
      for (let x = 1; x < GRID - 1; x++) {
        const i = y * GRID + x;
        const lap = h[i - 1] + h[i + 1] + h[i - GRID] + h[i + GRID] - 4 * h[i];
        v[i] = (v[i] + lap * WAVE_SPEED) * DAMPING;
      }
    }
    for (let y = 1; y < GRID - 1; y++) {
      for (let x = 1; x < GRID - 1; x++) {
        const i = y * GRID + x;
        h[i] += v[i];
      }
    }
  }

  // Height field to normal map, written into the texture every frame.
  writeNormals() {
    const h = this.h;
    const d = this.data;
    const strength = 60;
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const xl = h[y * GRID + Math.max(0, x - 1)];
        const xr = h[y * GRID + Math.min(GRID - 1, x + 1)];
        const yu = h[Math.max(0, y - 1) * GRID + x];
        const yd = h[Math.min(GRID - 1, y + 1) * GRID + x];
        const nx = -(xr - xl) * strength;
        const ny = -(yd - yu) * strength;
        const len = Math.hypot(nx, ny, 1);
        const i = (y * GRID + x) * 4;
        d[i] = ((nx / len) * 0.5 + 0.5) * 255;
        d[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
        d[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
        d[i + 3] = 255;
      }
    }
    this.tex.needsUpdate = true;
  }
}

export class Puddles {
  constructor(scene, centres) {
    this.puddles = centres.map((c) => new Puddle(scene, c));
    this.timer = 0;
  }

  // Rain makes the rings; a moving car disturbs the water it drives through.
  update(dt, carX, carZ, carSpeed) {
    for (const p of this.puddles) {
      if (Math.random() < RAIN_RATE * dt) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * p.radius * 0.9;
        p.drop(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.6);
      }
      if (carSpeed > 2) {
        p.drop(carX, carZ, Math.min(1.5, carSpeed * 0.02) * (Math.random() < 0.5 ? 1 : -1));
      }
      p.step();
      p.step();
      p.writeNormals();
    }
  }
}

// Smoke from the tyres when the car slides or brakes hard.
// The puffs are soft, camera-facing sprites. They are not ray-marched volumes.
export class SmokePool {
  constructor(scene, count = 70) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    this.puffs = [];
    for (let i = 0; i < count; i++) {
      const material = new THREE.SpriteMaterial({
        map: texture,
        color: 0xd8dde3,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      scene.add(sprite);
      this.puffs.push({ sprite, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size: 1 });
    }
    this.next = 0;
  }

  emit(x, y, z) {
    const p = this.puffs[this.next];
    this.next = (this.next + 1) % this.puffs.length;
    p.life = 0;
    p.maxLife = 0.9 + Math.random() * 0.6;
    p.size = 0.9 + Math.random() * 0.6;
    p.vx = (Math.random() - 0.5) * 1.2;
    p.vy = 0.8 + Math.random() * 0.6;
    p.vz = (Math.random() - 0.5) * 1.2;
    p.sprite.position.set(x, y, z);
    p.sprite.visible = true;
  }

  update(dt) {
    for (const p of this.puffs) {
      if (!p.sprite.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const scale = p.size * (1 + t * 2.2);
      p.sprite.scale.set(scale, scale, 1);
      p.sprite.material.opacity = 0.55 * Math.sin(Math.PI * Math.min(1, t)) * (1 - t * 0.3);
    }
  }
}

import * as THREE from 'three';

export type Look = 'male' | 'female';

export interface NinjaRig {
  root: THREE.Group;
  hips: THREE.Group;
  legs: { hip: THREE.Group; knee: THREE.Group }[];
  arms: { shoulder: THREE.Group; elbow: THREE.Group }[];
  head: THREE.Group;
  setLook(look: Look): void;
}

const palette = {
  male: { suit: 0x121722, armor: 0x222c3e, accent: 0x1597c9, glow: 0x3fe0ff },
  female: { suit: 0x231c33, armor: 0x3b2d52, accent: 0xd92d6a, glow: 0xff5c9d },
};

/**
 * Builds a simple ninja from boxes and spheres. Joints are groups, so the
 * walk cycle only has to rotate them. The look (male/female) recolours the suit.
 */
export function createNinja(look: Look): NinjaRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const materials = {
    suit: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    armor: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }),
    accent: new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    glow: new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xb9825c, roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.2, metalness: 1 }),
  };

  const part = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const legs: NinjaRig['legs'] = [];
  const arms: NinjaRig['arms'] = [];

  // Torso and belt sit on the hips.
  const torso = new THREE.Group();
  torso.position.y = 0.96;
  hips.add(torso);
  part(torso, new THREE.BoxGeometry(0.42, 0.62, 0.24), materials.suit, 0, 0.35, 0);
  part(torso, new THREE.BoxGeometry(0.44, 0.1, 0.26), materials.armor, 0, 0.0, 0);
  part(torso, new THREE.BoxGeometry(0.2, 0.05, 0.02), materials.glow, 0, 0.12, 0.13);
  // Backpack and a sword hilt over the shoulder.
  part(torso, new THREE.SphereGeometry(0.12, 12, 10), materials.armor, 0, 0.55, -0.17).scale.set(1, 1.3, 0.6);
  const sword = part(torso, new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8), materials.steel, 0.08, 0.6, -0.27);
  sword.rotation.z = 0.5;

  // Head with mask, eyes and scarf.
  const head = new THREE.Group();
  head.position.y = 1.66 - 0.96;
  torso.add(head);
  part(head, new THREE.SphereGeometry(0.1, 16, 12), materials.skin, 0, 0.12, 0);
  part(head, new THREE.SphereGeometry(0.11, 16, 12), materials.suit, 0, 0.12, 0).scale.set(1, 1, 1);
  for (const s of [-1, 1]) {
    part(head, new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }), s * 0.035, 0.14, 0.095);
  }
  part(head, new THREE.TorusGeometry(0.09, 0.025, 10, 24), materials.accent, 0, 0.0, 0);
  part(head, new THREE.BoxGeometry(0.2, 0.05, 0.1), materials.accent, 0, -0.02, -0.02);

  // Arms: each shoulder group holds an elbow group.
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.25, 1.45 - 0.96, 0);
    torso.add(shoulder);
    part(shoulder, new THREE.CylinderGeometry(0.05, 0.045, 0.3, 10), materials.suit, 0, -0.15, 0);
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);
    part(elbow, new THREE.CylinderGeometry(0.045, 0.035, 0.28, 10), materials.suit, 0, -0.14, 0);
    part(elbow, new THREE.SphereGeometry(0.04, 10, 8), materials.skin, 0, -0.3, 0);
    arms.push({ shoulder, elbow });
  }

  // Legs: hip group holds a knee group.
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.1, -0.02, 0);
    hips.add(hip);
    part(hip, new THREE.CylinderGeometry(0.08, 0.055, 0.44, 12), materials.suit, 0, -0.22, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);
    part(knee, new THREE.CylinderGeometry(0.055, 0.04, 0.42, 12), materials.suit, 0, -0.21, 0);
    part(knee, new THREE.BoxGeometry(0.1, 0.07, 0.22), materials.armor, 0, -0.44, 0.05);
    legs.push({ hip, knee });
  }

  const rig: NinjaRig = {
    root,
    hips,
    legs,
    arms,
    head,
    setLook(next: Look) {
      const p = palette[next];
      materials.suit.color.setHex(p.suit);
      materials.armor.color.setHex(p.armor);
      materials.accent.color.setHex(p.accent);
      materials.glow.color.setHex(p.glow);
      materials.glow.emissive.setHex(p.glow);
    },
  };
  rig.setLook(look);
  return rig;
}

/**
 * Poses the rig from walk phase and speed.
 * speed is 0..1 (0 = standing, 1 = running).
 */
export function poseNinja(rig: NinjaRig, phase: number, speed: number, time: number): void {
  const bob = Math.abs(Math.cos(phase)) * 0.05 * speed;
  rig.hips.position.y = 0.96 + bob + (1 - speed) * Math.sin(time * 2) * 0.004;
  rig.legs.forEach((leg, i) => {
    const q = phase + (i === 0 ? 0 : Math.PI);
    leg.hip.rotation.x = Math.sin(q) * 0.8 * speed;
    leg.knee.rotation.x = Math.max(0, -Math.cos(q)) * 0.9 * speed + 0.05;
  });
  rig.arms.forEach((arm, i) => {
    const q = phase + (i === 0 ? Math.PI : 0);
    arm.shoulder.rotation.x = Math.sin(q) * 0.7 * speed;
    arm.elbow.rotation.x = -0.3 - Math.max(0, -Math.sin(q)) * 0.4 * speed;
  });
  rig.head.rotation.x = -0.05 * speed;
}

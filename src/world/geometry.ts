import {
  AppBase, calculateNormals, Color, Entity, Mesh, MeshInstance,
  StandardMaterial, Vec3,
} from 'playcanvas';

export type Point = [number, number, number];
export type Shape = 'box' | 'sphere' | 'cylinder' | 'cone';

export function material(name: string, hex: string, unlit = false): StandardMaterial {
  const result = new StandardMaterial();
  result.name = name;
  result.diffuse = new Color().fromString(hex);
  result.specular.set(0.025, 0.025, 0.025);
  result.gloss = 0.05;
  result.useLighting = !unlit;
  if (unlit) result.emissive.copy(result.diffuse);
  result.update();
  return result;
}

export function solid(
  parent: Entity, name: string, type: Shape, mat: StandardMaterial,
  position: Point, scale: Point, yaw = 0,
): Entity {
  const entity = new Entity(name);
  entity.addComponent('render', { type, material: mat, castShadows: true, receiveShadows: true });
  entity.setLocalPosition(...position);
  entity.setLocalScale(...scale);
  entity.setLocalEulerAngles(0, yaw, 0);
  parent.addChild(entity);
  return entity;
}

export function segment(
  parent: Entity, name: string, a: Point, b: Point, radius: number,
  mat: StandardMaterial,
): Entity {
  const start = new Vec3(...a);
  const end = new Vec3(...b);
  const length = start.distance(end);
  const center = start.clone().add(end).mulScalar(0.5);
  const entity = solid(parent, name, 'cylinder', mat,
    [center.x, center.y, center.z], [radius * 2, length, radius * 2]);
  // Orient locally; fighter roots can subsequently turn as a complete hierarchy.
  entity.lookAt(end);
  entity.rotateLocal(90, 0, 0);
  return entity;
}

export function meshEntity(
  app: AppBase, parent: Entity, name: string, positions: number[],
  indices: number[], mat: StandardMaterial,
): Entity {
  const mesh = new Mesh(app.graphicsDevice);
  mesh.setPositions(positions);
  mesh.setNormals(calculateNormals(positions, indices));
  mesh.setIndices(indices);
  mesh.update();
  const entity = new Entity(name);
  entity.addComponent('render', {
    meshInstances: [new MeshInstance(mesh, mat)], castShadows: true, receiveShadows: true,
  });
  parent.addChild(entity);
  return entity;
}

export function ring(
  app: AppBase, parent: Entity, name: string, inner: number, outer: number,
  mat: StandardMaterial, position: Point, steps = 64,
): Entity {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = i / steps * Math.PI * 2;
    for (const radius of [inner, outer]) {
      positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    }
    if (i < steps) {
      const n = i * 2;
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
  }
  const entity = meshEntity(app, parent, name, positions, indices, mat);
  entity.setLocalPosition(...position);
  entity.render!.castShadows = false;
  return entity;
}

const BOX_FACES: Point[][] = [
  [[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],
  [[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],
  [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],
  [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],
  [[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]],
  [[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]],
];

// Merge static architecture by material instead of issuing a draw for every brick.
export class BlockBatch {
  private positions: number[] = [];
  private indices: number[] = [];

  box(center: Point, size: Point, yaw = 0): void {
    const angle = yaw * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    for (const face of BOX_FACES) {
      const base = this.positions.length / 3;
      for (const point of face) {
        const x = point[0] * size[0] / 2;
        const z = point[2] * size[2] / 2;
        this.positions.push(center[0] + x*c + z*s,
          center[1] + point[1]*size[1]/2, center[2] - x*s + z*c);
      }
      this.indices.push(base, base+1, base+2, base, base+2, base+3);
    }
  }

  finish(app: AppBase, parent: Entity, name: string, mat: StandardMaterial): Entity {
    return meshEntity(app, parent, name, this.positions, this.indices, mat);
  }
}

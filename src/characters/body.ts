import {
  AppBase, BoundingBox, CULLFACE_NONE, Entity, Mesh, MeshInstance, Vec3,
} from 'playcanvas';
import { material } from '../world/geometry';
import { createBodyMesh } from './body-mesh';
import { StickRig } from './rig';

export class RiggedBody {
  constructor(app: AppBase,parent: Entity,rig: StickRig,color: string) {
    const bodyMaterial = material('Solid matte fighter color',color);
    bodyMaterial.specular.set(0.035,0.035,0.035);
    bodyMaterial.gloss = 0.12;
    bodyMaterial.update();
    const mesh = createBodyMesh(app.graphicsDevice,rig.createSkin(app.graphicsDevice));
    const entity = new Entity('Continuous three-dimensional body');
    parent.addChild(entity);
    const instance = new MeshInstance(mesh,bodyMaterial,entity);
    entity.addComponent('render',{
      meshInstances: [instance],castShadows: true,receiveShadows: true,
    });
    instance.skinInstance = rig.bind(mesh.skin!);
    entity.render!.customAabb = new BoundingBox(new Vec3(0,1.35,0),new Vec3(1.15,1.55,1.15));
    this.createEyes(app,rig);
  }

  private createEyes(app: AppBase,rig: StickRig): void {
    const positions: number[] = [],normals: number[] = [],indices: number[] = [];
    // Small curved eye patches sit on the spherical head and follow its bone directly.
    for (const side of [-1,1]) {
      const corners = [[side*0.055,0.005],[side*0.205,0.095],[side*0.17,-0.015]];
      const subdivisions = 6,rows: number[][] = [];
      for (let i = 0; i <= subdivisions; i++) {
        const row: number[] = [];
        for (let j = 0; j <= subdivisions-i; j++) {
          const a = i/subdivisions,b = j/subdivisions,c = 1-a-b;
          const x = corners[0][0]*a+corners[1][0]*b+corners[2][0]*c;
          const y = corners[0][1]*a+corners[1][1]*b+corners[2][1]*c;
          const z = 0.285*Math.sqrt(Math.max(0,1-x*x/(0.30*0.30)-y*y/(0.31*0.31)));
          row.push(positions.length/3);
          positions.push(x,0.24+y,z+0.005);
          const normal = new Vec3(x/(0.30*0.30),y/(0.31*0.31),z/(0.285*0.285)).normalize();
          normals.push(normal.x,normal.y,normal.z);
        }
        rows.push(row);
      }
      for (let i = 0; i < subdivisions; i++) {
        for (let j = 0; j < subdivisions-i; j++) {
          indices.push(rows[i][j],rows[i+1][j],rows[i][j+1]);
          if (j < subdivisions-i-1) indices.push(rows[i][j+1],rows[i+1][j],rows[i+1][j+1]);
        }
      }
    }
    const mesh = new Mesh(app.graphicsDevice);
    mesh.setPositions(positions);
    mesh.setNormals(normals);
    mesh.setIndices(indices);
    mesh.update();
    const eyeMaterial = material('Ivory eyes without glow','#edf7f1',true);
    eyeMaterial.cull = CULLFACE_NONE;
    eyeMaterial.update();
    const eyes = new Entity('Bone-attached eyes');
    eyes.addComponent('render',{
      meshInstances: [new MeshInstance(mesh,eyeMaterial)],castShadows: false,receiveShadows: false,
    });
    rig.bones.head.entity.addChild(eyes);
  }
}

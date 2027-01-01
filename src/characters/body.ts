import {
  AppBase, BoundingBox, Color, Entity, MeshInstance, Vec3, type StandardMaterial,
} from 'playcanvas';
import { material } from '../world/geometry';
import { createBodyMesh } from './body-mesh';
import { createAppearanceMeshes, type FighterFinish } from './appearance-mesh';
import { StickRig } from './rig';

function tinted(hex: string,gain: number,lift = 0): string {
  const color = new Color().fromString(hex);
  color.set(
    Math.min(1,color.r*gain+lift),
    Math.min(1,color.g*gain+lift),
    Math.min(1,color.b*gain+lift),
  );
  return color.toString(false);
}

function finishes(hex: string): Record<FighterFinish,StandardMaterial> {
  const color = new Color().fromString(hex);
  const darkFighter = Math.max(color.r,color.g,color.b) < 0.15;
  // Own-color cloth dominates each fighter. Neutral trim is not a glowing outline.
  const palette: Record<FighterFinish,string> = {
    skin: tinted(hex,0.74,darkFighter ? 0.13 : 0.12),
    shirt: darkFighter ? '#282e35' : hex,
    pants: tinted(hex,darkFighter ? 0.85 : 0.64,darkFighter ? 0.035 : 0.01),
    trim: tinted(hex,0.23,darkFighter ? 0.015 : 0.025),
    wrap: '#c9c8b6',
    hair: '#171d25',
    eyes: '#e6e4d3',
    sole: '#343a3f',
  };
  const result = {} as Record<FighterFinish,StandardMaterial>;
  for (const key of Object.keys(palette) as FighterFinish[]) {
    const mat = material(`Fighter ${key}`,palette[key]);
    mat.specular.set(0.025,0.025,0.025);
    mat.gloss = key === 'skin' ? 0.12 : 0.04;
    mat.update();
    result[key] = mat;
  }
  return result;
}

export class RiggedBody {
  constructor(app: AppBase,parent: Entity,rig: StickRig,color: string) {
    const materials = finishes(color);
    const skin = rig.createSkin(app.graphicsDevice);
    const body = createBodyMesh(app.graphicsDevice,skin);
    const parts = [
      { name: 'Exposed athletic anatomy with under-cloth face masking',mesh: body,finish: 'skin' as const },
      ...createAppearanceMeshes(app.graphicsDevice,skin),
    ];
    for (const part of parts) {
      const entity = new Entity(part.name);
      if ('bone' in part && part.bone) rig.bones[part.bone].entity.addChild(entity);
      else parent.addChild(entity);
      const instance = new MeshInstance(part.mesh,materials[part.finish],entity);
      entity.addComponent('render',{
        meshInstances: [instance],castShadows: true,receiveShadows: true,
      });
      if (part.mesh.skin) {
        instance.skinInstance = rig.bind(part.mesh.skin);
        // The same animated bounds apply to body and skinned clothing, not head-local parts.
        entity.render!.customAabb = new BoundingBox(new Vec3(0,1.35,0),new Vec3(1.15,1.55,1.15));
      }
    }
  }
}

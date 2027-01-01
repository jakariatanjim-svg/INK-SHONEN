import { Entity, Mat4, Quat, Skin, SkinInstance, Vec3, type GraphicsDevice } from 'playcanvas';
import { BONE_ORDER, JOINTS, PARENTS, type BoneId } from './anatomy';

type Bone = { entity: Entity; inverseBind: Mat4; rest: Vec3 };

export class StickRig {
  readonly root = new Entity('Fighter armature');
  readonly bones = {} as Record<BoneId,Bone>;
  private actor: Entity;
  private inverseRoot = new Mat4();
  private relative = new Mat4();

  constructor(parent: Entity) {
    this.actor = parent;
    parent.addChild(this.root);
    for (const id of BONE_ORDER) {
      const parentId = PARENTS[id];
      const entity = new Entity(id);
      (parentId ? this.bones[parentId].entity : this.root).addChild(entity);
      const joint = JOINTS[id],base = parentId ? JOINTS[parentId] : [0,0,0];
      const rest = new Vec3(joint[0]-base[0],joint[1]-base[1],joint[2]-base[2]);
      entity.setLocalPosition(rest);
      this.bones[id] = { entity,rest,inverseBind: new Mat4() };
    }
    this.inverseRoot.copy(parent.getWorldTransform()).invert();
    for (const id of BONE_ORDER) {
      this.relative.mul2(this.inverseRoot,this.bones[id].entity.getWorldTransform());
      this.bones[id].inverseBind.copy(this.relative).invert();
    }
  }

  createSkin(device: GraphicsDevice): Skin {
    return new Skin(device,BONE_ORDER.map((id) => this.bones[id].inverseBind.clone()),BONE_ORDER);
  }

  bind(skin: Skin): SkinInstance {
    const instance = new SkinInstance(skin);
    instance.bones = BONE_ORDER.map((id) => this.bones[id].entity);
    return instance;
  }

  pose(time: number,phase: number,locomotion: number,_direction: number,running: number,reduced: boolean): void {
    // Pose real joint entities. The engine skins both vertices and normals from these bones.
    for (const id of BONE_ORDER) {
      const bone = this.bones[id];
      bone.entity.setLocalPosition(bone.rest);
      bone.entity.setLocalEulerAngles(0,0,0);
      bone.entity.setLocalScale(1,1,1);
    }
    const idle = reduced ? 0 : 1-locomotion;
    const breath = Math.sin(time*1.9)*idle;
    const swing = Math.sin(phase);
    const bob = Math.cos(phase*2)*0.012*locomotion;
    this.bones.hips.entity.setLocalPosition(0,1.10-locomotion*(0.035+running*0.045)+bob,0);
    this.turn('hips',locomotion*(2+running*3),swing*2*locomotion,swing*locomotion*1.0);
    this.turn('spine',breath*0.45,0,breath*0.35);
    this.turn('chest',locomotion*(2+running*3),-swing*3*locomotion,0);
    this.bones.chest.entity.setLocalScale(1+breath*0.006,1+breath*0.006,1+breath*0.012);
    this.turn('neck',-locomotion*(2+running*3),0,0);
    this.turn('head',-breath*0.4,breath*0.4,0);
    const armSwing = (24+running*20)*locomotion;
    this.turn('leftArm',swing*armSwing,0,-breath*0.6);
    this.turn('rightArm',-swing*armSwing,0,breath*0.6);
    this.turn('leftForearm',-locomotion*(14+running*34)-Math.max(0,swing)*10*locomotion,0,0);
    this.turn('rightForearm',-locomotion*(14+running*34)-Math.max(0,-swing)*10*locomotion,0,0);
    this.turn('leftHand',-running*locomotion*5,0,0);
    this.turn('rightHand',-running*locomotion*5,0,0);
    for (const side of ['left','right'] as const) {
      const sign = side === 'left' ? -1 : 1;
      const cycle = ((phase/(Math.PI*2)+(side === 'left' ? 0 : 0.5))%1+1)%1;
      const stance = 0.60,stride = 0.22+running*0.13;
      let forward: number,lift = 0;
      if (cycle < stance) forward = stride*(1-2*cycle/stance);
      else {
        const t = (cycle-stance)/(1-stance);
        forward = stride*(-1+2*t*t*(3-2*t));
        lift = Math.sin(t*Math.PI)*(0.11+running*0.11);
      }
      const target = new Vec3(sign*(0.35-locomotion*0.08),0.14+lift*locomotion,
        0.035+forward*locomotion);
      this.solveLeg(side,target);
    }
  }

  private turn(id: BoneId,x: number,y: number,z: number): void {
    this.bones[id].entity.setLocalEulerAngles(x,y,z);
  }

  private align(bone: Entity,child: Entity,target: Vec3): void {
    const origin = bone.getPosition();
    const from = child.getPosition().clone().sub(origin).normalize();
    const to = target.clone().sub(origin).normalize();
    const dot = Math.max(-1,Math.min(1,from.dot(to)));
    const axis = new Vec3().cross(from,to);
    const delta = new Quat();
    if (dot < -0.9999) {
      axis.cross(from,Math.abs(from.x) < 0.8 ? Vec3.RIGHT : Vec3.UP).normalize();
      delta.setFromAxisAngle(axis,180);
    } else delta.set(axis.x,axis.y,axis.z,1+dot).normalize();
    bone.setRotation(new Quat().mul2(delta,bone.getRotation()));
  }

  private solveLeg(side: 'left' | 'right',localTarget: Vec3): void {
    const thigh = this.bones[`${side}Thigh`].entity;
    const shin = this.bones[`${side}Shin`].entity;
    const foot = this.bones[`${side}Foot`].entity;
    const hip = thigh.getPosition().clone();
    const upper = this.bones[`${side}Shin`].rest.length();
    const lower = this.bones[`${side}Foot`].rest.length();
    const target = this.actor.getWorldTransform().transformPoint(localTarget,new Vec3());
    const direction = target.clone().sub(hip);
    const distance = Math.max(0.05,Math.min(upper+lower-0.002,direction.length()));
    direction.normalize();
    target.copy(hip).add(direction.clone().mulScalar(distance));
    const pole = this.actor.getWorldTransform().transformVector(new Vec3(0,0,1),new Vec3());
    pole.sub(direction.clone().mulScalar(pole.dot(direction))).normalize();
    const along = (upper*upper-lower*lower+distance*distance)/(2*distance);
    const height = Math.sqrt(Math.max(0,upper*upper-along*along));
    const knee = hip.clone().add(direction.clone().mulScalar(along)).add(pole.mulScalar(height));
    this.align(thigh,shin,knee);
    this.align(shin,foot,target);
    // Ankle orientation is independent of knee flexion, so the sole can stay level on the floor.
    foot.setRotation(this.actor.getRotation());
  }
}

import { Entity, Mat4, Quat, Vec3 } from 'playcanvas';

export type BoneId = 'hips' | 'torso' | 'head' | 'leftArm' | 'leftHand' |
  'rightArm' | 'rightHand' | 'leftThigh' | 'leftShin' | 'rightThigh' | 'rightShin';
export type Weights = Partial<Record<BoneId,number>>;
type Bone = { entity: Entity; inverseBind: Mat4; transform: Mat4 };
const REST: [BoneId,BoneId | null,number,number][] = [
  ['hips',null,0,1.12], ['torso','hips',0,0.33], ['head','torso',0,0.62],
  ['leftArm','torso',-0.23,0.44], ['leftHand','leftArm',-0.22,-0.40],
  ['rightArm','torso',0.23,0.44], ['rightHand','rightArm',0.22,-0.40],
  ['leftThigh','hips',-0.12,0], ['leftShin','leftThigh',-0.14,-0.53],
  ['rightThigh','hips',0.12,0], ['rightShin','rightThigh',0.14,-0.53],
];

export class StickRig {
  readonly root = new Entity('Silhouette skeleton');
  readonly bones = {} as Record<BoneId,Bone>;
  private inverseRoot = new Mat4();
  private relative = new Mat4();
  private rotation = new Quat();

  constructor(parent: Entity) {
    parent.addChild(this.root);
    for (const [id,parentId,x,y] of REST) {
      const entity = new Entity(id);
      (parentId ? this.bones[parentId].entity : this.root).addChild(entity);
      entity.setLocalPosition(x,y,0);
      this.bones[id] = { entity,inverseBind: new Mat4(),transform: new Mat4() };
    }
    this.inverseRoot.copy(this.root.getWorldTransform()).invert();
    for (const [id] of REST) {
      this.relative.mul2(this.inverseRoot,this.bones[id].entity.getWorldTransform());
      this.bones[id].inverseBind.copy(this.relative).invert();
    }
  }

  pose(time: number,phase: number,locomotion: number,direction: number,running: number,reduced: boolean): void {
    const idle = reduced ? 0 : 1-locomotion;
    const breath = Math.sin(time*1.9+phase)*idle;
    const swing = Math.sin(phase);
    const bounce = (1-Math.cos(phase*2))*0.024*locomotion;
    this.root.setLocalPosition(0,breath*0.009+bounce,0);
    this.root.setLocalEulerAngles(0,0,-direction*locomotion*(2+running*3));
    this.turn('hips',0,0,-swing*1.2*locomotion);
    this.turn('torso',0,swing*2*locomotion,breath*0.45);
    this.bones.torso.entity.setLocalScale(1,1+breath*0.006,1);
    this.turn('head',0,0,-breath*0.4);
    // Lateral strides match the fighting plane, with a small depth swing for readable overlap.
    const stride = locomotion*(20+running*14);
    this.turn('leftThigh',swing*stride*0.32,0,-swing*direction*stride);
    this.turn('rightThigh',-swing*stride*0.32,0,swing*direction*stride);
    this.turn('leftShin',Math.max(0,-swing)*12*locomotion,0,
      Math.max(0,-swing)*direction*(25+running*18)*locomotion);
    this.turn('rightShin',Math.max(0,swing)*12*locomotion,0,
      Math.max(0,swing)*direction*(25+running*18)*locomotion);
    this.turn('leftArm',-swing*stride*0.4,0,-breath*0.7+swing*direction*stride*0.7);
    this.turn('rightArm',swing*stride*0.4,0,breath*0.7-swing*direction*stride*0.7);
    this.turn('leftHand',-locomotion*(12+running*18),0,breath*0.5);
    this.turn('rightHand',-locomotion*(12+running*18),0,-breath*0.5);
    this.inverseRoot.copy(this.root.parent!.getWorldTransform()).invert();
    for (const [id] of REST) {
      const bone = this.bones[id];
      this.relative.mul2(this.inverseRoot,bone.entity.getWorldTransform());
      bone.transform.mul2(this.relative,bone.inverseBind);
    }
    // Keep the support foot above the stone instead of letting the stride sink into it.
    const foot = new Vec3();
    let lowest = Infinity;
    for (const side of [-1,1]) {
      for (const x of [0.30,0.47]) {
        this.bones[side < 0 ? 'leftShin' : 'rightShin'].transform.transformPoint(
          new Vec3(side*x,0.055,0),foot);
        lowest = Math.min(lowest,foot.y);
      }
    }
    for (const [id] of REST) this.bones[id].transform.data[13] += 0.035-lowest;
  }

  private turn(id: BoneId,x: number,y: number,z: number): void {
    this.rotation.setFromEulerAngles(x,y,z);
    this.bones[id].entity.setLocalRotation(this.rotation);
  }

  deform(x: number,y: number,z: number,weights: Weights,out: Vec3,scratch: Vec3): void {
    out.set(0,0,0);
    for (const id in weights) {
      const weight = weights[id as BoneId]!;
      scratch.set(x,y,z);
      this.bones[id as BoneId].transform.transformPoint(scratch,scratch);
      out.x += scratch.x*weight;
      out.y += scratch.y*weight;
      out.z += scratch.z*weight;
    }
  }
}

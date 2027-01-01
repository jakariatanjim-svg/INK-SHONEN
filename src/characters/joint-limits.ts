import { Entity, Quat, Vec3 } from 'playcanvas';

type Range = readonly [number,number];
type Joint = {
  bone: Entity; rest: Quat; flex: Vec3; side: Vec3; twist: Vec3;
  flexRange: Range; sideRange: Range; twistRange: Range;
};
const clamp=(v: number,range: Range)=>Math.max(range[0],Math.min(range[1],v));
const degrees=180/Math.PI;

/** Anatomical limits in each joint's original bind frame, never global Euler angles. */
export class HumanJointLimits {
  private joints=new Map<string,Joint>();

  constructor(model: Entity,bone: (name: string)=>Entity) {
    const actor=model.parent as Entity;
    const forward=actor.getRotation().transformVector(new Vec3(0,0,1));
    const right=actor.getRotation().transformVector(Vec3.RIGHT);
    const up=actor.getRotation().transformVector(Vec3.UP);
    const add=(name: string,flex: Vec3,side: Vec3,twist: Vec3,f: Range,s: Range,t: Range)=>{
      const entity=bone(name),inverse=entity.getRotation().clone().invert();
      this.joints.set(name,{
        bone:entity,rest:entity.getLocalRotation().clone(),
        flex:inverse.transformVector(flex).normalize(),
        side:inverse.transformVector(side).normalize(),
        twist:inverse.transformVector(twist).normalize(),flexRange:f,sideRange:s,twistRange:t,
      });
    };
    for (const side of ['l','r']) {
      const thigh=bone(`thigh_${side}`),calf=bone(`calf_${side}`),foot=bone(`foot_${side}`);
      const upper=bone(`upperarm_${side}`),lower=bone(`lowerarm_${side}`),hand=bone(`hand_${side}`);
      const leg=calf.getPosition().clone().sub(thigh.getPosition()).normalize();
      const shin=foot.getPosition().clone().sub(calf.getPosition()).normalize();
      const arm=lower.getPosition().clone().sub(upper.getPosition()).normalize();
      const forearm=hand.getPosition().clone().sub(lower.getPosition()).normalize();
      const outward=right.clone().mulScalar(thigh.getPosition().clone().sub(bone('pelvis').getPosition()).dot(right)>=0?1:-1);
      add(`thigh_${side}`,new Vec3().cross(leg,forward),new Vec3().cross(leg,outward),leg,[-35,110],[-22,55],[-35,35]);
      // Knees flex backwards at the shin; elbows flex forwards at the forearm.
      add(`calf_${side}`,new Vec3().cross(shin,forward.clone().mulScalar(-1)),forward,shin,[3,145],[0,0],[-5,5]);
      add(`upperarm_${side}`,new Vec3().cross(arm,forward),new Vec3().cross(arm,up),arm,[-55,155],[-100,100],[-85,85]);
      add(`lowerarm_${side}`,new Vec3().cross(forearm,forward),forward,forearm,[0,145],[0,0],[-75,75]);
      add(`foot_${side}`,right,forward,up,[-40,40],[-22,22],[-22,22]);
      add(`hand_${side}`,right,forward,up,[-55,55],[-30,30],[-35,35]);
    }
    add('pelvis',right,forward,up,[-30,30],[-20,20],[-35,35]);
    for (const name of ['spine_01','spine_02','spine_03']) add(name,right,forward,up,[-18,22],[-15,15],[-22,22]);
    add('neck_01',right,forward,up,[-30,35],[-22,22],[-45,45]);
    add('Head',right,forward,up,[-25,30],[-20,20],[-40,40]);
  }

  constrain(name: string,rotation: Quat): Quat {
    const joint=this.joints.get(name);
    if (!joint) return rotation.clone();
    const delta=new Quat().mul2(joint.rest.clone().invert(),rotation).normalize();
    if (delta.w<0) delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
    const projection=delta.x*joint.twist.x+delta.y*joint.twist.y+delta.z*joint.twist.z;
    const twist=new Quat(joint.twist.x*projection,joint.twist.y*projection,joint.twist.z*projection,delta.w);
    if (Math.hypot(twist.x,twist.y,twist.z,twist.w)<1e-6) twist.set(0,0,0,1);
    else twist.normalize();
    const swing=new Quat().mul2(delta,twist.clone().invert()).normalize();
    const length=Math.hypot(swing.x,swing.y,swing.z);
    const angle=length>1e-6?2*Math.atan2(length,swing.w)*degrees/length:0;
    const rotationVector=new Vec3(swing.x*angle,swing.y*angle,swing.z*angle);
    const flex=clamp(rotationVector.dot(joint.flex),joint.flexRange);
    const side=clamp(rotationVector.dot(joint.side),joint.sideRange);
    const axial=clamp(2*Math.atan2(projection,delta.w)*degrees,joint.twistRange);
    // Reconstruct the bounded swing as one rotation vector, preserving its bend plane.
    const bounded=joint.flex.clone().mulScalar(flex).add(joint.side.clone().mulScalar(side));
    const amount=bounded.length();
    const limited=amount>1e-6?new Quat().setFromAxisAngle(bounded.mulScalar(1/amount),amount):new Quat();
    limited.mul(new Quat().setFromAxisAngle(joint.twist,axial));
    return new Quat().mul2(joint.rest,limited).normalize();
  }

  apply(): void {
    for (const [name,joint] of this.joints) joint.bone.setLocalRotation(this.constrain(name,joint.bone.getLocalRotation()));
  }

  constrainWorld(name: string,rotation: Quat): Quat {
    const joint=this.joints.get(name);
    if (!joint) return rotation.clone();
    const parent=joint.bone.parent!;
    const local=new Quat().mul2(parent.getRotation().clone().invert(),rotation);
    return new Quat().mul2(parent.getRotation(),this.constrain(name,local)).normalize();
  }

  hingeAxis(name: string): Vec3 {
    const joint=this.joints.get(name)!;
    return joint.bone.getRotation().transformVector(joint.flex,new Vec3()).normalize();
  }
}

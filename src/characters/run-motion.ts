import { Entity, Quat, Vec3 } from 'playcanvas';

const clamp=(value: number,min: number,max: number)=>Math.max(min,Math.min(max,value));

/** Exact critically damped response: no accumulating Euler offsets or frame-rate-dependent lerps. */
class LeanSpring {
  value=0;
  private velocity=0;
  step(target: number,dt: number,frequency=13): number {
    const offset=this.value-target;
    const carry=this.velocity+frequency*offset;
    const decay=Math.exp(-frequency*dt);
    this.value=target+(offset+carry*dt)*decay;
    this.velocity=(this.velocity-frequency*carry*dt)*decay;
    return this.value;
  }
}

/** Additive run mechanics on the authored clips; applied before final support/leg IK. */
export class RunMotionLayer {
  private actor: Entity;
  private forward=new Vec3();
  private right=new Vec3();
  private forwardLean=new LeanSpring();
  private sideLean=new LeanSpring();
  private airPitch=new LeanSpring();
  private previousVelocity=0;
  private acceleration=0;
  private cadence=0;
  private overlapWeight=0;
  private twist=0;
  private sway=0;
  private movementAmount=0;
  private airAmount=0;
  private initialized=false;

  constructor(model: Entity,private bone: (name: string)=>Entity) {
    this.actor=model.parent as Entity;
  }

  advance(dt: number,velocity: number,running: number,movement: number,phase: number,cycleDistance: number,airHeight=0,verticalVelocity=0): void {
    const step=clamp(dt,0,.05);
    const speed=Math.abs(velocity);
    const rawAcceleration=this.initialized&&step>0?(velocity-this.previousVelocity)/step:0;
    this.previousVelocity=velocity;
    this.initialized=true;
    this.acceleration+=(clamp(rawAcceleration,-24,24)-this.acceleration)*(1-Math.exp(-step*15));
    this.actor.getWorldTransform().transformVector(new Vec3(0,0,1),this.forward).normalize();
    this.actor.getWorldTransform().transformVector(Vec3.RIGHT,this.right).normalize();
    this.cadence=speed/Math.max(.1,cycleDistance);
    this.movementAmount=movement;
    this.airAmount=airHeight>0.02?Math.min(1,airHeight/0.2):0;
    // Walking keeps a clear forearm lag; running overlaps fully.
    this.overlapWeight=movement*(.45+.55*running);
    const activity=clamp(speed/1.2,0,1);
    const driving=this.acceleration*this.forward.x;
    const lateral=this.acceleration*this.right.x;
    const travelSign=velocity*this.forward.x<-.02?-1:1;
    const steady=(.5+3.4*running)*activity*travelSign;
    const driveLean=clamp(driving*.26,-5.5,5.5);
    this.forwardLean.step(clamp(steady+driveLean,-5.5,12),step);
    this.sideLean.step(clamp(-lateral*.18,-3.5,3.5)*(.35+.65*running),step,15);
    // Pelvis and shoulders counter-rotate at every step; the pelvis also rolls toward the stance side.
    this.twist=Math.sin(phase)*movement*(.55+.45*running);
    this.sway=Math.sin(phase)*movement*(2+2*running);
    // Ascent arches back, descent pitches forward to prepare the landing.
    const airTarget=airHeight>0.02?clamp(-verticalVelocity*1.5,-7,9):0;
    this.airPitch.step(airTarget,step,9);
  }

  /** The shoulder leads the elbow, then the wrist/fingers; the head settles after the chest. */
  phaseLag(name: string): number {
    let seconds=0;
    if (name==='spine_02') seconds=.012;
    else if (name==='spine_03') seconds=.022;
    else if (name==='neck_01') seconds=.032;
    else if (name==='Head') seconds=.045;
    else if (name.startsWith('clavicle_')||name.startsWith('upperarm_')) seconds=.032;
    else if (name.startsWith('lowerarm_')) seconds=.058;
    else if (name.startsWith('hand_')||/^(index|middle|ring|pinky|thumb)_/.test(name)) seconds=.080;
    return Math.min(.12,seconds*this.cadence*this.overlapWeight);
  }

  apply(): void {
    const lean=this.forwardLean.value,side=this.sideLean.value,t=this.twist;
    const sway=this.sway,airPitch=this.airPitch.value;
    // Standing still gets a turned, weight-shifted guard stance that melts into locomotion.
    const idleAmt=(1-this.movementAmount)*(1-this.airAmount);
    // Opposing hip/shoulder yaw adds balance without turning a planted foot with the torso.
    this.rotate('pelvis',lean*.42+airPitch*.5,6*t+4*idleAmt,side*.50+sway+2.5*idleAmt);
    this.rotate('spine_01',lean*.28+airPitch*.3,-2.5*t-3*idleAmt,0);
    this.rotate('spine_02',lean*.20+airPitch*.22,-6*t,side*.35);
    this.rotate('spine_03',lean*.10+airPitch*.15,-4*t,side*.15);
    this.rotate('neck_01',-lean*.18+airPitch*.12,1.5*t+3*idleAmt,-side*.20);
    this.rotate('Head',-lean*.14+airPitch*.1,1.5*t+5*idleAmt,-side*.20);
  }

  private rotate(name: string,pitch: number,yaw: number,roll: number): void {
    const target=this.bone(name);
    const aroundUp=new Quat().setFromAxisAngle(Vec3.UP,yaw);
    const aroundRight=new Quat().setFromAxisAngle(this.right,pitch);
    const aroundForward=new Quat().setFromAxisAngle(this.forward,roll);
    const delta=new Quat().mul2(aroundUp,aroundRight);
    delta.mul(aroundForward);
    target.setRotation(new Quat().mul2(delta,target.getRotation()).normalize());
  }
}

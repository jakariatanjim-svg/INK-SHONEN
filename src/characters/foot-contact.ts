import { Entity, Mat4, Quat, Vec3 } from 'playcanvas';
import { HumanJointLimits } from './joint-limits';
import { StepScheduler } from './step-scheduler';

type SoleSample = { position: number[]; joints: number[]; weights: number[] };
type FootCalibration = {
  side: 'l' | 'r'; hip: string; knee: string; ankle: string; toe: string;
  soleLocal: number[]; bindSole: number[]; footBindMatrix: number[];
  toeRestRotation: number[]; hipBindHeight: number; upperLength: number; lowerLength: number;
  samples: SoleSample[];
};
export type FootContactData = {
  version: number; jointNames: string[]; inverseBindMatrices: number[][]; feet: FootCalibration[];
};
type Foot = {
  data: FootCalibration; hip: Entity; knee: Entity; ankle: Entity; toe: Entity;
  sole: Vec3; heel: Vec3; ball: Vec3; tip: Vec3; bindRotation: Quat; toeRest: Quat;
  anchor: Vec3; target: Vec3; start: Vec3; end: Vec3; pole: Vec3;
  plantedRotation: Quat; rotation: Quat; supportRight: Vec3; liftRotation: Quat;
  contact: boolean; progress: number; duration: number; supportAge: number;
  supportDuration: number; rollSign: number; idleStep: boolean; palette: number[];
};
const clamp=(v: number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const ease=(v: number)=>{ const t=clamp(v);return t*t*(3-2*t); };
const agreement=(a: Quat,b: Quat)=>Math.abs(a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w);

/** Flat-court kinematic support, with anatomical joints and one alternating step schedule. */
export class FootContactSolver {
  private feet: Foot[];
  private actor: Entity;
  private basePosition: Vec3;
  private scale: number;
  private baseFloorY: number;
  private airHeight=0;
  private bodyY=0;
  private ready=false;
  private lastPhase: number | null=null;
  private lastActor=new Vec3();
  private previousForward=new Vec3(0,0,1);
  private forward=new Vec3();
  private right=new Vec3();
  private travel=new Vec3(1,0,0);
  private scheduler=new StepScheduler();
  private inverseBinds: Mat4[];
  private palette: Mat4[];
  private joints: Entity[];
  private point=new Vec3();
  private weighted=new Vec3();
  private transformed=new Vec3();

  constructor(
    private model: Entity,bone: (name: string)=>Entity,
    data: FootContactData,private floorY: number,private limits: HumanJointLimits,
  ) {
    this.baseFloorY=floorY;
    this.actor=model.parent as Entity;
    this.basePosition=model.getLocalPosition().clone();
    this.scale=model.getWorldTransform().getScale().x;
    this.joints=data.jointNames.map(bone);
    this.inverseBinds=data.inverseBindMatrices.map((v)=>new Mat4().set(v));
    this.palette=data.jointNames.map(()=>new Mat4());
    this.feet=data.feet.map((f): Foot=>{
      const inverseFoot=new Mat4().set(f.footBindMatrix).invert();
      const minZ=Math.min(...f.samples.map((s)=>s.position[2]));
      const maxZ=Math.max(...f.samples.map((s)=>s.position[2]));
      const marker=(low: number,high: number): Vec3=>{
        const candidates=f.samples.filter((s)=>{
          const t=(s.position[2]-minZ)/Math.max(.001,maxZ-minZ);return t>=low&&t<=high;
        });
        if (!candidates.length) return new Vec3(f.soleLocal[0],f.soleLocal[1],f.soleLocal[2]);
        const center=new Vec3();
        for (const s of candidates) center.add(new Vec3(s.position[0],s.position[1],s.position[2]));
        return inverseFoot.transformPoint(center.mulScalar(1/candidates.length),center);
      };
      const used=new Set<number>();
      for (const sample of f.samples) sample.joints.forEach((j,k)=>{ if (sample.weights[k]>0) used.add(j); });
      const q=f.toeRestRotation;
      return {
        data:f,hip:bone(f.hip),knee:bone(f.knee),ankle:bone(f.ankle),toe:bone(f.toe),
        sole:new Vec3(f.soleLocal[0],f.soleLocal[1],f.soleLocal[2]),
        heel:marker(0,.22),ball:marker(.63,.85),tip:marker(.88,1),
        bindRotation:new Quat().setFromMat4(new Mat4().set(f.footBindMatrix)).normalize(),
        toeRest:new Quat(q[0],q[1],q[2],q[3]),anchor:new Vec3(),target:new Vec3(),
        start:new Vec3(),end:new Vec3(),pole:new Vec3(0,0,1),plantedRotation:new Quat(),
        rotation:new Quat(),supportRight:new Vec3(1,0,0),liftRotation:new Quat(),
        contact:true,progress:0,duration:.3,supportAge:0,supportDuration:.6,
        rollSign:1,idleStep:false,palette:[...used],
      };
    });
  }

  distancePerCycle(running: number,speed=3): number {
    const warpedRun=2.80*clamp(speed/3,.72,1.18);
    return 1.60+(warpedRun-1.60)*clamp(running);
  }

  restoreVisualRoot(): void { this.model.setLocalPosition(this.basePosition); }

  /** Raises the support floor with the actor while airborne, then restores the real floor on landing. */
  setAirHeight(value: number): void {
    this.airHeight=Math.max(0,value);
    this.floorY=this.baseFloorY+this.airHeight;
  }
  private flatRotation(foot: Foot): Quat { return new Quat().mul2(this.actor.getRotation(),foot.bindRotation).normalize(); }
  private home(foot: Foot): Vec3 {
    const local=new Vec3(foot.data.bindSole[0]*this.scale,0,.02*this.scale);
    const world=this.actor.getWorldTransform().transformPoint(local,new Vec3());
    world.y=this.floorY;return world;
  }

  private initialize(): void {
    for (const foot of this.feet) {
      foot.ankle.getWorldTransform().transformPoint(foot.sole,foot.anchor);
      foot.anchor.y=this.floorY;foot.target.copy(foot.anchor);
      foot.start.copy(foot.anchor);foot.end.copy(foot.anchor);
      foot.plantedRotation.copy(this.flatRotation(foot));foot.rotation.copy(foot.plantedRotation);
      foot.supportRight.copy(this.right);foot.pole.copy(this.forward);
      foot.contact=true;foot.progress=0;foot.supportAge=0;
    }
    this.bodyY=this.basePosition.y;this.lastPhase=null;this.scheduler.reset();this.ready=true;
    this.previousForward.copy(this.forward);
  }

  update(dt: number,phase: number,blend: number,running: number,velocity: number): void {
    const elapsed=clamp(dt,0,.05),speed=Math.abs(velocity),active=speed>.035,run=clamp(running);
    this.actor.getWorldTransform().transformVector(new Vec3(0,0,1),this.forward).normalize();
    this.actor.getWorldTransform().transformVector(Vec3.RIGHT,this.right).normalize();
    if (!this.ready||this.actor.getPosition().distance(this.lastActor)>1.2) this.initialize();
    this.lastActor.copy(this.actor.getPosition());
    if (active) this.travel.set(Math.sign(velocity),0,0);
    if (this.airHeight>0.02) {
      // No steps start in the air; feet tuck up and slightly back under the hips instead of reaching for the raised floor.
      const tuck=Math.min(1,this.airHeight/0.3);
      for (const foot of this.feet) {
        const home=this.home(foot);
        home.y+=0.12*this.scale*tuck;
        home.add(this.forward.clone().mulScalar(-0.05*this.scale*tuck));
        foot.anchor.copy(home);foot.target.copy(home);foot.start.copy(home);foot.end.copy(home);
        foot.contact=true;foot.progress=0;
      }
    }
    const advance=this.lastPhase===null?0:clamp((phase-this.lastPhase)/(2*Math.PI),0,.15);
    this.lastPhase=phase;
    const turning=this.previousForward.dot(this.forward)<.998;
    this.previousForward.copy(this.forward);
    const stance=.64-.22*run;
    const distance=this.distancePerCycle(run,speed),period=distance/Math.max(.5,speed);
    const trailing=this.feet[0].target.dot(this.travel)<this.feet[1].target.dot(this.travel)?0:1;
    const urgent=this.feet.map((foot)=>{
      const home=this.home(foot),flat=this.flatRotation(foot),planted=foot.plantedRotation;
      const yaw=agreement(planted,flat);
      return foot.contact&&(foot.anchor.distance(home)>(.36+.11*run)*this.scale||
        (yaw<.976&&foot.supportAge>.06)||foot.supportAge>Math.min(.75,stance*period+.08));
    });
    const step=this.airHeight>0.02?null:this.scheduler.advance(advance,active,velocity,run,this.feet,trailing,urgent,turning);
    if (step!==null) this.beginStep(this.feet[step.index],step.corrective?.24:clamp((1-stance)*period,.18,.55),false,run,distance);
    if (this.airHeight<=0.02&&!active&&!this.feet.some((foot)=>!foot.contact)) {
      const resting=this.feet.map((foot,index)=>({index,error:foot.anchor.distance(this.home(foot)),
        yaw:agreement(foot.plantedRotation,this.flatRotation(foot))}))
        .filter((foot)=>foot.error>.075*this.scale||foot.yaw<.985).sort((a,b)=>b.error-a.error)[0];
      if (resting) this.beginStep(this.feet[resting.index],.16,true,0,1.6);
    }
    for (const foot of this.feet) {
      if (!foot.contact) this.swing(foot,elapsed,active,run,distance,turning);
      else this.support(foot,elapsed,active,run);
    }
    this.placePelvis(elapsed,phase,clamp(blend),run,active);
    for (const foot of this.feet) {
      foot.pole.lerp(foot.pole,this.forward,1-Math.exp(-elapsed*18)).normalize();
      foot.toe.setLocalRotation(foot.toeRest);
      this.solve(foot,this.ankleTarget(foot));
      for (let pass=0;pass<2;pass++) {
        const clearance=this.soleMinimum(foot)-this.floorY;
        if (Math.abs(clearance)<.0015||(!foot.contact&&clearance>=0)||this.airHeight>0.02) break;
        const ankle=foot.ankle.getPosition().clone();ankle.y-=clamp(clearance,-.065,.065);
        this.solve(foot,ankle);
      }
    }
  }

  private landing(foot: Foot,run: number,distance: number,idle: boolean): Vec3 {
    const stroke=idle?0:Math.min(distance*(.64-.22*run)*.5,(.34+.11*run)*this.scale);
    return this.home(foot).add(this.travel.clone().mulScalar(stroke));
  }

  private beginStep(foot: Foot,duration: number,idle: boolean,run: number,distance: number): void {
    foot.start.copy(foot.target);foot.liftRotation.copy(foot.rotation);
    foot.end.copy(this.landing(foot,run,distance,idle));
    foot.contact=false;foot.progress=0;foot.duration=duration;foot.idleStep=idle;
    foot.rollSign=this.travel.dot(this.forward)>=0?1:-1;
    foot.supportDuration=clamp(duration*(.64-.22*run)/(.36+.22*run),.18,.75);
  }

  private swing(foot: Foot,dt: number,active: boolean,run: number,distance: number,turning: boolean): void {
    if (!active||turning) foot.duration=Math.min(foot.duration,.14/Math.max(.1,1-foot.progress));
    foot.progress=clamp(foot.progress+dt/foot.duration);
    const t=foot.progress,idle=foot.idleStep||!active,flat=this.flatRotation(foot);
    // Retarget from current travel, not facing; a backstep keeps knees and toes facing forward.
    const desired=this.landing(foot,run,distance,idle);
    foot.end.lerp(foot.end,desired,1-Math.exp(-dt*18));
    foot.target.lerp(foot.start,foot.end,ease(t));
    const backwards=this.travel.dot(this.forward)<0;
    const height=idle?.025:(backwards?.032:.042)+.06*run*clamp(distance/2.80,.72,1.18);
    foot.target.y+=(Math.sin(t*Math.PI)*height*this.scale);
    const pitch=idle?0:foot.rollSign*(-(5+4*run)*Math.sin(t*Math.PI)-3*run*ease((t-.8)/.2));
    const desiredRotation=new Quat().mul2(new Quat().setFromAxisAngle(this.right,pitch),flat);
    foot.rotation.slerp(foot.liftRotation,desiredRotation,ease(t));
    if (t>=1) {
      foot.anchor.copy(foot.end);foot.anchor.y=this.floorY;foot.target.copy(foot.anchor);
      foot.plantedRotation.copy(flat);foot.rotation.copy(flat);foot.supportRight.copy(this.right);
      foot.contact=true;foot.supportAge=0;
    }
  }

  private support(foot: Foot,dt: number,active: boolean,run: number): void {
    foot.supportAge+=dt;
    const t=clamp(foot.supportAge/foot.supportDuration);
    const roll=active?foot.rollSign*(-2.5*(1-ease(t/.15))+(5+4*run)*ease((t-.82)/.18)):0;
    foot.rotation.mul2(new Quat().setFromAxisAngle(foot.supportRight,roll),foot.plantedRotation);
    const pivot=foot.rollSign>0?new Vec3().lerp(foot.heel,foot.ball,ease(t)):
      new Vec3().lerp(foot.tip,foot.heel,ease(t));
    const offset=pivot.sub(foot.sole).mulScalar(this.scale);
    foot.target.copy(foot.anchor).add(foot.plantedRotation.transformVector(offset,new Vec3()))
      .sub(foot.rotation.transformVector(offset,new Vec3()));
  }

  private placePelvis(dt: number,phase: number,amount: number,run: number,active: boolean): void {
    const hips=this.feet.map((foot)=>foot.hip.getPosition().clone());
    const averageHip=hips.reduce((sum,h)=>sum+h.y,0)/hips.length;
    const bindHeight=this.feet.reduce((sum,foot)=>sum+foot.data.hipBindHeight,0)/this.feet.length*this.scale;
    let desiredHip=this.floorY+bindHeight-(.027+.058*run)*this.scale;
    desiredHip+=Math.cos(phase*2)*(.005+.004*run)*this.scale*amount;
    if (active&&this.feet.every((foot)=>!foot.contact)) {
      desiredHip+=Math.min(.025,...this.feet.map((foot)=>Math.max(0,foot.target.y-this.floorY)*.12));
    }
    let maximumShift=Infinity;
    this.feet.forEach((foot,i)=>{
      const ankle=this.ankleTarget(foot),hip=hips[i];
      const horizontal=Math.hypot(ankle.x-hip.x,ankle.z-hip.z);
      const reach=(foot.data.upperLength+foot.data.lowerLength)*this.scale*.985;
      const maxY=ankle.y+Math.sqrt(Math.max(.025,reach*reach-horizontal*horizontal));
      maximumShift=Math.min(maximumShift,maxY-hip.y);
    });
    const desired=this.basePosition.y+Math.min(desiredHip-averageHip,maximumShift);
    this.bodyY+=(desired-this.bodyY)*(1-Math.exp(-dt*11));
    this.model.setLocalPosition(this.basePosition.x,this.bodyY,this.basePosition.z);
  }

  private ankleTarget(foot: Foot): Vec3 {
    return foot.target.clone().sub(foot.rotation.transformVector(foot.sole,new Vec3()).mulScalar(this.scale));
  }

  private align(joint: Entity,child: Entity,target: Vec3): void {
    const origin=joint.getPosition(),from=child.getPosition().clone().sub(origin).normalize();
    const to=target.clone().sub(origin).normalize(),dot=clamp(from.dot(to),-1,1);
    const axis=new Vec3().cross(from,to),delta=new Quat();
    if (dot<-.9999) delta.setFromAxisAngle(this.right,180);
    else delta.set(axis.x,axis.y,axis.z,1+dot).normalize();
    joint.setRotation(new Quat().mul2(delta,joint.getRotation()));
  }

  private solve(foot: Foot,requested: Vec3): void {
    const hip=foot.hip.getPosition().clone(),upper=foot.data.upperLength*this.scale,lower=foot.data.lowerLength*this.scale;
    const axis=requested.clone().sub(hip);
    // The law of cosines bounds knee flexion away from both hyperextension and full folding.
    const reach=(angle: number)=>Math.sqrt(upper*upper+lower*lower+2*upper*lower*Math.cos(angle*Math.PI/180));
    const distance=clamp(axis.length(),reach(145),reach(3));axis.normalize();
    const target=hip.clone().add(axis.clone().mulScalar(distance));
    const preferred=this.forward.clone().sub(axis.clone().mulScalar(this.forward.dot(axis)));
    const pole=foot.pole.clone().sub(axis.clone().mulScalar(foot.pole.dot(axis)));
    if (pole.lengthSq()<.0001) pole.copy(preferred);
    if (pole.lengthSq()<.0001) pole.cross(this.right,axis);
    pole.normalize();
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
    const height=Math.sqrt(Math.max(.00001,upper*upper-along*along));
    const knee=hip.clone().add(axis.clone().mulScalar(along)).add(pole.clone().mulScalar(height));
    this.align(foot.hip,foot.knee,knee);
    // Align the knee hinge to the bend plane before bending it. Minimal-direction IK alone
    // leaves the thigh's axial twist inherited from the clip, which can invert the calf.
    const thigh=foot.knee.getPosition().clone().sub(hip).normalize();
    const desiredHinge=new Vec3().cross(pole,axis).normalize();
    const hinge=this.limits.hingeAxis(foot.data.knee);
    hinge.sub(thigh.clone().mulScalar(hinge.dot(thigh))).normalize();
    desiredHinge.sub(thigh.clone().mulScalar(desiredHinge.dot(thigh))).normalize();
    const twist=Math.atan2(thigh.dot(new Vec3().cross(hinge,desiredHinge)),clamp(hinge.dot(desiredHinge),-1,1))*180/Math.PI;
    foot.hip.setRotation(new Quat().mul2(new Quat().setFromAxisAngle(thigh,twist),foot.hip.getRotation()));
    foot.hip.setRotation(this.limits.constrainWorld(foot.data.hip,foot.hip.getRotation()));
    this.align(foot.knee,foot.ankle,target);
    foot.knee.setRotation(this.limits.constrainWorld(foot.data.knee,foot.knee.getRotation()));
    foot.ankle.setRotation(this.limits.constrainWorld(foot.data.ankle,foot.rotation));
  }

  private soleMinimum(foot: Foot): number {
    for (const i of foot.palette) this.palette[i].mul2(this.joints[i].getWorldTransform(),this.inverseBinds[i]);
    let minimum=Infinity;
    for (const sample of foot.data.samples) {
      this.point.set(sample.position[0],sample.position[1],sample.position[2]);this.weighted.set(0,0,0);
      for (let k=0;k<4;k++) {
        const weight=sample.weights[k];if (weight<=0) continue;
        this.palette[sample.joints[k]].transformPoint(this.point,this.transformed);
        this.weighted.add(this.transformed.mulScalar(weight));
      }
      minimum=Math.min(minimum,this.weighted.y);
    }
    return minimum;
  }
}

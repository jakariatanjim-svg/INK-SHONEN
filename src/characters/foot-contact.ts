import { Entity, Mat4, Quat, Vec3 } from 'playcanvas';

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
  sole: Vec3; heel: Vec3; ball: Vec3; tip: Vec3;
  bindRotation: Quat; toeRest: Quat; home: Vec3;
  anchor: Vec3; target: Vec3; start: Vec3; end: Vec3;
  plantedRotation: Quat; rotation: Quat; supportRight: Vec3; contact: boolean;
  idleStep: number; idleDuration: number; idleRotation: Quat;
  palette: number[]; gaitPhase: number; supportAge: number; swingAge: number; swingStartPhase: number; recoveryDuration: number;
  stanceFraction: number; cycleDistance: number; liftRotation: Quat;
};
const clamp=(v: number,min=0,max=1) => Math.max(min,Math.min(max,v));
const ease=(v: number) => { const t=clamp(v);return t*t*(3-2*t); };

/** Ground support for the existing kinematic controller, not a rigid-body/ragdoll system. */
export class FootContactSolver {
  private feet: Foot[];
  private actor: Entity;
  private basePosition: Vec3;
  private scale: number;
  private bodyY=0;
  private ready=false;
  private moving=false;
  private lastPhase: number | null=null;
  private travelSign=0;
  private previousForward=new Vec3(0,0,1);
  private idleFoot=-1;
  private lastActor=new Vec3();
  private inverseActor=new Mat4();
  private inverseBinds: Mat4[];
  private palette: Mat4[];
  private joints: Entity[];
  private forward=new Vec3();
  private right=new Vec3();
  private point=new Vec3();
  private weighted=new Vec3();
  private transformed=new Vec3();

  constructor(private model: Entity,bone: (name: string)=>Entity,private data: FootContactData,private floorY: number) {
    this.actor=model.parent as Entity;
    this.basePosition=model.getLocalPosition().clone();
    this.scale=model.getWorldTransform().getScale().x;
    this.joints=data.jointNames.map(bone);
    this.inverseBinds=data.inverseBindMatrices.map((v)=>new Mat4().set(v));
    this.palette=data.jointNames.map(()=>new Mat4());
    this.feet=data.feet.map((f): Foot=>{
      const q=f.toeRestRotation;
      const inverseFoot=new Mat4().set(f.footBindMatrix).invert();
      const minZ=Math.min(...f.samples.map((sample)=>sample.position[2]));
      const maxZ=Math.max(...f.samples.map((sample)=>sample.position[2]));
      const marker=(low: number,high: number): Vec3=>{
        const candidates=f.samples.filter((sample)=>{
          const t=(sample.position[2]-minZ)/Math.max(.001,maxZ-minZ);
          return t>=low&&t<=high;
        });
        if (!candidates.length) return new Vec3(f.soleLocal[0],f.soleLocal[1],f.soleLocal[2]);
        const center=new Vec3();
        for (const sample of candidates) center.add(new Vec3(sample.position[0],sample.position[1],sample.position[2]));
        center.mulScalar(1/candidates.length);
        return inverseFoot.transformPoint(center,center);
      };
      const used=new Set<number>();
      for (const sample of f.samples) sample.joints.forEach((j,k)=>{ if (sample.weights[k]>0) used.add(j); });
      return {
        data:f,hip:bone(f.hip),knee:bone(f.knee),ankle:bone(f.ankle),toe:bone(f.toe),
        sole:new Vec3(f.soleLocal[0],f.soleLocal[1],f.soleLocal[2]),
        heel:marker(0,.22),ball:marker(.63,.85),tip:marker(.88,1),
        bindRotation:new Quat().setFromMat4(new Mat4().set(f.footBindMatrix)).normalize(),
        toeRest:new Quat(q[0],q[1],q[2],q[3]),home:new Vec3(),
        anchor:new Vec3(),target:new Vec3(),start:new Vec3(),end:new Vec3(),
        plantedRotation:new Quat(),rotation:new Quat(),supportRight:new Vec3(1,0,0),contact:true,
        idleStep:-1,idleDuration:.22,idleRotation:new Quat(),palette:[...used],
        gaitPhase:0,supportAge:0,swingAge:0,swingStartPhase:.62,recoveryDuration:.4,stanceFraction:.62,cycleDistance:1.6,liftRotation:new Quat(),
      };
    });
  }

  /** World distance, not elapsed time, owns the cycle. Both feet together make one cycle. */
  distancePerCycle(running: number,speed=3): number {
    // Sprint stride warping: preserve the authored cadence range while changing step reach.
    // The same distance drives the controller clock AND the IK landing positions below.
    const warpedRun=2.80*clamp(speed/3,.72,1.18);
    return 1.60+(warpedRun-1.60)*clamp(running);
  }

  restoreVisualRoot(): void { this.model.setLocalPosition(this.basePosition); }

  private flatRotation(foot: Foot): Quat {
    return new Quat().mul2(this.actor.getRotation(),foot.bindRotation).normalize();
  }

  private home(foot: Foot,moving: boolean): Vec3 {
    const local=moving?new Vec3(foot.data.bindSole[0]*this.scale,0,.02*this.scale):foot.home;
    const world=this.actor.getWorldTransform().transformPoint(local,new Vec3());
    world.y=this.floorY;
    return world;
  }

  private initialize(): void {
    this.inverseActor.copy(this.actor.getWorldTransform()).invert();
    for (const foot of this.feet) {
      foot.ankle.getWorldTransform().transformPoint(foot.sole,foot.anchor);
      this.inverseActor.transformPoint(foot.anchor,foot.home);
      foot.home.y=0;
      foot.anchor.y=this.floorY;
      foot.target.copy(foot.anchor);
      foot.start.copy(foot.anchor);
      foot.end.copy(foot.anchor);
      foot.plantedRotation.copy(this.flatRotation(foot));
      this.actor.getWorldTransform().transformVector(Vec3.RIGHT,foot.supportRight).normalize();
      foot.rotation.copy(foot.plantedRotation);
      foot.contact=true;foot.idleStep=-1;foot.gaitPhase=0;foot.supportAge=0;foot.swingAge=0;
      foot.liftRotation.copy(foot.rotation);
    }
    this.bodyY=this.basePosition.y;
    this.lastActor.copy(this.actor.getPosition());
    this.idleFoot=-1;this.lastPhase=null;this.moving=false;this.travelSign=0;this.ready=true;
  }

  update(dt: number,phase: number,blend: number,running: number,velocity: number): void {
    const elapsed=clamp(dt,0,.05);
    const actorPosition=this.actor.getPosition();
    if (!this.ready || actorPosition.distance(this.lastActor)>1.2) this.initialize();
    this.lastActor.copy(actorPosition);
    this.actor.getWorldTransform().transformVector(Vec3.FORWARD,this.forward);
    // Model forward is +Z; PlayCanvas Vec3.FORWARD is -Z.
    this.forward.mulScalar(-1).normalize();
    this.actor.getWorldTransform().transformVector(Vec3.RIGHT,this.right).normalize();
    const speed=Math.abs(velocity),active=speed>.035;
    const run=clamp(running),amount=clamp(blend);
    const stance=.62-.24*run;
    const unwrapped=phase/(2*Math.PI);
    const cycle=((unwrapped%1)+1)%1;
    const advance=this.lastPhase===null?0:clamp((phase-this.lastPhase)/(2*Math.PI),0,.15);
    this.lastPhase=phase;
    const turning=this.previousForward.dot(this.forward)<.999;
    this.previousForward.copy(this.forward);
    if (active) this.advanceSteps(elapsed,advance,stance,run,speed,velocity,turning);
    else this.settleFeet(elapsed);
    this.moving=active;

    // Keep pelvis in the reach interval of the actual ankle targets, rather than stretching legs.
    const hipHeight=this.feet.reduce((sum,f)=>sum+f.data.hipBindHeight,0)/this.feet.length*this.scale;
    let desiredHip=this.floorY+hipHeight-(.027+.038*run)*this.scale;
    desiredHip+=Math.cos(cycle*4*Math.PI)*(.009+.007*run)*this.scale*amount;
    // The short flight interval in a jog uses a gravity-shaped arc, not a permanent hover offset.
    if (active&&stance<.5&&!this.feet.some((f)=>f.contact)) {
      const half=cycle%.5,t=clamp((half-stance)/(.5-stance));
      const flightTime=(.5-stance)*this.distancePerCycle(run,speed)/Math.max(.2,speed);
      desiredHip+=Math.min(.035,.5*9.81*flightTime*flightTime*t*(1-t));
    }
    const hips=this.feet.map((f)=>f.hip.getPosition().clone());
    const averageHip=hips.reduce((sum,h)=>sum+h.y,0)/hips.length;
    let maximumShift=Infinity;
    this.feet.forEach((foot,i)=>{
      const ankle=this.ankleTarget(foot),h=hips[i];
      const horizontal=Math.hypot(ankle.x-h.x,ankle.z-h.z);
      const reach=(foot.data.upperLength+foot.data.lowerLength)*this.scale*.989;
      const maxY=ankle.y+Math.sqrt(Math.max(.01,reach*reach-horizontal*horizontal));
      maximumShift=Math.min(maximumShift,maxY-h.y);
    });
    const desiredY=this.basePosition.y+Math.min(desiredHip-averageHip,maximumShift);
    const smoothing=1-Math.exp(-elapsed*22);
    this.bodyY+=(desiredY-this.bodyY)*smoothing;
    this.bodyY=Math.min(this.bodyY,this.basePosition.y+maximumShift);
    const sway=Math.sin(cycle*2*Math.PI)*.011*this.scale*amount;
    this.model.setLocalPosition(this.basePosition.x+sway,this.bodyY,this.basePosition.z);
    for (const foot of this.feet) {
      foot.toe.setLocalRotation(foot.toeRest);
      this.solve(foot,this.ankleTarget(foot));
      // Sole samples include the weighted heel, outside edge, ball and toe, not an ankle AABB.
      for (let pass=0;pass<2;pass++) {
        const clearance=this.soleMinimum(foot)-this.floorY;
        if (Math.abs(clearance)<.0015 || (!foot.contact&&clearance>=0)) break;
        const ankle=foot.ankle.getPosition().clone();
        ankle.y-=clamp(clearance,-.075,.075);
        this.solve(foot,ankle);
      }
    }
  }

  private lift(foot: Foot,stance: number,duration: number,startPhase=stance): void {
    foot.start.copy(foot.target);
    foot.liftRotation.copy(foot.rotation);
    foot.gaitPhase=startPhase;
    foot.swingStartPhase=startPhase;
    foot.recoveryDuration=duration;
    foot.stanceFraction=stance;
    foot.swingAge=0;
    foot.contact=false;
    foot.idleStep=-1;
  }

  private advanceSteps(dt: number,advance: number,stance: number,run: number,speed: number,velocity: number,turning: boolean): void {
    this.idleFoot=-1;
    const sign=Math.sign(velocity);
    const reversal=this.travelSign!==0&&sign!==this.travelSign;
    const onset=!this.moving||reversal;
    this.travelSign=sign;
    const period=this.distancePerCycle(run,speed)/Math.max(.5,speed);
    const normalRecovery=clamp((1-stance)*period,.22,.60);
    const landed: Foot[]=[];
    if (onset) {
      // Start with the trailing foot NOW, not whenever a stale global clip phase allows it.
      // Preserve its current world position; the other foot supports the short recovery.
      const trailing=this.feet.reduce((a,b)=>a.target.x*sign<b.target.x*sign?a:b);
      for (const foot of this.feet) {
        foot.cycleDistance=this.distancePerCycle(run,speed);
        foot.stanceFraction=stance;
        if (foot.contact) { foot.gaitPhase=0;foot.supportAge=0; }
      }
      this.lift(trailing,stance,.16);
    }
    this.feet.forEach((foot)=>{
      const flat=this.flatRotation(foot);
      foot.cycleDistance+=(this.distancePerCycle(run,speed)-foot.cycleDistance)*(1-Math.exp(-dt*15));
      const supportDuration=foot.stanceFraction;
      const stroke=Math.min(foot.cycleDistance*supportDuration*.5,(.34+.11*run)*this.scale);
      const home=this.home(foot,true);
      if (foot.contact) {
        foot.supportAge+=dt;
        foot.gaitPhase+=advance;
        const yawDot=Math.abs(foot.plantedRotation.x*flat.x+foot.plantedRotation.y*flat.y+
          foot.plantedRotation.z*flat.z+foot.plantedRotation.w*flat.w);
        const separation=Math.hypot(foot.anchor.x-home.x,foot.anchor.z-home.z);
        const unsafeTurn=yawDot<.976&&foot.supportAge>.045;
        const overReach=separation>(.36+.11*run)*this.scale;
        const otherSupports=this.feet.some((other)=>other!==foot&&other.contact);
        const due=foot.gaitPhase>=supportDuration||foot.supportAge>Math.min(.68,supportDuration*period+.035);
        // Planting is conditional support, not an unbreakable world constraint. Release
        // rapidly on turns/reach limits, even if the distance clock barely advanced.
        if ((unsafeTurn&&otherSupports)||overReach||(due&&(otherSupports||run>.65))) {
          this.lift(foot,stance,unsafeTurn||overReach?.14:normalRecovery);
        }
      }
      if (!foot.contact) {
        foot.swingAge+=dt;
        if (turning) foot.recoveryDuration=Math.min(foot.recoveryDuration,.18);
        const recoveryTime=foot.recoveryDuration;
        // A recovering foot has a time bound. Slow starts/reversals cannot strand it in air.
        foot.gaitPhase+=Math.max(advance,(1-foot.swingStartPhase)*dt/recoveryTime);
        const t=clamp((foot.gaitPhase-foot.swingStartPhase)/(1-foot.swingStartPhase));
        foot.end.copy(home).add(this.forward.clone().mulScalar(stroke));
        // No extra velocity*remainingPeriod: home already follows the actor. That old
        // double prediction sent swing targets beyond reachable leg length on acceleration.
        const travel=ease(t)*(1-run)+ease((t-.045)/.955)*run;
        foot.target.lerp(foot.start,foot.end,travel);
        const walkLift=Math.sin(t*Math.PI);
        const runLift=t<.38?ease(t/.38):1-ease((t-.38)/.62);
        const strideScale=clamp(foot.cycleDistance/2.80,.72,1.18);
        const lift=(walkLift*(1-run)+runLift*run)*(.075+.14*run*strideScale)*this.scale;
        foot.target.y=foot.start.y+(this.floorY-foot.start.y)*ease(t/.22)+lift;
        const walkPitch=-10*Math.sin(t*Math.PI)-7*ease((t-.75)/.25);
        const runPitch=t<.4?10-30*ease(t/.4):-20+16*ease((t-.4)/.6);
        const pitch=walkPitch*(1-run)+runPitch*run;
        const desiredRotation=new Quat().mul2(new Quat().setFromAxisAngle(this.right,pitch),flat);
        foot.rotation.slerp(foot.liftRotation,desiredRotation,ease(t/.20));
        const landingRotation=new Quat().mul2(new Quat().setFromAxisAngle(this.right,-(7-3*run)),flat);
        const heelOffset=foot.heel.clone().sub(foot.sole).mulScalar(this.scale);
        foot.target.add(flat.transformVector(heelOffset,new Vec3())
          .sub(landingRotation.transformVector(heelOffset,new Vec3())).mulScalar(ease((t-.75)/.25)));
        if (t>=1) {
          foot.anchor.copy(foot.end);foot.anchor.y=this.floorY;
          foot.plantedRotation.copy(flat);foot.supportRight.copy(this.right);
          foot.gaitPhase=0;foot.supportAge=0;foot.contact=true;
          foot.stanceFraction=stance;
          landed.push(foot);
        }
      }
      if (foot.contact) {
        const support=clamp(foot.gaitPhase/foot.stanceFraction);
        const heel=-(7-3*run)*(1-ease(support/.16));
        const push=(12-2*run)*ease((support-.78)/.22);
        foot.rotation.mul2(new Quat().setFromAxisAngle(foot.supportRight,heel+push),foot.plantedRotation);
        const pivot=support<.78
          ?new Vec3().lerp(foot.heel,foot.ball,ease(support/.78))
          :new Vec3().lerp(foot.ball,foot.tip,ease((support-.78)/.22));
        const offset=pivot.sub(foot.sole).mulScalar(this.scale);
        foot.target.copy(foot.anchor).add(foot.plantedRotation.transformVector(offset,new Vec3()))
          .sub(foot.rotation.transformVector(offset,new Vec3()));
      }
    });
    // Re-establish opposite half-cycles after a corrective/start step. The emergency
    // recovery must not leave the two independent feet running in phase like a hop.
    for (const foot of landed) {
      const other=this.feet.find((candidate)=>candidate!==foot)!;
      if (landed.includes(other)) continue;
      if (other.contact) {
        other.gaitPhase=Math.max(other.gaitPhase,.5);
        if (other.gaitPhase>=other.stanceFraction) this.lift(other,stance,clamp(.5*period,.18,.50),.5);
      }
    }
  }

  private settleFeet(dt: number): void {
    if (this.idleFoot<0) {
      let chosen=-1,priority=0;
      this.feet.forEach((foot,i)=>{
        const home=this.home(foot,false);
        const distance=Math.hypot(home.x-foot.anchor.x,home.z-foot.anchor.z);
        const flat=this.flatRotation(foot);
        const dot=Math.abs(foot.plantedRotation.x*flat.x+foot.plantedRotation.y*flat.y+
          foot.plantedRotation.z*flat.z+foot.plantedRotation.w*flat.w);
        const score=!foot.contact ? 10 : distance>.13*this.scale ? distance : dot<.965 ? .3 : 0;
        if (score>priority) { priority=score;chosen=i; }
      });
      if (chosen>=0) {
        const foot=this.feet[chosen];
        this.idleFoot=chosen;
        foot.start.copy(foot.target);
        foot.end.copy(this.home(foot,false));
        foot.idleRotation.copy(foot.rotation);
        foot.idleDuration=.12+Math.min(.08,foot.start.distance(foot.end)*.10);
        foot.idleStep=0;foot.contact=false;
      }
    }
    this.feet.forEach((foot,i)=>{
      if (i===this.idleFoot) {
        foot.idleStep=Math.min(1,foot.idleStep+dt/foot.idleDuration);
        const t=foot.idleStep;
        foot.end.copy(this.home(foot,false));
        foot.target.lerp(foot.start,foot.end,ease(t));
        foot.target.y+=Math.sin(t*Math.PI)*.055*this.scale;
        foot.rotation.slerp(foot.idleRotation,this.flatRotation(foot),ease(t));
        if (t>=1) {
          foot.anchor.copy(foot.end);foot.target.copy(foot.anchor);
          foot.plantedRotation.copy(foot.rotation);foot.supportRight.copy(this.right);foot.contact=true;
          foot.idleStep=-1;foot.gaitPhase=0;foot.supportAge=0;this.idleFoot=-1;
        }
      } else {
        // Keep the other support fixed. If both feet were in a jog flight, land the second
        // foot vertically before asking it to carry weight; never snap it back to an old anchor.
        if (!foot.contact) {
          foot.target.y=Math.max(this.floorY,foot.target.y-dt*1.8);
          if (foot.target.y<=this.floorY+.001) {
            foot.anchor.copy(foot.target);foot.anchor.y=this.floorY;
            foot.plantedRotation.copy(this.flatRotation(foot));
            foot.supportRight.copy(this.right);foot.contact=true;
          }
        } else foot.target.copy(foot.anchor);
        foot.rotation.copy(foot.plantedRotation);
      }
    });
  }

  private ankleTarget(foot: Foot): Vec3 {
    const offset=foot.rotation.transformVector(foot.sole,new Vec3()).mulScalar(this.scale);
    return foot.target.clone().sub(offset);
  }

  private align(joint: Entity,child: Entity,target: Vec3): void {
    const origin=joint.getPosition();
    const from=child.getPosition().clone().sub(origin).normalize();
    const to=target.clone().sub(origin).normalize();
    const dot=clamp(from.dot(to),-1,1);
    const axis=new Vec3().cross(from,to);
    const delta=new Quat();
    if (dot<-.9999) {
      axis.cross(from,Math.abs(from.x)<.8?Vec3.RIGHT:Vec3.UP).normalize();
      delta.setFromAxisAngle(axis,180);
    } else delta.set(axis.x,axis.y,axis.z,1+dot).normalize();
    joint.setRotation(new Quat().mul2(delta,joint.getRotation()));
  }

  private solve(foot: Foot,requested: Vec3): void {
    const hip=foot.hip.getPosition().clone();
    const upper=foot.data.upperLength*this.scale,lower=foot.data.lowerLength*this.scale;
    const axis=requested.clone().sub(hip);
    const distance=clamp(axis.length(),Math.abs(upper-lower)+.002,upper+lower-.003);
    axis.normalize();
    const target=hip.clone().add(axis.clone().mulScalar(distance));
    const pole=this.forward.clone().sub(axis.clone().mulScalar(this.forward.dot(axis)));
    if (pole.lengthSq()<.0001) pole.copy(this.right).cross(this.right,axis);
    pole.normalize();
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
    const height=Math.sqrt(Math.max(0,upper*upper-along*along));
    const knee=hip.clone().add(axis.clone().mulScalar(along)).add(pole.mulScalar(height));
    this.align(foot.hip,foot.knee,knee);
    this.align(foot.knee,foot.ankle,target);
    foot.ankle.setRotation(foot.rotation);
  }

  private soleMinimum(foot: Foot): number {
    for (const i of foot.palette) this.palette[i].mul2(this.joints[i].getWorldTransform(),this.inverseBinds[i]);
    let minimum=Infinity;
    for (const sample of foot.data.samples) {
      this.point.set(sample.position[0],sample.position[1],sample.position[2]);
      this.weighted.set(0,0,0);
      for (let k=0;k<4;k++) {
        const weight=sample.weights[k];
        if (weight<=0) continue;
        this.palette[sample.joints[k]].transformPoint(this.point,this.transformed);
        this.weighted.add(this.transformed.mulScalar(weight));
      }
      minimum=Math.min(minimum,this.weighted.y);
    }
    return minimum;
  }
}

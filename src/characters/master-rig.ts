import { Entity, Quat } from 'playcanvas';
import { FootContactSolver, type FootContactData } from './foot-contact';
import { RunMotionLayer } from './run-motion';
import { HumanJointLimits } from './joint-limits';

export type MotionClip = { duration: number; frames: number[][] };
export type MasterMotion = { fps: number; names: string[]; clips: Record<string, MotionClip> };

/** Each instance owns its bone entities and sample clock; only immutable clip data is shared. */
export class MasterRig {
  readonly bones = new Map<string, Entity>();
  private a = new Quat();
  private b = new Quat();
  private idle = new Quat();
  private walk = new Quat();
  private run = new Quat();
  private result = new Quat();
  private movement = new Quat();
  private ground: FootContactSolver;
  private runLayer: RunMotionLayer;
  private limits: HumanJointLimits;
  private walkPhase=0;
  private previousPhase: number | null=null;

  constructor(readonly root: Entity, private motion: MasterMotion,contacts: FootContactData,floorY: number) {
    for (const name of motion.names) {
      const entity = root.findByName(name) as Entity | null;
      if (!entity) throw new Error(`Master skeleton is missing ${name}`);
      this.bones.set(name, entity);
    }
    this.limits=new HumanJointLimits(root,(name)=>this.bone(name));
    this.ground=new FootContactSolver(root,(name)=>this.bone(name),contacts,floorY,this.limits);
    this.runLayer=new RunMotionLayer(root,(name)=>this.bone(name));
  }

  bone(name: string): Entity {
    const bone = this.bones.get(name);
    if (!bone) throw new Error(`Unknown master joint: ${name}`);
    return bone;
  }

  private sample(clip: MotionClip, cycle: number, joint: number, out: Quat): void {
    const at = ((cycle % 1 + 1) % 1) * (clip.frames.length - 1);
    const first = Math.floor(at), offset = joint * 4;
    const a = clip.frames[first];
    const b = clip.frames[Math.min(first + 1, clip.frames.length - 1)];
    this.a.set(a[offset], a[offset + 1], a[offset + 2], a[offset + 3]);
    this.b.set(b[offset], b[offset + 1], b[offset + 2], b[offset + 3]);
    out.slerp(this.a, this.b, at - first).normalize();
  }

  distancePerCycle(running: number,speed=3): number { return this.ground.distancePerCycle(running,speed); }

  // Translation is owned once by the controller; support solves follow the blended authored pose.
  pose(time: number, phase: number, locomotion: number, direction: number, running: number, reduced: boolean,dt=1/60,velocity=0,airHeight=0,verticalVelocity=0): void {
    this.ground.restoreVisualRoot();
    const idle = this.motion.clips.Idle_Loop;
    const walk = this.motion.clips.Walk_Loop;
    const run = this.motion.clips.Jog_Fwd_Loop;
    const movement = Math.max(0, Math.min(1, locomotion));
    const runningMix = Math.max(0, Math.min(1, running));
    if (this.previousPhase===null) this.walkPhase=phase;
    else this.walkPhase+=Math.max(0,phase-this.previousPhase); // Backpedal keeps the forward clip clock so arm swing stays counter to the steps.
    this.previousPhase=phase;
    this.runLayer.advance(dt,velocity,runningMix,movement,phase,this.ground.distancePerCycle(runningMix,Math.abs(velocity)),airHeight,verticalVelocity);
    this.motion.names.forEach((name, i) => {
      this.sample(idle, reduced ? 0 : time / idle.duration, i, this.idle);
      const cycle=phase/(Math.PI*2)-this.runLayer.phaseLag(name);
      this.sample(walk,this.walkPhase/(Math.PI*2)-this.runLayer.phaseLag(name),i,this.walk);
      this.sample(run,cycle,i,this.run);
      this.movement.slerp(this.walk, this.run, runningMix);
      this.result.slerp(this.idle, this.movement, movement);
      this.bone(name).setLocalRotation(this.result);
    });
    this.runLayer.apply();
    this.limits.apply();
    this.ground.setAirHeight(airHeight);
    this.ground.update(dt,phase,locomotion,running,airHeight>0.02?0:velocity);
  }
}

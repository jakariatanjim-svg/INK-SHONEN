import { AppBase } from 'playcanvas';
import { selectFighter, type Fighter, type FighterId } from './stickman';

export class FighterController extends EventTarget {
  selected: Fighter;
  private keys = new Set<string>();
  private touch = new Set<string>();
  private time = 0;
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  idleEnabled = !this.motion.matches;

  constructor(private app: AppBase,readonly fighters: Fighter[]) {
    super();
    this.selected = fighters[0];
    const moveKeys = ['KeyA','KeyD','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
    window.addEventListener('keydown',(event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.matches('input,textarea,select') || target.isContentEditable)) return;
      if (moveKeys.includes(event.code)) {
        event.preventDefault();
        this.keys.add(event.code);
      }
    });
    window.addEventListener('keyup',(event) => this.keys.delete(event.code));
    window.addEventListener('blur',() => this.clearInput());
    document.addEventListener('visibilitychange',() => {
      if (document.hidden) this.clearInput();
    });
    this.motion.addEventListener('change',(event) => {
      this.idleEnabled = !event.matches;
      this.dispatchEvent(new Event('idlechange'));
    });
    app.on('update',(elapsed: number) => this.update(Math.min(0.05,Math.max(0,elapsed))));
  }

  select(id: FighterId): Fighter {
    this.clearInput();
    this.selected = selectFighter(this.fighters,id);
    this.dispatchEvent(new Event('selectionchange'));
    return this.selected;
  }

  setTouch(action: 'left' | 'right' | 'run',pressed: boolean): void {
    if (pressed) this.touch.add(action);
    else this.touch.delete(action);
  }

  toggleIdle(): void {
    this.idleEnabled = !this.idleEnabled;
    this.dispatchEvent(new Event('idlechange'));
  }

  private clearInput(): void {
    this.keys.clear();
    this.touch.clear();
  }

  private update(dt: number): void {
    if (document.hidden) return;
    this.time += dt;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.has('left');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.has('right');
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touch.has('run');
    const direction = Number(right)-Number(left);
    const ease = 1-Math.exp(-dt*12);
    this.fighters.forEach((fighter,index) => {
      const moving = fighter === this.selected && direction !== 0;
      const walkSpeed=direction===fighter.facing?1.6:1.25;
      const targetVelocity = moving ? direction*(running ? 3.4 : walkSpeed) : 0;
      const reversing=moving&&fighter.velocity*direction<-.015;
      const velocityEase=1-Math.exp(-dt*(reversing?25:16));
      fighter.velocity += (targetVelocity-fighter.velocity)*velocityEase;
      if (Math.abs(fighter.velocity) < 0.006) fighter.velocity = 0;
      const previous = fighter.position[0];
      let next = Math.max(-8.25,Math.min(8.25,previous+fighter.velocity*dt));
      // Keep resting fighters distinct; only the selected fighter translates along the court.
      for (const other of this.fighters) {
        if (other === fighter) continue;
        if (previous < other.position[0]) next = Math.min(next,other.position[0]-1.20);
        else next = Math.max(next,other.position[0]+1.20);
      }
      fighter.position[0] = next;
      const speed = dt > 0 ? Math.abs(next-previous)/dt : 0;
      // Walking preserves facing, including backsteps. Only sprint changes facing;
      // wait until residual momentum is travelling in the requested direction.
      if (moving&&running&&speed>.08&&Math.sign(next-previous)===direction) fighter.facing=direction;
      const targetHeading = moving || speed > 0.05 ? fighter.facing*90 : fighter.heading;
      const headingDelta=((targetHeading-fighter.heading+540)%360)-180;
      const turnLimit=dt*540;
      fighter.heading+=Math.max(-turnLimit,Math.min(turnLimit,headingDelta));
      fighter.root.setPosition(...fighter.position);
      fighter.root.setEulerAngles(0,fighter.heading,0);
      const targetBlend = Math.min(1,speed/1.2);
      fighter.blend += (targetBlend-fighter.blend)*ease;
      fighter.runBlend += ((running && moving && speed > 0.08 ? 1 : 0)-fighter.runBlend)*ease;
      // Advance by actual travel after court/actor contacts, never by requested speed or wall time.
      const cycleDistance=fighter.rig.distancePerCycle(fighter.runBlend,speed);
      fighter.gait += Math.abs(next-previous)/cycleDistance*(Math.PI*2);
      fighter.rig.pose(this.time+index*0.8,fighter.gait,fighter.blend,
        ((next-previous)*Math.sin(fighter.heading*Math.PI/180)<0?-1:1),
        fighter.runBlend,!this.idleEnabled,dt,dt>0?(next-previous)/dt:0);
      fighter.model.update(dt);
      fighter.marker.setPosition(next,fighter.position[1]+0.001,fighter.position[2]);
      fighter.shadow.setPosition(next,fighter.position[1]-0.01,fighter.position[2]);
    });
    this.app.renderNextFrame = true;
  }
}

import { AppBase } from 'playcanvas';
import { FLOOR_Y } from '../world/arena';
import { selectFighter, type Fighter, type FighterId } from './stickman';

const GROUND_Y = FLOOR_Y + 0.006;
const GRAVITY_UP = -19;
const GRAVITY_DOWN = -32;
const JUMP_VELOCITY = 5.9;
const AIR_DASH_SPEED = 6.6;
const GROUND_DASH_SPEED = 6.8;
const DASH_DURATION = 0.18;
const CROUCH_TIME = 0.07;
const START_DIP = 0.12;
const TAKEOFF_STRETCH = 0.12;
const INPUT_BUFFER = 0.15;
const DOUBLE_TAP_WINDOW = 0.3;

export class FighterController extends EventTarget {
  selected: Fighter;
  private keys = new Set<string>();
  private touch = new Set<string>();
  private time = 0;
  private jumpBuffer = 0;
  private airDashBuffer = 0;
  private jumpCutDone = false;
  private dashTimer = 0;
  private dashDirection = 0;
  private dashBurstDirection = 0;
  private lastTapDirection = 0;
  private lastTapTime = -1;
  private prevMoving = false;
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
      if (event.code === 'Space' || event.code === 'KeyW') {
        event.preventDefault();
        this.keys.add(event.code);
        if (!event.repeat) this.jumpBuffer = INPUT_BUFFER;
        return;
      }
      if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat && !this.selected.grounded) {
        this.airDashBuffer = INPUT_BUFFER;
      }
      if (moveKeys.includes(event.code)) {
        const leftCode = event.code === 'KeyA' || event.code === 'ArrowLeft';
        const rightCode = event.code === 'KeyD' || event.code === 'ArrowRight';
        if (!event.repeat && !this.keys.has(event.code) && (leftCode || rightCode)) {
          this.registerDirectionTap(rightCode ? 1 : -1);
        }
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

  setTouch(action: 'left' | 'right' | 'run' | 'jump',pressed: boolean): void {
    if (action === 'jump') {
      if (pressed) {
        this.jumpBuffer = INPUT_BUFFER;
        this.touch.add('jump');
      } else this.touch.delete('jump');
      return;
    }
    const wasPressed = this.touch.has(action);
    if (pressed) {
      if (!wasPressed && (action === 'left' || action === 'right')) {
        this.registerDirectionTap(action === 'right' ? 1 : -1);
      }
      this.touch.add(action);
    } else this.touch.delete(action);
  }

  toggleIdle(): void {
    this.idleEnabled = !this.idleEnabled;
    this.dispatchEvent(new Event('idlechange'));
  }

  private clearInput(): void {
    this.keys.clear();
    this.touch.clear();
    this.jumpBuffer = 0;
    this.airDashBuffer = 0;
    this.jumpCutDone = false;
    this.dashTimer = 0;
    this.dashDirection = 0;
    this.dashBurstDirection = 0;
    this.lastTapDirection = 0;
    this.lastTapTime = -1;
    this.prevMoving = false;
  }

  private registerDirectionTap(direction: number): void {
    if (direction === this.lastTapDirection && this.time - this.lastTapTime <= DOUBLE_TAP_WINDOW) {
      if (this.selected.grounded) {
        this.dashTimer = DASH_DURATION;
        this.dashDirection = direction;
        this.dashBurstDirection = direction;
      }
      this.lastTapDirection = 0;
      this.lastTapTime = -1;
    } else {
      this.lastTapDirection = direction;
      this.lastTapTime = this.time;
    }
  }

  private update(dt: number): void {
    if (document.hidden) return;
    this.time += dt;
    this.jumpBuffer = Math.max(0,this.jumpBuffer - dt);
    this.airDashBuffer = Math.max(0,this.airDashBuffer - dt);
    this.dashTimer = Math.max(0,this.dashTimer - dt);
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.has('left');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.has('right');
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touch.has('run');
    const jumpHeld = this.keys.has('Space') || this.keys.has('KeyW') || this.touch.has('jump');
    const direction = Number(right)-Number(left);
    const ease = 1-Math.exp(-dt*16);
    this.fighters.forEach((fighter,index) => {
      const selected = fighter === this.selected;
      const moving = selected && direction !== 0;

      // Ground dash starts with an instant burst on the next frame, not a slow exponential ramp.
      if (selected && fighter.grounded && this.dashBurstDirection !== 0) {
        fighter.velocity = this.dashBurstDirection * GROUND_DASH_SPEED;
        this.dashBurstDirection = 0;
      }

      // A grounded jump starts with a short crouch anticipation; a press in the air is the air dash.
      if (selected) {
        if (fighter.grounded && fighter.crouchTimer <= 0 && fighter.landingTimer <= 0 && this.jumpBuffer > 0) {
          fighter.crouchTimer = CROUCH_TIME;
          this.jumpBuffer = 0;
        } else if (!fighter.grounded && !fighter.airOptionUsed && (this.jumpBuffer > 0 || this.airDashBuffer > 0)) {
          fighter.velocity = (direction !== 0 ? direction : fighter.facing) * AIR_DASH_SPEED;
          fighter.airOptionUsed = true;
          this.jumpBuffer = 0;
          this.airDashBuffer = 0;
        }
        // Starting from a standstill dips the body before the surge, without delaying input.
        if (fighter.grounded && moving && !this.prevMoving && Math.abs(fighter.velocity) < 0.4 && fighter.crouchTimer <= 0) {
          fighter.startTimer = START_DIP;
        }
        this.prevMoving = moving;
      }

      // Crouch counts down on the ground, then launches with extension.
      if (fighter.crouchTimer > 0) {
        fighter.crouchTimer -= dt;
        if (fighter.crouchTimer <= 0) {
          fighter.crouchTimer = 0;
          if (selected) {
            fighter.verticalVelocity = JUMP_VELOCITY;
            fighter.grounded = false;
            fighter.airOptionUsed = false;
            fighter.takeoffTimer = TAKEOFF_STRETCH;
            this.jumpCutDone = false;
          }
        }
      }

      if (!fighter.grounded) {
        // Releasing jump early cuts the rise once, so tap hops and held jumps feel different.
        if (selected && !this.jumpCutDone && fighter.verticalVelocity > 2.2 && !jumpHeld) {
          fighter.verticalVelocity *= 0.45;
          this.jumpCutDone = true;
        }
        fighter.verticalVelocity += (fighter.verticalVelocity > 0 ? GRAVITY_UP : GRAVITY_DOWN) * dt;
        fighter.position[1] += fighter.verticalVelocity * dt;
        if (fighter.position[1] <= GROUND_Y) {
          fighter.position[1] = GROUND_Y;
          const fallSpeed = Math.abs(fighter.verticalVelocity);
          fighter.verticalVelocity = 0;
          fighter.grounded = true;
          fighter.airOptionUsed = false;
          this.jumpCutDone = false;
          if (selected && fallSpeed > 1) {
            fighter.landingDuration = Math.min(0.16,Math.max(0.08,0.07 + fallSpeed * 0.008));
            fighter.landingSquash = Math.min(0.14,Math.max(0.06,0.05 + fallSpeed * 0.011));
            fighter.landingTimer = fighter.landingDuration;
            this.dashTimer = 0;
          }
        }
      }
      fighter.landingTimer = Math.max(0,fighter.landingTimer - dt);
      fighter.takeoffTimer = Math.max(0,fighter.takeoffTimer - dt);
      fighter.startTimer = Math.max(0,fighter.startTimer - dt);

      let targetVelocity = 0;
      if (moving) {
        const walkSpeed = direction === fighter.facing ? 1.95 : 1.5;
        targetVelocity = direction * (running ? 4.9 : walkSpeed);
      } else if (selected && !fighter.grounded) {
        // Keep takeoff momentum in the air when no direction is held.
        targetVelocity = fighter.velocity;
      }
      if (selected && fighter.grounded && this.dashTimer > 0) {
        const dashProgress = Math.min(1,Math.max(0,1 - this.dashTimer / DASH_DURATION));
        const heldSpeed = moving ? Math.abs(targetVelocity) : 0;
        const dashSpeed = GROUND_DASH_SPEED + (heldSpeed - GROUND_DASH_SPEED) * (dashProgress * dashProgress);
        targetVelocity = this.dashDirection * dashSpeed;
      }
      if (selected && fighter.grounded && fighter.landingTimer > 0) targetVelocity *= 0.35;

      // Separate acceleration, deceleration and reversal rates so starts bite and stops stay clean.
      let velocityRate: number;
      if (!fighter.grounded) {
        velocityRate = Math.abs(targetVelocity) > Math.abs(fighter.velocity) ? 6 : 9;
      } else if (selected && this.dashTimer > 0) {
        velocityRate = 30;
      } else if (targetVelocity === 0 || Math.sign(targetVelocity) !== Math.sign(fighter.velocity)) {
        velocityRate = targetVelocity === 0 ? 24 : 32;
      } else {
        velocityRate = Math.abs(targetVelocity) > Math.abs(fighter.velocity) ? 18 : 24;
      }
      fighter.velocity += (targetVelocity - fighter.velocity) * (1 - Math.exp(-dt * velocityRate));
      if (Math.abs(fighter.velocity) < 0.006 && targetVelocity === 0) fighter.velocity = 0;
      const previous = fighter.position[0];
      let next = Math.max(-12.25,Math.min(12.25,previous+fighter.velocity*dt));
      // Keep resting fighters distinct; only the selected fighter translates along the court.
      for (const other of this.fighters) {
        if (other === fighter) continue;
        if (previous < other.position[0]) next = Math.min(next,other.position[0]-1.20);
        else next = Math.max(next,other.position[0]+1.20);
      }
      fighter.position[0] = next;
      const speed = dt > 0 ? Math.abs(next-previous)/dt : 0;
      // Walking preserves facing, including backsteps. Only ground sprint changes facing;
      // wait until residual momentum is travelling in the requested direction.
      if (moving && fighter.grounded && running && speed>.08 && Math.sign(next-previous)===direction) fighter.facing=direction;
      const targetHeading = fighter.grounded && (moving || speed > 0.05) ? fighter.facing*90 : fighter.heading;
      const headingDelta=((targetHeading-fighter.heading+540)%360)-180;
      const turnLimit=dt*430;
      fighter.heading+=Math.max(-turnLimit,Math.min(turnLimit,headingDelta));
      fighter.root.setPosition(...fighter.position);
      fighter.root.setEulerAngles(0,fighter.heading,0);
      // Body pulses: landing compression by impact, jump crouch, takeoff extension, start dip.
      let scaleY = 1, scaleXZ = 1;
      if (fighter.landingTimer > 0) {
        const landed = fighter.landingTimer / Math.max(0.01,fighter.landingDuration);
        const squash = landed * landed;
        scaleY = 1 - fighter.landingSquash * squash;
        scaleXZ = 1 + fighter.landingSquash * 0.55 * squash;
      } else if (fighter.crouchTimer > 0) {
        const elapsed = Math.min(1,1 - fighter.crouchTimer / CROUCH_TIME);
        const dip = Math.sin(elapsed * Math.PI / 2);
        scaleY = 1 - 0.10 * dip;
        scaleXZ = 1 + 0.05 * dip;
      } else if (fighter.takeoffTimer > 0) {
        const elapsed = Math.min(1,1 - fighter.takeoffTimer / TAKEOFF_STRETCH);
        const stretch = Math.sin(elapsed * Math.PI);
        scaleY = 1 + 0.06 * stretch;
        scaleXZ = 1 - 0.03 * stretch;
      } else if (fighter.startTimer > 0) {
        const elapsed = Math.min(1,1 - fighter.startTimer / START_DIP);
        const dip = Math.sin(elapsed * Math.PI);
        scaleY = 1 - 0.05 * dip;
        scaleXZ = 1 + 0.025 * dip;
      }
      fighter.root.setLocalScale(scaleXZ,scaleY,scaleXZ);
      if (fighter.grounded) {
        const targetBlend = Math.min(1,speed/1.2);
        fighter.blend += (targetBlend-fighter.blend)*ease;
        fighter.runBlend += ((running && moving && speed > 0.08 ? 1 : 0)-fighter.runBlend)*ease;
        // Advance by actual travel after court/actor contacts, never by requested speed or wall time.
        const cycleDistance=fighter.rig.distancePerCycle(fighter.runBlend,speed);
        fighter.gait += Math.abs(next-previous)/cycleDistance*(Math.PI*2);
      }
      fighter.rig.pose(this.time+index*0.8,fighter.gait,fighter.blend,
        ((next-previous)*Math.sin(fighter.heading*Math.PI/180)<0?-1:1),
        fighter.runBlend,!this.idleEnabled,dt,dt>0?(next-previous)/dt:0,
        Math.max(0,fighter.position[1]-GROUND_Y),fighter.verticalVelocity);
      fighter.model.update(dt);
      fighter.marker.setPosition(next,FLOOR_Y+0.006,fighter.position[2]);
      const landingPulse = fighter.landingTimer > 0 ? fighter.landingTimer / Math.max(0.01,fighter.landingDuration) : 0;
      const airScale = 1 - Math.min(0.35,Math.max(0,fighter.position[1]-GROUND_Y) * 0.35);
      fighter.shadow.setPosition(next,FLOOR_Y-0.004,fighter.position[2]);
      fighter.shadow.setLocalScale(0.95*airScale*(1+0.22*landingPulse),0.025,0.58*airScale*(1+0.22*landingPulse));
    });
    this.app.renderNextFrame = true;
  }
}

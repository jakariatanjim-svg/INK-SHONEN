import { AppBase, Color, Entity, PROJECTION_ORTHOGRAPHIC, Vec3 } from 'playcanvas';
import type { Point } from './world/geometry';
import { FLOOR_Y } from './world/arena';

export class CourtCamera {
  readonly entity = new Entity('Court camera');
  private yaw = 0.32;
  private pitch = 0.49;
  private zoom = 1;
  private close = false;
  private tracked: Point | null = null;
  private focus = new Vec3(0,0.8,0);
  private destination = this.focus.clone();
  private pointers = new Map<number,{x: number;y: number}>();
  private pinchDistance = 0;
  private settling = true;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private app: AppBase,private canvas: HTMLCanvasElement) {
    this.entity.addComponent('camera', {
      projection: PROJECTION_ORTHOGRAPHIC,
      clearColor: new Color().fromString('#c6d6c9'),
      nearClip: 0.15,farClip: 150,orthoHeight: 8,
    });
    app.root.addChild(this.entity);
    app.autoRender = false;
    canvas.addEventListener('pointerdown',(event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId,{ x: event.clientX,y: event.clientY });
      this.pinchDistance = this.distance();
      canvas.classList.add('dragging');
    });
    canvas.addEventListener('pointermove',(event) => {
      const previous = this.pointers.get(event.pointerId);
      if (!previous) return;
      const dx = event.clientX-previous.x;
      const dy = event.clientY-previous.y;
      this.pointers.set(event.pointerId,{ x: event.clientX,y: event.clientY });
      if (this.pointers.size === 1) {
        this.yaw = Math.max(-0.85,Math.min(0.85,this.yaw-dx*0.004));
        this.pitch = Math.max(0.22,Math.min(0.95,this.pitch+dy*0.003));
      } else {
        const distance = this.distance();
        if (this.pinchDistance > 0) this.zoomBy(this.pinchDistance/distance);
        this.pinchDistance = distance;
      }
      this.refresh();
    });
    const release = (event: PointerEvent) => {
      this.pointers.delete(event.pointerId);
      this.pinchDistance = this.distance();
      if (!this.pointers.size) canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup',release);
    canvas.addEventListener('pointercancel',release);
    canvas.addEventListener('lostpointercapture',release);
    canvas.addEventListener('wheel',(event) => {
      event.preventDefault();
      this.zoomBy(Math.exp(Math.max(-100,Math.min(100,event.deltaY))*0.002));
    },{ passive: false });
    canvas.addEventListener('keydown',(event) => {
      if (event.key.startsWith('Arrow') && !event.altKey) return;
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') return this.overview();
      if (event.key === '+' || event.key === '-') return this.zoomBy(event.key === '+' ? 0.9 : 1.1);
      this.yaw = Math.max(-0.85,Math.min(0.85,this.yaw+
        (event.key === 'ArrowLeft' ? 0.06 : event.key === 'ArrowRight' ? -0.06 : 0)));
      this.pitch = Math.max(0.22,Math.min(0.95,this.pitch+
        (event.key === 'ArrowUp' ? 0.04 : event.key === 'ArrowDown' ? -0.04 : 0)));
      this.refresh();
    });
    window.addEventListener('resize',() => this.refresh());
    window.visualViewport?.addEventListener('resize',() => this.refresh());
    app.on('update',(dt: number) => {
      if (this.tracked) {
        const targetY = 1.35 + Math.max(0,this.tracked[1]-(FLOOR_Y+0.006))*0.45;
        if (Math.abs(this.destination.x-this.tracked[0]) > 0.001 || Math.abs(this.destination.y-targetY) > 0.001) {
          this.destination.set(this.tracked[0],targetY,this.tracked[2]);
          this.settling = true;
        }
      }
      if (!this.settling) return;
      this.focus.lerp(this.focus,this.destination,this.reducedMotion ? 1 : 1-Math.exp(-dt*10));
      this.settling = this.focus.distance(this.destination) > 0.002;
      if (!this.settling) this.focus.copy(this.destination);
      this.refresh();
    });
    this.refresh();
  }

  private distance(): number {
    const points = [...this.pointers.values()];
    return points.length < 2 ? 0 : Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
  }

  private refresh(): void {
    const aspect = this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight);
    const height = this.close ? Math.max(3.2,2.5/aspect) : Math.max(8.8,14.8/aspect);
    this.entity.camera!.orthoHeight = height*this.zoom;
    const radius = 36;
    this.entity.setPosition(this.focus.x+Math.sin(this.yaw)*Math.cos(this.pitch)*radius,
      this.focus.y+Math.sin(this.pitch)*radius,
      this.focus.z+Math.cos(this.yaw)*Math.cos(this.pitch)*radius);
    this.entity.lookAt(this.focus);
    this.app.renderNextFrame = true;
  }

  zoomBy(factor: number): void {
    this.zoom = Math.max(0.58,Math.min(1.55,this.zoom*factor));
    this.refresh();
  }

  inspect(position: Point): void {
    this.tracked = position;
    this.close = true;
    this.zoom = 1;
    this.destination.set(position[0],1.35,position[2]);
    this.settling = true;
    this.refresh();
  }

  overview(): void {
    this.tracked = null;
    this.close = false;
    this.zoom = 1;
    this.yaw = 0.32;
    this.pitch = 0.49;
    this.destination.set(0,0.8,0);
    this.settling = true;
    this.refresh();
  }
}

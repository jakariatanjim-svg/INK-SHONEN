import {
  AppBase, BoundingBox, calculateNormals, Entity, Mat4, Mesh, MeshInstance,
  StandardMaterial, Vec3,
} from 'playcanvas';
import type { MasterRig } from './master-rig';

export type ClothPattern = {
  version: number; positions: number[][]; indices: number[]; pinned: number[];
  rows: number; columns: number; panels: number[]; joints: number[][]; weights: number[][];
  inverseBindMatrices: number[][]; jointNames: string[];
};
type Link = { a: number; b: number; length: number; stiffness: number };
type Capsule = { a: Vec3; b: Vec3; radius: number };

/** A small position-based cloth solver. Not a bone-sway animation or an engine rigid body. */
export class TrainingCloth {
  readonly entity = new Entity('Outfit_Jacket_FreePanels');
  private mesh: Mesh;
  private current: Float32Array;
  private previous: Float32Array;
  private target: Float32Array;
  private local: Float32Array;
  private pins: Set<number>;
  private links: Link[] = [];
  private inverseBinds: Mat4[];
  private skinMatrices: Mat4[];
  private inverseModel = new Mat4();
  private point = new Vec3();
  private weighted = new Vec3();
  private sample = new Vec3();
  private accumulator = 0;
  private origin = new Vec3();
  private lastOrigin = new Vec3();
  private initialized = false;
  private disposed = false;
  private readonly stepSize = 1 / 90;
  private readonly count: number;
  private readonly scale: number;

  constructor(
    app: AppBase, private model: Entity, private rig: MasterRig,
    readonly pattern: ClothPattern, material: StandardMaterial,
    private floorY: number,
  ) {
    this.count = pattern.positions.length;
    this.scale = model.getWorldTransform().getScale().x;
    this.current = new Float32Array(this.count * 3);
    this.previous = new Float32Array(this.count * 3);
    this.target = new Float32Array(this.count * 3);
    this.local = new Float32Array(pattern.positions.flat());
    this.pins = new Set(pattern.pinned);
    this.inverseBinds = pattern.inverseBindMatrices.map((values) => new Mat4().set(values));
    this.skinMatrices = pattern.jointNames.map(() => new Mat4());
    const add = (a: number, b: number, stiffness: number) => {
      const pa = pattern.positions[a], pb = pattern.positions[b];
      const length = Math.hypot(pa[0]-pb[0], pa[1]-pb[1], pa[2]-pb[2]) * this.scale;
      this.links.push({ a, b, length, stiffness });
    };
    // Separate panel topology is retained. No automatic tearing or damage is enabled.
    for (const start of pattern.panels) {
      for (let r = 0; r < pattern.rows; r++) for (let c = 0; c < pattern.columns; c++) {
        const a = start + r * pattern.columns + c;
        if (c + 1 < pattern.columns) add(a, a + 1, 1);
        if (r + 1 < pattern.rows) add(a, a + pattern.columns, 1);
        if (r + 1 < pattern.rows && c + 1 < pattern.columns) {
          add(a, a + pattern.columns + 1, .8);
          add(a + 1, a + pattern.columns, .8);
        }
        if (r + 2 < pattern.rows) add(a, a + pattern.columns * 2, .25);
        if (c + 2 < pattern.columns) add(a, a + 2, .25);
      }
    }
    this.mesh = new Mesh(app.graphicsDevice);
    this.mesh.setPositions(this.local);
    this.mesh.setNormals(calculateNormals(this.local, pattern.indices));
    this.mesh.setIndices(pattern.indices);
    this.mesh.update();
    this.entity.addComponent('render', {
      meshInstances: [new MeshInstance(this.mesh, material)],
      castShadows: true, receiveShadows: true,
    });
    this.entity.render!.customAabb = new BoundingBox(new Vec3(0,1.05,0),new Vec3(.65,.65,.65));
    model.addChild(this.entity);
    this.reset();
  }

  private skinTargets(): void {
    this.pattern.jointNames.forEach((name, i) => {
      this.skinMatrices[i].mul2(this.rig.bone(name).getWorldTransform(), this.inverseBinds[i]);
    });
    for (let i = 0; i < this.count; i++) {
      const p = this.pattern.positions[i];
      this.point.set(p[0],p[1],p[2]);
      this.weighted.set(0,0,0);
      for (let j = 0; j < 4; j++) {
        const weight = this.pattern.weights[i][j];
        if (weight <= 0) continue;
        this.skinMatrices[this.pattern.joints[i][j]].transformPoint(this.point,this.sample);
        this.weighted.add(this.sample.mulScalar(weight));
      }
      const o = i*3;
      this.target[o] = this.weighted.x;
      this.target[o+1] = this.weighted.y;
      this.target[o+2] = this.weighted.z;
    }
  }

  reset(): void {
    this.skinTargets();
    this.current.set(this.target);
    this.previous.set(this.target);
    this.lastOrigin.copy(this.model.getPosition());
    this.accumulator = 0;
    this.initialized = true;
    this.upload();
  }

  private capsules(): Capsule[] {
    const position = (name: string) => this.rig.bone(name).getPosition().clone();
    return [
      { a: position('pelvis'), b: position('spine_01'), radius: .164*this.scale },
      { a: position('thigh_l'), b: position('calf_l'), radius: .126*this.scale },
      { a: position('thigh_r'), b: position('calf_r'), radius: .126*this.scale },
    ];
  }

  private collide(o: number, capsule: Capsule): void {
    const { a,b,radius } = capsule;
    const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z;
    let dx=this.current[o]-a.x,dy=this.current[o+1]-a.y,dz=this.current[o+2]-a.z;
    const t=Math.max(0,Math.min(1,(dx*abx+dy*aby+dz*abz)/(abx*abx+aby*aby+abz*abz+1e-9)));
    dx-=abx*t;dy-=aby*t;dz-=abz*t;
    const d=Math.hypot(dx,dy,dz);
    if (d < radius) {
      if (d < 1e-7) {
        this.current[o]=a.x+abx*t;
        this.current[o+1]=a.y+aby*t;
        this.current[o+2]=a.z+abz*t+radius;
        return;
      }
      const factor=radius/d;
      this.current[o]=a.x+abx*t+dx*factor;
      this.current[o+1]=a.y+aby*t+dy*factor;
      this.current[o+2]=a.z+abz*t+dz*factor;
    }
  }

  update(dt: number): void {
    if (this.disposed || !this.entity.enabled) return;
    this.origin.copy(this.model.getPosition());
    // Reset after teleports, paused tabs, or invalid data instead of injecting explosive energy.
    if (!this.initialized || dt > .12 || !Number.isFinite(dt) || this.origin.distance(this.lastOrigin) > 1.5) {
      this.reset();return;
    }
    this.lastOrigin.copy(this.origin);
    this.skinTargets();
    this.accumulator = Math.min(this.accumulator + Math.max(0,dt),this.stepSize*5);
    const capsules = this.capsules();
    while (this.accumulator >= this.stepSize) {
      this.accumulator -= this.stepSize;
      for (let i = 0; i < this.count; i++) {
        const o=i*3;
        if (this.pins.has(i)) {
          for (let k=0;k<3;k++) this.current[o+k]=this.previous[o+k]=this.target[o+k];
          continue;
        }
        for (let k=0;k<3;k++) {
          const old=this.current[o+k];
          this.current[o+k]+=(this.current[o+k]-this.previous[o+k])*.985;
          this.previous[o+k]=old;
        }
        this.current[o+1]-=9.81*this.stepSize*this.stepSize;
      }
      for (let iteration=0;iteration<7;iteration++) {
        for (const { a,b,length,stiffness } of this.links) {
          const ao=a*3,bo=b*3;
          const dx=this.current[bo]-this.current[ao],dy=this.current[bo+1]-this.current[ao+1],dz=this.current[bo+2]-this.current[ao+2];
          const distance=Math.hypot(dx,dy,dz);
          const wa=this.pins.has(a)?0:1,wb=this.pins.has(b)?0:1;
          if (!wa&&!wb) continue;
          const correction=(distance-length)/Math.max(distance,1e-7)*stiffness/(wa+wb);
          this.current[ao]+=dx*correction*wa;this.current[ao+1]+=dy*correction*wa;this.current[ao+2]+=dz*correction*wa;
          this.current[bo]-=dx*correction*wb;this.current[bo+1]-=dy*correction*wb;this.current[bo+2]-=dz*correction*wb;
        }
        for (let i=0;i<this.count;i++) {
          if (this.pins.has(i)) continue;
          const o=i*3;
          // Loose tether prevents panels crossing to the opposite side of the body.
          const dx=this.current[o]-this.target[o],dy=this.current[o+1]-this.target[o+1],dz=this.current[o+2]-this.target[o+2];
          const distance=Math.hypot(dx,dy,dz),row=Math.floor((i% (this.pattern.rows*this.pattern.columns))/this.pattern.columns);
          const limit=(.035+.021*row)*this.scale;
          if (distance>limit) {
            const s=limit/distance;
            this.current[o]=this.target[o]+dx*s;this.current[o+1]=this.target[o+1]+dy*s;this.current[o+2]=this.target[o+2]+dz*s;
          }
          for (const capsule of capsules) this.collide(o,capsule);
          this.current[o+1]=Math.max(this.floorY+.012,this.current[o+1]);
        }
      }
    }
    this.upload();
  }

  private upload(): void {
    this.inverseModel.copy(this.model.getWorldTransform()).invert();
    for (let i=0;i<this.count;i++) {
      const o=i*3;
      this.point.set(this.current[o],this.current[o+1],this.current[o+2]);
      this.inverseModel.transformPoint(this.point,this.sample);
      this.local[o]=this.sample.x;this.local[o+1]=this.sample.y;this.local[o+2]=this.sample.z;
    }
    this.mesh.setPositions(this.local);
    this.mesh.setNormals(calculateNormals(this.local,this.pattern.indices));
    this.mesh.update();
  }

  destroy(): void {
    if (this.disposed) return;
    this.disposed=true;this.entity.destroy();this.mesh.destroy();
  }
}

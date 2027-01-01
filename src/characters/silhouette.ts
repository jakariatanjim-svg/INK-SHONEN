import {
  AppBase, BLEND_ADDITIVE, CULLFACE_NONE, Entity, Mesh, MeshInstance,
  StandardMaterial, Vec3, calculateNormals,
} from 'playcanvas';
import { material } from '../world/geometry';
import { StickRig, type Weights } from './rig';

type Vertex = { x: number; y: number; z: number; weights: Weights };
type EdgePoint = Omit<Vertex,'z'>;
const point = (x: number,y: number,weights: Weights): EdgePoint => ({ x,y,weights });

function outline(): EdgePoint[] {
  const head: Weights = { head: 1 }, torso: Weights = { torso: 1 };
  const half: EdgePoint[] = [
    point(0,2.72,head),point(0.23,2.66,head),point(0.35,2.47,head),
    point(0.33,2.27,head),point(0.19,2.12,head),
    point(0.14,2.04,{ head: 0.55,torso: 0.45 }),
    point(0.29,1.98,{ torso: 0.6,rightArm: 0.4 }),
    point(0.46,1.76,{ rightArm: 1 }),
    point(0.58,1.51,{ rightArm: 0.5,rightHand: 0.5 }),
    point(0.66,1.22,{ rightHand: 1 }),point(0.65,1.10,{ rightHand: 1 }),
    point(0.55,1.06,{ rightHand: 1 }),point(0.46,1.14,{ rightHand: 1 }),
    point(0.43,1.40,{ rightHand: 0.7,rightArm: 0.3 }),
    point(0.35,1.61,{ rightArm: 1 }),
    point(0.27,1.70,{ rightArm: 0.4,torso: 0.6 }),point(0.21,1.52,torso),
    point(0.17,1.27,{ torso: 0.5,hips: 0.5 }),
    point(0.19,1.12,{ hips: 0.65,rightThigh: 0.35 }),
    point(0.31,0.83,{ rightThigh: 1 }),
    point(0.43,0.50,{ rightThigh: 0.3,rightShin: 0.7 }),
    point(0.50,0.15,{ rightShin: 1 }),point(0.51,0.06,{ rightShin: 1 }),
    point(0.35,0.035,{ rightShin: 1 }),point(0.27,0.10,{ rightShin: 1 }),
    point(0.20,0.50,{ rightShin: 0.7,rightThigh: 0.3 }),
    point(0.08,0.87,{ rightThigh: 0.7,hips: 0.3 }),point(0,0.95,{ hips: 1 }),
  ];
  const reflected = half.slice(1,-1).reverse().map((p) => {
    const weights: Weights = {};
    for (const [name,weight] of Object.entries(p.weights)) {
      weights[name.replace('right','left') as keyof Weights] = weight;
    }
    return point(-p.x,p.y,weights);
  });
  let curve = [...half,...reflected];
  const mix = (a: EdgePoint,b: EdgePoint,t: number): EdgePoint => {
    const weights: Weights = {};
    for (const key of new Set([...Object.keys(a.weights),...Object.keys(b.weights)])) {
      const id = key as keyof Weights;
      weights[id] = (a.weights[id] || 0)*(1-t)+(b.weights[id] || 0)*t;
    }
    return point(a.x*(1-t)+b.x*t,a.y*(1-t)+b.y*t,weights);
  };
  // Smooth the complete boundary, including shoulders and crotch, not separate pipe parts.
  for (let pass = 0; pass < 2; pass++) {
    const next: EdgePoint[] = [];
    curve.forEach((a,i) => {
      const b = curve[(i+1)%curve.length];
      next.push(mix(a,b,0.25),mix(a,b,0.75));
    });
    curve = next;
  }
  return curve.reverse();
}

function triangulate(points: EdgePoint[]): number[] {
  const pending = points.map((_,i) => i), result: number[] = [];
  const cross = (a: EdgePoint,b: EdgePoint,c: EdgePoint) =>
    (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  while (pending.length > 3) {
    let clipped = false;
    for (let i = 0; i < pending.length; i++) {
      const a = pending[(i+pending.length-1)%pending.length];
      const b = pending[i], c = pending[(i+1)%pending.length];
      if (cross(points[a],points[b],points[c]) < 0.00000001) continue;
      const contains = pending.some((j) => j !== a && j !== b && j !== c &&
        cross(points[a],points[b],points[j]) >= -0.00000001 &&
        cross(points[b],points[c],points[j]) >= -0.00000001 &&
        cross(points[c],points[a],points[j]) >= -0.00000001);
      if (contains) continue;
      result.push(a,b,c);
      pending.splice(i,1);
      clipped = true;
      break;
    }
    if (!clipped) throw new Error('The silhouette boundary could not be triangulated.');
  }
  result.push(...pending);
  return result;
}

class DeformedMesh {
  private mesh: Mesh;
  private positions: Float32Array;
  private out = new Vec3();
  private scratch = new Vec3();

  constructor(app: AppBase,parent: Entity,name: string,private vertices: Vertex[],indices: number[],mat: StandardMaterial,shadow: boolean) {
    this.positions = new Float32Array(vertices.flatMap((v) => [v.x,v.y,v.z]));
    this.mesh = new Mesh(app.graphicsDevice);
    this.mesh.setPositions(this.positions);
    this.mesh.setNormals(calculateNormals(Array.from(this.positions),indices));
    this.mesh.setIndices(indices);
    this.mesh.update();
    const entity = new Entity(name);
    entity.addComponent('render',{
      meshInstances: [new MeshInstance(this.mesh,mat)],castShadows: shadow,receiveShadows: false,
    });
    parent.addChild(entity);
  }

  update(rig: StickRig): void {
    this.vertices.forEach((v,i) => {
      rig.deform(v.x,v.y,v.z,v.weights,this.out,this.scratch);
      this.positions.set([this.out.x,this.out.y,this.out.z],i*3);
    });
    this.mesh.setPositions(this.positions);
    this.mesh.update();
  }
}

export class SilhouetteModel {
  private meshes: DeformedMesh[] = [];
  constructor(app: AppBase,parent: Entity,fill: string,edge: string) {
    const curve = outline(), count = curve.length;
    const triangles = triangulate(curve);
    const body = material('Unbroken matte silhouette',fill,true);
    const rim = material('Color identity edge',edge,true);
    const side = material('Silhouette depth',fill,true);
    const halo = material('Soft color edge',edge,true);
    halo.blendType = BLEND_ADDITIVE;
    halo.opacity = 0.12;
    halo.depthWrite = false;
    halo.cull = CULLFACE_NONE;
    halo.update();
    const offset = (i: number,amount: number,z: number): Vertex => {
      const a = curve[(i+count-1)%count], p = curve[i], b = curve[(i+1)%count];
      const dx = b.x-a.x,dy = b.y-a.y,len = Math.hypot(dx,dy) || 1;
      return { x: p.x+dy/len*amount,y: p.y-dx/len*amount,z,weights: p.weights };
    };
    const front = curve.map((p) => ({ ...p,z: 0.14 }));
    const back = curve.map((p) => ({ ...p,z: -0.14 }));
    const faces = [...triangles];
    for (let i = 0; i < triangles.length; i += 3) {
      faces.push(count+triangles[i],count+triangles[i+2],count+triangles[i+1]);
    }
    this.meshes.push(new DeformedMesh(app,parent,'Connected body',[...front,...back],faces,body,true));
    const walls: number[] = [];
    for (let i = 0; i < count; i++) {
      const j = (i+1)%count;
      walls.push(i,count+i,j,j,count+i,count+j);
    }
    this.meshes.push(new DeformedMesh(app,parent,'Shallow body volume',[...front,...back],walls,side,true));
    const band = (name: string,inner: number,outer: number,z: number,mat: StandardMaterial) => {
      const vertices: Vertex[] = [],indices: number[] = [];
      for (let i = 0; i < count; i++) vertices.push(offset(i,inner,z),offset(i,outer,z));
      for (let i = 0; i < count; i++) {
        const a = i*2,b = ((i+1)%count)*2;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
      mat.cull = CULLFACE_NONE;
      mat.update();
      this.meshes.push(new DeformedMesh(app,parent,name,vertices,indices,mat,false));
    };
    band('Front identity rim',-0.008,0.023,0.144,rim);
    band('Rear identity rim',-0.008,0.023,-0.144,rim);
    band('Near edge softness',0.023,0.044,0.143,halo);
    band('Outer edge softness',0.044,0.069,0.142,halo);
    const eyes = material('Sharp ivory eyes','#f0fffa',true);
    const eyeVertices: Vertex[] = [];
    for (const sign of [-1,1]) {
      for (const [x,y] of [[0.055,2.375],[0.23,2.485],[0.185,2.37]]) {
        eyeVertices.push({ x: x*sign,y,z: 0.15,weights: { head: 1 } });
      }
    }
    eyes.cull = CULLFACE_NONE;
    eyes.update();
    this.meshes.push(new DeformedMesh(app,parent,'Expressive eyes',eyeVertices,[0,1,2,3,4,5],eyes,false));
  }

  update(rig: StickRig): void {
    this.meshes.forEach((mesh) => mesh.update(rig));
  }
}

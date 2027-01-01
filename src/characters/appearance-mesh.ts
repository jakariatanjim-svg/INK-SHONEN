import {
  calculateNormals, Mesh, SEMANTIC_BLENDINDICES, SEMANTIC_BLENDWEIGHT, TYPE_UINT8, Vec3,
  type GraphicsDevice, type Skin,
} from 'playcanvas';
import { type Point } from '../world/geometry';
import { BONE_ORDER, bodyWeights, JOINTS, volumeDistance, type BodyShape, type BoneId } from './anatomy';
import { createVolumeMesh } from './body-mesh';

export type FighterFinish = 'skin' | 'shirt' | 'pants' | 'trim' | 'wrap' | 'hair' | 'eyes' | 'sole';
export type AppearancePart = { name: string; mesh: Mesh; finish: FighterFinish; bone?: BoneId };
const cache = new WeakMap<GraphicsDevice,AppearancePart[]>();

// Authored bind-space surfaces: clothing has its own volume, hems and openings rather than
// coloring a naked torso. Soft pieces use the production skin; rigid details use one bone.
class Surface {
  private positions: number[] = [];
  private indices: number[] = [];

  loft(rings: Point[][],caps = false,startOnly = false): void {
    const base = this.positions.length/3,steps = rings[0].length;
    for (const ring of rings) for (const point of ring) this.positions.push(...point);
    for (let row = 0; row < rings.length-1; row++) for (let i = 0; i < steps; i++) {
      const a = base+row*steps+i,b = base+row*steps+(i+1)%steps;
      const c = a+steps,d = b+steps;
      this.indices.push(a,b,c,b,d,c);
    }
    if (!caps) return;
    for (const row of (startOnly ? [0] : [0,rings.length-1])) {
      const ring = rings[row];
      const center = ring.reduce((sum,p) => [sum[0]+p[0]/steps,sum[1]+p[1]/steps,sum[2]+p[2]/steps],
        [0,0,0] as Point);
      const id = this.positions.length/3;
      this.positions.push(...center);
      for (let i = 0; i < steps; i++) {
        const a = base+row*steps+i,b = base+row*steps+(i+1)%steps;
        if (row === 0) this.indices.push(id,b,a);
        else this.indices.push(id,a,b);
      }
    }
  }

  patch(points: Point[]): void {
    const base = this.positions.length/3;
    for (const point of points) this.positions.push(...point);
    for (let i = 1; i < points.length-1; i++) this.indices.push(base,base+i,base+i+1);
  }

  ellipsoid(center: Point,axes: Point,steps = 16): void {
    const rings: Point[][] = [];
    for (let row = 0; row <= 10; row++) {
      const lat = -Math.PI/2+Math.PI*row/10;
      const radius = Math.max(0.001,Math.cos(lat));
      rings.push(circle(steps,(angle) => [
        center[0]+Math.sin(angle)*axes[0]*radius,
        center[1]+Math.sin(lat)*axes[1],
        center[2]+Math.cos(angle)*axes[2]*radius,
      ]));
    }
    this.loft(rings,true);
  }

  tube(a: Point,b: Point,sections: [number,number][],capRoot = false): void {
    const axis = new Vec3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const lateral = new Vec3().cross(axis,new Vec3(0,0,1)).normalize();
    const front = new Vec3().cross(lateral,axis).normalize();
    this.loft(sections.map(([t,radius]) => circle(20,(angle) => {
      const s = Math.sin(angle)*radius,c = Math.cos(angle)*radius;
      return [
        a[0]+(b[0]-a[0])*t+lateral.x*s+front.x*c,
        a[1]+(b[1]-a[1])*t+lateral.y*s+front.y*c,
        a[2]+(b[2]-a[2])*t+lateral.z*s+front.z*c,
      ];
    })),capRoot,true);
  }

  mesh(device: GraphicsDevice,skin: Skin,bone?: BoneId): Mesh {
    const points = this.positions.slice();
    const mesh = new Mesh(device);
    if (bone) {
      const origin = JOINTS[bone];
      for (let i = 0; i < points.length; i++) points[i] -= origin[i%3];
    } else {
      const indices: number[] = [],weights: number[] = [];
      for (let i = 0; i < points.length; i += 3) {
        const influences = Object.entries(bodyWeights(points[i],points[i+1],points[i+2]));
        for (let slot = 0; slot < 4; slot++) {
          const influence = influences[slot];
          indices.push(influence ? BONE_ORDER.indexOf(influence[0] as BoneId) : 0);
          weights.push(influence ? influence[1] : 0);
        }
      }
      mesh.setVertexStream(SEMANTIC_BLENDINDICES,new Uint8Array(indices),4,undefined,TYPE_UINT8);
      mesh.setVertexStream(SEMANTIC_BLENDWEIGHT,new Float32Array(weights),4);
      mesh.skin = skin;
    }
    mesh.setPositions(points);
    mesh.setNormals(calculateNormals(points,this.indices));
    mesh.setIndices(this.indices);
    mesh.update();
    return mesh;
  }
}

function circle(steps: number,point: (angle: number) => Point): Point[] {
  return Array.from({ length: steps },(_,i) => point(i/steps*Math.PI*2));
}

// rx, front depth and rear depth are independent: chin, jaw, cheek and cranium are not a ball.
const HEAD: [number,number,number,number][] = [
  [2.17,0.070,0.092,0.082], [2.20,0.112,0.125,0.108],
  [2.255,0.149,0.147,0.143], [2.31,0.165,0.152,0.159],
  [2.37,0.170,0.151,0.164], [2.415,0.171,0.158,0.164],
  [2.465,0.159,0.147,0.152], [2.515,0.130,0.118,0.124],
  [2.55,0.082,0.073,0.079], [2.57,0.008,0.008,0.008],
];
function headFront(x: number,y: number): number {
  let row = 0;
  while (row < HEAD.length-2 && HEAD[row+1][0] < y) row++;
  const a = HEAD[row],b = HEAD[row+1];
  const t = Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));
  const rx = a[1]+(b[1]-a[1])*t,rz = a[2]+(b[2]-a[2])*t;
  return rz*Math.sqrt(Math.max(0,1-x*x/(rx*rx)));
}

function buildHead(skin: Surface,hair: Surface,eyes: Surface,ink: Surface): void {
  skin.loft(HEAD.map(([y,rx,front,back]) => circle(24,(angle) => {
    const c = Math.cos(angle);
    return [Math.sin(angle)*rx,y,c*(c >= 0 ? front : back)];
  })),true);
  for (const side of [-1,1]) {
    skin.ellipsoid([side*0.174,2.325,-0.005],[0.028,0.050,0.038]);
    const feature = (surface: Surface,coords: [number,number][],offset: number) => {
      const points = coords.map(([x,y]): Point => [side*x,y,headFront(side*x,y)+offset]);
      if (side < 0) points.reverse();
      surface.patch(points);
    };
    // Small eye whites and narrow pupils, not the previous giant glowing/angry triangles.
    feature(eyes,[[0.043,2.369],[0.107,2.378],[0.104,2.396],[0.046,2.388]],0.004);
    feature(ink,[[0.073,2.376],[0.085,2.378],[0.085,2.392],[0.073,2.391]],0.005);
    feature(ink,[[0.040,2.396],[0.111,2.411],[0.110,2.423],[0.043,2.408]],0.005);
  }
  // Closed, low-poly nasal bridge and tip give the profile an actual face.
  const left: Point = [-0.025,2.315,0.149],right: Point = [0.025,2.315,0.149];
  const bridge: Point = [0,2.385,0.156],tip: Point = [0,2.325,0.206];
  const base: Point = [0,2.303,0.156];
  skin.patch([left,tip,bridge]);
  skin.patch([bridge,tip,right]);
  skin.patch([left,base,tip]);
  skin.patch([tip,base,right]);
  ink.patch([[-0.033,2.265,headFront(-0.033,2.265)+0.003],
    [0.033,2.265,headFront(0.033,2.265)+0.003],
    [0.026,2.270,headFront(0.026,2.270)+0.003],
    [-0.026,2.270,headFront(-0.026,2.270)+0.003]]);
  // Original cropped, swept hair. The back descends naturally behind the ears.
  hair.loft([
    circle(24,(angle) => {
      const c = Math.cos(angle);
      return [Math.sin(angle)*0.176,2.443-0.072*Math.max(-c,0)+0.008*Math.sin(angle*3),
        c*(c >= 0 ? 0.153 : 0.171)];
    }),
    ...[[2.49,0.164,0.146],[2.545,0.131,0.124],[2.587,0.060,0.065],[2.601,0.004,0.004]]
      .map(([y,rx,rz]) => circle(24,(angle): Point => [
        Math.sin(angle)*rx+(y-2.49)*0.18,y,Math.cos(angle)*rz,
      ])),
  ],true);
}

type ShirtRing = { y: number; rx: number; rz: number; dip?: number; lip?: number };
const SHIRT: ShirtRing[] = [
  { y: 1.225,rx: 0.257,rz: 0.198 }, { y: 1.27,rx: 0.259,rz: 0.200 },
  { y: 1.33,rx: 0.242,rz: 0.191 }, { y: 1.45,rx: 0.238,rz: 0.189 },
  { y: 1.53,rx: 0.302,rz: 0.213 }, { y: 1.65,rx: 0.347,rz: 0.237 },
  { y: 1.78,rx: 0.368,rz: 0.250 }, { y: 1.88,rx: 0.369,rz: 0.248 },
  { y: 1.955,rx: 0.326,rz: 0.213,dip: 0.025 },
  { y: 2.025,rx: 0.255,rz: 0.180,dip: 0.075,lip: 0.055 },
  { y: 2.105,rx: 0.124,rz: 0.122,dip: 0.140,lip: 0.120 },
];

function shirtRelief(x: number,y: number,cosine: number): number {
  // Broad anatomical planes under fitted fabric: two pecs, a shallow sternum and upper back.
  // These change the actual lit surface rather than painting dark "muscles" onto a tube.
  const pec = 0.023*Math.exp(-Math.pow((Math.abs(x)-0.145)/0.125,2)-Math.pow((y-1.825)/0.12,2));
  const sternum = 0.007*Math.exp(-Math.pow(x/0.035,2)-Math.pow((y-1.82)/0.14,2));
  const abdomen = 0.006*Math.exp(-Math.pow(x/0.14,4)-Math.pow((y-1.55)/0.14,2));
  const back = 0.012*Math.exp(-Math.pow((Math.abs(x)-0.145)/0.13,2)-Math.pow((y-1.80)/0.18,2));
  return Math.pow(Math.max(cosine,0),2)*(pec-sternum+abdomen)-
    Math.pow(Math.max(-cosine,0),2)*back;
}

function shirtRing(row: ShirtRing,angle: number,offset = 0): Point {
  const c = Math.cos(angle),v = Math.pow(Math.max(c,0),6);
  const x = Math.sin(angle)*(row.rx+offset),y = row.y-(row.dip || 0)*v;
  return [x,y,c*(row.rz+offset)+(row.lip || 0)*v+shirtRelief(x,y,c)];
}
function shirtFront(x: number,y: number): number {
  // Follow the sculpted rows, including their lowered V front, when fitting the wrap seam.
  const column = SHIRT.map((row) => shirtRing(row,
    Math.asin(Math.max(-1,Math.min(1,x/row.rx)))));
  let row = 0;
  while (row < column.length-2 && column[row+1][1] < y) row++;
  const a = column[row],b = column[row+1];
  const t = Math.max(0,Math.min(1,(y-a[1])/(b[1]-a[1])));
  return a[2]+(b[2]-a[2])*t;
}

function buildClothes(shirt: Surface,trim: Surface): void {
  shirt.loft(SHIRT.map((row) => circle(32,(angle) => shirtRing(row,angle))));
  const neck = SHIRT[SHIRT.length-1];
  trim.loft([-0.024,0.003].map((dy) => circle(32,(angle) => {
    const p = shirtRing(neck,angle,0.005);
    return [p[0],p[1]+dy,p[2]];
  })));
  // A fitted sash covers the shirt/trouser join; no simulated or unbound cloth pieces.
  trim.loft([
    circle(32,(a) => [Math.sin(a)*0.266,1.243,Math.cos(a)*0.208]),
    circle(32,(a) => [Math.sin(a)*0.260,1.318,Math.cos(a)*0.204]),
  ]);
  trim.ellipsoid([0,1.278,0.220],[0.048,0.043,0.030]);
  for (const side of ['left','right'] as const) {
    shirt.tube(JOINTS[`${side}Arm`],JOINTS[`${side}Forearm`],
      [[-0.20,0.018],[-0.15,0.100],[-0.06,0.159],[0.08,0.182],[0.24,0.175],[0.38,0.164],[0.46,0.160]],true);
    trim.tube(JOINTS[`${side}Arm`],JOINTS[`${side}Forearm`],[[0.38,0.170],[0.47,0.165]]);
  }
  // The diagonal wrap seam is raised geometry following the front, not a floating decal.
  for (let i = 0; i < 8; i++) {
    const make = (t: number,edge: number): Point => {
      const x = -0.115+t*0.18+edge*0.009,y = 1.335+t*0.555;
      return [x,y,shirtFront(x,y)+0.005];
    };
    const a = i/8,b = (i+1)/8;
    trim.patch([make(a,-1),make(a,1),make(b,1),make(b,-1)]);
  }
}

function pantsMesh(device: GraphicsDevice,skin: Skin): Mesh {
  const shapes: BodyShape[] = [
    { bone: 'hips',a: [0,1.135,0],axes: [0.268,0.238,0.204] },
  ];
  for (const side of ['left','right'] as const) {
    shapes.push(
      { bone: `${side}Thigh`,a: JOINTS[`${side}Thigh`],b: JOINTS[`${side}Shin`],
        radius: 0.177,endRadius: 0.135,bulge: 0.019 },
      { bone: `${side}Shin`,a: JOINTS[`${side}Shin`],b: JOINTS[`${side}Foot`],
        radius: 0.133,endRadius: 0.100,bulge: 0.023 },
    );
  }
  return createVolumeMesh(device,skin,(x,y,z) => Math.max(
    volumeDistance(shapes,x,y,z),y-1.32,0.245-y,
  ));
}

function buildBoot(surface: Surface,sole: Surface,side: 'left' | 'right'): void {
  const x = JOINTS[`${side}Foot`][0],z = JOINTS[`${side}Foot`][2];
  const ring = (y: number,rx: number,front: number,back: number) => circle(24,(a): Point => {
    const c = Math.cos(a);
    return [x+Math.sin(a)*rx,y,z+c*(c >= 0 ? front : back)];
  });
  sole.loft([ring(0.008,0.127,0.272,0.130),ring(0.050,0.132,0.277,0.135)],true);
  surface.loft([
    ring(0.048,0.130,0.274,0.132),ring(0.10,0.128,0.268,0.128),
    ring(0.155,0.119,0.225,0.122),ring(0.205,0.108,0.155,0.116),
    ring(0.255,0.103,0.112,0.110),ring(0.325,0.105,0.111,0.112),
  ],true);
}

export function createAppearanceMeshes(device: GraphicsDevice,skin: Skin): AppearancePart[] {
  const cached = cache.get(device);
  if (cached) return cached;
  const parts: AppearancePart[] = [];
  const add = (name: string,surface: Surface,finish: FighterFinish,bone?: BoneId) => {
    parts.push({ name,mesh: surface.mesh(device,skin,bone),finish,bone });
  };
  const shirt = new Surface(),trim = new Surface();
  buildClothes(shirt,trim);
  add('Short-sleeve wrap training top',shirt,'shirt');
  add('V collar, sleeve hems, sash and wrap seam',trim,'trim');
  parts.push({ name: 'Continuous tapered training trousers',mesh: pantsMesh(device,skin),finish: 'pants' });
  const face = new Surface(),hair = new Surface(),eyes = new Surface(),ink = new Surface();
  buildHead(face,hair,eyes,ink);
  add('Human head, jaw, ears and nose',face,'skin','head');
  add('Cropped swept hair',hair,'hair','head');
  add('Small eye whites',eyes,'eyes','head');
  add('Brows, pupils and mouth',ink,'hair','head');
  for (const side of ['left','right'] as const) {
    // Author clean closed fists and rigid forearm cuffs; avoid a coarse skin-mask seam at the wrist.
    const sign = side === 'left' ? -1 : 1;
    const fist = new Surface(),wrap = new Surface(),bands = new Surface();
    fist.ellipsoid([sign*0.628,1.074,0.039],[0.087,0.096,0.076],20);
    fist.ellipsoid([sign*0.606,1.050,0.096],[0.045,0.033,0.028],16);
    wrap.tube(JOINTS[`${side}Forearm`],JOINTS[`${side}Hand`],
      [[0.60,0.124],[0.70,0.119],[0.82,0.111],[0.96,0.102],[1.075,0.098]]);
    bands.tube(JOINTS[`${side}Forearm`],JOINTS[`${side}Hand`],[[0.76,0.118],[0.80,0.115]]);
    bands.tube(JOINTS[`${side}Forearm`],JOINTS[`${side}Hand`],[[1.025,0.108],[1.11,0.109]]);
    add(`${side} closed fist and thumb`,fist,'skin',`${side}Hand`);
    add(`${side} forearm training wraps`,wrap,'wrap',`${side}Forearm`);
    add(`${side} wrist cuff binding`,bands,'trim',`${side}Forearm`);
    const shoe = new Surface(),sole = new Surface();
    buildBoot(shoe,sole,side);
    add(`${side} training boot`,shoe,'trim',`${side}Foot`);
    add(`${side} boot sole`,sole,'sole',`${side}Foot`);
  }
  cache.set(device,parts);
  return parts;
}

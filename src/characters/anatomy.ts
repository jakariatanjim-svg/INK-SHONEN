import type { Point } from '../world/geometry';

// One shared bind-space design for every color variant. Keep gait/attack timing elsewhere.
export const JOINTS = {
  hips: [0,1.10,0], spine: [0,1.39,0], chest: [0,1.82,0],
  neck: [0,2.07,0], head: [0,2.20,0],
  leftShoulder: [-0.265,1.90,0], leftArm: [-0.355,1.865,0],
  leftForearm: [-0.53,1.45,0.01], leftHand: [-0.61,1.115,0.02],
  rightShoulder: [0.265,1.90,0], rightArm: [0.355,1.865,0],
  rightForearm: [0.53,1.45,0.01], rightHand: [0.61,1.115,0.02],
  leftThigh: [-0.155,1.08,0], leftShin: [-0.25,0.60,0], leftFoot: [-0.35,0.14,0.035],
  rightThigh: [0.155,1.08,0], rightShin: [0.25,0.60,0], rightFoot: [0.35,0.14,0.035],
} satisfies Record<string,Point>;
export type BoneId = keyof typeof JOINTS;
export type Weights = Partial<Record<BoneId,number>>;
export const BONE_ORDER = Object.keys(JOINTS) as BoneId[];
export const PARENTS: Record<BoneId,BoneId | null> = {
  hips: null,spine: 'hips',chest: 'spine',neck: 'chest',head: 'neck',
  leftShoulder: 'chest',leftArm: 'leftShoulder',leftForearm: 'leftArm',leftHand: 'leftForearm',
  rightShoulder: 'chest',rightArm: 'rightShoulder',rightForearm: 'rightArm',rightHand: 'rightForearm',
  leftThigh: 'hips',leftShin: 'leftThigh',leftFoot: 'leftShin',
  rightThigh: 'hips',rightShin: 'rightThigh',rightFoot: 'rightShin',
};

// The shaped head is authored separately in appearance-mesh.ts and follows the head bone.
// Keep this volume for the continuous torso, neck and exposed limbs beneath the outfit.
export type BodyShape = {
  bone: BoneId;
  a: Point;
  b?: Point;
  radius?: number;
  endRadius?: number;
  bulge?: number;
  axes?: Point;
  startBone?: BoneId;
  endBone?: BoneId;
};
const SHAPES: BodyShape[] = [
  { bone: 'hips',a: [0,1.145,-0.005],axes: [0.237,0.210,0.184] },
  { bone: 'spine',a: [0,1.45,0],axes: [0.205,0.33,0.170] },
  { bone: 'chest',a: [0,1.81,0],axes: [0.325,0.29,0.220] },
  {
    bone: 'neck',a: [0,1.98,0],b: [0,2.245,0],radius: 0.115,endRadius: 0.098,
    startBone: 'chest',endBone: 'head',
  },
];
for (const side of ['left','right'] as const) {
  const sign = side === 'left' ? -1 : 1;
  const add = (
    part: 'Shoulder' | 'Arm' | 'Forearm' | 'Thigh' | 'Shin',
    a: Point,b: Point,radius: number,endRadius: number,bulge: number,
    startBone: BoneId,endBone: BoneId,
  ) => {
    SHAPES.push({ bone: `${side}${part}`,a,b,radius,endRadius,bulge,startBone,endBone });
  };
  // Separate pectoral, back and lat volumes form an athletic ribcage, not a wide tube.
  SHAPES.push(
    { bone: 'chest',a: [sign*0.14,1.84,0.105],axes: [0.178,0.148,0.13] },
    { bone: 'chest',a: [sign*0.14,1.81,-0.08],axes: [0.19,0.21,0.15] },
    { bone: 'chest',a: [sign*0.17,1.65,-0.025],axes: [0.145,0.20,0.175] },
  );
  add('Shoulder',[sign*0.15,1.88,0],JOINTS[`${side}Arm`],0.155,0.142,0,
    'chest',`${side}Arm`);
  add('Arm',JOINTS[`${side}Arm`],JOINTS[`${side}Forearm`],0.139,0.105,0.025,
    `${side}Shoulder`,`${side}Forearm`);
  add('Forearm',JOINTS[`${side}Forearm`],JOINTS[`${side}Hand`],0.113,0.079,0.021,
    `${side}Arm`,`${side}Hand`);
  SHAPES.push({ bone: `${side}Hand`,a: [sign*0.628,1.080,0.035],axes: [0.088,0.096,0.076] });
  SHAPES.push({ bone: `${side}Hand`,a: [sign*0.580,1.110,0.091],axes: [0.047,0.054,0.043] });
  add('Thigh',JOINTS[`${side}Thigh`],JOINTS[`${side}Shin`],0.151,0.111,0.019,
    'hips',`${side}Shin`);
  add('Shin',JOINTS[`${side}Shin`],JOINTS[`${side}Foot`],0.108,0.076,0.027,
    `${side}Thigh`,`${side}Foot`);
  SHAPES.push({ bone: `${side}Foot`,a: [sign*0.355,0.100,0.095],axes: [0.112,0.090,0.18] });
}

function segmentPosition(shape: BodyShape,x: number,y: number,z: number): number {
  const b = shape.b!;
  const dx = b[0]-shape.a[0],dy = b[1]-shape.a[1],dz = b[2]-shape.a[2];
  return Math.max(0,Math.min(1,
    ((x-shape.a[0])*dx+(y-shape.a[1])*dy+(z-shape.a[2])*dz)/(dx*dx+dy*dy+dz*dz)));
}

export function exposedSkin(x: number,y: number,z: number): boolean {
  // Keep the complete anatomical volume for fitting/weights, but do not draw skin through
  // fitted clothing. Cut boundaries overlap the collar, sleeve hems and wraps in bind space.
  const ax = Math.abs(x);
  if (ax < 0.132 && y > 1.95) {
    const cosine = Math.sqrt(Math.max(0,1-ax*ax/(0.124*0.124)));
    const collar = z > 0 ? 2.105-0.140*Math.pow(cosine,6) : 2.105;
    if (y > collar-0.012) return true;
  }
  if (ax < 0.36 || y < 0.94 || y > 1.76) return false;
  const side = x < 0 ? 'left' : 'right';
  const upper: BodyShape = { bone: `${side}Arm`,a: JOINTS[`${side}Arm`],b: JOINTS[`${side}Forearm`] };
  if (segmentPosition(upper,x,y,z) < 0.435) return false;
  const forearm: BodyShape = { bone: `${side}Forearm`,a: JOINTS[`${side}Forearm`],b: JOINTS[`${side}Hand`] };
  const wrist = segmentPosition(forearm,x,y,z);
  return wrist <= 0.645;
}

function distance(shape: BodyShape,x: number,y: number,z: number): number {
  const px = x-shape.a[0],py = y-shape.a[1],pz = z-shape.a[2];
  if (shape.axes) {
    const [rx,ry,rz] = shape.axes;
    const k0 = Math.hypot(px/rx,py/ry,pz/rz);
    const k1 = Math.hypot(px/(rx*rx),py/(ry*ry),pz/(rz*rz));
    return k1 > 0.000001 ? k0*(k0-1)/k1 : -Math.min(rx,ry,rz);
  }
  const b = shape.b!;
  const dx = b[0]-shape.a[0],dy = b[1]-shape.a[1],dz = b[2]-shape.a[2];
  const t = segmentPosition(shape,x,y,z);
  const radius = shape.radius!*(1-t)+shape.endRadius!*t+
    (shape.bulge || 0)*Math.sin(Math.PI*t);
  return Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-radius;
}

const BLEND = 0.045;
export function volumeDistance(shapes: BodyShape[],x: number,y: number,z: number): number {
  let value = Infinity;
  for (const shape of shapes) {
    const next = distance(shape,x,y,z);
    const h = Math.max(BLEND-Math.abs(value-next),0)/BLEND;
    value = Math.min(value,next)-h*h*BLEND*0.25;
  }
  return value;
}

export function bodyDistance(x: number,y: number,z: number): number {
  return volumeDistance(SHAPES,x,y,z);
}

function smoothUnit(value: number): number {
  const t = Math.max(0,Math.min(1,value));
  return t*t*(3-2*t);
}

function shapeWeights(shape: BodyShape,x: number,y: number,z: number): Weights {
  if (!shape.b) return { [shape.bone]: 1 };
  const t = segmentPosition(shape,x,y,z);
  // Cross each hinge gradually, not with a rigid one-bone assignment per capsule.
  // Half the weight reaches the neighboring bone at either endpoint; the belly stays firm.
  const start = shape.startBone ? 0.5*(1-smoothUnit(t/0.32)) : 0;
  const end = shape.endBone ? 0.5*smoothUnit((t-0.68)/0.32) : 0;
  const weights: Weights = { [shape.bone]: 1-start-end };
  if (shape.startBone) weights[shape.startBone] = start;
  if (shape.endBone) weights[shape.endBone] = end;
  return weights;
}

export function bodyWeights(x: number,y: number,z: number): Weights {
  let value = Infinity;
  let weights: Weights = {};
  for (const shape of SHAPES) {
    const next = distance(shape,x,y,z);
    const h = Math.max(0,Math.min(1,0.5+0.5*(next-value)/BLEND));
    if (h === 1) continue;
    const incoming = shapeWeights(shape,x,y,z);
    if (h === 0) weights = incoming;
    else {
      for (const id of Object.keys(weights) as BoneId[]) weights[id]! *= h;
      for (const id of Object.keys(incoming) as BoneId[]) {
        weights[id] = (weights[id] || 0)+incoming[id]!*(1-h);
      }
    }
    value = h === 0 ? next : next*(1-h)+value*h-BLEND*h*(1-h);
  }
  const strongest = Object.entries(weights)
    .filter(([,weight]) => weight > 0)
    .sort((a,b) => b[1]-a[1]).slice(0,4);
  const total = strongest.reduce((sum,[,weight]) => sum+weight,0);
  if (total === 0) return { hips: 1 };
  return Object.fromEntries(strongest.map(([id,weight]) => [id,weight/total])) as Weights;
}

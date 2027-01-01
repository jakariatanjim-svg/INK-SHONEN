import type { Point } from '../world/geometry';

export const JOINTS = {
  hips: [0,1.10,0], spine: [0,1.37,0], chest: [0,1.78,0],
  neck: [0,1.99,0], head: [0,2.14,0],
  leftShoulder: [-0.20,1.82,0], leftArm: [-0.25,1.78,0],
  leftForearm: [-0.44,1.40,0.01], leftHand: [-0.53,1.10,0.02],
  rightShoulder: [0.20,1.82,0], rightArm: [0.25,1.78,0],
  rightForearm: [0.44,1.40,0.01], rightHand: [0.53,1.10,0.02],
  leftThigh: [-0.115,1.08,0], leftShin: [-0.25,0.60,0], leftFoot: [-0.35,0.14,0.035],
  rightThigh: [0.115,1.08,0], rightShin: [0.25,0.60,0], rightFoot: [0.35,0.14,0.035],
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

type Shape = {
  bone: BoneId;
  a: Point;
  b?: Point;
  radius?: number;
  endRadius?: number;
  axes?: Point;
};
const SHAPES: Shape[] = [
  { bone: 'hips',a: [0,1.13,0],axes: [0.18,0.20,0.15] },
  { bone: 'spine',a: [0,1.43,0],axes: [0.145,0.33,0.135] },
  { bone: 'chest',a: [0,1.73,0],axes: [0.215,0.235,0.16] },
  { bone: 'neck',a: [0,1.86,0],b: [0,2.18,0],radius: 0.09,endRadius: 0.09 },
  { bone: 'head',a: [0,2.38,0],axes: [0.30,0.31,0.285] },
];
for (const side of ['left','right'] as const) {
  const sign = side === 'left' ? -1 : 1;
  const add = (part: 'Shoulder' | 'Arm' | 'Forearm' | 'Thigh' | 'Shin',a: Point,b: Point,radius: number,endRadius: number) => {
    SHAPES.push({ bone: `${side}${part}`,a,b,radius,endRadius });
  };
  add('Shoulder',[sign*0.12,1.79,0],JOINTS[`${side}Arm`],0.13,0.096);
  add('Arm',JOINTS[`${side}Arm`],JOINTS[`${side}Forearm`],0.096,0.075);
  add('Forearm',JOINTS[`${side}Forearm`],JOINTS[`${side}Hand`],0.075,0.061);
  SHAPES.push({ bone: `${side}Hand`,a: [sign*0.545,1.075,0.025],axes: [0.074,0.09,0.073] });
  add('Thigh',JOINTS[`${side}Thigh`],JOINTS[`${side}Shin`],0.102,0.078);
  add('Shin',JOINTS[`${side}Shin`],JOINTS[`${side}Foot`],0.078,0.064);
  SHAPES.push({ bone: `${side}Foot`,a: [sign*0.355,0.097,0.085],axes: [0.105,0.087,0.165] });
}

function distance(shape: Shape,x: number,y: number,z: number): number {
  const px = x-shape.a[0],py = y-shape.a[1],pz = z-shape.a[2];
  if (shape.axes) {
    const [rx,ry,rz] = shape.axes;
    const k0 = Math.hypot(px/rx,py/ry,pz/rz);
    const k1 = Math.hypot(px/(rx*rx),py/(ry*ry),pz/(rz*rz));
    return k1 > 0.000001 ? k0*(k0-1)/k1 : -Math.min(rx,ry,rz);
  }
  const b = shape.b!;
  const dx = b[0]-shape.a[0],dy = b[1]-shape.a[1],dz = b[2]-shape.a[2];
  const t = Math.max(0,Math.min(1,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));
  return Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-
    (shape.radius!*(1-t)+shape.endRadius!*t);
}

const BLEND = 0.045;
export function bodyDistance(x: number,y: number,z: number): number {
  let value = Infinity;
  for (const shape of SHAPES) {
    const next = distance(shape,x,y,z);
    const h = Math.max(BLEND-Math.abs(value-next),0)/BLEND;
    value = Math.min(value,next)-h*h*BLEND*0.25;
  }
  return value;
}

export function bodyWeights(x: number,y: number,z: number): Weights {
  let value = Infinity;
  let weights: Weights = {};
  for (const shape of SHAPES) {
    const next = distance(shape,x,y,z);
    const h = Math.max(0,Math.min(1,0.5+0.5*(next-value)/BLEND));
    if (h === 1) continue;
    if (h === 0) weights = { [shape.bone]: 1 };
    else {
      for (const id of Object.keys(weights) as BoneId[]) weights[id]! *= h;
      weights[shape.bone] = (weights[shape.bone] || 0)+1-h;
    }
    value = h === 0 ? next : next*(1-h)+value*h-BLEND*h*(1-h);
  }
  const strongest = Object.entries(weights).sort((a,b) => b[1]-a[1]).slice(0,4);
  const total = strongest.reduce((sum,[,weight]) => sum+weight,0);
  return Object.fromEntries(strongest.map(([id,weight]) => [id,weight/total])) as Weights;
}

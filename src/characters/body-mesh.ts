import {
  Mesh, SEMANTIC_BLENDINDICES, SEMANTIC_BLENDWEIGHT, TYPE_UINT8,
  type GraphicsDevice, type Skin,
} from 'playcanvas';
import { BONE_ORDER, bodyDistance, bodyWeights, exposedSkin } from './anatomy';

const TETRAHEDRA = [[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
const cache = new WeakMap<GraphicsDevice,Mesh>();

export function createBodyMesh(device: GraphicsDevice,skin: Skin): Mesh {
  const cached = cache.get(device);
  if (cached) return cached;
  const mesh = createVolumeMesh(device,skin,bodyDistance,exposedSkin);
  cache.set(device,mesh);
  return mesh;
}

export function createVolumeMesh(
  device: GraphicsDevice,skin: Skin,field: (x: number,y: number,z: number) => number,
  includeFace?: (x: number,y: number,z: number) => boolean,
): Mesh {
  // Sample the entire volume, not an extruded drawing. Edge vertices are shared across cells.
  const step = 0.045;
  const nx = 39,ny = 68,nz = 25;
  const sampleCount = nx*ny*nz;
  const values = new Float32Array(sampleCount);
  const point = (id: number): [number,number,number] => {
    const x = id%nx,y = Math.floor(id/nx)%ny,z = Math.floor(id/(nx*ny));
    return [-0.85+x*step,-0.10+y*step,-0.50+z*step];
  };
  for (let id = 0; id < sampleCount; id++) {
    const p = point(id);
    values[id] = field(...p);
  }
  const positions: number[] = [],normals: number[] = [],triangles: number[] = [];
  const boneIndices: number[] = [],boneWeights: number[] = [];
  const edges = new Map<string,number>();
  const vertex = (a: number,b: number): number => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    const found = edges.get(key);
    if (found !== undefined) return found;
    const pa = point(a),pb = point(b);
    const t = values[a]/(values[a]-values[b]);
    const x = pa[0]+(pb[0]-pa[0])*t;
    const y = pa[1]+(pb[1]-pa[1])*t;
    const z = pa[2]+(pb[2]-pa[2])*t;
    const index = positions.length/3;
    positions.push(x,y,z);
    const e = 0.001;
    const dx = field(x+e,y,z)-field(x-e,y,z);
    const dy = field(x,y+e,z)-field(x,y-e,z);
    const dz = field(x,y,z+e)-field(x,y,z-e);
    const length = Math.hypot(dx,dy,dz) || 1;
    normals.push(dx/length,dy/length,dz/length);
    const influences = Object.entries(bodyWeights(x,y,z));
    for (let i = 0; i < 4; i++) {
      boneIndices.push(i < influences.length ? BONE_ORDER.indexOf(influences[i][0] as typeof BONE_ORDER[number]) : 0);
      boneWeights.push(i < influences.length ? influences[i][1] : 0);
    }
    edges.set(key,index);
    return index;
  };
  const face = (a: number,b: number,c: number) => {
    if (a === b || a === c || b === c) return;
    if (includeFace && !includeFace(
      (positions[a*3]+positions[b*3]+positions[c*3])/3,
      (positions[a*3+1]+positions[b*3+1]+positions[c*3+1])/3,
      (positions[a*3+2]+positions[b*3+2]+positions[c*3+2])/3,
    )) return;
    const ax = positions[b*3]-positions[a*3];
    const ay = positions[b*3+1]-positions[a*3+1];
    const az = positions[b*3+2]-positions[a*3+2];
    const bx = positions[c*3]-positions[a*3];
    const by = positions[c*3+1]-positions[a*3+1];
    const bz = positions[c*3+2]-positions[a*3+2];
    const dot = (ay*bz-az*by)*normals[a*3]+(az*bx-ax*bz)*normals[a*3+1]+
      (ax*by-ay*bx)*normals[a*3+2];
    if (dot >= 0) triangles.push(a,b,c);
    else triangles.push(a,c,b);
  };
  for (let z = 0; z < nz-1; z++) for (let y = 0; y < ny-1; y++) for (let x = 0; x < nx-1; x++) {
    const n = x+nx*(y+ny*z),plane = nx*ny;
    const cube = [n,n+1,n+1+nx,n+nx,n+plane,n+plane+1,n+plane+1+nx,n+plane+nx];
    if (cube.every((id) => values[id] > 0) || cube.every((id) => values[id] <= 0)) continue;
    for (const tetra of TETRAHEDRA) {
      const ids = tetra.map((i) => cube[i]);
      const inside = ids.filter((id) => values[id] <= 0);
      const outside = ids.filter((id) => values[id] > 0);
      if (inside.length === 1) {
        face(...outside.map((id) => vertex(inside[0],id)) as [number,number,number]);
      } else if (inside.length === 3) {
        face(...inside.map((id) => vertex(outside[0],id)) as [number,number,number]);
      } else if (inside.length === 2) {
        const a = vertex(inside[0],outside[0]),b = vertex(inside[0],outside[1]);
        const c = vertex(inside[1],outside[0]),d = vertex(inside[1],outside[1]);
        face(a,b,c);
        face(b,d,c);
      }
    }
  }
  const mesh = new Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setVertexStream(SEMANTIC_BLENDINDICES,new Uint8Array(boneIndices),4,undefined,TYPE_UINT8);
  mesh.setVertexStream(SEMANTIC_BLENDWEIGHT,new Float32Array(boneWeights),4);
  mesh.setIndices(triangles);
  mesh.skin = skin;
  mesh.update();
  return mesh;
}

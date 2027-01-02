import { AppBase, Entity } from 'playcanvas';
import { BlockBatch, material, ring, solid } from './geometry';

export const FLOOR_Y = 0.075;
// Walking support is the top of the paving slabs; decorative inlays sit above it.
export const PAVING_TOP_Y = 0.025 + 0.07 / 2;

export function createArena(app: AppBase): Entity {
  const root = new Entity('The Quiet Court');
  app.root.addChild(root);
  const stone = material('Warm limestone', '#b7b5a0');
  const edge = material('Cut stone edges', '#787e6d');
  const dark = material('Recessed stone', '#444f45');
  const trim = material('Ivory stone caps', '#d5d2bd');
  const moss = material('Moss in the joints', '#657e50');
  const wood = material('Weathered cedar', '#465346');
  const inlay = material('Weathered ring inlay', '#7f8d77');
  const slabs = [
    material('Paving light', '#c4c2ad'), material('Paving warm', '#b8b8a3'),
    material('Paving cool', '#b2b8a2'), material('Paving pale', '#ccC9b5'),
  ];
  const batches = slabs.map(() => new BlockBatch());
  solid(root, 'Foundation shadow line', 'box', dark, [0,-0.65,0], [27,0.4,12]);
  solid(root, 'Main stone plinth', 'box', edge, [0,-0.35,0], [26.7,0.65,11.7]);
  solid(root, 'Top stone lip', 'box', trim, [0,-0.07,0], [27.1,0.15,12.1]);
  for (let x = 0; x < 13; x++) {
    for (let z = 0; z < 6; z++) {
      const pattern = (x * 7 + z * 11) % batches.length;
      batches[pattern].box([-12+x*2,0.025,-5+z*2], [1.96,0.07,1.96]);
    }
  }
  batches.forEach((batch, index) => batch.finish(app, root, `Paving ${index}`, slabs[index]));
  const coping = new BlockBatch();
  const recessed = new BlockBatch();
  const overgrowth = new BlockBatch();
  for (const x of [-13.2,13.2]) {
    coping.box([x,0.10,0], [0.22,0.15,11.9]);
    recessed.box([x,-0.35,0], [0.26,0.07,11.8]);
  }
  for (const z of [-5.8,5.8]) coping.box([0,0.10,z], [26.1,0.15,0.22]);
  // A broad entrance stays visually separate from the fighters' standing surface.
  for (let i = 0; i < 3; i++) {
    solid(root, `Entrance step ${i+1}`, 'box', i === 2 ? stone : edge,
      [0,-0.16-i*0.20,6.10+i*0.48], [6.5+i*0.4,0.20,0.62]);
  }
  ring(app,root,'Outer practice circle',3.95,4.005,inlay,[0,FLOOR_Y,0],96);
  ring(app,root,'Inner practice circle',3.79,3.82,inlay,[0,FLOOR_Y+0.001,0],96);
  ring(app,root,'Center mark',0.38,0.41,inlay,[0,FLOOR_Y+0.002,0],48);
  for (const x of [-1,1]) for (const z of [-1,1]) {
    const tick = solid(root,'Practice circle marker','box',inlay,
      [x*2.76,FLOOR_Y+0.003,z*2.76],[0.065,0.009,0.42],x*z*45);
    tick.render!.castShadows = false;
  }
  for (let i = 0; i < 15; i++) {
    const x = -12.4+(i*3.71)%24.8;
    const z = i%2 === 0 ? -5.65 : 5.65;
    overgrowth.box([x,0.12,z], [0.4+(i%3)*0.22,0.025,0.12]);
  }
  coping.finish(app,root,'Perimeter coping',trim);
  recessed.finish(app,root,'Foundation reveal',dark);
  overgrowth.finish(app,root,'Weathered edge moss',moss);

  const posts = new BlockBatch();
  const capitals = new BlockBatch();
  const rails = new BlockBatch();
  for (const x of [-12.6,12.6]) {
    for (const z of [-5,4.6]) {
      posts.box([x,0.27,z],[0.85,0.45,0.85]);
      posts.box([x,1.0,z],[0.48,1.25,0.48]);
      capitals.box([x,1.71,z],[0.8,0.18,0.8]);
      capitals.box([x,0.5,z],[0.6,0.12,0.6]);
    }
    rails.box([x,1.3,-0.2],[0.16,0.16,9.3]);
    rails.box([x,0.79,-0.2],[0.12,0.12,9.3]);
  }
  for (const x of [-6,-3,0,3,6]) {
    posts.box([x,0.76,-5],[0.28,1.35,0.28]);
    capitals.box([x,1.48,-5],[0.45,0.16,0.45]);
  }
  rails.box([0,1.29,-5],[25.2,0.17,0.17]);
  rails.box([0,0.72,-5],[25.2,0.12,0.12]);
  posts.finish(app,root,'Stone posts',edge);
  capitals.finish(app,root,'Post capitals',trim);
  rails.finish(app,root,'Cedar rails',wood);

  const gate = new BlockBatch();
  gate.box([-3,1.7,-6.9],[0.43,3.7,0.43]);
  gate.box([3,1.7,-6.9],[0.43,3.7,0.43]);
  gate.box([0,3.65,-6.9],[7.2,0.32,0.6]);
  gate.box([0,3.14,-6.9],[6.6,0.18,0.25]);
  gate.finish(app,root,'Old courtyard gateway',wood);
  solid(root,'Gateway stone left','box',trim,[-3,0.12,-6.9],[0.85,0.4,0.85]);
  solid(root,'Gateway stone right','box',trim,[3,0.12,-6.9],[0.85,0.4,0.85]);
  solid(root,'Gateway crest','box',trim,[0,3.18,-6.69],[0.66,0.68,0.09]);
  for (const x of [-7.1,7.1]) {
    solid(root,'Lantern base','box',edge,[x,0.34,-3.9],[0.65,0.57,0.65]);
    solid(root,'Lantern window','box',material(`Lantern paper ${x}`,'#e4d9a5'),
      [x,0.85,-3.9],[0.44,0.45,0.44]);
    solid(root,'Lantern roof','box',dark,[x,1.14,-3.9],[0.79,0.14,0.79],45);
  }
  return root;
}

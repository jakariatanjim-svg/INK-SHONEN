import { AppBase, Color, Entity, FOG_LINEAR, SHADOW_PCF3_32F } from 'playcanvas';
import { material, meshEntity, segment, solid, type Point } from './geometry';

export function createScenery(app: AppBase): void {
  const root = new Entity('Mountain garden');
  app.root.addChild(root);
  app.scene.fog.type = FOG_LINEAR;
  app.scene.fog.color = new Color().fromString('#c6d6c9');
  app.scene.fog.start = 27;
  app.scene.fog.end = 94;
  const sun = new Entity('Late afternoon sun');
  sun.addComponent('light', {
    type: 'directional', color: new Color(1,0.96,0.81), intensity: 1.65,
    castShadows: true, shadowResolution: 2048, shadowDistance: 44,
    shadowBias: 0.18, normalOffsetBias: 0.035, shadowType: SHADOW_PCF3_32F,
  });
  sun.setEulerAngles(48,-32,0);
  root.addChild(sun);
  const fill = new Entity('Cool sky fill');
  fill.addComponent('light', {
    type: 'directional', color: new Color(0.65,0.8,0.82), intensity: 0.42,
    castShadows: false,
  });
  fill.setEulerAngles(28,150,0);
  root.addChild(fill);
  const earth = material('Island earth','#76806a');
  const lower = material('Lower garden','#8b9b7a');
  const trunk = material('Tree bark','#62644c');
  const foliage = [
    material('Pine shadow','#456555'), material('Pine middle','#5c7960'),
    material('Pine tips','#7e9770'),
  ];
  const distant = [
    material('Far mountains','#acbeb3'), material('Middle mountains','#92ab9b'),
    material('Near mountains','#7d9984'),
  ];
  solid(root,'Garden shelf','cylinder',lower,[0,-1.15,-0.3],[31,0.6,23]);
  solid(root,'Island rock base','cone',earth,[0,-2,0],[29,4,22]).setLocalEulerAngles(0,0,180);
  const ground = solid(root,'Valley haze','box',material('Valley','#b8cbbb'),
    [0,-4.2,-15],[240,0.3,220]);
  ground.render!.castShadows = false;

  function mountain(name: string, center: Point, size: Point, index: number): void {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let side = 0; side < 7; side++) {
      const a = side/7*Math.PI*2;
      const b = (side+1)/7*Math.PI*2;
      const offset = positions.length/3;
      positions.push(Math.cos(a),0,Math.sin(a),
        0.12,1,0.03,Math.cos(b),0,Math.sin(b));
      indices.push(offset,offset+1,offset+2);
    }
    const entity = meshEntity(app,root,name,positions,indices,distant[index]);
    entity.setPosition(...center);
    entity.setLocalScale(...size);
    entity.render!.castShadows = false;
  }
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++) {
      mountain(`Ridge ${row}-${i}`,[-68+i*17+row*3,-5,-74+row*19],
        [12+(i%3)*4,13+((i*7+row*3)%15),9+(i%2)*6],row);
    }
  }
  function tree(x: number,z: number,size: number,index: number): void {
    const bottom: Point = [x,-0.8,z];
    const top: Point = [x+0.14*size,2.8*size-0.8,z];
    segment(root,`Pine trunk ${index}`,bottom,top,0.16*size,trunk);
    for (let tier = 0; tier < 3; tier++) {
      const width = (2.1-tier*0.42)*size;
      solid(root,`Pine crown ${index}-${tier}`,'cone',foliage[tier],
        [x,1.1*size+tier*0.76*size,z],[width,1.7*size,width]);
    }
  }
  const trees: Point[] = [
    [-12,-7,1.4],[-10.8,-10,1.8],[-14,-3,1.25],[-15,3,1],
    [11,-8,1.45],[16,-4,1.7],[15,3,1.1],[8,-12,1.3],
    [-6,-14,1.2],[0,-15,1.6],[15,-14,1.9],[-17,-13,1.6],
  ];
  trees.forEach(([x,z,size],index) => tree(x,z,size,index));
  const rockMat = material('Garden rocks','#8e947f');
  for (let i = 0; i < 18; i++) {
    const angle = i/18*Math.PI*2;
    const x = Math.cos(angle)*16.5;
    const z = Math.sin(angle)*9.5;
    const rock = solid(root,`Border rock ${i}`,'sphere',rockMat,
      [x,-0.8,z],[1.3+(i%3)*0.3,0.6+(i%4)*0.16,0.9+(i%2)*0.3]);
    rock.setLocalEulerAngles(i*13,i*47,i*7);
  }
  const grass = material('Garden grasses','#698464');
  for (let i = 0; i < 14; i++) {
    const x = i%2 === 0 ? -14.2 : 14.2;
    const z = -5.7+(i*1.37)%11.4;
    for (let blade = 0; blade < 3; blade++) {
      const leaf = solid(root,`Grass ${i}-${blade}`,'cone',grass,
        [x+blade*0.12,-0.25,z],[0.13,0.9+blade*0.12,0.12]);
      leaf.setLocalEulerAngles(blade*8,0,blade*15-15);
    }
  }
}

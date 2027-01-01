import { AppBase, CULLFACE_FRONT, Entity } from 'playcanvas';
import { material, meshEntity, ring, segment, solid, type Point, type Shape } from '../world/geometry';
import { FLOOR_Y } from '../world/arena';

export const FIGHTER_DEFINITIONS = [
  { id: 'green', label: 'Green', hex: '#49a365', position: [-4.65,0,0.7] },
  { id: 'yellow', label: 'Yellow', hex: '#e1b735', position: [-1.55,0,0.7] },
  { id: 'blue', label: 'Blue', hex: '#448ccf', position: [1.55,0,0.7] },
  { id: 'red', label: 'Red', hex: '#cf5451', position: [4.65,0,0.7] },
] as const;
export type FighterId = typeof FIGHTER_DEFINITIONS[number]['id'];
export type Fighter = {
  id: FighterId; root: Entity; marker: Entity; position: Point;
};

export function createFighters(app: AppBase): Fighter[] {
  const ink = material('Fighter ink outline','#22342c',true);
  // An inverted hull keeps the figures graphic without drawing a screen-wide filter.
  ink.cull = CULLFACE_FRONT;
  ink.update();
  const contact = material('Contact shadow','#8a947d');
  const neutral = material('Standing marker','#a0ab91');
  const fighters = FIGHTER_DEFINITIONS.map((definition,index): Fighter => {
    const root = new Entity(`${definition.label} stickman`);
    app.root.addChild(root);
    const body = material(`${definition.label} matte ink`,definition.hex);
    const accent = material(`${definition.label} selection`,definition.hex,true);
    function outlined(name: string,type: Shape,position: Point,scale: Point): void {
      const outline = solid(root,`${name} outline`,type,ink,position,
        scale.map((value) => value+0.026) as Point);
      outline.render!.castShadows = false;
      solid(root,name,type,body,position,scale);
    }
    function joint(name: string,point: Point,radius = 0.072): void {
      outlined(name,'sphere',point,[radius*2,radius*2,radius*2]);
    }
    function bone(name: string,a: Point,b: Point,radius = 0.069): void {
      const stroke = segment(root,name,a,b,radius,body);
      const outline = segment(root,`${name} outline`,a,b,radius+0.012,ink);
      outline.render!.castShadows = false;
      stroke.render!.receiveShadows = false;
    }
    // Named parts remain under one root; this first scene intentionally stays still.
    const hip: Point = [0,1.15,0];
    const chest: Point = [0,1.88,0];
    const neck: Point = [0,2.10,0];
    bone('Spine',hip,chest,0.085);
    bone('Neck',chest,neck,0.075);
    joint('Hip',hip,0.085);
    const lean = (index%2 === 0 ? -1 : 1)*0.035;
    // A hollow circular head preserves the minimal stick-figure silhouette in depth.
    for (const isOutline of [true,false]) {
      const positions: number[] = [];
      const indices: number[] = [];
      const tube = isOutline ? 0.081 : 0.069;
      const around = 40, cross = 10;
      for (let i = 0; i <= around; i++) {
        const a = i/around*Math.PI*2;
        for (let j = 0; j <= cross; j++) {
          const b = j/cross*Math.PI*2;
          const radius = 0.255+tube*Math.cos(b);
          positions.push(lean+radius*Math.cos(a),2.35+radius*Math.sin(a),tube*Math.sin(b));
          if (i < around && j < cross) {
            const n = i*(cross+1)+j;
            indices.push(n,n+cross+1,n+1,n+1,n+cross+1,n+cross+2);
          }
        }
      }
      const head = meshEntity(app,root,isOutline ? 'Head outline' : 'Head',
        positions,indices,isOutline ? ink : body);
      head.render!.castShadows = !isOutline;
    }
    for (const side of [-1,1]) {
      const shoulder: Point = [side*0.17,1.9,0];
      const elbow: Point = [side*0.41,1.5,-0.005];
      const wrist: Point = [side*0.38,1.13,0.045];
      const knee: Point = [side*0.24,0.65,0.01];
      const ankle: Point = [side*0.37,0.13,0.01];
      bone(`Shoulder ${side}`,chest,shoulder,0.073);
      bone(`Upper arm ${side}`,shoulder,elbow);
      bone(`Forearm ${side}`,elbow,wrist,0.062);
      joint(`Elbow ${side}`,elbow,0.069);
      joint(`Hand ${side}`,wrist,0.084);
      bone(`Thigh ${side}`,hip,knee,0.075);
      bone(`Shin ${side}`,knee,ankle,0.065);
      joint(`Knee ${side}`,knee,0.074);
      outlined(`Foot ${side}`,'sphere',[side*0.4,0.085,0.07],[0.27,0.15,0.30]);
    }
    const position: Point = [definition.position[0],FLOOR_Y+0.005,definition.position[2]];
    root.setPosition(...position);
    root.setEulerAngles(0,index < 2 ? 9 : -9,0);
    const shadow = solid(app.root,`${definition.label} ground contact`,'sphere',contact,
      [position[0],FLOOR_Y-0.005,position[2]],[1.1,0.025,0.62]);
    shadow.render!.castShadows = false;
    ring(app,app.root,`${definition.label} standing spot`,0.64,0.66,neutral,
      [position[0],FLOOR_Y+0.003,position[2]],48);
    const marker = ring(app,app.root,`${definition.label} selected`,0.68,0.73,accent,
      [position[0],FLOOR_Y+0.005,position[2]],64);
    marker.enabled = index === 0;
    return { id: definition.id,root,marker,position };
  });
  return fighters;
}

export function selectFighter(fighters: Fighter[],id: FighterId): Fighter {
  const selected = fighters.find((fighter) => fighter.id === id)!;
  fighters.forEach((fighter) => { fighter.marker.enabled = fighter === selected; });
  return selected;
}

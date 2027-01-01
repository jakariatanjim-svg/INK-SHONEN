import { AppBase, Entity } from 'playcanvas';
import { material, ring, solid, type Point } from '../world/geometry';
import { FLOOR_Y } from '../world/arena';
import { StickRig } from './rig';
import { RiggedBody } from './body';

export const FIGHTER_DEFINITIONS = [
  { id: 'green',label: 'Green',hex: '#36b75b',x: -5.8 },
  { id: 'yellow',label: 'Yellow',hex: '#e8cd36',x: -2.9 },
  { id: 'blue',label: 'Blue',hex: '#398cdd',x: 0 },
  { id: 'red',label: 'Red',hex: '#dc3e47',x: 2.9 },
  { id: 'black',label: 'Black',hex: '#101010',x: 5.8 },
] as const;
export type FighterId = typeof FIGHTER_DEFINITIONS[number]['id'];
export type Fighter = {
  id: FighterId; root: Entity; marker: Entity; shadow: Entity; position: Point;
  rig: StickRig; model: RiggedBody; velocity: number; gait: number;
  blend: number; runBlend: number; facing: number; heading: number;
};

export function createFighters(app: AppBase): Fighter[] {
  const contact = material('Contact shadow','#8a947d');
  return FIGHTER_DEFINITIONS.map((definition,index): Fighter => {
    const root = new Entity(`${definition.label} fighter`);
    app.root.addChild(root);
    const rig = new StickRig(root);
    const model = new RiggedBody(app,root,rig,definition.hex);
    rig.pose(index*0.8,index*1.3,0,1,0,false);
    const position: Point = [definition.x,FLOOR_Y+0.006,0.7];
    root.setPosition(...position);
    const shadow = solid(app.root,`${definition.label} contact`,'sphere',contact,
      [position[0],FLOOR_Y-0.004,position[2]],[0.95,0.025,0.58]);
    shadow.render!.castShadows = false;
    const accent = material(`${definition.label} ground selection`,definition.hex,true);
    const marker = ring(app,app.root,`${definition.label} selection`,0.61,0.65,accent,
      [position[0],FLOOR_Y+0.006,position[2]],64);
    marker.enabled = index === 0;
    return {
      id: definition.id,root,marker,shadow,position,rig,model,
      velocity: 0,gait: index*1.3,blend: 0,runBlend: 0,facing: 1,heading: 0,
    };
  });
}

export function selectFighter(fighters: Fighter[],id: FighterId): Fighter {
  const selected = fighters.find((fighter) => fighter.id === id)!;
  fighters.forEach((fighter) => { fighter.marker.enabled = fighter === selected; });
  return selected;
}

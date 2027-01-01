import { AppBase, Entity } from 'playcanvas';
import { material, ring, solid, type Point } from '../world/geometry';
import { FLOOR_Y } from '../world/arena';
import { StickRig } from './rig';
import { SilhouetteModel } from './silhouette';

export const FIGHTER_DEFINITIONS = [
  { id: 'green',label: 'Green',hex: '#60e78a',fill: '#10271b',x: -5.8 },
  { id: 'yellow',label: 'Yellow',hex: '#f5e363',fill: '#292511',x: -2.9 },
  { id: 'blue',label: 'Blue',hex: '#5cd5ff',fill: '#102232',x: 0 },
  { id: 'red',label: 'Red',hex: '#ff737d',fill: '#30151c',x: 2.9 },
  { id: 'black',label: 'Black',hex: '#aebdca',fill: '#0a0e15',x: 5.8 },
] as const;
export type FighterId = typeof FIGHTER_DEFINITIONS[number]['id'];
export type Fighter = {
  id: FighterId; root: Entity; marker: Entity; shadow: Entity; position: Point;
  rig: StickRig; model: SilhouetteModel; velocity: number; gait: number;
  blend: number; runBlend: number; facing: number;
};

export function createFighters(app: AppBase): Fighter[] {
  const contact = material('Contact shadow','#8a947d');
  return FIGHTER_DEFINITIONS.map((definition,index): Fighter => {
    const root = new Entity(`${definition.label} silhouette fighter`);
    app.root.addChild(root);
    const rig = new StickRig(root);
    const model = new SilhouetteModel(app,root,definition.fill,definition.hex);
    rig.pose(0,index*1.3,0,1,0,false);
    model.update(rig);
    const position: Point = [definition.x,FLOOR_Y+0.006,0.7];
    root.setPosition(...position);
    const shadow = solid(app.root,`${definition.label} contact`,'sphere',contact,
      [position[0],FLOOR_Y-0.004,position[2]],[0.95,0.025,0.58]);
    shadow.render!.castShadows = false;
    const accent = material(`${definition.label} selection`,definition.hex,true);
    const marker = ring(app,app.root,`${definition.label} selection`,0.61,0.65,accent,
      [position[0],FLOOR_Y+0.006,position[2]],64);
    marker.enabled = index === 0;
    return {
      id: definition.id,root,marker,shadow,position,rig,model,
      velocity: 0,gait: index*1.3,blend: 0,runBlend: 0,facing: 1,
    };
  });
}

export function selectFighter(fighters: Fighter[],id: FighterId): Fighter {
  const selected = fighters.find((fighter) => fighter.id === id)!;
  fighters.forEach((fighter) => { fighter.marker.enabled = fighter === selected; });
  return selected;
}

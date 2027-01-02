import { AppBase, Entity } from 'playcanvas';
import { material, ring, solid, type Point } from '../world/geometry';
import { FLOOR_Y } from '../world/arena';
import type { MasterRig } from './master-rig';
import { loadMaster, MasterFighter } from './master';

// Hidden identities stay defined; enable them here when the full roster returns.
export const FIGHTER_DEFINITIONS = [
  { id: 'white',label: 'White',hex: '#f2f2ee',x: -1.8,visible: true },
  { id: 'green',label: 'Green',hex: '#36b75b',x: -5.8,visible: false },
  { id: 'yellow',label: 'Yellow',hex: '#e8cd36',x: -2.9,visible: false },
  { id: 'blue',label: 'Blue',hex: '#398cdd',x: 0,visible: false },
  { id: 'red',label: 'Red',hex: '#dc3e47',x: 2.9,visible: false },
  { id: 'black',label: 'Black',hex: '#101010',x: 1.8,visible: true },
] as const;
export type FighterId = typeof FIGHTER_DEFINITIONS[number]['id'];
export type Fighter = {
  id: FighterId; root: Entity; marker: Entity; shadow: Entity; position: Point;
  rig: MasterRig; model: MasterFighter; velocity: number; gait: number;
  blend: number; runBlend: number; facing: number; heading: number;
  verticalVelocity: number; grounded: boolean; airOptionUsed: boolean;
  landingTimer: number; takeoffTimer: number;
  crouchTimer: number; startTimer: number; landingDuration: number; landingSquash: number;
};

export async function createFighters(app: AppBase): Promise<Fighter[]> {
  const assets=await loadMaster(app);
  const contact=material('Contact shadow','#8a947d');
  // Disabled identities do not create invisible collision blockers or cloth simulations.
  return FIGHTER_DEFINITIONS.filter((definition)=>definition.visible).map((definition,index): Fighter => {
    const root=new Entity(`${definition.label} fighter`);
    app.root.addChild(root);
    const position: Point=[definition.x,FLOOR_Y+0.006,0.7];
    root.setPosition(...position);
    const facing=definition.x<=0?1:-1;
    const heading=facing*90;
    root.setEulerAngles(0,heading,0);
    const model=new MasterFighter(app,root,assets,definition.hex);
    const rig=model.rig;
    rig.pose(index*0.8,index*1.3,0,1,0,false);
    model.cloth.reset();
    const shadow=solid(app.root,`${definition.label} contact`,'sphere',contact,
      [position[0],FLOOR_Y-0.004,position[2]],[0.95,0.025,0.58]);
    shadow.render!.castShadows=false;
    const accent=material(`${definition.label} ground selection`,definition.hex,true);
    const marker=ring(app,app.root,`${definition.label} selection`,0.61,0.65,accent,
      [position[0],FLOOR_Y+0.006,position[2]],64);
    marker.enabled=index===0;
    return {
      id:definition.id,root,marker,shadow,position,rig,model,
      velocity:0,gait:index*1.3,blend:0,runBlend:0,facing,heading,
      verticalVelocity:0,grounded:true,airOptionUsed:false,landingTimer:0,takeoffTimer:0,crouchTimer:0,startTimer:0,landingDuration:0.1,landingSquash:0.09,
    };
  });
}

export function selectFighter(fighters: Fighter[],id: FighterId): Fighter {
  const selected=fighters.find((fighter)=>fighter.id===id)!;
  fighters.forEach((fighter)=>{ fighter.marker.enabled=fighter===selected; });
  return selected;
}

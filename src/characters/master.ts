import {
  AppBase, Asset, BoundingBox, Color, ContainerResource, CULLFACE_NONE, Entity,
  RenderComponent, StandardMaterial, Texture, Vec3,
} from 'playcanvas';
import { PAVING_TOP_Y } from '../world/arena';
import { startupStage } from '../startup';
import { MasterRig, type MasterMotion } from './master-rig';
import { TrainingCloth, type ClothPattern } from './cloth';
import type { FootContactData } from './foot-contact';

export type OutfitSlot = 'jacket' | 'trousers' | 'belt';
export type AppearanceDefinition = {
  base: 'athletic-master-v1'; outfit: 'training-v1'; hair: 'simple-parted';
  primary: string; power: null;
};
type MasterAssets = { container: ContainerResource; motion: MasterMotion; cloth: ClothPattern; contacts: FootContactData; blackEyes: Texture };

async function json<T>(url: string): Promise<T> {
  const response=await fetch(url);
  if (!response.ok) throw new Error(`Character asset failed: ${response.status} ${url}`);
  return response.json() as Promise<T>;
}

/** The asset is shared; every render instantiation owns a fresh skeleton and skin instances. */
export async function loadMaster(app: AppBase): Promise<MasterAssets> {
  startupStage('Loading the complete human model and motion data');
  const base=`${import.meta.env.BASE_URL}assets/characters/`;
  const container=new Promise<ContainerResource>((resolve,reject)=>{
    const asset=new Asset('Complete athletic fighter master','container',{
      url:`${base}fighter-master.glb`,
    });
    asset.once('load',()=>resolve(asset.resource as ContainerResource));
    asset.once('error',(error: string)=>reject(new Error(error)));
    app.assets.add(asset);
    app.assets.load(asset);
  });
  const blackEyes=new Promise<Texture>((resolve,reject)=>{
    const asset=new Asset('Black iris with preserved sclera','texture',{url:`${base}eyes-black.png`},{flipY:false});
    asset.once('load',()=>resolve(asset.resource as Texture));
    asset.once('error',(error: string)=>reject(new Error(error)));
    app.assets.add(asset);app.assets.load(asset);
  });
  const [resource,motion,cloth,contacts,eyeTexture]=await Promise.all([
    container,json<MasterMotion>(`${base}locomotion.json`),json<ClothPattern>(`${base}training-cloth.json`),
    json<FootContactData>(`${base}foot-contacts.json`),blackEyes,
  ]);
  return { container:resource,motion,cloth,contacts,blackEyes:eyeTexture };
}

export class MasterFighter {
  readonly entity: Entity;
  readonly rig: MasterRig;
  readonly cloth: TrainingCloth;
  readonly definition: AppearanceDefinition;
  private slots=new Map<OutfitSlot,Entity[]>();
  private hair: Entity;
  private materials: StandardMaterial[]=[];
  private disposed=false;
  outfitVisible=true;
  topVisible=false;

  constructor(app: AppBase,parent: Entity,assets: MasterAssets,hex: string) {
    this.definition={base:'athletic-master-v1',outfit:'training-v1',hair:'simple-parted',primary:hex,power:null};
    startupStage('Instantiating the human model');
    this.entity=assets.container.instantiateRenderEntity();
    this.entity.name='Complete human master instance';
    this.entity.setLocalScale(1.48,1.48,1.48);
    this.entity.setLocalPosition(0,.016,0);
    parent.addChild(this.entity);
    startupStage('Binding the human skeleton');
    this.rig=new MasterRig(this.entity,assets.motion,assets.contacts,PAVING_TOP_Y+.002);
    startupStage('Assigning the separate outfit materials');
    const primary=new Color().fromString(hex);
    const dark=Math.max(primary.r,primary.g,primary.b)<.15;
    const light=Math.min(primary.r,primary.g,primary.b)>.85;
    let clothMaterial: StandardMaterial | undefined;
    for (const render of this.entity.findComponents('render') as RenderComponent[]) {
      render.castShadows=true;
      render.receiveShadows=true;
      render.customAabb=new BoundingBox(new Vec3(0,.95,0),new Vec3(1.1,1.05,.45));
      const partName=render.entity.name;
      for (const instance of render.meshInstances) {
        const material=(instance.material as StandardMaterial).clone();
        this.materials.push(material);
        instance.material=material;
        material.specular.set(.025,.025,.025);
        // Imported glTF uses glossInvert=true (roughness). Set the convention explicitly;
        // assigning a small gloss value while keeping inversion made the skin oily.
        material.glossInvert=false;
        material.glossMap=null;
        material.gloss=.10;
        material.metalnessMap=null;
        material.metalness=0;
        material.clearCoat=0;
        if (partName==='Outfit_Jacket') {
          material.diffuse.copy(primary);
          if (dark) material.diffuse.set(.075,.085,.10);
          material.cull=CULLFACE_NONE;
          clothMaterial=material;
        } else if (partName==='Outfit_Trousers') {
          material.diffuse.copy(primary).mulScalar(dark ? 1 : light ? 0.9 : 0.72);
          if (dark) material.diffuse.set(.045,.05,.06);
          material.cull=CULLFACE_NONE;
        } else if (partName==='SuperHero_Male') {
          material.useMetalness=false;
          material.specular.set(.016,.016,.016);
          material.gloss=.07;
          material.bumpiness=.24;
        } else if (partName==='Eyebrows'&&dark) {
          // Retain the opacity cutout, only darken the strand colour.
          material.diffuse.set(.009,.009,.009);
        } else if (partName==='Eyes'&&dark) {
          material.diffuseMap=assets.blackEyes;
          material.diffuse.set(1,1,1);
          material.gloss=.24;
        } else if (partName==='Hair_SimpleParted'&&dark) {
          // A black base, not brown texture multiplied by a dark tint.
          material.diffuseMap=null;
          material.diffuse.set(.008,.009,.012);
          material.metalness=0;
          material.glossInvert=false;
          material.gloss=.18;
          material.bumpiness=.35;
        }
        material.update();
      }
      const slot: OutfitSlot | null=partName==='Outfit_Jacket'?'jacket':
        partName==='Outfit_Trousers'?'trousers':partName==='Outfit_Belt'?'belt':null;
      if (slot) this.slots.set(slot,[render.entity]);
    }
    if (!clothMaterial) throw new Error('The master training jacket material is missing');
    const hair=this.entity.findByName('Hair_SimpleParted') as Entity | null;
    if (!hair) throw new Error('The master hairstyle is missing');
    this.hair=hair;
    startupStage('Initializing the jacket cloth');
    this.cloth=new TrainingCloth(app,this.entity,this.rig,assets.cloth,clothMaterial,PAVING_TOP_Y);
    this.slots.get('jacket')!.push(this.cloth.entity);
    this.setUpperBodyVisible(false);
    // Trousers and their waist belt remain visible in the current training setup.
    this.setOutfitVisible('trousers',true);
    this.setOutfitVisible('belt',true);
    parent.once('destroy',()=>this.destroy());
  }

  setOutfitVisible(slot: OutfitSlot,visible: boolean): void {
    if (slot==='jacket') this.topVisible=visible;
    for (const entity of this.slots.get(slot)??[]) entity.enabled=visible;
    if (visible&&slot==='jacket') this.cloth.reset();
  }

  setUpperBodyVisible(visible: boolean): void { this.setOutfitVisible('jacket',visible); }

  setTrainingOutfitVisible(visible: boolean): void {
    this.outfitVisible=visible;
    for (const slot of ['jacket','trousers','belt'] as const) this.setOutfitVisible(slot,visible);
  }

  setHairVisible(visible: boolean): void { this.hair.enabled=visible; }
  update(dt: number): void { this.cloth.update(dt); }

  destroy(): void {
    if (this.disposed) return;
    this.disposed=true;
    this.cloth.destroy();
    for (const material of this.materials) material.destroy();
  }
}

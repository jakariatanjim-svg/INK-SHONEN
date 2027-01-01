import './style.css';
import './controls.css';
import { createRuntime } from './runtime';
import { createArena } from './world/arena';
import { createScenery } from './world/scenery';
import { createFighters } from './characters/stickman';
import { FighterController } from './characters/controller';
import { CourtCamera } from './camera';
import { createInterface } from './interface';
import { showStartupError, startupStage } from './startup';

// This document is the game surface; the outer browser/preview controls are unaffected.
document.addEventListener('contextmenu',(event)=>event.preventDefault());

async function start(): Promise<void> {
  startupStage('Creating graphics device');
  const canvas=document.querySelector<HTMLCanvasElement>('#scene');
  if (!canvas) throw new Error('The scene canvas is missing');
  const app=await createRuntime(canvas);
  startupStage('Creating the training court');
  createArena(app);
  createScenery(app);
  const fighters=await createFighters(app);
  startupStage('Starting controls and camera');
  const controller=new FighterController(app,fighters);
  const camera=new CourtCamera(app,canvas);
  createInterface(camera,controller);
  app.start();
  document.querySelector('#loading')?.remove();
}

start().catch(showStartupError);

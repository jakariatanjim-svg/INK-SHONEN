import './style.css';
import './controls.css';
import { createRuntime } from './runtime';
import { createArena } from './world/arena';
import { createScenery } from './world/scenery';
import { createFighters } from './characters/stickman';
import { FighterController } from './characters/controller';
import { CourtCamera } from './camera';
import { createInterface } from './interface';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
createRuntime(canvas).then((app) => {
  createArena(app);
  createScenery(app);
  const fighters = createFighters(app);
  const controller = new FighterController(app,fighters);
  const camera = new CourtCamera(app,canvas);
  createInterface(camera,controller);
  app.start();
  document.querySelector('#loading')?.remove();
}).catch(() => {
  document.querySelector('#interface')?.remove();
  const loading = document.querySelector('#loading');
  if (loading) loading.textContent =
    'The scene could not start. Please use a current browser with WebGL 2 and hardware acceleration enabled. This early scene has not yet been device-tested.';
});

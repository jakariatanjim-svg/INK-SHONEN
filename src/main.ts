import { Color, Entity } from 'playcanvas';
import { createRuntime } from './runtime';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
createRuntime(canvas).then((app) => {
  const camera = new Entity('Camera');
  camera.addComponent('camera', { clearColor: new Color(0.84, 0.88, 0.84) });
  camera.setPosition(0, 3, 8);
  camera.lookAt(0, 0, 0);
  app.root.addChild(camera);
  app.start();
  document.querySelector('#loading')?.remove();
}).catch(() => {
  document.querySelector('#loading')!.textContent =
    'The scene could not start. Please use a browser with WebGL 2 enabled.';
});

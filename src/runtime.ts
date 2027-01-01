import {
  AppBase, AppOptions, CameraComponentSystem, Color, createGraphicsDevice,
  DEVICETYPE_WEBGL2, FILLMODE_FILL_WINDOW, LightComponentSystem,
  RenderComponentSystem, RESOLUTION_AUTO, ContainerHandler, TextureHandler,
  RenderHandler, MaterialHandler,
} from 'playcanvas';

export async function createRuntime(canvas: HTMLCanvasElement): Promise<AppBase> {
  const device = await createGraphicsDevice(canvas, {
    deviceTypes: [DEVICETYPE_WEBGL2],
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  // Limit pixel density without changing geometry or removing scene features.
  device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  const options = new AppOptions();
  options.graphicsDevice = device;
  options.componentSystems = [
    RenderComponentSystem, CameraComponentSystem, LightComponentSystem,
  ];
  options.resourceHandlers = [TextureHandler, MaterialHandler, RenderHandler, ContainerHandler];
  const app = new AppBase(canvas);
  app.init(options);
  app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.scene.ambientLight = new Color(0.63, 0.68, 0.6);
  const resize = () => app.resizeCanvas();
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);
  app.on('destroy', () => {
    window.removeEventListener('resize', resize);
    window.visualViewport?.removeEventListener('resize', resize);
  });
  return app;
}

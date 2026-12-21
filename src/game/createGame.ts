import { Application, Color, Entity, StandardMaterial, Vec3 } from 'playcanvas';

export interface GameRuntime {
  start(): void;
}

export async function createGame(canvas: HTMLCanvasElement): Promise<GameRuntime> {
  const app = new Application(canvas, {
    graphicsDeviceOptions: { antialias: true, alpha: false },
  });

  app.setCanvasFillMode('FILL_WINDOW');
  app.setCanvasResolution('AUTO');

  app.scene.ambientLight = new Color(0.48, 0.58, 0.52);

  const groundMaterial = new StandardMaterial();
  groundMaterial.diffuse = new Color(0.22, 0.43, 0.25);
  groundMaterial.update();

  const ground = new Entity('Ground');
  ground.addComponent('render', { type: 'box' });
  ground.setLocalScale(100, 1, 100);
  ground.setLocalPosition(0, -0.6, 0);
  ground.render!.material = groundMaterial;
  app.root.addChild(ground);

  const sun = new Entity('Sun');
  sun.addComponent('light', {
    type: 'directional',
    color: new Color(1, 0.88, 0.72),
    intensity: 1.4,
  });
  sun.setLocalEulerAngles(45, 35, 0);
  app.root.addChild(sun);

  const camera = new Entity('Camera');
  camera.addComponent('camera', { clearColor: new Color(0.48, 0.7, 0.82), farClip: 180 });
  camera.setPosition(0, 8, 13);
  camera.lookAt(new Vec3(0, 1, 0));
  app.root.addChild(camera);

  const playerMaterial = new StandardMaterial();
  playerMaterial.diffuse = new Color(0.88, 0.47, 0.2);
  playerMaterial.update();

  const player = new Entity('Player');
  player.addComponent('render', { type: 'capsule', material: playerMaterial });
  player.setLocalScale(1, 1.5, 1);
  player.setPosition(0, 0.7, 0);
  app.root.addChild(player);

  const crystalMaterial = new StandardMaterial();
  crystalMaterial.diffuse = new Color(0.2, 0.9, 0.95);
  crystalMaterial.emissive = new Color(0.05, 0.35, 0.4);
  crystalMaterial.update();

  const crystal = new Entity('FirstDiscovery');
  crystal.addComponent('render', { type: 'sphere', material: crystalMaterial });
  crystal.setLocalScale(0.55, 0.8, 0.55);
  crystal.setPosition(4, 0.8, -4);
  app.root.addChild(crystal);

  let started = false;
  let elapsed = 0;
  app.on('update', (dt: number) => {
    if (!started) return;
    elapsed += dt;
    crystal.rotate(0, dt * 55, 0);
    crystal.setPosition(4, 0.8 + Math.sin(elapsed * 2) * 0.18, -4);
  });

  app.start();

  return {
    start() {
      started = true;
    },
  };
}
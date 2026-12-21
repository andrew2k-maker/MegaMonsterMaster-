import * as pc from 'playcanvas';
import { createEmptyRoster, moveFromRefuge, moveToRefuge, nameTamedAnimal, registerTamedAnimal, type AnimalRoster } from './systems/animalRoster';
import { advanceOpeningQuest, createInitialStoryProgress, openingQuestLabel, type StoryProgress } from './systems/storyProgress';
import { advanceBattleTime, createTrainingBattle, performPlayerAction, type BattleAction, type BattleState } from './systems/battleSystem';
import { awardVictory, createInitialProgression, experienceToNextLevel, type ProgressionState } from './systems/progression';

type PrimitiveType = 'asset' | 'box' | 'capsule' | 'cone' | 'cylinder' | 'plane' | 'sphere' | 'torus';

export interface GameRuntime {
  start(): void;
}

export async function createGame(canvas: HTMLCanvasElement): Promise<GameRuntime> {
  const keyboard = new pc.Keyboard(window);
  const app = new pc.Application(canvas, {
    keyboard,
    graphicsDeviceOptions: { antialias: true, alpha: false },
  });

  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.scene.ambientLight = new pc.Color(0.42, 0.50, 0.43);
  app.scene.exposure = 1.15;
  app.start();

  const makeMaterial = (color: pc.Color, emissive?: pc.Color) => {
    const m = new pc.StandardMaterial();
    m.diffuse = color;
    if (emissive) m.emissive = emissive;
    m.update();
    return m;
  };

  const mats = {
    grass: makeMaterial(new pc.Color(0.20, 0.34, 0.22)),
    path: makeMaterial(new pc.Color(0.34, 0.27, 0.18)),
    stone: makeMaterial(new pc.Color(0.36, 0.40, 0.36)),
    bark: makeMaterial(new pc.Color(0.20, 0.13, 0.08)),
    leaves: makeMaterial(new pc.Color(0.12, 0.28, 0.18)),
    player: makeMaterial(new pc.Color(0.78, 0.48, 0.23)),
    crystal: makeMaterial(new pc.Color(0.18, 0.76, 0.84), new pc.Color(0.04, 0.42, 0.52)),
    water: makeMaterial(new pc.Color(0.08, 0.34, 0.40), new pc.Color(0.01, 0.08, 0.11)),
  };

  function primitive(name: string, type: PrimitiveType, position: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial): pc.Entity {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type, material });
    entity.setPosition(position);
    entity.setLocalScale(scale);
    app.root.addChild(entity);
    return entity;
  }

  primitive('Green Basin', 'box', new pc.Vec3(0, -0.55, 0), new pc.Vec3(120, 1, 120), mats.grass);
  primitive('Ancient trail', 'box', new pc.Vec3(0, -0.015, 3), new pc.Vec3(5, 0.12, 78), mats.path);
  primitive('Creek', 'box', new pc.Vec3(-17, -0.12, -3), new pc.Vec3(5, 0.12, 65), mats.water);
  primitive('Broken wall west', 'box', new pc.Vec3(-10, 1.1, -8), new pc.Vec3(1, 2.2, 17), mats.stone);
  primitive('Broken wall east', 'box', new pc.Vec3(10, 0.75, -13), new pc.Vec3(1, 1.5, 13), mats.stone);
  primitive('Old arch lintel', 'box', new pc.Vec3(0, 3, -27), new pc.Vec3(12, 0.7, 1), mats.stone);

  for (let i = 0; i < 46; i++) {
    const x = Math.sin(i * 17.13) * 34;
    const z = Math.cos(i * 8.71) * 38;
    if (Math.abs(x) < 5 && z > -28 && z < 28) continue;
    const trunkHeight = 1.8 + (i % 5) * 0.22;
    const crownScale = 1.65 + (i % 4) * 0.22;
    primitive('Tree trunk', 'cylinder', new pc.Vec3(x, trunkHeight / 2, z), new pc.Vec3(0.28 + (i % 3) * 0.07, trunkHeight, 0.28 + (i % 3) * 0.07), mats.bark);
    const crownMat = i % 4 === 0 ? makeMaterial(new pc.Color(0.16, 0.31, 0.19)) : mats.leaves;
    primitive('Tree crown lower', 'sphere', new pc.Vec3(x, trunkHeight + 0.8, z), new pc.Vec3(crownScale, 1.65 + (i % 3) * 0.2, crownScale), crownMat);
    primitive('Tree crown upper', 'cone', new pc.Vec3(x, trunkHeight + 2.0, z), new pc.Vec3(crownScale * 0.82, 2.3, crownScale * 0.82), mats.leaves);
  }
  const mossMat = makeMaterial(new pc.Color(0.25, 0.34, 0.22));
  const pebbleMat = makeMaterial(new pc.Color(0.38, 0.40, 0.34));
  for (let i = 0; i < 34; i++) {
    const x = Math.sin(i * 9.17) * 25;
    const z = Math.cos(i * 5.31) * 31;
    if (Math.abs(x) < 4.2 && z > -26 && z < 25) continue;
    const pebble = primitive('Mossy field stone', 'sphere', new pc.Vec3(x, 0.22 + (i % 3) * 0.05, z), new pc.Vec3(0.35 + (i % 4) * 0.12, 0.32 + (i % 3) * 0.08, 0.3 + (i % 2) * 0.16), i % 3 === 0 ? mossMat : pebbleMat);
    pebble.setEulerAngles(i * 13, i * 27, i * 9);
  }

  // Gatherable field herbs create a lightweight exploration loop and persist locally.
  type GatheringSave = { herbs: number; salves: number; collected: string[] };
  const gathering: GatheringSave = { herbs: 0, salves: 0, collected: [] };
  try {
    const saved = JSON.parse(localStorage.getItem('mmm-gathering') ?? 'null') as Partial<GatheringSave> | null;
    if (saved) {
      gathering.herbs = Math.max(0, Math.floor(saved.herbs ?? 0));
      gathering.salves = Math.max(0, Math.floor(saved.salves ?? 0));
      gathering.collected = Array.isArray(saved.collected) ? saved.collected.filter((id): id is string => typeof id === 'string') : [];
    }
  } catch { /* gathering starts fresh if local storage is unavailable */ }
  const herbNodes: { id: string; entity: pc.Entity; baseY: number }[] = [];
  const herbMat = makeMaterial(new pc.Color(0.28, 0.62, 0.30), new pc.Color(0.04, 0.12, 0.03));
  const herbBloom = makeMaterial(new pc.Color(0.82, 0.70, 0.36));
  const herbSpots = [[-7, 7], [7, 3], [-12, -1], [6, -8], [-3, -17], [13, -22], [18, 8], [-20, 14]];
  herbSpots.forEach(([x, z], index) => {
    const node = new pc.Entity(`Field herb ${index + 1}`);
    const stem = new pc.Entity('Herb stem');
    stem.addComponent('render', { type: 'cylinder', material: herbMat });
    stem.setLocalScale(0.16, 0.65, 0.16);
    node.addChild(stem);
    const bloom = new pc.Entity('Herb bloom');
    bloom.addComponent('render', { type: 'sphere', material: herbBloom });
    bloom.setLocalPosition(0, 0.48, 0);
    bloom.setLocalScale(0.34, 0.28, 0.34);
    node.addChild(bloom);
    node.setPosition(x, 0, z);
    app.root.addChild(node);
    const id = `basin-herb-${index + 1}`;
    const available = !gathering.collected.includes(id);
    node.enabled = available;
    herbNodes.push({ id, entity: node, baseY: 0 });
  });
  const inventoryLabel = document.querySelector<HTMLElement>('#inventory-status');
  const renderGathering = () => {
    if (inventoryLabel) inventoryLabel.textContent = `Vorrat: ${gathering.herbs} Kräuter · ${gathering.salves} Heilsalben`;
  };
  const saveGathering = () => {
    try { localStorage.setItem('mmm-gathering', JSON.stringify(gathering)); } catch { /* session remains playable */ }
    renderGathering();
  };
  renderGathering();

  const sun = new pc.Entity('Warm afternoon sun');
  sun.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1, 0.84, 0.67),
    intensity: 1.7,
    castShadows: true,
    shadowResolution: 1024,
  });
  sun.setEulerAngles(48, 28, 0);
  app.root.addChild(sun);

  const camera = new pc.Entity('Third person camera');
  camera.addComponent('camera', {
    clearColor: new pc.Color(0.40, 0.61, 0.68),
    fov: 62,
    farClip: 220,
  });
  app.root.addChild(camera);

  type Checkpoint = { x: number; z: number; yaw: number; pitch: number; distance: number };
  let savedCheckpoint: Checkpoint | null = null;
  try {
    const rawCheckpoint = localStorage.getItem('mmm-checkpoint');
    if (rawCheckpoint) {
      const parsed = JSON.parse(rawCheckpoint) as Partial<Checkpoint>;
      if ([parsed.x, parsed.z, parsed.yaw, parsed.distance].every((value) => typeof value === 'number' && Number.isFinite(value)) && (parsed.pitch === undefined || (typeof parsed.pitch === 'number' && Number.isFinite(parsed.pitch)))) {
        savedCheckpoint = {
          x: Math.max(-48, Math.min(48, parsed.x as number)),
          z: Math.max(-48, Math.min(48, parsed.z as number)),
          yaw: parsed.yaw as number,
          pitch: Math.max(12, Math.min(42, typeof parsed.pitch === 'number' ? parsed.pitch : 28)),
          distance: Math.max(5, Math.min(14, parsed.distance as number)),
        };
      }
    }
  } catch {
    savedCheckpoint = null;
  }
  const player = new pc.Entity('Player character');
  player.setPosition(savedCheckpoint?.x ?? 0, 1, savedCheckpoint?.z ?? 17);
  app.root.addChild(player);
  // A readable, stylised human silhouette replaces the capsule placeholder.
  const characterSkin = makeMaterial(new pc.Color(0.72, 0.48, 0.34));
  const characterCloth = makeMaterial(new pc.Color(0.16, 0.29, 0.34));
  const characterLeather = makeMaterial(new pc.Color(0.20, 0.15, 0.11));
  const characterHair = makeMaterial(new pc.Color(0.12, 0.09, 0.07));
  const characterParts: pc.Entity[] = [];
  const characterPart = (name: string, type: PrimitiveType, pos: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial) => {
    const part = new pc.Entity(name);
    part.addComponent('render', { type, material });
    part.setLocalPosition(pos);
    part.setLocalScale(scale);
    player.addChild(part);
    characterParts.push(part);
    return part;
  };
  characterPart('Travel jacket', 'capsule', new pc.Vec3(0, 0.02, 0), new pc.Vec3(0.66, 0.9, 0.42), characterCloth);
  characterPart('Neck', 'cylinder', new pc.Vec3(0, 0.62, -0.02), new pc.Vec3(0.19, 0.2, 0.19), characterSkin);
  characterPart('Head', 'sphere', new pc.Vec3(0, 0.91, -0.04), new pc.Vec3(0.42, 0.48, 0.4), characterSkin);
  characterPart('Hair', 'sphere', new pc.Vec3(0, 1.12, 0.015), new pc.Vec3(0.44, 0.31, 0.42), characterHair);
  const playerLeftArm = characterPart('Left arm', 'capsule', new pc.Vec3(-0.43, 0.08, -0.02), new pc.Vec3(0.19, 0.66, 0.19), characterCloth);
  const playerRightArm = characterPart('Right arm', 'capsule', new pc.Vec3(0.43, 0.08, -0.02), new pc.Vec3(0.19, 0.66, 0.19), characterCloth);
  characterPart('Left hand', 'sphere', new pc.Vec3(-0.44, -0.34, -0.02), new pc.Vec3(0.17, 0.17, 0.17), characterSkin);
  characterPart('Right hand', 'sphere', new pc.Vec3(0.44, -0.34, -0.02), new pc.Vec3(0.17, 0.17, 0.17), characterSkin);
  const playerLeftLeg = characterPart('Left trouser leg', 'capsule', new pc.Vec3(-0.19, -0.69, 0), new pc.Vec3(0.22, 0.63, 0.23), characterLeather);
  const playerRightLeg = characterPart('Right trouser leg', 'capsule', new pc.Vec3(0.19, -0.69, 0), new pc.Vec3(0.22, 0.63, 0.23), characterLeather);
  characterPart('Left boot', 'box', new pc.Vec3(-0.19, -1.02, -0.1), new pc.Vec3(0.3, 0.16, 0.43), characterHair);
  characterPart('Right boot', 'box', new pc.Vec3(0.19, -1.02, -0.1), new pc.Vec3(0.3, 0.16, 0.43), characterHair);
  const crystal = primitive('Meridian signal shard', 'cylinder', new pc.Vec3(3, 1.1, -13), new pc.Vec3(0.55, 1.7, 0.55), mats.crystal);
  const droneMat = makeMaterial(new pc.Color(0.28, 0.48, 0.52), new pc.Color(0.04, 0.18, 0.2));
  const trainingDrone = primitive('Meridian training drone', 'box', new pc.Vec3(8, 1, -19), new pc.Vec3(1.3, 1.6, 1.0), droneMat);
  primitive('Drone eye', 'sphere', new pc.Vec3(8, 1.15, -19.55), new pc.Vec3(0.42, 0.42, 0.16), mats.crystal);
  const mentorMat = makeMaterial(new pc.Color(0.24, 0.34, 0.29));
  const mentorFace = makeMaterial(new pc.Color(0.70, 0.53, 0.39));
  const mentor = primitive('Mira Tal', 'capsule', new pc.Vec3(4, 0.95, 13), new pc.Vec3(0.82, 1.8, 0.82), mentorMat);
  primitive('Mira Tal face', 'sphere', new pc.Vec3(4, 1.95, 13), new pc.Vec3(0.48, 0.48, 0.48), mentorFace);
  const companion = new pc.Entity('Loyal companion');
  const dogMat = makeMaterial(new pc.Color(0.58, 0.34, 0.18));
  const creamMat = makeMaterial(new pc.Color(0.82, 0.70, 0.51));
  const catMat = makeMaterial(new pc.Color(0.34, 0.32, 0.29));
  const petParts: pc.Entity[] = [];
  let touchInteract = false;
  let touchLeash = false;
  let touchAxisX = 0;
  let touchAxisY = 0;
  function petPart(name: string, type: PrimitiveType, position: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial) {
    const part = new pc.Entity(name);
    part.addComponent('render', { type, material });
    part.setLocalPosition(position);
    part.setLocalScale(scale);
    companion.addChild(part);
    petParts.push(part);
    return part;
  }
  const companionBody = petPart('Body', 'sphere', new pc.Vec3(0, 0.45, 0), new pc.Vec3(0.95, 0.68, 1.15), dogMat);
  const companionHead = petPart('Head', 'sphere', new pc.Vec3(0, 0.85, -0.62), new pc.Vec3(0.72, 0.7, 0.68), creamMat);
  const companionLeftEar = petPart('Left ear', 'cone', new pc.Vec3(-0.43, 1.28, -0.67), new pc.Vec3(0.25, 0.55, 0.25), dogMat);
  const companionRightEar = petPart('Right ear', 'cone', new pc.Vec3(0.43, 1.28, -0.67), new pc.Vec3(0.25, 0.55, 0.25), dogMat);
  const companionTail = petPart('Tail', 'cone', new pc.Vec3(0, 0.65, 0.78), new pc.Vec3(0.2, 0.75, 0.2), dogMat);
  const companionLegs = [
    petPart('Front left paw', 'capsule', new pc.Vec3(-0.3, 0.12, -0.55), new pc.Vec3(0.22, 0.42, 0.22), dogMat),
    petPart('Front right paw', 'capsule', new pc.Vec3(0.3, 0.12, -0.55), new pc.Vec3(0.22, 0.42, 0.22), dogMat),
    petPart('Back left paw', 'capsule', new pc.Vec3(-0.3, 0.12, 0.58), new pc.Vec3(0.24, 0.46, 0.24), dogMat),
    petPart('Back right paw', 'capsule', new pc.Vec3(0.3, 0.12, 0.58), new pc.Vec3(0.24, 0.46, 0.24), dogMat),
  ];
  const companionNoseMat = makeMaterial(new pc.Color(0.10, 0.08, 0.07));
  petPart('Nose', 'sphere', new pc.Vec3(0, 0.76, -1.02), new pc.Vec3(0.14, 0.11, 0.12), companionNoseMat);
  const companionEyeMat = makeMaterial(new pc.Color(0.035, 0.03, 0.025));
  petPart('Left eye', 'sphere', new pc.Vec3(-0.25, 0.98, -0.91), new pc.Vec3(0.075, 0.085, 0.06), companionEyeMat);
  petPart('Right eye', 'sphere', new pc.Vec3(0.25, 0.98, -0.91), new pc.Vec3(0.075, 0.085, 0.06), companionEyeMat);
  app.root.addChild(companion);
  companion.setPosition(2, 0, 19);
  companion.enabled = false;
  let companionChoice: 'dog' | 'cat' | null = null;
  type CompanionMode = 'follow' | 'wait' | 'recall';
  let companionMode: CompanionMode = 'follow';
  let companionRecallBoost = 0;

  const wildFox = new pc.Entity('Wild fox');
  const foxCoat = makeMaterial(new pc.Color(0.62, 0.25, 0.10));
  const foxCream = makeMaterial(new pc.Color(0.88, 0.72, 0.52));
  const foxDark = makeMaterial(new pc.Color(0.16, 0.12, 0.10));
  function foxPart(name: string, type: PrimitiveType, pos: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial) {
    const part = new pc.Entity(name);
    part.addComponent('render', { type, material });
    part.setLocalPosition(pos);
    part.setLocalScale(scale);
    wildFox.addChild(part);
    return part;
  }
  foxPart('Fox body', 'sphere', new pc.Vec3(0, 0.48, 0), new pc.Vec3(0.95, 0.62, 1.25), foxCoat);
  foxPart('Fox chest', 'sphere', new pc.Vec3(0, 0.38, -0.45), new pc.Vec3(0.62, 0.48, 0.55), foxCream);
  const foxHead = foxPart('Fox head', 'sphere', new pc.Vec3(0, 0.82, -0.68), new pc.Vec3(0.62, 0.56, 0.62), foxCoat);
  foxPart('Fox muzzle', 'cone', new pc.Vec3(0, 0.66, -1.08), new pc.Vec3(0.24, 0.52, 0.24), foxCream);
  foxPart('Fox ear left', 'cone', new pc.Vec3(-0.34, 1.3, -0.76), new pc.Vec3(0.2, 0.58, 0.2), foxCoat);
  foxPart('Fox ear right', 'cone', new pc.Vec3(0.34, 1.3, -0.76), new pc.Vec3(0.2, 0.58, 0.2), foxCoat);
  const foxTail = foxPart('Fox tail', 'cone', new pc.Vec3(0, 0.7, 0.92), new pc.Vec3(0.3, 0.95, 0.3), foxCoat);
  foxPart('Fox tail tip', 'sphere', new pc.Vec3(0, 0.72, 1.55), new pc.Vec3(0.27, 0.28, 0.3), foxCream);
  app.root.addChild(wildFox);
  wildFox.setPosition(-4, 0, -6);
  let foxTrust = 0;
  let leashProgress = 0;
  let foxTamed = false;
  let roster: AnimalRoster = createEmptyRoster();
  try {
    const storedRoster = localStorage.getItem('mmm-roster');
    if (storedRoster) roster = JSON.parse(storedRoster) as AnimalRoster;
  } catch {
    roster = createEmptyRoster();
  }
  foxTamed = [...roster.active, ...roster.refuge].some((animal) => animal.id === 'wild-fox-green-basin');
  if (foxTamed) wildFox.enabled = false;

  let started = false;
  let storyProgress: StoryProgress = createInitialStoryProgress();
  try {
    const savedStory = localStorage.getItem('mmm-story');
    if (savedStory) storyProgress = JSON.parse(savedStory) as StoryProgress;
  } catch {
    storyProgress = createInitialStoryProgress();
  }
  let legacyShardFound = false;
  try { legacyShardFound = localStorage.getItem('mmm-shard-found') === 'true'; } catch { legacyShardFound = false; }
  let shardFound = storyProgress.signalShardFound || legacyShardFound;
  if (shardFound && storyProgress.openingQuest !== 'complete') {
    storyProgress = { openingQuest: 'complete', mentorDialogueSeen: true, signalShardFound: true };
    try { localStorage.setItem('mmm-story', JSON.stringify(storyProgress)); } catch { /* migration is best effort */ }
  }
  if (shardFound) crystal.enabled = false;
  let elapsed = 0;
  let yaw = savedCheckpoint?.yaw ?? 0;
  let pitch = savedCheckpoint?.pitch ?? 28;
  let distance = savedCheckpoint?.distance ?? 8.5;
  let checkpointElapsed = 0;
  const saveCheckpoint = () => {
    if (!started) return;
    const position = player.getPosition();
    try {
      localStorage.setItem('mmm-checkpoint', JSON.stringify({ x: position.x, z: position.z, yaw, pitch, distance } satisfies Checkpoint));
    } catch { /* checkpoint storage is optional; the current session remains playable */ }
  };
  window.addEventListener('pagehide', saveCheckpoint);
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const message = document.querySelector<HTMLElement>('#hud-message');
  const startButton = document.querySelector<HTMLButtonElement>('#start-button');
  const bootScreen = document.querySelector<HTMLElement>('#boot-screen');
  const playerNameInput = document.querySelector<HTMLInputElement>('#player-name');
  const companionNameInput = document.querySelector<HTMLInputElement>('#companion-name');
  const profileHint = document.querySelector<HTMLElement>('#profile-hint');
  const capturePanel = document.querySelector<HTMLElement>('#capture-panel');
  const animalNameInput = document.querySelector<HTMLInputElement>('#animal-name');
  const animalNameButton = document.querySelector<HTMLButtonElement>('#animal-name-button');
  const rosterCount = document.querySelector<HTMLElement>('#roster-count');
  const teamPanel = document.querySelector<HTMLElement>('#team-panel');
  const teamList = document.querySelector<HTMLElement>('#team-list');
  const teamClose = document.querySelector<HTMLButtonElement>('#team-close');
  const battlePanel = document.querySelector<HTMLElement>('#battle-panel');
  const battleMessage = document.querySelector<HTMLElement>('#battle-message');
  const battleLocation = document.querySelector<HTMLElement>('#battle-location');
  const battlePlayerName = document.querySelector<HTMLElement>('#battle-player-name');
  const battleEnemyName = document.querySelector<HTMLElement>('#battle-enemy-name');
  const battlePlayerHp = document.querySelector<HTMLElement>('#battle-player-hp');
  const battlePlayerAtb = document.querySelector<HTMLElement>('#battle-player-atb');
  const battleEnemyAtb = document.querySelector<HTMLElement>('#battle-enemy-atb');
  const battlePlayerAtbFill = document.querySelector<HTMLElement>('#battle-player-atb-fill');
  const battleEnemyAtbFill = document.querySelector<HTMLElement>('#battle-enemy-atb-fill');
  const battleEnemyHp = document.querySelector<HTMLElement>('#battle-enemy-hp');
  const battleActions = document.querySelectorAll<HTMLButtonElement>('[data-battle-action]');
  const battleClose = document.querySelector<HTMLButtonElement>('#battle-close');
  let battleState: BattleState | null = null;
  let progression: ProgressionState = createInitialProgression();
  try {
    const savedProgression = localStorage.getItem('mmm-progression');
    if (savedProgression) progression = { ...createInitialProgression(), ...JSON.parse(savedProgression) as Partial<ProgressionState> };
  } catch { progression = createInitialProgression(); }
  let victoryRewardGranted = false;
  const progressionLabel = document.querySelector<HTMLElement>('#progression-status');
  const renderProgression = () => {
    if (progressionLabel) progressionLabel.textContent = `Level ${progression.level} · EP ${progression.experience}/${experienceToNextLevel(progression)} · Siege ${progression.victories}`;
  };
  renderProgression();
  let trainingComplete = false;
  try { trainingComplete = localStorage.getItem('mmm-training-complete') === 'true'; } catch { trainingComplete = false; }
  if (trainingComplete) trainingDrone.enabled = false;
  const captureHint = document.querySelector<HTMLElement>('#capture-hint');
  const questObjective = document.querySelector<HTMLElement>('#quest-objective');
  const dialoguePanel = document.querySelector<HTMLElement>('#dialogue-panel');
  const dialogueSpeaker = document.querySelector<HTMLElement>('#dialogue-speaker');
  const dialogueText = document.querySelector<HTMLElement>('#dialogue-text');
  const dialogueNext = document.querySelector<HTMLButtonElement>('#dialogue-next');
  const mentorLines = [
    'Mira Tal: Da bist du ja. Das alte Meridian-Archiv sendet seit heute Nacht wieder ein Signal.',
    'Mira Tal: Früher hielt dieses Netzwerk die Landschaft im Gleichgewicht. Jetzt wissen wir kaum noch, was dort unten erwacht.',
    'Mira Tal: Geh zum leuchtenden Fragment im Grünen Becken. Berühre es nicht unvorsichtig – sieh es dir zuerst genau an.',
  ];
  let dialogueIndex = 0;
  let dialogueOpen = false;
  const saveStory = () => {
    try { localStorage.setItem('mmm-story', JSON.stringify(storyProgress)); } catch { /* progress remains in this session */ }
    if (questObjective) questObjective.textContent = openingQuestLabel(storyProgress);
  };
  if (questObjective) questObjective.textContent = openingQuestLabel(storyProgress);
  const renderTeamPanel = () => {
    if (!teamList) return;
    teamList.replaceChildren();
    const addSection = (title: string, animals: AnimalRoster['active'], destination: 'active' | 'refuge') => {
      const heading = document.createElement('h3');
      heading.textContent = title;
      teamList.append(heading);
      if (animals.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'team-empty';
        empty.textContent = 'Noch keine Tiere.';
        teamList.append(empty);
      }
      animals.forEach((animal) => {
        const row = document.createElement('div');
        row.className = 'team-animal';
        const label = document.createElement('span');
        label.textContent = `${animal.nickname} · ${animal.species} · Bindung ${animal.bond}`;
        const action = document.createElement('button');
        action.type = 'button';
        action.textContent = destination === 'active' ? 'Ins Refugium' : 'Ins Team';
        action.addEventListener('click', () => {
          const result = destination === 'active' ? moveToRefuge(roster, animal.id) : moveFromRefuge(roster, animal.id);
          if (!result.ok) {
            if (message) message.textContent = result.reason === 'team-full' ? 'Dein Team ist bereits voll.' : 'Das Tier konnte nicht verschoben werden.';
            return;
          }
          roster = result.roster;
          try { localStorage.setItem('mmm-roster', JSON.stringify(roster)); } catch { /* session remains playable */ }
          renderRosterCount();
        });
        row.append(label, action);
        teamList.append(row);
      });
    };
    addSection('Aktives Team · max. 3', roster.active, 'active');
    addSection('Tierrefugium', roster.refuge, 'refuge');
  };
  const renderRosterCount = () => {
    if (rosterCount) rosterCount.textContent = `Team: ${roster.active.length}/3 zusätzliche Tiere · Refugium: ${roster.refuge.length}`;
    renderTeamPanel();
  };
  renderRosterCount();
  const renderBattle = () => {
    if (!battleState) return;
    if (battleMessage) battleMessage.textContent = battleState.message;
    if (battlePlayerName) battlePlayerName.textContent = battleState.player.name;
    if (battleEnemyName) battleEnemyName.textContent = battleState.enemy.name;
    if (battlePlayerHp) battlePlayerHp.textContent = `${battleState.player.hp}/${battleState.player.maxHp} HP`;
    if (battleEnemyHp) battleEnemyHp.textContent = `${battleState.enemy.hp}/${battleState.enemy.maxHp} HP`;
    if (battlePlayerAtb) battlePlayerAtb.textContent = `ATB ${Math.floor(battleState.player.atb)}%`;
    if (battleEnemyAtb) battleEnemyAtb.textContent = `ATB ${Math.floor(battleState.enemy.atb)}%`;
    if (battlePlayerAtbFill) battlePlayerAtbFill.style.width = `${battleState.player.atb}%`;
    if (battleEnemyAtbFill) battleEnemyAtbFill.style.width = `${battleState.enemy.atb}%`;
    battleActions.forEach((button) => {
      button.disabled = battleState?.turn !== 'player' || (button.dataset.battleAction === 'bond' && Boolean(battleState?.bondUsed)) || (button.dataset.battleAction === 'pulse' && !battleState?.pulseReady) || (button.dataset.battleAction === 'salve' && (gathering.salves < 1 || (battleState?.player.hp ?? 0) >= (battleState?.player.maxHp ?? 0)));
    });
    if (battleState.turn === 'won') {
      if (!victoryRewardGranted) {
        const reward = awardVictory(progression);
        progression = reward.state;
        victoryRewardGranted = true;
        try { localStorage.setItem('mmm-progression', JSON.stringify(progression)); } catch { /* progression remains valid this session */ }
        renderProgression();
        if (battleMessage) battleMessage.textContent = reward.levelsGained > 0
          ? `Sieg! +${reward.gained} EP. Levelaufstieg auf Level ${progression.level}!`
          : `Sieg! +${reward.gained} EP. Noch ${experienceToNextLevel(progression) - progression.experience} EP bis Level ${progression.level + 1}.`;
      }
      trainingComplete = true;
      trainingDrone.enabled = false;
      try { localStorage.setItem('mmm-training-complete', 'true'); } catch { /* victory remains valid this session */ }
      battleActions.forEach((button) => { button.disabled = true; });
    }
    if (battleState.turn === 'lost') battleActions.forEach((button) => { button.disabled = true; });
  };
  battleActions.forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.battleAction as BattleAction | undefined;
      if (!battleState || !action || battleState.turn !== 'player') return;
      if (action === 'salve') {
        if (gathering.salves < 1 || battleState.player.hp >= battleState.player.maxHp) return;
        gathering.salves -= 1;
        saveGathering();
      }
      battleState = performPlayerAction(battleState, action);
      renderBattle();
    });
  });
  battleClose?.addEventListener('click', () => {
    battlePanel?.classList.add('hidden');
  });
  type SavedProfile = { playerName: string; companionName: string; companionChoice: 'dog' | 'cat' };
  let savedProfile: SavedProfile | null = null;
  try {
    savedProfile = JSON.parse(localStorage.getItem('mmm-profile') ?? 'null') as SavedProfile | null;
  } catch {
    savedProfile = null;
  }
  if (playerNameInput && savedProfile?.playerName) playerNameInput.value = savedProfile.playerName;
  if (companionNameInput && savedProfile?.companionName) companionNameInput.value = savedProfile.companionName;
  const choiceButtons = document.querySelectorAll<HTMLButtonElement>('[data-companion]');
  choiceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      companionChoice = button.dataset.companion === 'cat' ? 'cat' : 'dog';
      choiceButtons.forEach((item) => item.classList.toggle('selected', item === button));
      if (startButton) startButton.disabled = false;
      const hint = document.querySelector<HTMLElement>('#companion-hint');
      if (hint) hint.textContent = companionChoice === 'dog'
        ? 'Du hast dich für einen Hund entschieden. Ein treuer Gefährte für alle Wege.'
        : 'Du hast dich für eine Katze entschieden. Eine eigenständige, aufmerksame Gefährtin.';
    });
  });
  if (savedProfile?.companionChoice) {
    companionChoice = savedProfile.companionChoice;
    choiceButtons.forEach((button) => button.classList.toggle('selected', button.dataset.companion === companionChoice));
    if (startButton) startButton.disabled = false;
  }
  startButton?.addEventListener('click', () => {
    if (!companionChoice) return;
    const playerName = playerNameInput?.value.trim() ?? '';
    const companionName = companionNameInput?.value.trim() ?? '';
    if (playerName.length < 2 || companionName.length < 2) {
      if (profileHint) profileHint.textContent = 'Bitte gib beiden einen Namen mit mindestens zwei Zeichen.';
      return;
    }
    const profile: SavedProfile = {
      playerName: playerName.slice(0, 20),
      companionName: companionName.slice(0, 20),
      companionChoice,
    };
    try {
      localStorage.setItem('mmm-profile', JSON.stringify(profile));
    } catch {
      if (profileHint) profileHint.textContent = 'Lokales Speichern ist nicht verfügbar; du kannst trotzdem starten.';
    }
    started = true;
    document.querySelector<HTMLElement>('#game-root')?.classList.add('playing');
    companion.enabled = true;
    if (companionChoice === 'cat') {
      companionBody.render!.material = catMat;
      companionHead.render!.material = catMat;
      companionLeftEar.render!.material = catMat;
      companionRightEar.render!.material = catMat;
      companionTail.render!.material = catMat;
      companionLegs.forEach((leg) => { leg.render!.material = catMat; });
      companionLeftEar.setLocalScale(0.2, 0.72, 0.2);
      companionRightEar.setLocalScale(0.2, 0.72, 0.2);
    }
    bootScreen?.classList.add('hidden');
    const companionLabel = companionChoice === 'dog' ? 'Hund' : 'Katze';
    const hudTitle = document.querySelector<HTMLElement>('#hud strong');
    if (hudTitle) hudTitle.textContent = `${playerName} & ${companionName}`;
    message && (message.textContent = `${companionName}, dein ${companionLabel}, begleitet dich. Finde das Meridian-Signalfragment.`);
  });

  teamClose?.addEventListener('click', () => teamPanel?.classList.add('hidden'));
  dialogueNext?.addEventListener('click', () => {
    dialogueIndex += 1;
    if (dialogueIndex >= mentorLines.length) {
      dialogueOpen = false;
      dialoguePanel?.classList.add('hidden');
      storyProgress = advanceOpeningQuest(storyProgress, 'talk-to-mentor');
      saveStory();
      if (message) message.textContent = 'Mira hat dir den Auftrag gegeben. Folge dem Signal zum alten Meridian-Fragment.';
      return;
    }
    if (dialogueText) dialogueText.textContent = mentorLines[dialogueIndex];
    if (dialogueNext) dialogueNext.textContent = dialogueIndex === mentorLines.length - 1 ? 'Verstanden' : 'Weiter';
  });

  animalNameButton?.addEventListener('click', () => {
    if (!foxTamed) return;
    const named = nameTamedAnimal(
      { id: 'wild-fox-green-basin', species: 'Fuchs', nickname: '', tamedAt: Date.now(), bond: 3 },
      animalNameInput?.value ?? '',
      true,
    );
    if (!named) {
      if (captureHint) captureHint.textContent = 'Bitte gib dem Fuchs einen Namen mit mindestens zwei Zeichen.';
      return;
    }
    const result = registerTamedAnimal(roster, named, true);
    if (!result.ok) {
      if (captureHint) captureHint.textContent = 'Dieses Tier ist bereits in deinem Bestand.';
      return;
    }
    roster = result.roster;
    try { localStorage.setItem('mmm-roster', JSON.stringify(roster)); } catch { /* session remains playable */ }
    renderRosterCount();
    capturePanel?.classList.add('hidden');
    if (message) message.textContent = `${named.nickname} vertraut dir jetzt. Dein Team hat ${roster.active.length} von 3 zusätzlichen Plätzen belegt.`;
  });

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || !started) return;
    yaw -= (event.clientX - lastX) * 0.28;
    pitch = Math.max(12, Math.min(42, pitch + (event.clientY - lastY) * 0.18));
    lastX = event.clientX;
    lastY = event.clientY;
  });
  canvas.addEventListener('wheel', (event) => {
    distance = Math.max(5, Math.min(14, distance + event.deltaY * 0.008));
  }, { passive: true });

  const forward = new pc.Vec3();
  const right = new pc.Vec3();
  const movement = new pc.Vec3();
  const frameDelta = new pc.Vec3();
  const joystick = document.querySelector<HTMLElement>('#touch-joystick');
  const joystickThumb = document.querySelector<HTMLElement>('#touch-joystick-thumb');
  let joystickPointerId: number | null = null;
  const resetJoystick = () => {
    touchAxisX = 0;
    touchAxisY = 0;
    joystickPointerId = null;
    if (joystickThumb) joystickThumb.style.transform = 'translate(-50%, -50%)';
  };
  joystick?.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    joystickPointerId = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });
  const updateJoystick = (event: PointerEvent) => {
    if (!joystick || joystickPointerId !== event.pointerId) return;
    const rect = joystick.getBoundingClientRect();
    const radius = Math.max(1, Math.min(rect.width, rect.height) * 0.36);
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    const px = dx * scale;
    const py = dy * scale;
    touchAxisX = px / radius;
    touchAxisY = py / radius;
    if (Math.hypot(touchAxisX, touchAxisY) < 0.12) { touchAxisX = 0; touchAxisY = 0; }
    if (joystickThumb) joystickThumb.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
  };
  joystick?.addEventListener('pointermove', updateJoystick);
  joystick?.addEventListener('pointerup', resetJoystick);
  joystick?.addEventListener('pointercancel', resetJoystick);
  joystick?.addEventListener('lostpointercapture', resetJoystick);
  document.querySelector<HTMLButtonElement>('#touch-interact')?.addEventListener('click', () => { touchInteract = true; });
  const touchLeashButton = document.querySelector<HTMLButtonElement>('#touch-leash');
  touchLeashButton?.addEventListener('pointerdown', (event) => { event.preventDefault(); touchLeash = true; touchLeashButton.setPointerCapture(event.pointerId); });
  const releaseTouchLeash = () => { touchLeash = false; };
  touchLeashButton?.addEventListener('pointerup', releaseTouchLeash);
  touchLeashButton?.addEventListener('pointercancel', releaseTouchLeash);
  touchLeashButton?.addEventListener('lostpointercapture', releaseTouchLeash);
  document.querySelector<HTMLButtonElement>('#touch-team')?.addEventListener('click', () => { teamPanel?.classList.toggle('hidden'); renderTeamPanel(); });
  let foxWanderTimer = 0;
  let foxWanderTarget = new pc.Vec3(-4, 0, -6);
  const foxMoveTarget = new pc.Vec3();
  app.on('update', (dt: number) => {
    elapsed += dt;
    if (started) {
      checkpointElapsed += dt;
      if (checkpointElapsed >= 3) {
        checkpointElapsed = 0;
        saveCheckpoint();
      }
    }
    crystal.rotate(0, dt * 38, 0);
    crystal.setPosition(3, 1.1 + Math.sin(elapsed * 1.8) * 0.15, -13);
    if (!foxTamed) {
      const foxPosition = wildFox.getPosition();
      const playerPosition = player.getPosition();
      const playerDistance = foxPosition.distance(playerPosition);
      foxWanderTimer -= dt;
      if (foxWanderTimer <= 0) {
        foxWanderTimer = 3.2 + (Math.sin(elapsed * 0.37) + 1) * 1.8;
        if (started && playerDistance < 7 && playerDistance > 3.8) {
          const awayX = foxPosition.x - playerPosition.x;
          const awayZ = foxPosition.z - playerPosition.z;
          const length = Math.max(0.01, Math.hypot(awayX, awayZ));
          foxWanderTarget.set(
            Math.max(-12, Math.min(12, foxPosition.x + awayX / length * 5)),
            0,
            Math.max(-14, Math.min(5, foxPosition.z + awayZ / length * 5)),
          );
        } else {
          const phase = elapsed * 0.41;
          foxWanderTarget.set(-4 + Math.sin(phase) * 4.2, 0, -6 + Math.cos(phase * 0.83) * 4.5);
        }
      }
      const dx = foxWanderTarget.x - foxPosition.x;
      const dz = foxWanderTarget.z - foxPosition.z;
      const remaining = Math.hypot(dx, dz);
      if (remaining > 0.12 && playerDistance > 3.8) {
        const step = Math.min(remaining, dt * (playerDistance < 7 ? 2.8 : 1.05));
        foxMoveTarget.set(foxPosition.x + dx / remaining * step, 0, foxPosition.z + dz / remaining * step);
        wildFox.setPosition(foxMoveTarget);
        wildFox.lookAt(foxWanderTarget.x, 0, foxWanderTarget.z);
      } else if (started && playerDistance <= 3.8) {
        wildFox.lookAt(playerPosition.x, 0, playerPosition.z);
      }
      foxTail.setLocalEulerAngles(Math.sin(elapsed * (playerDistance < 7 ? 5.5 : 2.2)) * (playerDistance < 7 ? 22 : 9), 0, Math.sin(elapsed * 1.7) * 5);
      foxHead.setLocalPosition(0, 0.82 + Math.sin(elapsed * 2.8) * 0.025, -0.68);
    } else wildFox.enabled = false;
    if (!started) {
      camera.setPosition(0, 8, 25);
      camera.lookAt(0, 1, 0);
      return;
    }

    const interactPressed = keyboard.wasPressed(pc.KEY_E) || touchInteract;
    touchInteract = false;
    if (companion.enabled && keyboard.wasPressed(pc.KEY_F)) {
      companionMode = companionMode === 'wait' ? 'follow' : 'wait';
      if (message) message.textContent = companionMode === 'wait' ? 'Dein Begleiter wartet hier.' : 'Dein Begleiter folgt dir wieder.';
    }
    if (companion.enabled && keyboard.wasPressed(pc.KEY_R)) {
      companionMode = 'recall';
      companionRecallBoost = 2.5;
      if (message) message.textContent = 'Du rufst deinen Begleiter zu dir.';
    }
    if (keyboard.wasPressed(pc.KEY_T) && !dialogueOpen) {
      teamPanel?.classList.toggle('hidden');
      renderTeamPanel();
    }
    if (keyboard.wasPressed(pc.KEY_ESCAPE)) {
      teamPanel?.classList.add('hidden');
      dialoguePanel?.classList.add('hidden');
      dialogueOpen = false;
      if (battleState) battlePanel?.classList.add('hidden');
    }
    if (!battlePanel?.classList.contains('hidden')) {
      if (battleState && (battleState.turn === 'charging' || battleState.turn === 'enemy')) {
        battleState = advanceBattleTime(battleState, Math.min(dt, 0.1));
        renderBattle();
      }
      return;
    }
    const x = (keyboard.isPressed(pc.KEY_D) ? 1 : 0) - (keyboard.isPressed(pc.KEY_A) ? 1 : 0) + touchAxisX;
    const z = (keyboard.isPressed(pc.KEY_S) ? 1 : 0) - (keyboard.isPressed(pc.KEY_W) ? 1 : 0) + touchAxisY;
    movement.set(x, 0, z);
    const movementStrength = Math.min(1, movement.length());
    const companionMoving = movementStrength > 0.08;
    if (companionMoving) {
      movement.normalize();
      const radians = yaw * Math.PI / 180;
      forward.set(-Math.sin(radians), 0, -Math.cos(radians));
      right.set(Math.cos(radians), 0, -Math.sin(radians));
      frameDelta.set(
        -forward.x * movement.z + right.x * movement.x,
        0,
        -forward.z * movement.z + right.z * movement.x,
      );
      const speed = (keyboard.isPressed(pc.KEY_SHIFT) ? 8.5 : 5) * movementStrength;
      frameDelta.mulScalar(speed * dt);
      player.translate(frameDelta);
      const boundedPosition = player.getPosition();
      player.setPosition(new pc.Vec3(
        Math.max(-48, Math.min(48, boundedPosition.x)),
        boundedPosition.y,
        Math.max(-48, Math.min(48, boundedPosition.z)),
      ));
      player.setEulerAngles(0, Math.atan2(frameDelta.x, frameDelta.z) * 180 / Math.PI, 0);
    }
    const walkCycle = companionMoving ? Math.sin(elapsed * (keyboard.isPressed(pc.KEY_SHIFT) ? 15 : 10)) : 0;
    playerLeftLeg.setLocalEulerAngles(walkCycle * 25, 0, 0);
    playerRightLeg.setLocalEulerAngles(-walkCycle * 25, 0, 0);
    playerLeftArm.setLocalEulerAngles(-walkCycle * 18, 0, 0);
    playerRightArm.setLocalEulerAngles(walkCycle * 18, 0, 0);
    const playerPositionAfterMove = player.getPosition();
    player.setPosition(playerPositionAfterMove.x, 1 + (companionMoving ? Math.abs(walkCycle) * 0.035 : Math.sin(elapsed * 1.8) * 0.012), playerPositionAfterMove.z);

    const playerPos = player.getPosition();
    const playerYaw = player.getEulerAngles().y * Math.PI / 180;
    const companionTarget = companionMode === 'wait' ? companion.getPosition().clone() : new pc.Vec3(
      playerPos.x - Math.sin(playerYaw) * 2.15 + Math.cos(playerYaw) * 0.55,
      0,
      playerPos.z - Math.cos(playerYaw) * 2.15 - Math.sin(playerYaw) * 0.55,
    );
    const companionCurrent = companion.getPosition();
    const followDx = companionTarget.x - companionCurrent.x;
    const followDz = companionTarget.z - companionCurrent.z;
    const followDistance = Math.hypot(followDx, followDz);
    const playerSpeed = companionMoving ? (keyboard.isPressed(pc.KEY_SHIFT) ? 8.5 : 5) : 0;
    companionRecallBoost = Math.max(0, companionRecallBoost - dt);
    // The companion catches up by running instead of visibly snapping across the world.
    // A hard reposition is reserved for genuine separation (e.g. after leaving an area).
    if (companionMode !== 'wait' && followDistance > 32) {
      companion.setPosition(companionTarget);
    } else if (companionMode !== 'wait' && followDistance > 0.12) {
      const distanceBoost = Math.min(7, Math.max(0, followDistance - 2) * 0.55);
      const followSpeed = (Math.max(3.2, playerSpeed * 1.12) + distanceBoost) * (companionRecallBoost > 0 ? 1.65 : 1);
      const step = Math.min(followDistance, followSpeed * dt);
      companion.setPosition(companionCurrent.x + followDx / followDistance * step, 0, companionCurrent.z + followDz / followDistance * step);
      companion.lookAt(playerPos.x, 0, playerPos.z);
    } else {
      companion.setPosition(companionCurrent.x, 0, companionCurrent.z);
      if (companionMoving) companion.lookAt(playerPos.x, 0, playerPos.z);
    }
    companionTail.setLocalEulerAngles(Math.sin(elapsed * 8) * (companionChoice === 'cat' ? 8 : 24), 0, Math.sin(elapsed * 3.2) * (companionChoice === 'cat' ? 5 : 2));
    companionHead.setLocalPosition(0, 0.85 + Math.sin(elapsed * 5) * 0.035, -0.62);
    const companionActuallyMoving = followDistance > 0.22;
    const gait = companionActuallyMoving ? Math.sin(elapsed * (followDistance > 7 ? 17 : 10)) : 0;
    companionBody.setLocalPosition(0, 0.45 + (companionActuallyMoving ? Math.abs(gait) * 0.035 : Math.sin(elapsed * 2.2) * 0.018), 0);
    companionLegs.forEach((leg, index) => {
      const phase = index === 0 || index === 3 ? 1 : -1;
      const stride = companionActuallyMoving ? gait * phase * 22 : 0;
      leg.setLocalPosition(index % 2 === 0 ? -0.3 : 0.3, 0.12 + (companionActuallyMoving ? Math.max(0, Math.sin(elapsed * 15 * phase + (index % 2) * Math.PI)) * 0.12 : 0), index < 2 ? -0.55 : 0.58);
      leg.setLocalEulerAngles(stride, 0, 0);
    });
    const radians = yaw * Math.PI / 180;
    camera.setPosition(
      playerPos.x + Math.sin(radians) * Math.cos(pitch * Math.PI / 180) * distance,
      playerPos.y + Math.sin(pitch * Math.PI / 180) * distance,
      playerPos.z + Math.cos(radians) * Math.cos(pitch * Math.PI / 180) * distance
    );
    camera.lookAt(playerPos.x, playerPos.y + 0.8, playerPos.z);

    const nearMentor = storyProgress.openingQuest === 'meet-mentor' && playerPos.distance(mentor.getPosition()) < 3.8;
    if (nearMentor && interactPressed && !dialogueOpen) {
      dialogueOpen = true;
      dialogueIndex = 0;
      if (dialogueSpeaker) dialogueSpeaker.textContent = 'Mira Tal · Archivarin von Dämmerhain';
      if (dialogueText) dialogueText.textContent = mentorLines[0];
      if (dialogueNext) dialogueNext.textContent = mentorLines.length === 1 ? 'Verstanden' : 'Weiter';
      dialoguePanel?.classList.remove('hidden');
    }
    if (nearMentor && !dialogueOpen) {
      message && (message.textContent = 'Mira Tal · Drücke E, um mit ihr zu sprechen.');
    }
    const foxPos = wildFox.getPosition();
    const nearFox = !foxTamed && playerPos.distance(foxPos) < 3.8;
    if (nearFox && interactPressed) {
      foxTrust = Math.min(3, foxTrust + 1);
      const trustText = ['Der Fuchs beobachtet dich vorsichtig.', 'Er bleibt stehen und schnuppert. Das Vertrauen wächst.', 'Der Fuchs kommt ein Stück näher.', 'Der Fuchs wirkt ruhig. Du kannst jetzt vorsichtig die Leine einsetzen.'];
      if (message) message.textContent = trustText[foxTrust];
      if (foxTrust >= 3 && captureHint) captureHint.textContent = 'Vertrauen aufgebaut. Halte L gedrückt, um die Leine ruhig anzulegen.';
    }
    if (nearFox && foxTrust >= 3 && (keyboard.isPressed(pc.KEY_L) || touchLeash)) {
      leashProgress = Math.min(1.5, leashProgress + dt);
      message && (message.textContent = `Leine ruhig halten … ${Math.round((leashProgress / 1.5) * 100)} %`);
      if (leashProgress >= 1.5) {
        foxTamed = true;
        if (capturePanel) capturePanel.classList.remove('hidden');
        if (captureHint) captureHint.textContent = 'Der Fuchs hat Vertrauen gefasst. Gib ihm jetzt einen Namen.';
        message && (message.textContent = 'Geschafft! Du hast den Fuchs behutsam mit der Leine gesichert.');
      }
    } else if (leashProgress > 0 && !foxTamed) {
      leashProgress = Math.max(0, leashProgress - dt * 1.8);
    }
    if (nearFox && foxTrust < 3) {
      message && (message.textContent = `Wilder Fuchs · Vertrauen ${foxTrust}/3 · Drücke E, um ruhig Kontakt aufzunehmen.`);
    } else if (nearFox && foxTrust >= 3 && !foxTamed) {
      message && (message.textContent = 'Der Fuchs vertraut dir. Halte L, um die Leine ruhig anzulegen.');
    }
    const nearDrone = playerPos.distance(trainingDrone.getPosition()) < 3.5;
    if (nearDrone && shardFound && !trainingComplete && interactPressed) {
      if (!battleState || battleState.turn === 'lost') {
        const playerName = companionNameInput?.value.trim() || (companionChoice === 'cat' ? 'Deine Katze' : 'Dein Hund');
        battleState = createTrainingBattle(playerName, companionChoice ?? 'dog');
        victoryRewardGranted = false;
      }
      const battlePosition = player.getPosition();
      const area = Math.abs(battlePosition.x) > 12 ? 'creek' : (battlePosition.z < -5 ? 'ruins' : (Math.abs(battlePosition.x) > 5 || battlePosition.z < 5 ? 'forest' : 'meadow'));
      battlePanel?.classList.remove('battle-forest', 'battle-ruins', 'battle-creek', 'battle-meadow');
      battlePanel?.classList.add(`battle-${area}`);
      if (battleLocation) battleLocation.textContent = area === 'creek' ? 'Grüner Korridor · Bachufer' : area === 'ruins' ? 'Grünes Becken · Meridian-Ruinen' : area === 'forest' ? 'Grünes Becken · Waldlichtung' : 'Grünes Becken · Wiesenpfad';
      battlePanel?.classList.remove('hidden');
      renderBattle();
    } else if (nearDrone && !shardFound) {
      message && (message.textContent = 'Die Meridian-Drohne ist noch inaktiv. Sichere zuerst das Signalfragment.');
    } else if (nearDrone && trainingComplete) {
      message && (message.textContent = 'Die Trainingsdrohne ist deaktiviert. Das Training ist abgeschlossen.');
    } else if (nearDrone && !battlePanel?.classList.contains('hidden')) {
      // Keep the battle controls responsive while the encounter is active.
    } else if (nearDrone) {
      message && (message.textContent = 'Meridian-Trainingsdrohne · Drücke E, um den Begleiter trainieren zu lassen.');
    }
    const nearbyHerb = herbNodes.find((node) => node.entity.enabled && playerPos.distance(node.entity.getPosition()) < 2.4);
    if (nearbyHerb && interactPressed) {
      gathering.herbs += 1;
      gathering.collected.push(nearbyHerb.id);
      nearbyHerb.entity.enabled = false;
      saveGathering();
      if (message) message.textContent = 'Du sammelst ein Meridian-Kraut. Drei Kräuter lassen sich zu einer Heilsalbe verarbeiten.';
    } else if (nearbyHerb) {
      if (message) message.textContent = 'Wildkraut · Drücke E, um es einzusammeln.';
    }
    if (keyboard.wasPressed(pc.KEY_C)) {
      if (gathering.herbs >= 3) {
        gathering.herbs -= 3;
        gathering.salves += 1;
        saveGathering();
        if (message) message.textContent = 'Handwerk: Drei Kräuter wurden zu einer Heilsalbe verarbeitet.';
      } else if (message) message.textContent = 'Für eine Heilsalbe brauchst du drei Kräuter.';
    }
    const nearShard = playerPos.distance(crystal.getPosition()) < 2.8;
    if (nearShard && storyProgress.openingQuest === 'find-signal' && !shardFound && interactPressed) {
      shardFound = true;
      crystal.enabled = false;
      storyProgress = advanceOpeningQuest(storyProgress, 'find-signal');
      saveStory();
      try { localStorage.setItem('mmm-shard-found', 'true'); } catch { /* progress remains in this session */ }
      message && (message.textContent = 'Fragment geborgen! Das Meridian-Signal ist nun Teil deiner Aufzeichnungen.');
    } else if (nearShard && storyProgress.openingQuest === 'meet-mentor') {
      message && (message.textContent = 'Das Fragment ist instabil. Sprich zuerst mit Mira Tal.');
    } else if (!shardFound && nearShard && storyProgress.openingQuest === 'find-signal') {
      message && (message.textContent = 'Drücke E, um das Meridian-Fragment zu untersuchen.');
    }
  });

  window.addEventListener('resize', () => app.resizeCanvas());
  return { start: () => { if (companionChoice) { started = true; saveCheckpoint(); } } };
}

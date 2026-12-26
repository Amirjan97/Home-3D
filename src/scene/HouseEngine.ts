import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HouseAudioEngine } from '../game/audio';
import {
  HOUSE_FLOOR_Y,
  buildCollidersFromBlueprint,
  detectZoneInBlueprint,
  getBlueprintFloorHeight,
  getCutawaySidesForAzimuth,
} from '../game/blueprint';
import { PLAYER_RADIUS, WORLD_BOUNDS, resolvePlayerMovement } from '../game/collision';
import type {
  AABB2D,
  CameraMode,
  GamePhase,
  HotspotInfo,
  HouseBlueprint,
  HudSnapshot,
  Season,
  TimeOfDay,
  WallCutawayMode,
} from '../game/types';
import { buildCharacter, type CharacterRig } from './buildCharacter';
import { buildDioramaHouse, type DioramaHouseScene } from './buildDemoHouse';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onActionToast: (message: string) => void;
}

// Pre-allocated scratch helpers (Zero GC inside render loop)
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _ndc = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HouseEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private blueprint: HouseBlueprint;
  private diorama: DioramaHouseScene;
  private colliders: AABB2D[] = [];
  private character: CharacterRig;
  private audio: HouseAudioEngine;

  // Lighting rig
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Waypoint ring for click-to-walk
  private waypointRing: THREE.Mesh;
  private waypointTarget: THREE.Vector3 | null = null;
  private pendingHotspotId: string | null = null;

  // Raycasters
  private pickRaycaster = new THREE.Raycaster();
  private wallCamRaycaster = new THREE.Raycaster();

  // Game, camera & atmosphere state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'third';
  private cutawayMode: WallCutawayMode = 'auto';
  private timeOfDay: TimeOfDay = 'day';
  private season: Season = 'winter';
  private lastCutawayKey = '';

  // Player kinematic state (starts centered in the wider snowy driveway facing porch & House 12)
  private playerPos = new THREE.Vector3(-7.1, 0, 7.6);
  private playerYaw = 0; // 0 = facing -Z straight down driveway toward porch, garage & garden
  private camYaw = 0;
  private camPitch = 0.16;
  private isoZoom = 23.0;
  private isoYaw = -Math.PI * 0.22;
  private camCurrentPos = new THREE.Vector3(-8.3, 6.8, 21.8);
  private camCurrentLook = new THREE.Vector3(-2.6, 2.4, 4.6);

  // Input state
  private keys = new Set<string>();
  private inputBlocked = false;
  private eUsedForHotspot = false;
  private isDragging = false;
  private activePointerId: number | null = null;
  private dragMoved = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private hoveredHotspotId: string | null = null;
  private lastHoverRaycastTime = 0;

  // Loop & timing
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private footstepAccum = 0;
  private lastHudPush = 0;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialBlueprint: HouseBlueprint,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.blueprint = initialBlueprint;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.audio = new HouseAudioEngine();

    // 1. Renderer setup (follows threejs skill software-WebGL guard)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Sky Background & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc5dced);
    this.scene.fog = new THREE.FogExp2(0xc5dced, 0.013);

    // Mandatory studio environment reflections (RoomEnvironment + PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.12, 165);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    // 4. Warm/Cool 3-Point Cozy Architectural Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xd4e8fa, 0x7a7160, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d2, 1.52);
    this.sunLight.position.set(16, 22, 14);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 68;
    const d = 19;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xb8d7f5, 0.45);
    this.rimLight.position.set(-14, 11, -16);
    this.scene.add(this.rimLight);

    // 5. Procedural textures, 3-Room Stylized Diorama & Character
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.diorama = buildDioramaHouse(this.blueprint, this.textures, this.isSoftwareGl);
    this.scene.add(this.diorama.root);
    this.rebuildColliders();

    this.character = buildCharacter(this.textures.contactShadowMap);
    this.character.root.position.copy(this.playerPos);
    this.scene.add(this.character.root);

    // 6. Subtle floor click-to-walk destination ring
    const ringGeo = new THREE.RingGeometry(0.24, 0.34, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe69c4c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.waypointRing = new THREE.Mesh(ringGeo, ringMat);
    this.waypointRing.rotation.x = -Math.PI / 2;
    this.waypointRing.visible = false;
    this.scene.add(this.waypointRing);

    this.updateAtmosphere();
    this.updateCutawayWalls(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 7. Resize & Event Listeners
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.bindEvents();
    this.pushHudSnapshot(true);

    this.lastTime = performance.now();
    this.tick();
  }

  private rebuildColliders(): void {
    this.colliders = buildCollidersFromBlueprint(this.blueprint, this.diorama.doorOpenState);
  }

  public applyBlueprint(nextBlueprint: HouseBlueprint): void {
    this.blueprint = nextBlueprint;

    // Preserve active states for doors & hotspots where IDs still match
    const prevStates: Record<string, boolean> = {};
    for (const [id, hs] of Object.entries(this.diorama.hotspots)) {
      prevStates[id] = hs.active;
    }

    // Cleanly dispose old diorama meshes/materials without touching WebGL context
    this.scene.remove(this.diorama.root);
    this.diorama.dispose();

    this.diorama = buildDioramaHouse(this.blueprint, this.textures, this.isSoftwareGl);
    this.scene.add(this.diorama.root);

    // Reapply preserved interactive toggle states (snap doors so blueprint tweaks don't re-swing them)
    for (const [id, active] of Object.entries(prevStates)) {
      if (this.diorama.hotspots[id]) {
        this.diorama.setHotspotActive(id, active, true);
      }
    }

    this.diorama.setSeason(this.season);
    this.diorama.setTimeOfDay(this.timeOfDay);
    this.rebuildColliders();
    this.hoveredHotspotId = null;
    this.updateCutawayWalls(true);
    this.pushHudSnapshot(true);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private clearInputAndHover(): void {
    this.keys.clear();
    this.eUsedForHotspot = false;
    this.isDragging = false;
    this.activePointerId = null;
    if (this.hoveredHotspotId !== null) {
      this.hoveredHotspotId = null;
      this.pushHudSnapshot(true);
    }
    this.renderer.domElement.style.cursor = this.phase === 'playing' && !this.inputBlocked ? 'grab' : 'default';
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onWindowBlur = () => {
    this.clearInputAndHover();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearInputAndHover();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.phase !== 'playing' || this.inputBlocked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    this.keys.add(e.code);
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    ) {
      this.waypointTarget = null;
      this.pendingHotspotId = null;
      this.waypointRing.visible = false;
      this.audio.unlock();
    }
    if (e.code === 'KeyE' && !e.repeat) {
      const nearby = this.getNearbyHotspot();
      if (nearby) {
        this.eUsedForHotspot = true;
        this.triggerHotspot(nearby.id);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyE') {
      this.eUsedForHotspot = false;
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.inputBlocked) return;
    if (this.activePointerId !== null && this.activePointerId !== e.pointerId) return;
    this.audio.unlock();
    this.isDragging = true;
    this.activePointerId = e.pointerId;
    this.dragMoved = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.inputBlocked) return;

    if (this.isDragging) {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.dragMoved += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.cameraMode === 'isometric') {
        this.isoYaw -= dx * 0.006;
        this.updateCutawayWalls(false);
      } else {
        this.camYaw -= dx * 0.0055;
        this.camPitch = THREE.MathUtils.clamp(
          this.camPitch - dy * 0.0045,
          this.cameraMode === 'first' ? -0.58 : -0.22,
          this.cameraMode === 'first' ? 0.62 : 0.72,
        );
      }
      return;
    }

    // Throttled hover raycast on interactive hotspots (~15Hz)
    const now = performance.now();
    if (now - this.lastHoverRaycastTime < 65) return;
    this.lastHoverRaycastTime = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      if (this.hoveredHotspotId !== null) {
        this.hoveredHotspotId = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.pushHudSnapshot(true);
      }
      return;
    }

    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pickRaycaster.setFromCamera(_ndc, this.camera);
    const hits = this.pickRaycaster.intersectObjects(this.diorama.hotspotHitboxes, false);
    const hitId = hits.length > 0 ? String(hits[0].object.userData.hotspotId) : null;
    if (hitId !== this.hoveredHotspotId) {
      this.hoveredHotspotId = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      this.pushHudSnapshot(true);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.isDragging = false;
    this.activePointerId = null;

    if (this.phase === 'playing' && !this.inputBlocked && this.dragMoved < 7 && e.button === 0) {
      this.handleCanvasClick(e.clientX, e.clientY);
    }
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.isDragging = false;
    this.activePointerId = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || this.inputBlocked) return;
    if (this.cameraMode === 'isometric') {
      e.preventDefault();
      this.isoZoom = THREE.MathUtils.clamp(this.isoZoom + e.deltaY * 0.01, 8.5, 24.0);
    }
  };

  private handleCanvasClick(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.pickRaycaster.setFromCamera(_ndc, this.camera);

    // 1. Check interactive hotspots first (doors, lamps, fireplace, coffee, fountain)
    const hsHits = this.pickRaycaster.intersectObjects(this.diorama.hotspotHitboxes, false);
    if (hsHits.length > 0) {
      const id = String(hsHits[0].object.userData.hotspotId);
      this.interactOrWalkToHotspot(id);
      return;
    }

    // 2. Otherwise check walkable floors for Sims-style click-to-walk
    const floorHits = this.pickRaycaster.intersectObjects(this.diorama.walkableMeshes, false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      this.pendingHotspotId = null;
      this.waypointTarget = new THREE.Vector3(pt.x, pt.y, pt.z);
      this.waypointRing.position.set(pt.x, pt.y + 0.045, pt.z);
      this.waypointRing.visible = true;
    }
  }

  public interactOrWalkToHotspot(id: string): void {
    const hs = this.diorama.hotspots[id];
    if (!hs) return;
    const dist = Math.hypot(this.playerPos.x - hs.x, this.playerPos.z - hs.z);
    if (dist <= 2.45) {
      this.triggerHotspot(id);
    } else {
      this.pendingHotspotId = id;
      this.waypointTarget = new THREE.Vector3(hs.x, this.playerPos.y, hs.z);
      this.waypointRing.position.set(hs.x, getBlueprintFloorHeight(hs.x, hs.z) + 0.045, hs.z);
      this.waypointRing.visible = true;
      this.callbacks.onActionToast(`Идём к объекту «${hs.name}»...`);
    }
  }

  public triggerHotspot(id: string): void {
    const hs = this.diorama.hotspots[id];
    if (!hs) return;
    const next = !hs.active;
    this.diorama.setHotspotActive(id, next);
    if (hs.kind === 'door') {
      this.rebuildColliders();
    }
    this.audio.playInteraction(hs.kind === 'tv' ? 'ui' : hs.kind);

    let msg = '';
    if (hs.kind === 'door') {
      msg = next ? `${hs.name} открыта` : `${hs.name} закрыта`;
    } else if (id === 'tambur_lamp') {
      msg = next ? 'Плафон в тамбуре включён' : 'Плафон в тамбуре выключен';
    } else if (id === 'prihozhaya_lamp') {
      msg = next ? 'Свет в прихожей включён' : 'Свет в прихожей выключен';
    } else if (id === 'predbannik_lamp') {
      msg = next ? 'Свет в предбаннике включён' : 'Свет в предбаннике выключен';
    } else if (id === 'hall_lamp') {
      msg = next ? 'Люстра в холле включена' : 'Люстра в холле выключена';
    } else if (id === 'bathroom_lamp') {
      msg = next ? 'Свет в ванной включён' : 'Свет в ванной выключен';
    } else if (id === 'toilet_lamp') {
      msg = next ? 'Свет в туалете включён' : 'Свет в туалете выключен';
    } else if (id === 'living_lamp') {
      msg = next ? 'Люстра в зале включена' : 'Люстра в зале выключена';
    } else if (id === 'kitchen_lamp_dining') {
      msg = next ? 'Люстра над обеденным столом включена' : 'Люстра над столом выключена';
    } else if (id === 'kitchen_lamp_work') {
      msg = next ? 'Люстра у рабочей зоны включена' : 'Люстра у плиты выключена';
    } else if (id === 'kitchen_tv') {
      msg = next ? 'Телевизор на холодильнике включён' : 'Телевизор на кухне выключен';
    } else if (id === 'cabinet_lamp') {
      msg = next ? 'Настольная лампа в кабинете включена' : 'Лампа в кабинете выключена';
    } else if (id === 'living_tv') {
      msg = next ? 'Телевизор в зале включён' : 'Телевизор выключен';
    } else if (id === 'kitchen_stove') {
      msg = next ? 'Чайник на плите закипает' : 'Плита выключена';
    } else {
      msg = next ? `${hs.name}: включено` : `${hs.name}: выключено`;
    }

    this.callbacks.onActionToast(msg);
    this.pushHudSnapshot(true);
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.clearInputAndHover();
    } else if (this.phase === 'playing') {
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  public setPhase(phase: GamePhase, fromUserGesture = true): void {
    this.phase = phase;
    if (phase === 'playing') {
      this.keys.clear();
      this.eUsedForHotspot = false;
      if (fromUserGesture) {
        this.audio.unlock();
      }
      if (this.cameraMode === 'third') {
        this.camYaw = this.playerYaw;
        this.camPitch = 0.22;
      }
      this.renderer.domElement.style.cursor = this.inputBlocked ? 'default' : 'grab';
    } else {
      this.waypointTarget = null;
      this.pendingHotspotId = null;
      this.waypointRing.visible = false;
      this.clearInputAndHover();
    }
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.audio.playInteraction('ui');
    this.character.root.visible = mode !== 'first';

    if (mode === 'first') {
      this.camYaw = this.playerYaw;
      this.camPitch = 0.02;
    } else if (mode === 'third') {
      this.camPitch = 0.22;
    }

    this.updateCutawayWalls(true);
    this.stepCamera(0.18);
  }

  public setCutawayMode(mode: WallCutawayMode): void {
    this.cutawayMode = mode;
    this.audio.playInteraction('ui');
    this.updateCutawayWalls(true);
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.audio.playInteraction('ui');
    this.diorama.setTimeOfDay(tod);
    this.updateAtmosphere();
  }

  public setSeason(season: Season): void {
    this.season = season;
    this.audio.playInteraction('ui');
    this.diorama.setSeason(season);
    this.updateAtmosphere();
    this.pushHudSnapshot(true);
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public setInspectPose(x: number, z: number, yaw: number, pitch = 0, mode: CameraMode = 'first'): void {
    this.playerPos.set(x, getBlueprintFloorHeight(x, z), z);
    this.playerYaw = yaw;
    this.camYaw = yaw;
    this.camPitch = pitch;
    this.cameraMode = mode;
    this.character.root.visible = mode !== 'first';
    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerYaw;
    this.updateCutawayWalls(true);
    this.stepCamera(1.0);
    this.diorama.update(this.elapsed, 1.0);
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  private updateCutawayWalls(force: boolean): void {
    let vis: { roof: boolean; north: boolean; south: boolean; east: boolean; west: boolean };

    if (this.cameraMode !== 'isometric') {
      vis = { roof: true, north: true, south: true, east: true, west: true };
    } else if (this.cutawayMode === 'full') {
      vis = { roof: false, north: true, south: true, east: true, west: true };
    } else {
      const cut = getCutawaySidesForAzimuth(this.isoYaw);
      vis = {
        roof: false,
        north: !cut.north,
        south: !cut.south,
        east: !cut.east,
        west: !cut.west,
      };
    }

    const key = `${vis.roof ? 1 : 0}${vis.north ? 1 : 0}${vis.south ? 1 : 0}${vis.east ? 1 : 0}${vis.west ? 1 : 0}`;
    if (!force && key === this.lastCutawayKey) return;
    this.lastCutawayKey = key;
    this.diorama.setCutawayVisibility(vis);
  }

  private updateAtmosphere(): void {
    const isEvening = this.timeOfDay === 'evening';
    const isWinter = this.season === 'winter';
    const bg = this.scene.background as THREE.Color;
    const fog = this.scene.fog as THREE.FogExp2;

    if (isEvening && isWinter) {
      // Deep indigo winter dusk so warm glowing interior lights feel truly cozy
      const skyHex = 0x131d31;
      bg.setHex(skyHex);
      fog.color.setHex(skyHex);
      fog.density = 0.018;
      this.sunLight.color.setHex(0x6d98d6);
      this.sunLight.intensity = 0.24;
      this.sunLight.position.set(-14, 12, 16);
      this.hemiLight.color.setHex(0x3b5685);
      this.hemiLight.groundColor.setHex(0x1f2b3f);
      this.hemiLight.intensity = 0.34;
      this.rimLight.color.setHex(0x78a8e8);
      this.rimLight.intensity = 0.18;
      this.renderer.toneMappingExposure = 0.98;
    } else if (isEvening && !isWinter) {
      // Cozy amber twilight evening
      const skyHex = 0x1a2236;
      bg.setHex(skyHex);
      fog.color.setHex(skyHex);
      fog.density = 0.017;
      this.sunLight.color.setHex(0xff9c5c);
      this.sunLight.intensity = 0.32;
      this.sunLight.position.set(-16, 10, 14);
      this.hemiLight.color.setHex(0x4a5e8f);
      this.hemiLight.groundColor.setHex(0x28211b);
      this.hemiLight.intensity = 0.32;
      this.rimLight.color.setHex(0x88a8d8);
      this.rimLight.intensity = 0.18;
      this.renderer.toneMappingExposure = 0.98;
    } else if (!isEvening && isWinter) {
      // Bright frosty winter afternoon with pale azure sky
      const skyHex = 0xd2e4f4;
      bg.setHex(skyHex);
      fog.color.setHex(skyHex);
      fog.density = 0.012;
      this.sunLight.color.setHex(0xfff5e6);
      this.sunLight.intensity = 1.48;
      this.sunLight.position.set(14, 18, 16);
      this.hemiLight.color.setHex(0xd8ecff);
      this.hemiLight.groundColor.setHex(0x94a8bd);
      this.hemiLight.intensity = 1.0;
      this.rimLight.color.setHex(0xb8dcff);
      this.rimLight.intensity = 0.55;
      this.renderer.toneMappingExposure = 1.02;
    } else {
      // Warm sunlit summer afternoon
      const skyHex = 0xc2dced;
      bg.setHex(skyHex);
      fog.color.setHex(skyHex);
      fog.density = 0.012;
      this.sunLight.color.setHex(0xffefd0);
      this.sunLight.intensity = 1.54;
      this.sunLight.position.set(16, 22, 14);
      this.hemiLight.color.setHex(0xd2e8fa);
      this.hemiLight.groundColor.setHex(0x7c725e);
      this.hemiLight.intensity = 0.9;
      this.rimLight.color.setHex(0xb8d7f5);
      this.rimLight.intensity = 0.45;
      this.renderer.toneMappingExposure = 1.06;
    }
  }

  private getNearbyHotspot(): HotspotInfo | null {
    let best: HotspotInfo | null = null;
    let bestDist = 2.45;
    for (const hs of Object.values(this.diorama.hotspots)) {
      const d = Math.hypot(this.playerPos.x - hs.x, this.playerPos.z - hs.z);
      if (d < bestDist) {
        bestDist = d;
        best = hs;
      }
    }
    return best;
  }

  private stepMovement(dt: number): void {
    if (this.phase !== 'playing') return;

    // Keyboard camera yaw rotation (Q / E when not near hotspot)
    const rotSpeed = 1.85;
    if (this.keys.has('KeyQ')) {
      if (this.cameraMode === 'isometric') {
        this.isoYaw += rotSpeed * dt;
        this.updateCutawayWalls(false);
      } else {
        this.camYaw += rotSpeed * dt;
      }
    }
    if (this.keys.has('KeyE') && !this.eUsedForHotspot && !this.getNearbyHotspot()) {
      if (this.cameraMode === 'isometric') {
        this.isoYaw -= rotSpeed * dt;
        this.updateCutawayWalls(false);
      } else {
        this.camYaw -= rotSpeed * dt;
      }
    }

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 5.1 : 3.2;
    let moveX = 0;
    let moveZ = 0;
    let isMoving = false;

    if (forwardInput !== 0 || strafeInput !== 0) {
      const refYaw = this.cameraMode === 'isometric' ? this.isoYaw : this.camYaw;
      const fwdX = -Math.sin(refYaw);
      const fwdZ = -Math.cos(refYaw);
      const rightX = Math.cos(refYaw);
      const rightZ = -Math.sin(refYaw);

      let dirX = fwdX * forwardInput + rightX * strafeInput;
      let dirZ = fwdZ * forwardInput + rightZ * strafeInput;
      const len = Math.hypot(dirX, dirZ);
      if (len > 0.001) {
        dirX /= len;
        dirZ /= len;
        moveX = dirX * speed * dt;
        moveZ = dirZ * speed * dt;
        isMoving = true;
        const targetYaw = Math.atan2(-dirX, -dirZ);
        this.playerYaw = this.lerpAngle(this.playerYaw, targetYaw, 1 - Math.exp(-12 * dt));
      }
    } else if (this.waypointTarget) {
      const dx = this.waypointTarget.x - this.playerPos.x;
      const dz = this.waypointTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const stopDist = this.pendingHotspotId ? 1.8 : 0.22;

      if (dist <= stopDist) {
        const pending = this.pendingHotspotId;
        this.waypointTarget = null;
        this.pendingHotspotId = null;
        this.waypointRing.visible = false;
        if (pending) {
          this.triggerHotspot(pending);
        }
      } else {
        const step = Math.min(dist, speed * dt);
        const dirX = dx / dist;
        const dirZ = dz / dist;
        moveX = dirX * step;
        moveZ = dirZ * step;
        isMoving = true;
        const targetYaw = Math.atan2(-dirX, -dirZ);
        this.playerYaw = this.lerpAngle(this.playerYaw, targetYaw, 1 - Math.exp(-11 * dt));
      }
    }

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;

    if (isMoving) {
      const resolved = resolvePlayerMovement(
        { x: prevX, z: prevZ },
        { x: prevX + moveX, z: prevZ + moveZ },
        PLAYER_RADIUS,
        this.colliders,
        WORLD_BOUNDS,
      );
      this.playerPos.x = resolved.x;
      this.playerPos.z = resolved.z;

      const targetY = getBlueprintFloorHeight(resolved.x, resolved.z);
      this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, targetY, 1 - Math.exp(-16 * dt));

      const actualMoved = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
      if (this.waypointTarget && actualMoved < 0.004 * dt * 60) {
        // If walking toward a hotspot and blocked just outside a door, trigger if close enough
        if (this.pendingHotspotId) {
          const hs = this.diorama.hotspots[this.pendingHotspotId];
          if (hs && Math.hypot(this.playerPos.x - hs.x, this.playerPos.z - hs.z) <= 2.45) {
            this.triggerHotspot(this.pendingHotspotId);
          }
        }
        this.waypointTarget = null;
        this.pendingHotspotId = null;
        this.waypointRing.visible = false;
      }

      this.character.updateGait(actualMoved, true, dt);

      // Distance-synced procedural footsteps (wood indoors/terrace, snow or grass in yard)
      this.footstepAccum += actualMoved;
      if (this.footstepAccum >= 0.72) {
        this.footstepAccum = 0;
        const zone = detectZoneInBlueprint(this.playerPos.x, this.playerPos.z, this.blueprint);
        const surface =
          zone.id === 'yard' ? (this.season === 'winter' ? 'snow' : 'grass') : 'wood';
        this.audio.playFootstep(surface);
      }
    } else {
      this.character.updateGait(0, false, dt);
    }

    this.character.root.position.copy(this.playerPos);
    this.character.root.rotation.y = this.playerYaw;
  }

  private stepCamera(dt: number): void {
    const damp = 1 - Math.exp(-8.5 * dt);

    if (this.phase === 'title') {
      // Street-side architectural showcase matching Google Street View: flush red-brick garage door, wide double gates, House №12 & right neighbor
      const swing = Math.sin(this.elapsed * 0.2) * 0.24;
      const orbitAngle = -0.32 + swing;
      const radius = 18.2;
      _camDesired.set(
        -2.6 + Math.sin(orbitAngle) * radius,
        6.8 + Math.sin(this.elapsed * 0.28) * 0.3,
        4.6 + Math.cos(orbitAngle) * radius,
      );
      _camTarget.set(-2.6, 2.4, 4.6);
      this.camCurrentPos.lerp(_camDesired, 1 - Math.exp(-3.0 * dt));
      this.camCurrentLook.lerp(_camTarget, 1 - Math.exp(-3.0 * dt));
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.cameraMode === 'first') {
      _camDesired.set(this.playerPos.x, this.playerPos.y + 1.62, this.playerPos.z);
      const lookDist = 4.0;
      const horiz = Math.cos(this.camPitch) * lookDist;
      _camTarget.set(
        _camDesired.x - Math.sin(this.camYaw) * horiz,
        _camDesired.y + Math.sin(this.camPitch) * lookDist,
        _camDesired.z - Math.cos(this.camYaw) * horiz,
      );
      this.camCurrentPos.lerp(_camDesired, 1 - Math.exp(-22 * dt));
      this.camCurrentLook.lerp(_camTarget, 1 - Math.exp(-22 * dt));
    } else if (this.cameraMode === 'third') {
      const dist = 4.4;
      const pitch = THREE.MathUtils.clamp(this.camPitch, 0.08, 0.72);
      _camTarget.set(this.playerPos.x, this.playerPos.y + 1.42, this.playerPos.z);

      const offsetH = Math.cos(pitch) * dist;
      const offsetY = Math.sin(pitch) * dist + 0.52;
      _camDesired.set(
        _camTarget.x + Math.sin(this.camYaw) * offsetH,
        _camTarget.y + offsetY,
        _camTarget.z + Math.cos(this.camYaw) * offsetH,
      );

      // Wall pull-in raycast so 3rd-person camera never clips behind walls
      if (this.diorama.wallOcclusionMeshes.length > 0) {
        _v3.subVectors(_camDesired, _camTarget);
        const desiredLen = _v3.length();
        if (desiredLen > 0.1) {
          _v4.copy(_v3).divideScalar(desiredLen);
          this.wallCamRaycaster.set(_camTarget, _v4);
          this.wallCamRaycaster.far = desiredLen;
          const hits = this.wallCamRaycaster.intersectObjects(
            this.diorama.wallOcclusionMeshes,
            false,
          );
          if (hits.length > 0) {
            const safeDist = Math.max(0.85, hits[0].distance - 0.35);
            _camDesired.copy(_camTarget).addScaledVector(_v4, safeDist);
          }
        }
      }

      this.camCurrentPos.lerp(_camDesired, damp);
      this.camCurrentLook.lerp(_camTarget, damp);
    } else {
      // Isometric / The Sims cutaway diorama overview centered smoothly over House 12
      const focusX = THREE.MathUtils.lerp(this.playerPos.x, -0.4, 0.52);
      const focusZ = THREE.MathUtils.lerp(this.playerPos.z, 0.2, 0.52);
      _camTarget.set(focusX, this.playerPos.y + 0.45, focusZ);
      const pitch = 0.85;
      const horiz = Math.cos(pitch) * this.isoZoom;
      const height = Math.sin(pitch) * this.isoZoom;
      _camDesired.set(
        _camTarget.x + Math.sin(this.isoYaw) * horiz,
        _camTarget.y + height,
        _camTarget.z + Math.cos(this.isoYaw) * horiz,
      );
      this.camCurrentPos.lerp(_camDesired, damp);
      this.camCurrentLook.lerp(_camTarget, damp);
    }

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private pushHudSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 140) return;
    this.lastHudPush = now;

    const zone = detectZoneInBlueprint(this.playerPos.x, this.playerPos.z, this.blueprint);
    const nearby = this.getNearbyHotspot();
    const hovered = this.hoveredHotspotId ? (this.diorama.hotspots[this.hoveredHotspotId] ?? null) : null;
    const hotspotsList = Object.values(this.diorama.hotspots).map((h) => ({ ...h }));

    const fireOn = Boolean(this.diorama.hotspots.fireplace?.active);
    const fountainOn = Boolean(this.diorama.hotspots.fountain?.active);
    this.audio.updateAmbience(zone.isIndoor, this.season, fireOn, fountainOn);

    this.callbacks.onHudUpdate({
      zoneId: zone.id,
      zoneName: zone.name,
      isIndoor: zone.isIndoor,
      nearbyHotspot: nearby ? { ...nearby } : null,
      hoveredHotspot: hovered ? { ...hovered } : null,
      hotspots: hotspotsList,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  // Mandatory software-WebGL pacing helper from threejs skill
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.phase !== 'paused') {
      this.elapsed += dt;
      this.stepMovement(dt);
      this.stepCamera(dt);
      this.diorama.update(this.elapsed, dt);
      if (this.waypointRing.visible) {
        const s = 0.92 + Math.sin(this.elapsed * 5.5) * 0.12;
        this.waypointRing.scale.setScalar(s);
      }
      this.pushHudSnapshot(false);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    // Dispose character geometries & materials (textures handled via this.textures.dispose())
    const disposedMats = new Set<THREE.Material>();
    this.character.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      }
    });

    this.waypointRing.geometry.dispose();
    (this.waypointRing.material as THREE.Material).dispose();
    this.scene.environment?.dispose();
    this.scene.environment = null;

    this.diorama.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}

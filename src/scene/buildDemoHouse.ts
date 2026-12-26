import * as THREE from 'three';
import { CUTAWAY_HEIGHT, HOUSE_FLOOR_Y, WALL_HEIGHT } from '../game/blueprint';
import type {
  FloorStyle,
  HotspotInfo,
  HouseBlueprint,
  Season,
  TimeOfDay,
} from '../game/types';
import type { ProceduralTextureSet } from './textures';

export interface CutawayVisibility {
  roof: boolean;
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
}

export interface DioramaHouseScene {
  root: THREE.Group;
  walkableMeshes: THREE.Object3D[];
  wallOcclusionMeshes: THREE.Object3D[];
  hotspotHitboxes: THREE.Mesh[];
  hotspots: Record<string, HotspotInfo>;
  doorOpenState: Record<string, boolean>;
  setHotspotActive: (id: string, active: boolean, snap?: boolean) => void;
  setCutawayVisibility: (vis: CutawayVisibility) => void;
  setSeason: (season: Season) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

type WallSide = 'north' | 'south' | 'east' | 'west' | 'interior';

/**
 * Builds the complete stylized 3D diorama of the user's real house:
 * ул. Центральная 2-я, д. 12 (1st floor — all 10 rooms/zones + 2nd-floor exterior shell + yard).
 */
export function buildDioramaHouse(
  blueprint: HouseBlueprint,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): DioramaHouseScene {
  const root = new THREE.Group();
  root.name = 'House12Diorama';

  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];

  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };

  // Upper 2nd floor + roof group (cleanly hidden in Isometric mode!)
  const roofGroup = new THREE.Group();
  roofGroup.name = 'SecondFloorAndRoof';
  root.add(roofGroup);

  const snowRoofGroup = new THREE.Group();
  snowRoofGroup.name = 'SnowRoofCaps';
  snowRoofGroup.visible = true;
  roofGroup.add(snowRoofGroup);

  const cutawayUpper: Record<WallSide, THREE.Group> = {
    north: new THREE.Group(),
    south: new THREE.Group(),
    east: new THREE.Group(),
    west: new THREE.Group(),
    interior: new THREE.Group(),
  };
  const cutawayCaps: Record<WallSide, THREE.Group> = {
    north: new THREE.Group(),
    south: new THREE.Group(),
    east: new THREE.Group(),
    west: new THREE.Group(),
    interior: new THREE.Group(),
  };
  (Object.values(cutawayUpper) as THREE.Group[]).forEach((g) => root.add(g));
  (Object.values(cutawayCaps) as THREE.Group[]).forEach((g) => {
    g.visible = false;
    root.add(g);
  });

  const walkableMeshes: THREE.Object3D[] = [];
  const wallOcclusionMeshes: THREE.Object3D[] = [];
  const hotspotHitboxes: THREE.Mesh[] = [];

  // =========================================================================
  // SHARED ARCHITECTURAL MATERIALS (House №12 Palette)
  // =========================================================================
  const whiteBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(blueprint.exteriorWallColor),
      map: textures.whiteBrickMap,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const redBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.redBrickMap,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const tanBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tanBrickMap,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.plinthMap,
      roughness: 0.56,
      metalness: 0.24,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(blueprint.trimColor),
      roughness: 0.62,
      metalness: 0.08,
    }),
  );
  const whitePvcMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.35, metalness: 0.05 }),
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(blueprint.roofColor),
      map: textures.roofMap,
      roughness: 0.68,
      metalness: 0.16,
    }),
  );
  const fasciaBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8ea7b6, roughness: 0.55, metalness: 0.14 }),
  );
  const cutCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x34312d, roughness: 0.9 }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0f6fc,
      map: textures.snowMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const grassGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grassMap,
      roughness: 0.92,
    }),
  );
  const walkwayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb7bec6, roughness: 0.84 }),
  );
  const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe6f2, roughness: 0.95 }));
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6c381a, roughness: 0.44, metalness: 0.05 }),
  );
  const warmWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b5a2b, roughness: 0.5, metalness: 0.04 }),
  );
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2a17, roughness: 0.45, metalness: 0.05 }),
  );
  const darkDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c1f1a, roughness: 0.46, metalness: 0.18 }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd2ac5e, roughness: 0.28, metalness: 0.85 }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8cfd6, roughness: 0.24, metalness: 0.84 }),
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce6ee, roughness: 0.12, metalness: 0.88 }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.36, metalness: 0.72 }),
  );
  const curtainSheerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f0e1,
      roughness: 0.92,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd8eef7,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.3 : 0.36,
      depthWrite: false,
    }),
  );
  const greyFenceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.greyFenceMap,
      roughness: 0.56,
      metalness: 0.36,
    }),
  );
  const polyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe3de,
      map: textures.polycarbonateMap,
      roughness: 0.42,
      metalness: 0.08,
      transparent: true,
      opacity: 0.84,
    }),
  );
  const porchTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.porchTileMap,
      roughness: 0.62,
    }),
  );
  const gateMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b241d, roughness: 0.52, metalness: 0.45 }),
  );
  const swingYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc99c2c, roughness: 0.48, metalness: 0.38 }),
  );
  const barrelGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e6b3a, roughness: 0.46, metalness: 0.3 }),
  );
  const sledBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f4899, roughness: 0.4 }),
  );
  const yardSnowGroup = new THREE.Group();
  root.add(yardSnowGroup);

  const getRoomFloorMat = (style: FloorStyle, roomId: string): THREE.MeshStandardMaterial => {
    if (roomId === 'bathroom') {
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: textures.bathFloorDiagMap,
          roughness: 0.36,
          metalness: 0.06,
        }),
      );
    }
    if (roomId === 'toilet') {
      const tFloorTex = textures.toiletFloorMap.clone();
      tFloorTex.needsUpdate = true;
      tFloorTex.repeat.set(0.85, 0.85);
      ownedTextures.push(tFloorTex);
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tFloorTex,
          roughness: 0.34,
          metalness: 0.05,
        }),
      );
    }
    if (roomId === 'predbannik') {
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: textures.predbannikTileMap,
          roughness: 0.42,
          metalness: 0.04,
        }),
      );
    }
    if (style === 'tile') {
      return trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.tileMap, roughness: 0.45 }),
      );
    }
    if (style === 'parquet') {
      return trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.parquetMap, roughness: 0.52 }),
      );
    }
    if (style === 'laminate') {
      return trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.laminateMap, roughness: 0.5 }),
      );
    }
    if (style === 'carpet') {
      return trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.carpetMap, roughness: 0.95 }),
      );
    }
    // Signature glossy reddish-amber wood planks throughout House №12!
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.amberPlankMap,
        roughness: 0.34,
        metalness: 0.05,
      }),
    );
  };

  // =========================================================================
  // 1. REAL YARD, RED FENCE & GATES, RED-BRICK GARAGE, GREENHOUSE & SWING
  //    Faithfully matched 1-to-1 to IMG_5515 .. IMG_5524!
  // =========================================================================
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), snowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  walkableMeshes.push(ground);

  const hillCoords: [number, number, number, number][] = [
    [-34, -34, 20, 4.2],
    [28, -32, 22, 4.8],
    [38, 8, 19, 3.8],
    [-38, 12, 18, 3.5],
    [26, 36, 22, 3.6],
    [-26, 34, 19, 3.2],
  ];
  for (const [hx, hz, hr, hh] of hillCoords) {
    const hill = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(hr, 16, 10)), hillMat);
    hill.scale.set(1.2, hh / hr, 1.0);
    hill.position.set(hx, -hh * 0.28, hz);
    root.add(hill);
  }

  // Continuous paved/snowy wider driveway from front gates past flush garage, porch, tambur & into garden
  const drivewayPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.05, 14.8)), walkwayMat);
  drivewayPath.position.set(-7.15, 0.025, 5.4);
  drivewayPath.receiveShadow = true;
  root.add(drivewayPath);
  walkableMeshes.push(drivewayPath);

  // Weathered concrete road slabs outside the front red-brick fence & garage (image_54ab565f.png!)
  const roadSlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9fa5aa, roughness: 0.9 }));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 0.04, 2.65)), roadSlabMat);
      slab.position.set(-11.8 + col * 3.92, 0.02, 14.4 + row * 2.82);
      slab.receiveShadow = true;
      root.add(slab);
    }
  }

  const gardenPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.05, 16.4)), walkwayMat);
  gardenPath.position.set(-7.95, 0.025, -10.0);
  gardenPath.receiveShadow = true;
  root.add(gardenPath);
  walkableMeshes.push(gardenPath);

  const patioBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.05, 3.2)), walkwayMat);
  patioBack.position.set(-5.8, 0.025, -7.2);
  patioBack.receiveShadow = true;
  root.add(patioBack);
  walkableMeshes.push(patioBack);

  // Scalloped dark border edging along the left snowy garden lawn behind garage (IMG_5521, IMG_5531)
  const pathBorder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 12.6)), trimMat);
  pathBorder.position.set(-8.86, 0.12, -7.6);
  root.add(pathBorder);

  // Low concrete front garden curb next to brick pallet stack (shifted South for z=9.20 facade)
  const frontCurbA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.28, 2.6)), walkwayMat);
  frontCurbA.position.set(-4.62, 0.14, 11.05);
  const frontCurbB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.28, 0.18)), walkwayMat);
  frontCurbB.position.set(-1.85, 0.14, 11.65);
  root.add(frontCurbA, frontCurbB);

  // --- FRONT RED-BRICK FENCE, WIDE DOUBLE DRIVEWAY GATES & WICKET DOOR (image_54ab565f.png, IMG_5530, z = 12.8) ---
  const addFencePillar = (px: number, pz: number, h = 2.25) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, h, 0.46)), redBrickMat);
    p.position.set(px, h / 2, pz);
    p.castShadow = true;
    root.add(p);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.12, 0.56)), walkwayMat);
    cap.position.set(px, h + 0.06, pz);
    root.add(cap);
    const sCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.1, 0.52)), snowMat);
    sCap.position.set(px, h + 0.15, pz);
    yardSnowGroup.add(sCap);
  };

  // Pillars flanking wide double driveway gates (-9.18 .. -4.88), wicket door (-4.88 .. -3.62), and front garden fence
  addFencePillar(-13.6, 12.8, 2.2);
  addFencePillar(-9.18, 12.8, 2.48);
  addFencePillar(-4.88, 12.8, 2.48);
  addFencePillar(-3.62, 12.8, 2.48);
  addFencePillar(-1.1, 12.8, 2.2);
  addFencePillar(1.45, 12.8, 2.2);
  addFencePillar(4.0, 12.8, 2.2);
  addFencePillar(6.5, 12.8, 2.2);

  // Short red-brick connector wall between flush garage & left gate pillar + full right garden fence span
  const fenceGarageConn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 1.98, 0.3)), redBrickMat);
  fenceGarageConn.position.set(-9.42, 0.99, 12.8);
  const fenceRightSpan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.0, 1.95, 0.28)), redBrickMat);
  fenceRightSpan.position.set(1.5, 0.975, 12.8);
  fenceRightSpan.castShadow = true;
  root.add(fenceGarageConn, fenceRightSpan);

  // WIDE Double Dark-Brown Metal Driveway Gates (width = 3.88m, X: [-8.95, -5.08], IMG_5530 & Street View!)
  const gateLeafL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.92, 0.08)), gateMetalMat);
  gateLeafL.position.set(-7.98, 1.04, 12.8);
  const gateLeafR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.92, 0.08)), gateMetalMat);
  gateLeafR.position.set(-6.04, 1.04, 12.8);
  const gateSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.15, 0.12)), darkMetalMat);
  gateSeam.position.set(-7.01, 1.15, 12.8);
  const gateLatchBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.08, 0.14)), darkMetalMat);
  gateLatchBar.position.set(-7.01, 1.18, 12.73);
  const gateTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.86, 0.06, 0.08)), darkMetalMat);
  gateTopRail.position.set(-7.01, 2.02, 12.8);
  const gateArchRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.86, 0.05, 0.08)), darkMetalMat);
  gateArchRail.position.set(-7.01, 2.34, 12.8);
  root.add(gateLeafL, gateLeafR, gateSeam, gateLatchBar, gateTopRail, gateArchRail);
  for (let gx = -8.84; gx <= -5.18; gx += 0.24) {
    const archLift = Math.max(0, 1 - Math.pow((gx + 7.01) / 1.95, 2)) * 0.22;
    const barH = 0.34 + archLift;
    const spear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.016, barH, 6)), darkMetalMat);
    spear.position.set(gx, 2.02 + barH / 2, 12.8);
    root.add(spear);
  }
  // Vertical ribbed shadow strips across both wide gate leaves
  for (let gx = -8.8; gx <= -5.2; gx += 0.32) {
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 1.88, 0.1)), darkMetalMat);
    rib.position.set(gx, 1.04, 12.8);
    root.add(rib);
  }

  // Pedestrian Metal Wicket Door (калитка, X: [-4.65, -3.85]) with decorative top & mailbox (IMG_5530!)
  const wicketDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.92, 0.08)), gateMetalMat);
  wicketDoor.position.set(-4.25, 1.04, 12.8);
  const wicketTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.05, 0.08)), darkMetalMat);
  wicketTop.position.set(-4.25, 2.28, 12.8);
  const mailbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.12)), darkMetalMat);
  mailbox.position.set(-4.35, 1.48, 12.72);
  root.add(wicketDoor, wicketTop, mailbox);
  for (let wx = -4.58; wx <= -3.92; wx += 0.2) {
    const wBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.32, 6)), darkMetalMat);
    wBar.position.set(wx, 2.12, 12.8);
    root.add(wBar);
  }

  // Concrete utility pole with crossarms at front-right corner (image_54ab565f.png!)
  const powerPole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 7.6, 0.26)), walkwayMat);
  powerPole.position.set(6.05, 3.8, 13.15);
  const poleArm1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), darkMetalMat);
  poleArm1.position.set(6.05, 6.9, 13.15);
  const poleArm2 = poleArm1.clone();
  poleArm2.position.y = 6.35;
  root.add(powerPole, poleArm1, poleArm2);

  // --- FULL-LENGTH RED-BRICK GARAGE FLUSH WITH FRONT FENCE + STREET GARAGE DOOR (image_54ab565f.png, IMG_5530, IMG_5521) ---
  // X: [-13.4, -9.6], Z: [-1.2, +12.8]
  const garageGrp = new THREE.Group();
  const garageBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.65, 14.0)), redBrickMat);
  garageBody.position.set(-11.5, 1.325, 5.8);
  garageBody.castShadow = true;
  garageBody.receiveShadow = true;
  garageGrp.add(garageBody);

  // Street-facing (+Z = 12.82) wide brown sectional garage door recessed into red-brick front facade (image_54ab565f.png!)
  const gDoorRecess = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 2.22, 0.12)), darkMetalMat);
  gDoorRecess.position.set(-11.5, 1.12, 12.79);
  const gStreetDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 2.12, 0.08)), gateMetalMat);
  gStreetDoor.position.set(-11.5, 1.1, 12.83);
  garageGrp.add(gDoorRecess, gStreetDoor);
  for (let sy = 0.45; sy <= 1.85; sy += 0.44) {
    const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.56, 0.025, 0.1)), darkMetalMat);
    seam.position.set(-11.5, sy, 12.84);
    garageGrp.add(seam);
  }

  // Gable triangle walls on front (+Z = 12.8) & back (-Z = -1.2) ends of garage
  const gGableShape = new THREE.Shape();
  gGableShape.moveTo(-1.92, 0);
  gGableShape.lineTo(1.92, 0);
  gGableShape.lineTo(0, 1.58);
  gGableShape.closePath();
  const gGableGeo = trackGeo(new THREE.ExtrudeGeometry(gGableShape, { depth: 0.26, bevelEnabled: false }));
  const gBackGable = new THREE.Mesh(gGableGeo, redBrickMat);
  gBackGable.position.set(-11.5, 2.65, -1.22);
  const gFrontGable = new THREE.Mesh(gGableGeo, redBrickMat);
  gFrontGable.position.set(-11.5, 2.65, 12.56);
  garageGrp.add(gBackGable, gFrontGable);

  // Pitched two-slope garage roof + crisp white gable fascia trim + snow caps (image_54ab565f.png!)
  const gRoofL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.14, 14.55)), roofMat);
  gRoofL.position.set(-12.56, 3.4, 5.8);
  gRoofL.rotation.z = 0.65;
  const gRoofR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.14, 14.55)), roofMat);
  gRoofR.position.set(-10.44, 3.4, 5.8);
  gRoofR.rotation.z = -0.65;
  const gFasciaFL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.78, 0.16, 0.08)), whitePvcMat);
  gFasciaFL.position.set(-12.56, 3.36, 13.06);
  gFasciaFL.rotation.z = 0.65;
  const gFasciaFR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.78, 0.16, 0.08)), whitePvcMat);
  gFasciaFR.position.set(-10.44, 3.36, 13.06);
  gFasciaFR.rotation.z = -0.65;
  garageGrp.add(gRoofL, gRoofR, gFasciaFL, gFasciaFR);

  const gSnowL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 14.6)), snowMat);
  gSnowL.position.set(-12.56, 3.52, 5.8);
  gSnowL.rotation.z = 0.65;
  const gSnowR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 14.6)), snowMat);
  gSnowR.position.set(-10.44, 3.52, 5.8);
  gSnowR.rotation.z = -0.65;
  yardSnowGroup.add(gSnowL, gSnowR);

  // Driveway-facing (+X = -9.6) 3 small high windows + horizontal wooden ladder (IMG_5530!)
  for (const wz of [7.6, 4.4, 1.4]) {
    const gWinFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.44, 0.72)), darkMetalMat);
    gWinFrame.position.set(-9.59, 2.02, wz);
    const gWinPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.34, 0.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.25 })),
    );
    gWinPane.position.set(-9.58, 2.02, wz);
    garageGrp.add(gWinFrame, gWinPane);
  }
  // Wooden ladder mounted horizontally on red-brick garage wall (IMG_5530!)
  const ladRailTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 4.4)), warmWoodMat);
  ladRailTop.position.set(-9.55, 1.56, 6.2);
  const ladRailBot = ladRailTop.clone();
  ladRailBot.position.y = 1.1;
  garageGrp.add(ladRailTop, ladRailBot);
  for (let lz = 4.2; lz <= 8.2; lz += 0.44) {
    const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.48, 0.045)), warmWoodMat);
    rung.position.set(-9.55, 1.33, lz);
    garageGrp.add(rung);
  }
  // Silver metal storage box + blue tarp & snow cap near rear corner + logs + snow-covered tarp (IMG_5530!)
  const silverBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.78, 1.45)), chromeMat);
  silverBox.position.set(-9.2, 0.39, 0.85);
  const silverBoxTarp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.14, 1.5)), sledBlueMat);
  silverBoxTarp.position.set(-9.2, 0.82, 0.85);
  const silverBoxSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.18, 1.52)), snowMat);
  silverBoxSnow.position.set(-9.2, 0.96, 0.85);
  const pipeStack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.42, 2.1)), darkWoodMat);
  pipeStack.position.set(-9.25, 0.21, 3.05);
  const pipeSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.16, 2.15)), snowMat);
  pipeSnow.position.set(-9.25, 0.48, 3.05);
  const tarpPile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.72, 3.2)), darkMetalMat);
  tarpPile.position.set(-9.2, 0.36, 6.6);
  const tarpSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.22, 3.26)), snowMat);
  tarpSnow.position.set(-9.2, 0.8, 6.6);
  garageGrp.add(silverBox, silverBoxTarp, pipeStack, tarpPile);
  yardSnowGroup.add(silverBoxSnow, pipeSnow, tarpSnow);

  // Back gable end (-Z = -1.2) of garage: grey metal door, square window, attic window & tarped red snowblower (IMG_5521, IMG_5531!)
  const gBackDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.88, 1.95, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x6f7478, roughness: 0.48, metalness: 0.35 })),
  );
  gBackDoor.position.set(-10.55, 0.98, -1.22);
  const gBackWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.86, 0.86, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.25 })),
  );
  gBackWin.position.set(-12.18, 1.38, -1.22);
  const gBackSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.07, 0.14)), whitePvcMat);
  gBackSill.position.set(-12.18, 0.92, -1.24);
  const gAtticWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.25 })),
  );
  gAtticWin.position.set(-11.5, 3.26, -1.24);
  garageGrp.add(gBackDoor, gBackWin, gBackSill, gAtticWin);
  root.add(garageGrp);

  // --- ICONIC FRONT BRICK PALLET STACK WITH SNOW CAP & LEANING SHOVEL (shifted South for z=9.20 facade) ---
  const stackBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.96, 0.96)), tanBrickMat);
  stackBody.position.set(-3.82, 0.48, 10.85);
  stackBody.castShadow = true;
  const stackSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.12, 1.0)), snowMat);
  stackSnow.position.set(-3.82, 1.0, 10.85);
  const shovelHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.48, 8)), warmWoodMat);
  shovelHandle.position.set(-3.55, 0.74, 11.4);
  shovelHandle.rotation.x = -0.14;
  const shovelBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.03)), darkMetalMat);
  shovelBlade.position.set(-3.55, 0.14, 11.5);
  shovelBlade.rotation.x = -0.14;
  root.add(stackBody, shovelHandle, shovelBlade);
  yardSnowGroup.add(stackSnow);

  // --- LEFT BACKYARD POLYCARBONATE GREENHOUSE / ПАРНИК MOVED BACK TO SWING LEVEL (IMG_5531, IMG_5533) ---
  // X: [-13.15, -9.85], Z: [-14.8, -8.2] — clean snow directly in front of greenhouse!
  const ghGrp = new THREE.Group();
  const ghWalls = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 1.88, 6.6)), polyMat);
  ghWalls.position.set(-11.5, 0.94, -11.5);
  const ghRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.12, 6.75)), polyMat);
  ghRoof.position.set(-11.5, 2.04, -11.5);
  ghRoof.rotation.z = -0.18;
  const ghSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.54, 0.28, 6.8)), snowMat);
  ghSnow.position.set(-11.5, 2.22, -11.5);
  ghSnow.rotation.z = -0.18;
  const ghDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 1.66, 0.06)), darkMetalMat);
  ghDoor.position.set(-10.95, 0.85, -8.18);
  // Structural vertical metal ribs on greenhouse
  for (let gz = -14.7; gz <= -8.3; gz += 1.6) {
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.9, 0.05)), darkMetalMat);
    rib.position.set(-9.84, 0.95, gz);
    ghGrp.add(rib);
  }
  ghGrp.add(ghWalls, ghRoof, ghDoor);
  root.add(ghGrp);
  yardSnowGroup.add(ghSnow);

  // --- HORIZONTAL RUSTY WATER TANK + RACK + LADDER + GREY OUTDOOR TOILET ALONG LEFT FENCE (IMG_5532!) ---
  // Aligned parallel to LEFT wrought-iron fence (x = -13.6) immediately behind left greenhouse, facing +X into garden!
  const rustyTankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.78, metalness: 0.45 }),
  );
  const showerGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x73787d, roughness: 0.52, metalness: 0.34 }),
  );
  const tankGrp = new THREE.Group();
  // Sturdy 2-tier steel support rack running along Z (X: [-13.35, -12.15], Z: [-17.05, -14.95])
  for (const lx of [-13.32, -12.18]) {
    for (const lz of [-17.02, -16.0, -14.98]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 1.68, 0.07)), rustyTankMat);
      post.position.set(lx, 0.84, lz);
      tankGrp.add(post);
    }
  }
  const rackTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.08, 2.16)), rustyTankMat);
  rackTop.position.set(-12.75, 1.62, -16.0);
  const rackMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.06, 2.1)), rustyTankMat);
  rackMid.position.set(-12.75, 0.95, -16.0);
  tankGrp.add(rackTop, rackMid);
  // Firewood logs stacked on middle shelf facing +X toward the garden (IMG_5532!)
  for (let i = 0; i < 6; i++) {
    const log = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.86, 7)), warmWoodMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(-12.72, 1.06 + (i % 2) * 0.08, -16.58 + i * 0.16);
    tankGrp.add(log);
  }
  // LARGE HORIZONTAL RUSTY CYLINDRICAL WATER TANK ON TOP oriented along Z (parallel to left fence!)
  const waterTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 2.24, 18)), rustyTankMat);
  waterTank.rotation.x = Math.PI / 2;
  waterTank.position.set(-12.75, 2.24, -16.0);
  waterTank.castShadow = true;
  tankGrp.add(waterTank);
  const tankSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.18, 2.12)), snowMat);
  tankSnow.position.set(-12.75, 2.86, -16.0);
  yardSnowGroup.add(tankSnow);
  // Vertical dark metal ladder mounted on the +X (garden-facing) side of rack & tank (IMG_5532!)
  for (const rz of [-15.92, -15.38]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 3.18, 8)), darkMetalMat);
    rail.position.set(-12.11, 1.59, rz);
    tankGrp.add(rail);
  }
  for (let ry = 0.34; ry <= 2.94; ry += 0.37) {
    const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 6)), darkMetalMat);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(-12.11, ry, -15.65);
    tankGrp.add(rung);
  }
  // Tall narrow grey metal outdoor toilet cabin right behind tank in back-left corner, door facing +X into garden (IMG_5532!)
  const showerBooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 2.28, 0.92)), showerGreyMat);
  showerBooth.position.set(-12.82, 1.14, -17.62);
  showerBooth.castShadow = true;
  const showerDoorTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.08, 0.72)), darkMetalMat);
  showerDoorTrim.position.set(-12.33, 1.08, -17.62);
  const showerDoorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 2.0, 0.64)), showerGreyMat);
  showerDoorPanel.position.set(-12.32, 1.08, -17.62);
  const showerHandle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 7, 7)), darkMetalMat);
  showerHandle.position.set(-12.28, 1.06, -17.38);
  const showerSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.16, 0.98)), snowMat);
  showerSnow.position.set(-12.82, 2.34, -17.62);
  tankGrp.add(showerBooth, showerDoorTrim, showerDoorPanel, showerHandle);
  yardSnowGroup.add(showerSnow);
  root.add(tankGrp);

  // --- CLEAN YELLOW BARE A-FRAME BACKYARD SWING (IMG_5535 — SHIFTED CLOSER TO GARDEN CLEAR OF VERANDA DOOR!) ---
  // House-side (+Z) feet start at z = -7.48 right at the left edge of the white veranda door; garden-side (-Z) feet reach z = -8.76!
  const swingGrp = new THREE.Group();
  swingGrp.position.set(-5.82, 0, -8.12);
  const swingTopH = 2.34;
  const swingHalfSpanZ = 0.64;
  const swingLegLen = Math.hypot(swingTopH, swingHalfSpanZ);
  const swingTilt = Math.atan2(swingHalfSpanZ, swingTopH);
  const addSwingLeg = (lx: number, zSign: 1 | -1) => {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.032, swingLegLen, 8)),
      swingYellowMat,
    );
    leg.position.set(lx, swingTopH / 2, (zSign * swingHalfSpanZ) / 2);
    leg.rotation.x = -zSign * swingTilt;
    leg.castShadow = true;
    swingGrp.add(leg);
  };
  addSwingLeg(-0.72, 1);
  addSwingLeg(-0.72, -1);
  addSwingLeg(0.72, 1);
  addSwingLeg(0.72, -1);

  // Authentic yellow triangular apex gusset plates & bottom ground runner bar (IMG_5535!)
  for (const gx of [-0.72, 0.72]) {
    const gusset = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.036, 3)), swingYellowMat);
    gusset.position.set(gx, swingTopH - 0.11, 0);
    gusset.rotation.z = Math.PI / 2;
    gusset.rotation.x = -Math.PI / 2;
    swingGrp.add(gusset);
  }
  const swingBaseTie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.04, 1.38)), darkMetalMat);
  swingBaseTie.position.set(-0.72, 0.025, 0);
  swingGrp.add(swingBaseTie);

  const swingTopBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.56, 8)), swingYellowMat);
  swingTopBar.position.set(0, swingTopH, 0);
  swingTopBar.rotation.z = Math.PI / 2;
  swingTopBar.castShadow = true;
  swingGrp.add(swingTopBar);
  // Subtle bare winter hanging eyelets under top bar (seat removed for winter!)
  for (const hx of [-0.38, 0.38]) {
    const hook = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.009, 6, 12)), darkMetalMat);
    hook.position.set(hx, swingTopH - 0.055, 0);
    swingGrp.add(hook);
  }
  root.add(swingGrp);

  // --- RIGHT BACKYARD GREENHOUSE / SHED (ПРАВЫЙ ПАРНИК) + BARE APPLE TREE & 3 BUSH RINGS (IMG_5533, IMG_5534!) ---
  const rightGhGrp = new THREE.Group();
  const rightGhBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 1.92, 5.4)), polyMat);
  rightGhBody.position.set(4.9, 0.96, -11.6);
  const rightGhRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.92, 0.12, 5.55)), polyMat);
  rightGhRoof.position.set(4.9, 2.04, -11.6);
  rightGhRoof.rotation.z = 0.16;
  const rightGhSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.98, 0.22, 5.6)), snowMat);
  rightGhSnow.position.set(4.9, 2.2, -11.6);
  rightGhSnow.rotation.z = 0.16;
  const rightGhDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 1.66, 0.06)), darkMetalMat);
  rightGhDoor.position.set(4.4, 0.85, -8.88);
  for (let rz = -14.2; rz <= -9.0; rz += 1.3) {
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.94, 0.05)), darkMetalMat);
    rib.position.set(3.52, 0.97, rz);
    rightGhGrp.add(rib);
  }
  rightGhGrp.add(rightGhBody, rightGhRoof, rightGhDoor);
  root.add(rightGhGrp);
  yardSnowGroup.add(rightGhSnow);

  // Forked bare backyard apple tree + dark metal garden post + 3 circular bush support rings (IMG_5533, IMG_5534!)
  const appleTree = new THREE.Group();
  appleTree.position.set(1.25, 0, -12.6);
  const aTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 1.5, 8)), walnutMat);
  aTrunk.position.y = 0.75;
  const aBranchL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.09, 2.1, 7)), walnutMat);
  aBranchL.position.set(-0.55, 2.1, 0.12);
  aBranchL.rotation.z = 0.52;
  const aBranchR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.09, 2.2, 7)), walnutMat);
  aBranchR.position.set(0.45, 2.15, -0.15);
  aBranchR.rotation.z = -0.38;
  const aBranchMid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.07, 1.85, 6)), walnutMat);
  aBranchMid.position.set(0.05, 2.45, 0.35);
  aBranchMid.rotation.x = 0.35;
  appleTree.add(aTrunk, aBranchL, aBranchR, aBranchMid);
  root.add(appleTree);

  const gardenPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.45, 8)), darkMetalMat);
  gardenPost.position.set(0.45, 1.225, -11.2);
  root.add(gardenPost);

  for (const [bx, bz, ringColor] of [
    [-0.75, -10.3, 0x55595e],
    [-1.95, -11.4, 0x402a22],
    [-3.35, -12.6, 0x8f2c2c],
  ] as [number, number, number][]) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.38, 0.025, 6, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.65 })),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 0.42, bz);
    const bushCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 1.15, 7)), walnutMat);
    bushCone.position.set(bx, 0.58, bz);
    root.add(ring, bushCone);
  }

  // --- LEFT WROUGHT-IRON GARDEN FENCE (x = -13.6) & BACK GREY CORRUGATED FENCE (z = -18.2) ---
  const leftGardenFence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.45, 17.5)), gateMetalMat);
  leftGardenFence.position.set(-13.6, 0.725, -9.6);
  const leftFenceTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.48, 17.5)), darkMetalMat);
  leftFenceTopRail.position.set(-13.6, 1.65, -9.6);
  root.add(leftGardenFence, leftFenceTopRail);

  // Grey corrugated metal back fence (профлист, IMG_5524, IMG_5532)
  const backGreyFence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.4, 2.15, 0.14)), greyFenceMat);
  backGreyFence.position.set(-3.5, 1.075, -18.2);
  root.add(backGreyFence);

  // Right property fence (x = 6.5) + Exact Right Neighbor House (white brick 1st floor + red brick gable, image_54ab565f.png!)
  const rightSideFence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.0, 31.0)), greyFenceMat);
  rightSideFence.position.set(6.5, 1.0, -2.7);
  root.add(rightSideFence);

  const neighborBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 3.3, 12.6)), whiteBrickMat);
  neighborBody.position.set(10.3, 1.65, 0.6);
  const nGableShape = new THREE.Shape();
  nGableShape.moveTo(-3.1, 0);
  nGableShape.lineTo(3.1, 0);
  nGableShape.lineTo(0, 2.8);
  nGableShape.closePath();
  const nGable = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(nGableShape, { depth: 12.6, bevelEnabled: false })),
    redBrickMat,
  );
  nGable.position.set(10.3, 3.3, -5.7);
  const nRoofL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.18, 13.0)), roofMat);
  nRoofL.position.set(8.6, 4.75, 0.6);
  nRoofL.rotation.z = 0.72;
  const nRoofR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.18, 13.0)), roofMat);
  nRoofR.position.set(12.0, 4.75, 0.6);
  nRoofR.rotation.z = -0.72;
  const nSnowL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.56, 0.12, 13.06)), snowMat);
  nSnowL.position.set(8.6, 4.88, 0.6);
  nSnowL.rotation.z = 0.72;
  root.add(neighborBody, nGable, nRoofL, nRoofR);
  yardSnowGroup.add(nSnowL);

  // Across-the-street beige-brick neighbor house with RED roof & arched porch canopy (seen through gates in IMG_5530!)
  const acrossHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 5.8, 7.2)), tanBrickMat);
  acrossHouse.position.set(-7.5, 2.9, 34.5);
  const acrossRedRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2320, roughness: 0.65 }));
  const acrossRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.2, 2.8, 4)), acrossRedRoofMat);
  acrossRoof.position.set(-7.5, 7.2, 34.5);
  acrossRoof.rotation.y = Math.PI / 4;
  const acrossPorchArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 2.3, 0.8)), darkMetalMat);
  acrossPorchArch.position.set(-7.5, 1.15, 30.7);
  root.add(acrossHouse, acrossRoof, acrossPorchArch);

  // Distant neighbor houses behind back fence (realistic village horizon, IMG_5532 & IMG_5533)
  const backNeighborL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 5.2, 6.5)), tanBrickMat);
  backNeighborL.position.set(-11.5, 2.6, -25.5);
  const backNeighborLRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.6, 2.4, 4)), roofMat);
  backNeighborLRoof.position.set(-11.5, 6.4, -25.5);
  backNeighborLRoof.rotation.y = Math.PI / 4;
  const backNeighborR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 5.6, 6.8)), redBrickMat);
  backNeighborR.position.set(0.8, 2.8, -26.5);
  const backNeighborRRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.8, 2.2, 4)), roofMat);
  backNeighborRRoof.position.set(0.8, 6.7, -26.5);
  backNeighborRRoof.rotation.y = Math.PI / 4;
  root.add(backNeighborL, backNeighborLRoof, backNeighborR, backNeighborRRoof);

  // Yard trees & winter fruit trees
  const swayTrees: THREE.Object3D[] = [];
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2d5e3, roughness: 0.85 }));
  const leafLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe4eef7, roughness: 0.85 }));
  const pineLowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b6e66, roughness: 0.88 }));
  const pineUpperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce8f2, roughness: 0.88 }));

  const addTree = (x: number, z: number, scale = 1.0, pine = false) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.2 * scale, 1.8 * scale, 8)), walnutMat);
    trunk.position.y = 0.9 * scale;
    t.add(trunk);
    if (pine) {
      const c1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.25 * scale, 2.2 * scale, 8)), pineLowerMat);
      c1.position.y = 2.0 * scale;
      const c2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.9 * scale, 1.8 * scale, 8)), pineUpperMat);
      c2.position.y = 3.1 * scale;
      t.add(c1, c2);
    } else {
      const b1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.05 * scale, 1)), leafDarkMat);
      b1.position.y = 2.4 * scale;
      const b2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.8 * scale, 1)), leafLightMat);
      b2.position.set(0.45 * scale, 2.85 * scale, 0.25 * scale);
      t.add(b1, b2);
    }
    root.add(t);
    swayTrees.push(t);
  };
  addTree(-16.0, 4.2, 1.1, false);
  addTree(12.2, 10.5, 1.15, true);
  addTree(-11.8, -4.2, 0.85, false); // Fruit tree on open snowy lawn behind garage (IMG_5531!)
  addTree(-15.8, -14.5, 1.25, true);
  addTree(9.4, -15.5, 1.2, true);

  // =========================================================================
  // 2. DARK CORRUGATED FOUNDATION PLINTH, PORCH STEPS & ALL ROOM FLOORS
  // =========================================================================
  const mainPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.64, HOUSE_FLOOR_Y, 15.04)),
    plinthMat,
  );
  mainPlinth.position.set(0.1, HOUSE_FLOOR_Y / 2, 1.8);
  mainPlinth.receiveShadow = true;
  root.add(mainPlinth);

  const tamburPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.24, HOUSE_FLOOR_Y, 3.35)),
    walkwayMat,
  );
  tamburPlinth.position.set(-5.65, HOUSE_FLOOR_Y / 2, -4.02);
  root.add(tamburPlinth);

  // Open Red-Brick Porch concrete base, beige-tiled deck & 4 tiled steps with rubber mats (IMG_5520!)
  const porchBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, HOUSE_FLOOR_Y, 1.78)), walkwayMat);
  porchBase.position.set(-5.65, HOUSE_FLOOR_Y / 2, -1.52);
  porchBase.receiveShadow = true;
  root.add(porchBase);

  const porchFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.04, 1.76)), porchTileMat);
  porchFloor.position.set(-5.65, HOUSE_FLOOR_Y + 0.015, -1.52);
  porchFloor.receiveShadow = true;
  root.add(porchFloor);
  walkableMeshes.push(porchFloor);

  // Black rubber doormat on porch landing + shoe bench, blue plastic sled, green broom & doorbell (IMG_5520, IMG_5526!)
  const porchMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.02, 0.82)), darkMetalMat);
  porchMat.position.set(-5.65, HOUSE_FLOOR_Y + 0.04, -1.85);
  const porchBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.85)), darkWoodMat);
  porchBench.position.set(-4.88, HOUSE_FLOOR_Y + 0.22, -1.82);
  const blueSled = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.82, 0.46)), sledBlueMat);
  blueSled.position.set(-4.84, HOUSE_FLOOR_Y + 0.42, -1.32);
  blueSled.rotation.z = -0.22;
  // Leaning rustic broom with turquoise-green bristles resting visibly on the bottom step (IMG_5526!)
  const broomPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.019, 1.35, 7)), warmWoodMat);
  broomPole.position.set(-4.92, 0.94, -0.26);
  broomPole.rotation.z = -0.18;
  broomPole.rotation.x = -0.24;
  const broomBristles = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.115, 0.28, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d7a6f, roughness: 0.9 })),
  );
  broomBristles.position.set(-5.04, 0.34, 0.08);
  broomBristles.rotation.z = -0.18;
  broomBristles.rotation.x = -0.24;
  // White doorbell button & small plaque on white-brick porch wall left of entrance door (IMG_5526!)
  const doorbellPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.055, 0.02)), whitePvcMat);
  doorbellPlaque.position.set(-6.26, HOUSE_FLOOR_Y + 1.5, -2.27);
  const doorbellBtn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.025)), whitePvcMat);
  doorbellBtn.position.set(-6.22, HOUSE_FLOOR_Y + 1.4, -2.27);
  root.add(porchMat, porchBench, blueSled, broomPole, broomBristles, doorbellPlaque, doorbellBtn);

  // 4 beige-tiled steps with black anti-slip rubber mats descending toward front walkway
  for (let i = 0; i < 4; i++) {
    const sh = HOUSE_FLOOR_Y * ((4 - i) / 4);
    const sz = -0.5 + i * 0.29;
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, sh, 0.29)), porchTileMat);
    step.position.set(-5.65, sh / 2, sz);
    step.receiveShadow = true;
    const treadMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.016, 0.22)), darkMetalMat);
    treadMat.position.set(-5.65, sh + 0.008, sz);
    root.add(step, treadMat);
    walkableMeshes.push(step);
  }

  // Green CONSOL oil barrel on black plastic crate right beside porch steps (IMG_5520, IMG_5521!)
  const blackCrate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.38, 0.42)), darkMetalMat);
  blackCrate.position.set(-6.86, 0.19, -2.35);
  const consolBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.58, 12)), barrelGreenMat);
  consolBarrel.position.set(-6.86, 0.67, -2.35);
  root.add(blackCrate, consolBarrel);

  // Per-room floors & wall materials from blueprint.rooms
  const roomWallMats = new Map<string, THREE.MeshStandardMaterial>();
  for (const room of blueprint.rooms) {
    const rw = room.maxX - room.minX;
    const rd = room.maxZ - room.minZ;
    const cx = (room.minX + room.maxX) / 2;
    const cz = (room.minZ + room.maxZ) / 2;
    const floorY = room.id === 'back_veranda' ? 0.16 : HOUSE_FLOOR_Y;

    if (room.id === 'toilet') {
      // Exact 5-point beveled polygon floor matching P1(-2.18,-1.50) -> P2(-1.40,-0.80) so blue tile never pokes into Холл!
      const tShape = new THREE.Shape();
      tShape.moveTo(-2.18, 2.55);
      tShape.lineTo(-0.95, 2.55);
      tShape.lineTo(-0.95, 0.8);
      tShape.lineTo(-1.4, 0.8);
      tShape.lineTo(-2.18, 1.5);
      tShape.closePath();
      const tGeo = trackGeo(new THREE.ExtrudeGeometry(tShape, { depth: 0.025, bevelEnabled: false }));
      tGeo.rotateX(-Math.PI / 2);
      const tFloor = new THREE.Mesh(tGeo, getRoomFloorMat(room.floorStyle, room.id));
      tFloor.position.set(0, floorY + 0.015, 0);
      tFloor.receiveShadow = true;
      root.add(tFloor);
      walkableMeshes.push(tFloor);
    } else {
      const floorMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rw, 0.03, rd)),
        getRoomFloorMat(room.floorStyle, room.id),
      );
      const yOffset = room.id === 'bathroom' ? 0.022 : 0.01;
      floorMesh.position.set(cx, floorY + yOffset, cz);
      floorMesh.receiveShadow = true;
      root.add(floorMesh);
      walkableMeshes.push(floorMesh);
    }

    const wallMatOpts: THREE.MeshStandardMaterialParameters = {
      color: new THREE.Color(room.wallColor),
      bumpMap: textures.plasterBump,
      bumpScale: 0.01,
      roughness: 0.86,
    };
    if (room.id === 'kitchen') {
      wallMatOpts.map = textures.kitchenWallMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
    } else if (room.id === 'bathroom') {
      wallMatOpts.map = textures.bathTileMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
      wallMatOpts.roughness = 0.32;
    } else if (room.id === 'toilet') {
      wallMatOpts.map = textures.toiletTileMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
      wallMatOpts.roughness = 0.3;
    } else if (room.id === 'bedroom_green') {
      wallMatOpts.map = textures.greenBedWallMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
      wallMatOpts.roughness = 0.88;
    } else if (room.id === 'bedroom_grey') {
      wallMatOpts.map = textures.greyBedWallMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
      wallMatOpts.roughness = 0.88;
    } else if (room.id === 'living') {
      wallMatOpts.map = textures.livingWallMap;
      wallMatOpts.color = new THREE.Color('#ffffff');
      wallMatOpts.roughness = 0.88;
    }
    roomWallMats.set(room.id, trackMat(new THREE.MeshStandardMaterial(wallMatOpts)));
  }

  // =========================================================================
  // 3. DIRECTIONAL CUTAWAY WALL BUILDER, WINDOWS & DOUBLE ROUNDED ARCHES
  // =========================================================================
  const addCutawayWall = (
    side: WallSide,
    x: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    options?: { startY?: number; height?: number; noLower?: boolean },
  ) => {
    const startY = options?.startY ?? 0;
    const totalH = options?.height ?? WALL_HEIGHT;

    if (!options?.noLower && startY < CUTAWAY_HEIGHT) {
      const lowH = Math.min(CUTAWAY_HEIGHT - startY, totalH);
      const lowMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, lowH, d)), mat);
      lowMesh.position.set(x, HOUSE_FLOOR_Y + startY + lowH / 2, z);
      lowMesh.castShadow = true;
      lowMesh.receiveShadow = true;
      root.add(lowMesh);

      const cap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.004, 0.022, d + 0.004)),
        cutCapMat,
      );
      cap.position.set(x, HOUSE_FLOOR_Y + startY + lowH + 0.006, z);
      cutawayCaps[side].add(cap);
    }

    const upperStart = Math.max(startY, CUTAWAY_HEIGHT);
    const upperH = startY + totalH - upperStart;
    if (upperH > 0.02) {
      const upMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, upperH, d)), mat);
      upMesh.position.set(x, HOUSE_FLOOR_Y + upperStart + upperH / 2, z);
      upMesh.castShadow = true;
      upMesh.receiveShadow = true;
      cutawayUpper[side].add(upMesh);
      wallOcclusionMeshes.push(upMesh);
    }
  };

  const addWindow = (
    side: WallSide,
    x: number,
    z: number,
    width: number,
    height: number,
    rotY = 0,
    yBase = 0.88,
    frameMat: THREE.Material = trimMat,
    targetGroup?: THREE.Group,
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, HOUSE_FLOOR_Y + yBase + height / 2, z);
    grp.rotation.y = rotY;
    const depth = 0.3;
    // Outer brown architectural trim + inner crisp white PVC sash (IMG_5486!)
    const outerTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.14, 0.1, depth + 0.04)), frameMat);
    outerTop.position.y = height / 2;
    const outerBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.16, 0.09, depth + 0.08)), frameMat);
    outerBot.position.y = -height / 2;
    const outerL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, height, depth + 0.04)), frameMat);
    outerL.position.x = -width / 2 - 0.02;
    const outerR = outerL.clone();
    outerR.position.x = width / 2 + 0.02;

    const pvcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.06, 0.06, depth * 0.72)), whitePvcMat);
    pvcTop.position.y = height / 2 - 0.06;
    const pvcBot = pvcTop.clone();
    pvcBot.position.y = -height / 2 + 0.06;
    const pvcL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, height - 0.1, depth * 0.72)), whitePvcMat);
    pvcL.position.x = -width / 2 + 0.05;
    const pvcR = pvcL.clone();
    pvcR.position.x = width / 2 - 0.05;
    const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, height - 0.12, depth * 0.65)), whitePvcMat);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width - 0.16, height - 0.16)), glassMat);
    pane.renderOrder = 2;

    grp.add(outerTop, outerBot, outerL, outerR, pvcTop, pvcBot, pvcL, pvcR, mullion, pane);
    (targetGroup ?? cutawayUpper[side]).add(grp);
  };

  // Helper for authentic deep rounded archways with signature dark-brown flexible corner edge molding (IMG_5578, IMG_5579, IMG_5580!)
  const addRoundedArchWall = (
    xCenter: number,
    zPos: number,
    openingW: number,
    mat: THREE.Material,
    opts?: {
      thickness?: number;
      springY?: number;
      northFaceMat?: THREE.Material;
      southFaceMat?: THREE.Material;
    },
  ) => {
    const r = openingW / 2;
    const springY = opts?.springY ?? 1.7;
    const depth = opts?.thickness ?? 0.34;
    const archTopH = WALL_HEIGHT - springY;
    // Exact opening width [-r, +r] drawn CCW so ShapeGeometry front faces point +Z cleanly with zero side-wall overlap!
    const shape = new THREE.Shape();
    shape.moveTo(-r, archTopH);
    shape.lineTo(-r, 0);
    shape.absarc(0, 0, r, Math.PI, 0, true);
    shape.lineTo(r, archTopH);
    shape.closePath();

    const geo = trackGeo(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(xCenter, HOUSE_FLOOR_Y + springY, zPos - depth / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cutawayUpper.interior.add(mesh);

    if (opts?.northFaceMat) {
      const nFaceGeo = trackGeo(new THREE.ShapeGeometry(shape, 32));
      const nFace = new THREE.Mesh(nFaceGeo, opts.northFaceMat);
      nFace.position.set(xCenter, HOUSE_FLOOR_Y + springY, zPos - depth / 2 - 0.003);
      nFace.rotation.y = Math.PI;
      nFace.receiveShadow = true;
      cutawayUpper.interior.add(nFace);
    }
    if (opts?.southFaceMat) {
      const sFaceGeo = trackGeo(new THREE.ShapeGeometry(shape, 32));
      const sFace = new THREE.Mesh(sFaceGeo, opts.southFaceMat);
      sFace.position.set(xCenter, HOUSE_FLOOR_Y + springY, zPos + depth / 2 + 0.003);
      sFace.receiveShadow = true;
      cutawayUpper.interior.add(sFace);
    }

    // Thin inner-reveal vertical liners so the 0.34m curved soffit runs smoothly down to the floor without fighting outer room wall faces!
    const jambLinerGeo = trackGeo(new THREE.BoxGeometry(0.008, springY, depth - 0.004));
    const jambL = new THREE.Mesh(jambLinerGeo, mat);
    jambL.position.set(xCenter - r + 0.003, HOUSE_FLOOR_Y + springY / 2, zPos);
    const jambR = new THREE.Mesh(jambLinerGeo, mat);
    jambR.position.set(xCenter + r - 0.003, HOUSE_FLOOR_Y + springY / 2, zPos);
    jambL.receiveShadow = true;
    jambR.receiveShadow = true;
    cutawayUpper.interior.add(jambL, jambR);

    // Signature thin dark-brown flexible arch corner trim (коричневый арочный уголок) with seamlessly matched arc & vertical leg radius!
    const tubeR = 0.011;
    const arcRadius = r + 0.006;
    const arcGeo = trackGeo(new THREE.TorusGeometry(arcRadius, tubeR, 8, 36, Math.PI));
    const legGeo = trackGeo(new THREE.CylinderGeometry(tubeR, tubeR, springY, 8));
    for (const faceSign of [-1, 1]) {
      const fz = zPos + faceSign * (depth / 2 + 0.004);
      const arcTrim = new THREE.Mesh(arcGeo, trimMat);
      arcTrim.position.set(xCenter, HOUSE_FLOOR_Y + springY, fz);
      const legL = new THREE.Mesh(legGeo, trimMat);
      legL.position.set(xCenter - arcRadius, HOUSE_FLOOR_Y + springY / 2, fz);
      const legR = new THREE.Mesh(legGeo, trimMat);
      legR.position.set(xCenter + arcRadius, HOUSE_FLOOR_Y + springY / 2, fz);
      cutawayUpper.interior.add(arcTrim, legL, legR);
    }
  };

  const livingMat = roomWallMats.get('living')!;
  const greyBedMat = roomWallMats.get('bedroom_grey')!;
  const greenBedMat = roomWallMats.get('bedroom_green')!;
  const corridorMat = roomWallMats.get('corridor')!;
  const kitchenMat = roomWallMats.get('kitchen')!;
  const hallMat = roomWallMats.get('hall')!;
  const bathMat = roomWallMats.get('bathroom')!;
  const toiletMat = roomWallMats.get('toilet')!;
  const hallwayMat = roomWallMats.get('hallway')!;
  const verandaMat = roomWallMats.get('veranda')!;

  // --- SOUTH (FRONT STREET) WHITE-BRICK FACADE (z = 9.2) with 3 windows! ---
  // Windows: x = -2.85 (Зал L), x = -0.35 (Зал R), x = +3.0 (Серая спальня)
  addCutawayWall('south', -4.15, 9.2, 1.1, 0.28, whiteBrickMat);
  addCutawayWall('south', -2.85, 9.2, 1.5, 0.28, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', -2.85, 9.2, 1.5, 0.28, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('south', -2.85, 9.2, 1.5, 1.5, 0);

  addCutawayWall('south', -1.6, 9.2, 1.0, 0.28, whiteBrickMat);
  addCutawayWall('south', -0.35, 9.2, 1.5, 0.28, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', -0.35, 9.2, 1.5, 0.28, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('south', -0.35, 9.2, 1.5, 1.5, 0);

  addCutawayWall('south', 1.35, 9.2, 1.9, 0.28, whiteBrickMat);
  addCutawayWall('south', 3.0, 9.2, 1.4, 0.28, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', 3.0, 9.2, 1.4, 0.28, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('south', 3.0, 9.2, 1.4, 1.5, 0);
  addCutawayWall('south', 4.3, 9.2, 1.2, 0.28, whiteBrickMat);

  // Authentic Blue Street Sign: "ул. Центральная 2-я | 12" (IMG_5486, IMG_5487)
  const streetSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 0.32, 0.03)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.streetSignMap, roughness: 0.35 })),
  );
  streetSign.position.set(-4.02, HOUSE_FLOOR_Y + 2.24, 9.36);
  cutawayUpper.south.add(streetSign);

  // Dark downspout on front-left corner running cleanly up to 2nd-floor eave (IMG_5515)
  const downspout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.75, 10)), trimMat);
  downspout.position.set(-4.72, 2.95, 9.12);
  cutawayUpper.west.add(downspout);

  // --- EAST EXTERIOR WHITE-BRICK WALL (x = 4.8) with 2 real Kitchen windows (SE: z=+1.45, NE: z=-1.60) ---
  addCutawayWall('east', 4.8, 5.74, 0.28, 7.2, whiteBrickMat);
  // SE Kitchen window behind dining table (z = +1.45, w = 1.38, IMG_5573, IMG_5574!)
  addCutawayWall('east', 4.8, 1.45, 0.28, 1.38, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('east', 4.8, 1.45, 0.28, 1.38, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('east', 4.8, 1.45, 1.38, 1.5, Math.PI / 2, 0.88, whitePvcMat);
  // Solid pier between SE & NE kitchen windows (z in [-0.97, +0.76]) holding the 2 fridges & LG TV
  addCutawayWall('east', 4.8, -0.105, 0.28, 1.73, whiteBrickMat);
  // NE Kitchen window left of tall fridge (z = -1.60, w = 1.26, IMG_5573, IMG_5575!)
  addCutawayWall('east', 4.8, -1.6, 0.28, 1.26, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('east', 4.8, -1.6, 0.28, 1.26, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('east', 4.8, -1.6, 1.26, 1.5, Math.PI / 2, 0.88, whitePvcMat);
  // Solid brick North of NE kitchen window (z in [-5.60, -2.23])
  addCutawayWall('east', 4.8, -3.915, 0.28, 3.37, whiteBrickMat);

  // Striped Kitchen wallpaper interior lining on West (-X) face of East wall inside extended Кухня (z in [-3.15, +3.10])
  addCutawayWall('east', 4.645, 2.62, 0.03, 0.96, kitchenMat);
  addCutawayWall('east', 4.645, 1.45, 0.03, 1.38, kitchenMat, { startY: 0, height: 0.88 });
  addCutawayWall('east', 4.645, 1.45, 0.03, 1.38, kitchenMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('east', 4.645, -0.105, 0.03, 1.73, kitchenMat);
  addCutawayWall('east', 4.645, -1.6, 0.03, 1.26, kitchenMat, { startY: 0, height: 0.88 });
  addCutawayWall('east', 4.645, -1.6, 0.03, 1.26, kitchenMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('east', 4.645, -2.69, 0.03, 0.92, kitchenMat);
  // Smooth interior plaster lining inside Серая спальня along East wall (z in [3.10, 9.06]) so no raw white brick shows through arch!
  addCutawayWall('east', 4.645, 6.08, 0.03, 5.96, greyBedMat);

  // --- NORTH (BACK) EXTERIOR WALL OF ORIGINAL HOUSE (z = -5.6) ---
  addCutawayWall('north', 3.0, -5.6, 3.8, 0.28, whiteBrickMat);
  addCutawayWall('north', 0.72, -5.6, 0.96, 0.28, whiteBrickMat);
  // Предбанник north window into Glazed Back Veranda (x = -0.3, IMG_5541!)
  addCutawayWall('north', -0.3, -5.6, 1.15, 0.28, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('north', -0.3, -5.6, 1.15, 0.28, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('north', -0.3, -5.6, 1.15, 1.5, 0, 0.88, whitePvcMat);
  // Solid wall behind Предбанник corner & Прихожая staircase (x in [-3.62, -0.88])
  addCutawayWall('north', -2.25, -5.6, 2.74, 0.28, whiteBrickMat);
  // Bright Прихожая staircase window looking straight into Glazed Back Veranda (x = -4.05, IMG_5539!)
  addCutawayWall('north', -4.05, -5.6, 0.86, 0.28, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('north', -4.05, -5.6, 0.86, 0.28, whiteBrickMat, { startY: 2.3, height: 0.55, noLower: true });
  addWindow('north', -4.05, -5.6, 0.86, 1.42, 0, 0.88, whitePvcMat);
  addCutawayWall('north', -4.565, -5.6, 0.17, 0.28, whiteBrickMat);

  // Two-sided interior plaster lining along North wall inside Прихожая & Предбанник (no exterior brick inside!)
  const predbannikMat = roomWallMats.get('predbannik')!;
  addCutawayWall('north', -4.54, -5.445, 0.14, 0.03, hallwayMat);
  addCutawayWall('north', -4.05, -5.445, 0.86, 0.03, hallwayMat, { startY: 0, height: 0.88 });
  addCutawayWall('north', -4.05, -5.445, 0.86, 0.03, hallwayMat, { startY: 2.3, height: 0.55, noLower: true });
  addCutawayWall('north', -2.42, -5.445, 2.4, 0.03, hallwayMat);
  addCutawayWall('north', -1.03, -5.445, 0.3, 0.03, predbannikMat);
  addCutawayWall('north', -0.3, -5.445, 1.15, 0.03, predbannikMat, { startY: 0, height: 0.88 });
  addCutawayWall('north', -0.3, -5.445, 1.15, 0.03, predbannikMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('north', 0.72, -5.445, 0.9, 0.03, predbannikMat);

  // --- WEST (DRIVEWAY) EXTERIOR WALL (x = -4.6) with Bedroom 1 window (z=3.78, 1.17m North pier!) & Холл window (z=-0.02, IMG_5561!) ---
  addCutawayWall('west', -4.6, 6.89, 0.28, 4.9, whiteBrickMat);
  // Green-curtain bedroom window shifted South to z = 3.78 (z in [3.12, 4.44]) leaving ~1.17m blank grey pier North (right) per IMG_5583!
  addCutawayWall('west', -4.6, 3.78, 0.28, 1.32, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -4.6, 3.78, 0.28, 1.32, whiteBrickMat, { startY: 2.38, height: 0.47, noLower: true });
  addWindow('west', -4.6, 3.78, 1.32, 1.5, Math.PI / 2);
  addCutawayWall('west', -4.6, 1.835, 0.28, 2.57, whiteBrickMat);
  // Холл 2-pane white PVC window right south of red-brick porch pillar (z = -0.02, w = 1.14, IMG_5561!)
  addCutawayWall('west', -4.6, -0.02, 0.28, 1.14, whiteBrickMat, { startY: 0, height: 0.9 });
  addCutawayWall('west', -4.6, -0.02, 0.28, 1.14, whiteBrickMat, { startY: 2.28, height: 0.57, noLower: true });
  addWindow('west', -4.6, -0.02, 1.14, 1.38, Math.PI / 2, 0.9, whitePvcMat);
  addCutawayWall('west', -4.6, -2.08, 0.28, 2.98, whiteBrickMat);
  // Entry door opening into Прихожая at z in [-4.47, -3.57]
  addCutawayWall('west', -4.6, -4.02, 0.28, 0.94, hallwayMat, { startY: 2.15, height: 0.7, noLower: true });
  addCutawayWall('west', -4.6, -5.035, 0.28, 1.13, whiteBrickMat);
  // Interior olive-sand plaster lining on East (+X) face of West wall inside widened Холл (z in [-2.55, +1.75])
  addCutawayWall('west', -4.445, -1.57, 0.03, 1.96, hallMat);
  addCutawayWall('west', -4.445, -0.02, 0.03, 1.14, hallMat, { startY: 0, height: 0.9 });
  addCutawayWall('west', -4.445, -0.02, 0.03, 1.14, hallMat, { startY: 2.28, height: 0.57, noLower: true });
  addCutawayWall('west', -4.445, 1.15, 0.03, 1.2, hallMat);
  // Cream plaster interior lining on East (+X) face of West wall inside Прихожая (sealed cleanly up to entry_door trim!)
  addCutawayWall('west', -4.445, -3.065, 0.03, 1.05, hallwayMat);
  addCutawayWall('west', -4.445, -4.02, 0.03, 0.96, hallwayMat, { startY: 2.15, height: 0.7, noLower: true });
  addCutawayWall('west', -4.445, -5.03, 0.03, 1.15, hallwayMat);

  // --- WHITE-BRICK TAMBUR EXTENSION (x in [-6.7, -4.6], z in [-5.6, -2.4], flush with back wall!) ---
  // Interior materials for 1-to-1 Tambur (IMG_5526..IMG_5529): light-grey wood-grain PVC panels + honey-orange wood trim!
  const tamburPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tamburPanelMap,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const tamburWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6531c,
      roughness: 0.46,
      metalness: 0.04,
    }),
  );

  // Left (-X) white-brick wall with 2 windows facing garden path (IMG_5522!)
  addCutawayWall('west', -6.7, -5.18, 0.24, 0.88, whiteBrickMat);
  addCutawayWall('west', -6.7, -4.35, 0.24, 0.82, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -6.7, -4.35, 0.24, 0.82, whiteBrickMat, { startY: 2.28, height: 0.57, noLower: true });
  addWindow('west', -6.7, -4.35, 0.82, 1.4, Math.PI / 2, 0.88, trimMat);
  addCutawayWall('west', -6.7, -3.68, 0.24, 0.55, whiteBrickMat);
  addCutawayWall('west', -6.7, -3.02, 0.24, 0.8, whiteBrickMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -6.7, -3.02, 0.24, 0.8, whiteBrickMat, { startY: 2.28, height: 0.57, noLower: true });
  addWindow('west', -6.7, -3.02, 0.8, 1.4, Math.PI / 2, 0.88, trimMat);
  addCutawayWall('west', -6.7, -2.51, 0.24, 0.26, whiteBrickMat);

  // Interior light-grey wood-grain panel cladding on West (-X) tambur wall (x = -6.565)
  addCutawayWall('west', -6.565, -5.14, 0.03, 0.78, tamburPanelMat);
  addCutawayWall('west', -6.565, -4.35, 0.03, 0.82, tamburPanelMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -6.565, -4.35, 0.03, 0.82, tamburPanelMat, { startY: 2.28, height: 0.42, noLower: true });
  addCutawayWall('west', -6.565, -3.68, 0.03, 0.55, tamburPanelMat);
  addCutawayWall('west', -6.565, -3.02, 0.03, 0.8, tamburPanelMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -6.565, -3.02, 0.03, 0.8, tamburPanelMat, { startY: 2.28, height: 0.42, noLower: true });
  addCutawayWall('west', -6.565, -2.56, 0.03, 0.16, tamburPanelMat);

  // Back (-Z = -5.6) white-brick wall of tambur with real centered window + basement hatch door & curved brown drainpipe (IMG_5533, IMG_5534!)
  addCutawayWall('north', -6.42, -5.6, 0.66, 0.24, whiteBrickMat);
  addCutawayWall('north', -5.65, -5.6, 0.88, 0.24, whiteBrickMat, { startY: 0, height: 0.92 });
  addCutawayWall('north', -5.65, -5.6, 0.88, 0.24, whiteBrickMat, { startY: 2.3, height: 0.55, noLower: true });
  addWindow('north', -5.65, -5.6, 0.88, 1.38, Math.PI, 0.92, trimMat);
  addCutawayWall('north', -4.88, -5.6, 0.66, 0.24, whiteBrickMat);

  // Interior light-grey wood-grain panel cladding on North (-Z) tambur wall (z = -5.465)
  addCutawayWall('north', -6.34, -5.465, 0.5, 0.03, tamburPanelMat);
  addCutawayWall('north', -5.65, -5.465, 0.88, 0.03, tamburPanelMat, { startY: 0, height: 0.92 });
  addCutawayWall('north', -5.65, -5.465, 0.88, 0.03, tamburPanelMat, { startY: 2.3, height: 0.4, noLower: true });
  addCutawayWall('north', -4.96, -5.465, 0.5, 0.03, tamburPanelMat);

  // Grey rectangular basement hatch door recessed in concrete plinth directly below tambur back window (IMG_5533!)
  const tamburHatchFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.54, 0.05)), darkMetalMat);
  tamburHatchFrame.position.set(-5.65, 0.3, -5.72);
  const tamburHatchPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.46, 0.06)), walkwayMat);
  tamburHatchPanel.position.set(-5.65, 0.3, -5.725);
  root.add(tamburHatchFrame, tamburHatchPanel);

  const backSpoutV = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 10)), trimMat);
  backSpoutV.position.set(-6.68, 1.8, -5.75);
  const backSpoutKnee = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 10)), trimMat);
  backSpoutKnee.position.set(-6.68, 0.48, -5.98);
  backSpoutKnee.rotation.x = 1.05;
  cutawayUpper.north.add(backSpoutV, backSpoutKnee);

  // Front wall of white-brick tambur (z = -2.4) facing porch with dark metal entrance door
  addCutawayWall('south', -6.45, -2.4, 0.55, 0.24, whiteBrickMat);
  addCutawayWall('south', -4.86, -2.4, 0.55, 0.24, whiteBrickMat);
  addCutawayWall('south', -5.65, -2.4, 1.1, 0.24, whiteBrickMat, { startY: 2.15, height: 0.7, noLower: true });

  // Interior light-grey wood-grain panel cladding on South (+Z, z = -2.535) & East (+X, x = -4.755) tambur walls
  addCutawayWall('south', -6.38, -2.535, 0.44, 0.03, tamburPanelMat);
  addCutawayWall('south', -4.92, -2.535, 0.44, 0.03, tamburPanelMat);
  addCutawayWall('south', -5.65, -2.535, 1.1, 0.03, tamburPanelMat, { startY: 2.15, height: 0.55, noLower: true });
  addCutawayWall('west', -4.755, -3.035, 0.03, 1.01, tamburPanelMat);
  addCutawayWall('west', -4.755, -4.02, 0.03, 0.94, tamburPanelMat, { startY: 2.15, height: 0.55, noLower: true });
  addCutawayWall('west', -4.755, -5.05, 0.03, 1.1, tamburPanelMat);

  // Warm honey-orange wooden interior window casings & deep sills on all 3 tambur windows (IMG_5527, IMG_5528, IMG_5529!)
  const addTamburInnerWindowTrim = (
    side: WallSide,
    wx: number,
    wz: number,
    w: number,
    h: number,
    yBase: number,
    rotY: number,
  ) => {
    const tg = new THREE.Group();
    tg.position.set(wx, HOUSE_FLOOR_Y + yBase + h / 2, wz);
    tg.rotation.y = rotY;
    const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.09, 0.06)), tamburWoodMat);
    tTop.position.y = h / 2 + 0.02;
    const tSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.2, 0.075, 0.14)), tamburWoodMat);
    tSill.position.set(0, -h / 2 - 0.02, 0.035);
    const tL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, h + 0.08, 0.06)), tamburWoodMat);
    tL.position.x = -w / 2 - 0.03;
    const tR = tL.clone();
    tR.position.x = w / 2 + 0.03;
    tg.add(tTop, tSill, tL, tR);
    cutawayUpper[side].add(tg);
  };
  addTamburInnerWindowTrim('west', -6.54, -4.35, 0.82, 1.4, 0.88, Math.PI / 2);
  addTamburInnerWindowTrim('west', -6.54, -3.02, 0.8, 1.4, 0.88, Math.PI / 2);
  addTamburInnerWindowTrim('north', -5.65, -5.44, 0.88, 1.38, 0.92, 0);

  // Warm wooden interior casing around porch_door (IMG_5528!)
  const pTrimL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.18, 0.04)), tamburWoodMat);
  pTrimL.position.set(-6.19, HOUSE_FLOOR_Y + 1.09, -2.56);
  const pTrimR = pTrimL.clone();
  pTrimR.position.x = -5.11;
  const pTrimT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.09, 0.04)), tamburWoodMat);
  pTrimT.position.set(-5.65, HOUSE_FLOOR_Y + 2.18, -2.56);
  cutawayUpper.south.add(pTrimL, pTrimR, pTrimT);

  // Warm honey-brown wooden baseboards (плинтус) around Tambur interior perimeter (IMG_5527, IMG_5528!)
  const addTamburBaseboard = (w: number, d: number, x: number, z: number) => {
    const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d)), tamburWoodMat);
    bb.position.set(x, HOUSE_FLOOR_Y + 0.048, z);
    root.add(bb);
  };
  addTamburBaseboard(0.03, 2.92, -6.54, -4.0);
  addTamburBaseboard(1.78, 0.03, -5.65, -5.44);
  addTamburBaseboard(0.42, 0.03, -6.37, -2.56);
  addTamburBaseboard(0.42, 0.03, -4.93, -2.56);
  addTamburBaseboard(0.03, 1.18, -4.77, -3.14);
  addTamburBaseboard(0.03, 0.72, -4.77, -5.12);

  // --- OPEN RED-BRICK PORCH / КРЫЛЬЦО (IMG_5520, IMG_5521, IMG_5522) ---
  // 2 front red-brick pillars + red-brick lintel with tan diamond ornament + OPEN left side with white handrail!
  const porchColL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 2.95, 0.38)), redBrickMat);
  porchColL.position.set(-6.54, HOUSE_FLOOR_Y + 1.475, -0.78);
  const porchColR = porchColL.clone();
  porchColR.position.x = -4.76;
  const porchLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.24, 0.66, 0.4)), redBrickMat);
  porchLintel.position.set(-5.65, HOUSE_FLOOR_Y + 2.7, -0.78);
  const porchDiamond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.3, 0.44)), tanBrickMat);
  porchDiamond.position.set(-5.65, HOUSE_FLOOR_Y + 2.7, -0.78);
  porchDiamond.rotation.z = Math.PI / 4;
  // White horizontal handrail pipe along open left edge of porch (IMG_5520, IMG_5521!)
  const porchHandrail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.72, 10)), whitePvcMat);
  porchHandrail.position.set(-6.58, HOUSE_FLOOR_Y + 0.94, -1.62);
  porchHandrail.rotation.x = Math.PI / 2;
  cutawayUpper.west.add(porchColL, porchColR, porchLintel, porchDiamond, porchHandrail);

  const porchLight = new THREE.PointLight(0xffbe70, 0.0, 9.0, 1.7);
  porchLight.position.set(-5.65, HOUSE_FLOOR_Y + 2.25, -1.4);
  root.add(porchLight);

  // --- GLAZED BACK SUMMER VERANDA (IMG_5523, IMG_5524) ---
  // Attached to back of original house (X: [-4.6, +4.8], Z: [-8.3, -5.6]), red-brick knee wall + white PVC windows + door facing yellow swing (-X)!
  const bVerGrp = new THREE.Group();
  const bKneeH = 0.82;
  // West (-X = -4.6) face with centered white PVC glazed door (z = -6.95) & flanking red-brick knee walls + white PVC windows
  const bvKneeWS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, bKneeH, 0.92)), redBrickMat);
  bvKneeWS.position.set(-4.6, bKneeH / 2 + 0.04, -6.06);
  const bvKneeWN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, bKneeH, 0.92)), redBrickMat);
  bvKneeWN.position.set(-4.6, bKneeH / 2 + 0.04, -7.84);
  bVerGrp.add(bvKneeWS, bvKneeWN);

  // White PVC panoramic window frames & sheer lace curtains on West (-X) face (IMG_5523!)
  for (const wz of [-6.06, -7.84]) {
    const winH = 1.48;
    const wy = bKneeH + 0.04 + winH / 2;
    const fTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.92)), whitePvcMat);
    fTop.position.set(-4.6, bKneeH + 0.04 + winH, wz);
    const fBot = fTop.clone();
    fBot.position.y = bKneeH + 0.06;
    const fL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, winH, 0.08)), whitePvcMat);
    fL.position.set(-4.6, wy, wz - 0.42);
    const fR = fL.clone();
    fR.position.z = wz + 0.42;
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.8, winH - 0.1)), glassMat);
    pane.position.set(-4.6, wy, wz);
    pane.rotation.y = -Math.PI / 2;
    const lace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.76, winH - 0.14)), curtainSheerMat);
    lace.position.set(-4.5, wy, wz);
    lace.rotation.y = -Math.PI / 2;
    bVerGrp.add(fTop, fBot, fL, fR, pane, lace);
  }
  // White PVC transom header above door & windows under sloped shed roof (IMG_5523!)
  const transomShape = new THREE.Shape();
  transomShape.moveTo(0, 0);
  transomShape.lineTo(2.74, 0);
  transomShape.lineTo(2.74, 0.95);
  transomShape.lineTo(0, 0.12);
  transomShape.closePath();
  const transomGeo = trackGeo(new THREE.ShapeGeometry(transomShape));
  const transomGlass = new THREE.Mesh(transomGeo, glassMat);
  transomGlass.position.set(-4.62, bKneeH + 1.54, -8.32);
  transomGlass.rotation.y = -Math.PI / 2;
  const transomBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 2.78)), whitePvcMat);
  transomBar.position.set(-4.6, bKneeH + 1.54, -6.95);
  bVerGrp.add(transomGlass, transomBar);

  // North (-Z = -8.3) garden-facing wall of glazed veranda: red-brick knee wall + 2nd white PVC garden door at x=+2.85 + panoramic windows (IMG_5533, IMG_5534!)
  const bvKneeNL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.96, bKneeH, 0.22)), redBrickMat);
  bvKneeNL.position.set(-1.12, bKneeH / 2 + 0.04, -8.3);
  const bvKneeNR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, bKneeH, 0.22)), redBrickMat);
  bvKneeNR.position.set(4.06, bKneeH / 2 + 0.04, -8.3);
  const bvTopRailN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.45, 0.1, 0.14)), whitePvcMat);
  bvTopRailN.position.set(0.1, bKneeH + 1.56, -8.3);
  const bvBotRailNL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.96, 0.09, 0.14)), whitePvcMat);
  bvBotRailNL.position.set(-1.12, bKneeH + 0.06, -8.3);
  const bvBotRailNR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.09, 0.14)), whitePvcMat);
  bvBotRailNR.position.set(4.06, bKneeH + 0.06, -8.3);
  const bvGlassN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.3, 1.46)), glassMat);
  bvGlassN.position.set(0.1, bKneeH + 0.82, -8.3);
  const bvLaceN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.75, 1.4)), curtainSheerMat);
  bvLaceN.position.set(-1.12, bKneeH + 0.82, -8.18);
  // 2nd white PVC glazed door on garden-facing north wall of veranda (x = +2.85, IMG_5533 & IMG_5534!)
  const bvNorthDoorBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.84, 0.12)), whitePvcMat);
  bvNorthDoorBot.position.set(2.85, 0.46, -8.3);
  const bvNorthDoorGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 1.38, 0.09)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.2, metalness: 0.3 })),
  );
  bvNorthDoorGlass.position.set(2.85, 1.58, -8.3);
  const bvNorthDoorL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 2.34, 0.15)), whitePvcMat);
  bvNorthDoorL.position.set(2.38, 1.21, -8.3);
  const bvNorthDoorR = bvNorthDoorL.clone();
  bvNorthDoorR.position.x = 3.32;
  bVerGrp.add(
    bvKneeNL,
    bvKneeNR,
    bvTopRailN,
    bvBotRailNL,
    bvBotRailNR,
    bvGlassN,
    bvLaceN,
    bvNorthDoorBot,
    bvNorthDoorGlass,
    bvNorthDoorL,
    bvNorthDoorR,
  );
  for (const mx of [-4.58, -3.4, -2.2, -1.0, 0.2, 1.32, 4.78]) {
    const mull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 1.54, 0.14)), whitePvcMat);
    mull.position.set(mx, bKneeH + 0.82, -8.3);
    bVerGrp.add(mull);
  }
  // East (+X = 4.8) wall of glazed veranda (red brick knee + white PVC frame)
  const bvKneeE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, bKneeH, 2.76)), redBrickMat);
  bvKneeE.position.set(4.8, bKneeH / 2 + 0.04, -6.95);
  const bvGlassE = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.65, 1.5)), glassMat);
  bvGlassE.position.set(4.8, bKneeH + 0.82, -6.95);
  bvGlassE.rotation.y = Math.PI / 2;
  bVerGrp.add(bvKneeE, bvGlassE);
  root.add(bVerGrp);

  // Sloped shed roof + snow cap + silver metal chimney pipe over glazed back veranda (IMG_5533, IMG_5534!)
  const bvRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.75, 0.14, 3.15)), roofMat);
  bvRoof.position.set(0.1, 2.94, -7.02);
  bvRoof.rotation.x = -0.28;
  const bvFasciaW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.18, 3.18)), whitePvcMat);
  bvFasciaW.position.set(-4.72, 2.88, -7.02);
  bvFasciaW.rotation.x = -0.28;
  const bvSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, 0.12, 3.18)), snowMat);
  bvSnow.position.set(0.1, 3.06, -7.02);
  bvSnow.rotation.x = -0.28;
  const verandaChimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.5, 12)), chromeMat);
  verandaChimney.position.set(4.45, 3.85, -7.35);
  const verandaChimneyCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.15, 0.14, 12)), chromeMat);
  verandaChimneyCap.position.set(4.45, 5.18, -7.35);
  // White satellite dish mounted on back 2nd-floor gable right beside upper windows (IMG_5533, IMG_5534!)
  const satDish = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.24, 0.09, 14)), whitePvcMat);
  satDish.position.set(-2.95, 4.72, -5.88);
  satDish.rotation.x = 1.45;
  satDish.rotation.z = -0.35;
  roofGroup.add(bvRoof, bvFasciaW, verandaChimney, verandaChimneyCap, satDish);
  snowRoofGroup.add(bvSnow);

  // --- INTERIOR ROOM PARTITIONS & 1-TO-1 DOUBLE DEEP ROUNDED ARCHES (IMG_5578, IMG_5579, IMG_5580!) ---
  // Living / Corridor & Bedroom 1 wall (z = 4.95) with 2nd Deep Arch at x in [-0.72, +0.82] (center x = +0.05, w = 1.54)
  addCutawayWall('interior', -2.66, 4.95, 3.88, 0.34, livingMat);
  addCutawayWall('interior', 1.01, 4.95, 0.38, 0.34, livingMat);
  // Warm olive-beige corridor plaster lining on North face of 2nd Arch side piers
  addCutawayWall('interior', 1.01, 4.765, 0.38, 0.03, corridorMat);
  addRoundedArchWall(0.05, 4.95, 1.54, corridorMat, {
    thickness: 0.34,
    springY: 1.7,
    southFaceMat: livingMat,
  });

  // East dividing wall (x = 1.2) with recessed bedroom_grey_door (z = 3.66, w = 0.84) & glazed kitchen_door (z = 0.36, w = 0.86)
  addCutawayWall('interior', 1.2, 6.64, 0.2, 5.12, livingMat);
  addCutawayWall('interior', 1.2, 3.66, 0.2, 0.88, corridorMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', 1.2, 2.015, 0.2, 2.45, hallMat);
  addCutawayWall('interior', 1.2, 0.36, 0.2, 0.88, hallMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', 1.2, -2.835, 0.2, 5.53, hallMat);

  // 1-to-1 Protruding East wall column/pilaster inside Коридор (x in [+0.82, +1.20], z in [1.75, 3.12], IMG_5579 & IMG_5580!)
  addCutawayWall('interior', 1.01, 2.435, 0.38, 1.37, corridorMat);
  // Warm corridor plaster lining inside the recessed East alcove around bedroom_grey_door (z in [3.12, 4.78])
  addCutawayWall('interior', 1.085, 3.18, 0.03, 0.14, corridorMat);
  addCutawayWall('interior', 1.085, 3.66, 0.03, 0.88, corridorMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', 1.085, 4.43, 0.03, 0.7, corridorMat);

  // Striped Kitchen wallpaper lining on East (+X) face of x = 1.2 wall inside extended Кухня (z in [-3.15, +3.10])
  addCutawayWall('interior', 1.315, 1.945, 0.03, 2.31, kitchenMat);
  addCutawayWall('interior', 1.315, 0.36, 0.03, 0.88, kitchenMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', 1.315, -1.61, 0.03, 3.08, kitchenMat);

  // Grey bedroom / Kitchen South divider (z = 3.10, x in [1.2, 4.8]) + striped Kitchen lining on North face!
  addCutawayWall('interior', 3.0, 3.1, 3.6, 0.2, greyBedMat);
  addCutawayWall('interior', 3.0, 2.985, 3.6, 0.03, kitchenMat);

  // Kitchen North back wall (z = -3.15, x in [1.2, 4.8]) with striped Kitchen wallpaper facing South into Кухня
  addCutawayWall('interior', 3.0, -3.15, 3.6, 0.2, kitchenMat);

  // Bedroom 1 / Corridor West wall (x = -0.84, z in [1.75, 4.95]) with bedroom_green_door in North half (z = 2.42, w = 0.86, IMG_5579!)
  addCutawayWall('interior', -0.84, 1.87, 0.2, 0.24, corridorMat);
  addCutawayWall('interior', -0.84, 2.42, 0.2, 0.9, corridorMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', -0.84, 3.9, 0.2, 2.1, corridorMat);
  // Light-grey wallpaper lining on Bedroom 1 (-X) face of x = -0.84 wall (visible through open door in IMG_5579!)
  addCutawayWall('interior', -0.955, 1.87, 0.03, 0.24, greenBedMat);
  addCutawayWall('interior', -0.955, 2.42, 0.03, 0.9, greenBedMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', -0.955, 3.9, 0.03, 2.1, greenBedMat);

  // Widened Холл South wall / Corridor wall (z = 1.75) with 1st Deep Arch at x in [-0.72, +0.82] (IMG_5572, IMG_5578!)
  addCutawayWall('interior', -2.66, 1.75, 3.88, 0.34, greenBedMat);
  // Warm olive-sand plaster lining on Холл (-Z) face of South wall (so sofa/dresser/painting wall is 100% hallMat!)
  addCutawayWall('interior', -2.66, 1.565, 3.88, 0.03, hallMat);
  addCutawayWall('interior', 1.01, 1.75, 0.38, 0.34, hallMat);
  addRoundedArchWall(0.05, 1.75, 1.54, corridorMat, {
    thickness: 0.34,
    springY: 1.7,
    northFaceMat: hallMat,
  });

  // --- 1-TO-1 ПРИХОЖАЯ, ПРЕДБАННИК & ХОЛЛ PARTITIONS (IMG_5536..IMG_5542, IMG_5555..IMG_5562!) ---
  const vagonkaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.vagonkaMap,
      roughness: 0.54,
      metalness: 0.03,
    }),
  );

  // 1. Прихожая / Холл wall along z = -2.55 (x in [-4.6, -1.2]) with main_house_door at x in [-3.2, -2.3]
  addCutawayWall('interior', -3.9, -2.55, 1.4, 0.18, hallwayMat);
  addCutawayWall('interior', -2.75, -2.55, 0.94, 0.18, hallwayMat, { startY: 2.14, height: 0.71, noLower: true });
  addCutawayWall('interior', -1.75, -2.55, 1.12, 0.18, hallwayMat);
  // Olive-sand plaster lining on Холл (+Z) side of North alcove wall (x in [-4.45, -2.18])
  addCutawayWall('interior', -3.82, -2.445, 1.24, 0.03, hallMat);
  addCutawayWall('interior', -2.75, -2.445, 0.94, 0.03, hallMat, { startY: 2.14, height: 0.71, noLower: true });
  addCutawayWall('interior', -2.24, -2.445, 0.14, 0.03, hallMat);

  // 2. Прихожая / Предбанник wall along x = -1.2 (z in [-5.6, -2.55]) with predbannik_door at z in [-4.42, -3.62]
  addCutawayWall('interior', -1.2, -5.03, 0.18, 1.14, hallwayMat);
  addCutawayWall('interior', -1.2, -4.02, 0.18, 0.88, hallwayMat, { startY: 2.15, height: 0.7, noLower: true });
  addCutawayWall('interior', -1.2, -3.065, 0.18, 1.03, hallwayMat);
  // Предбанник (+X) side of x = -1.2 wall: beige plaster north of door, WARM PINE ВАГОНКА south of door (IMG_5541!)
  addCutawayWall('interior', -1.095, -5.03, 0.025, 1.12, predbannikMat);
  addCutawayWall('interior', -1.095, -4.02, 0.025, 0.86, predbannikMat, { startY: 2.16, height: 0.69, noLower: true });
  addCutawayWall('interior', -1.095, -3.065, 0.028, 1.01, vagonkaMat);

  // 3. Предбанник / Туалет & Ванная wall along z = -2.55 (x in [-1.2, +1.2]): warm pine ВАГОНКА on Предбанник (-Z) face
  addCutawayWall('interior', 0.0, -2.51, 2.4, 0.1, bathMat);
  addCutawayWall('interior', 0.0, -2.61, 2.4, 0.08, vagonkaMat);

  // 4. Предбанник East back wall (x = +1.2, z in [-5.6, -2.55]): beige plaster lining on Предбанник (-X) face (IMG_5540!)
  addCutawayWall('interior', 1.075, -4.08, 0.03, 2.96, predbannikMat);

  // 5. 1-TO-1 NORTH-EAST 45° BEVELED ТУАЛЕТ + ВАННАЯ CORNER IN ХОЛЛ (z in [-2.55, -0.80], IMG_5555..IMG_5570!)
  // Single-piece full-height interior wall helper so multi-band tile textures (burgundy/border/white & blue/plaster)
  // map cleanly 0..1 from floor to ceiling without splitting at CUTAWAY_HEIGHT!
  const addFullInteriorWall = (
    x: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    startY = 0,
    height = WALL_HEIGHT,
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, height, d)), mat);
    m.position.set(x, HOUSE_FLOOR_Y + startY + height / 2, z);
    m.receiveShadow = true;
    root.add(m);
    wallOcclusionMeshes.push(m);
  };
  const toiletUpperPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeae0c8,
      bumpMap: textures.plasterBump,
      bumpScale: 0.012,
      roughness: 0.84,
    }),
  );
  const bathUpperTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1ece3,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );

  // Segment A: West blank wall of Туалет along x = -2.18, z in [-2.55, -1.50]
  addCutawayWall('interior', -2.21, -2.025, 0.08, 1.07, hallMat);
  addFullInteriorWall(-2.14, -2.025, 0.06, 1.07, toiletMat);

  // Segment B: 45° beveled SW corner wall from P1(-2.18,-1.50) to P2(-1.40,-0.80) holding toilet_door!
  const bevelAngle = -Math.atan2(0.7, 0.78);
  const bevelLen = Math.hypot(0.78, 0.7); // ~1.048m
  const bevelPierW = (bevelLen - 0.72) / 2; // ~0.164m on each side of 0.72m toilet door
  const bevelGrp = new THREE.Group();
  bevelGrp.position.set(-1.79, HOUSE_FLOOR_Y, -1.15);
  bevelGrp.rotation.y = bevelAngle;
  const addBevelBlock = (lx: number, ly: number, lw: number, lh: number, innerMat: THREE.Material = toiletMat) => {
    // Outer Холл face (+Z local)
    const outerM = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lw, lh, 0.08)), hallMat);
    outerM.position.set(lx, ly + lh / 2, 0.04);
    outerM.castShadow = true;
    outerM.receiveShadow = true;
    // Inner Туалет face (-Z local)
    const innerM = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lw, lh, 0.06)), innerMat);
    innerM.position.set(lx, ly + lh / 2, -0.03);
    innerM.receiveShadow = true;
    bevelGrp.add(outerM, innerM);
  };
  addBevelBlock(-bevelLen / 2 + bevelPierW / 2, 0, bevelPierW + 0.04, WALL_HEIGHT);
  addBevelBlock(bevelLen / 2 - bevelPierW / 2, 0, bevelPierW + 0.04, WALL_HEIGHT);
  addBevelBlock(0, 2.14, 0.76, WALL_HEIGHT - 2.14, toiletUpperPlasterMat);
  // Matching baseboard & crisp white ceiling crown molding on the 45° beveled Холл wall!
  const bevelBaseboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bevelLen + 0.04, 0.075, 0.024)), walnutMat);
  bevelBaseboard.position.set(0, 0.04, 0.088);
  const bevelCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bevelLen + 0.06, 0.075, 0.045)), whitePvcMat);
  bevelCrown.position.set(0, WALL_HEIGHT - 0.04, 0.095);
  bevelGrp.add(bevelBaseboard, bevelCrown);
  // White frosted half-oval D-shaped wall sconce (toilet_lamp, IMG_5565!) mounted on inside of 45° doorway header
  const toiletLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffcf5,
      emissive: 0xffefc9,
      emissiveIntensity: 1.0,
      roughness: 0.28,
    }),
  );
  const toiletSconceBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.02)), whitePvcMat);
  toiletSconceBack.position.set(0, 2.34, -0.065);
  const toiletSconceDome = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 16, 1, false, 0, Math.PI)),
    toiletLampMat,
  );
  toiletSconceDome.rotation.z = Math.PI / 2;
  toiletSconceDome.rotation.y = Math.PI / 2;
  toiletSconceDome.position.set(0, 2.34, -0.075);
  bevelGrp.add(toiletSconceBack, toiletSconceDome);
  root.add(bevelGrp);

  // Segment C: South wall of Ванная along z = -0.80 (x in [-1.40, +1.20]) with light-switch pier & bathroom_door (x = -0.36, w = 0.82)
  // Left pier (x in [-1.40, -0.77]): outer Холл face + split inner face (Туалет for x < -0.95, Ванная for x > -0.95!)
  addCutawayWall('interior', -1.085, -0.76, 0.65, 0.08, hallMat);
  addFullInteriorWall(-1.175, -0.84, 0.45, 0.08, toiletMat);
  addFullInteriorWall(-0.85, -0.84, 0.2, 0.08, bathMat);
  // Bathroom door lintel (x = -0.36, w = 0.82) — pure warm-white upper tile inside Ванная (IMG_5569!)
  addCutawayWall('interior', -0.36, -0.76, 0.86, 0.08, hallMat, { startY: 2.14, height: 0.71, noLower: true });
  addFullInteriorWall(-0.36, -0.84, 0.86, 0.08, bathUpperTileMat, 2.14, 0.71);
  // Right pier (x in [+0.05, +1.20]) — robot vacuum docks cleanly along here!
  addCutawayWall('interior', 0.625, -0.76, 1.18, 0.08, hallMat);
  addFullInteriorWall(0.625, -0.84, 1.18, 0.08, bathMat);

  // Internal Toilet / Bathroom divider wall (x = -0.95, z in [-2.55, -0.80])
  addFullInteriorWall(-0.985, -1.675, 0.06, 1.75, toiletMat);
  addFullInteriorWall(-0.915, -1.675, 0.06, 1.75, bathMat);

  // Crisp full-height interior tile linings on North & East faces inside Туалет & Ванная (IMG_5563..IMG_5570!)
  addFullInteriorWall(-1.565, -2.44, 1.24, 0.03, toiletMat);
  addFullInteriorWall(0.125, -2.44, 2.08, 0.03, bathMat);
  addFullInteriorWall(1.075, -1.675, 0.03, 1.72, bathMat);

  // Warm reddish-brown floor baseboards & crisp white ceiling crown molding around Холл (IMG_5555, IMG_5561!)
  const addHallTrimRun = (x: number, z: number, w: number, d: number) => {
    const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d)), walnutMat);
    bb.position.set(x, HOUSE_FLOOR_Y + 0.045, z);
    const cr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d + 0.025)), whitePvcMat);
    cr.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.04, z);
    root.add(bb, cr);
  };
  // Along South Bathroom wall (right & left of door), widened South Холл wall (z = 1.545), West wall, East wall, and Toilet West wall
  addHallTrimRun(-1.085, -0.71, 0.65, 0.022);
  addHallTrimRun(0.61, -0.71, 1.15, 0.022);
  addHallTrimRun(-2.66, 1.545, 3.88, 0.022);
  addHallTrimRun(0.955, 1.545, 0.27, 0.022);
  addHallTrimRun(-2.26, -2.025, 0.022, 1.07);
  addHallTrimRun(-4.42, 0.45, 0.022, 2.38);
  // Continuous Hall ceiling crown molding over 1st Arch header (z = 1.545)
  const hallArchCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.075, 0.048)), whitePvcMat);
  hallArchCrown.position.set(0.05, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.04, 1.545);
  root.add(hallArchCrown);
  // East wall baseboards North & South of kitchen_door + full ceiling crown molding (x = 1.09, z in [-0.71, +1.58])
  const eastBaseN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.075, 0.64)), walnutMat);
  eastBaseN.position.set(1.09, HOUSE_FLOOR_Y + 0.045, -0.39);
  const eastBaseS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.075, 0.8)), walnutMat);
  eastBaseS.position.set(1.09, HOUSE_FLOOR_Y + 0.045, 1.19);
  const eastCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.075, 2.3)), whitePvcMat);
  eastCrown.position.set(1.09, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.04, 0.44);
  root.add(eastBaseN, eastBaseS, eastCrown);

  // =========================================================================
  // 4. FULL 2ND FLOOR WHITE-BRICK WALLS, ROOF & SNOW CAPS (IMG_5515, IMG_5518, IMG_5519)
  // =========================================================================
  // Split main ceiling cleanly around the WIDER Прихожая 2nd-floor staircase opening (x in [-3.65, -1.2], z in [-5.6, -4.48])!
  const ceilingPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.94, metalness: 0.0 }),
  );
  const ceilingMainSouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 0.14, 13.68)), ceilingPlasterMat);
  ceilingMainSouth.position.set(0.1, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.06, 2.36);
  const ceilingMainNW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 1.12)), ceilingPlasterMat);
  ceilingMainNW.position.set(-4.125, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.06, -5.04);
  const ceilingMainNE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 0.14, 1.12)), ceilingPlasterMat);
  ceilingMainNE.position.set(1.8, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.06, -5.04);
  // Warm pine sloped 2nd-floor ceiling visible above the open staircase well (IMG_5539!)
  const stairUpperCeiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.08, 1.24)), vagonkaMat);
  stairUpperCeiling.position.set(-2.45, HOUSE_FLOOR_Y + WALL_HEIGHT + 1.42, -5.02);
  stairUpperCeiling.rotation.x = 0.28;
  // Dark brown ceiling trim framing the staircase opening (IMG_5539!)
  const stairWellTrimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.08, 0.08)), darkWoodMat);
  stairWellTrimS.position.set(-2.42, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.01, -4.48);
  const stairWellTrimW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 1.14)), darkWoodMat);
  stairWellTrimW.position.set(-3.65, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.01, -5.04);
  // Предбанник upper boxed ceiling header beam + crisp crown molding (IMG_5540!)
  const predHeaderBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.34, 2.96)), predbannikMat);
  predHeaderBeam.position.set(1.0, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.17, -4.08);

  // Sloped dark roof + white soffit covering BOTH open red-brick porch & white-brick tambur
  const porchTamburSoffit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.08, 5.25)), whitePvcMat);
  porchTamburSoffit.position.set(-5.7, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.05, -3.12);
  porchTamburSoffit.rotation.z = 0.14;
  const porchTamburRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.52, 0.14, 5.38)), roofMat);
  porchTamburRoof.position.set(-5.7, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.18, -3.12);
  porchTamburRoof.rotation.z = 0.14;
  // Authentic Tambur light-grey wood-grain ceiling + signature warm-brown cross batten strip (hidden in Isometric!)
  const tamburCeiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.04, 3.0)), tamburPanelMat);
  tamburCeiling.position.set(-5.66, HOUSE_FLOOR_Y + 2.66, -4.0);
  const tamburCeilingStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.032, 0.042)), tamburWoodMat);
  tamburCeilingStrip.position.set(-5.66, HOUSE_FLOOR_Y + 2.625, -3.82);
  roofGroup.add(
    ceilingMainSouth,
    ceilingMainNW,
    ceilingMainNE,
    stairUpperCeiling,
    stairWellTrimS,
    stairWellTrimW,
    predHeaderBeam,
    porchTamburSoffit,
    porchTamburRoof,
    tamburCeiling,
    tamburCeilingStrip,
  );

  // Full vertical 2nd-floor white silicate brick side walls (x = -4.6 and x = +4.8, extended to z=9.34)
  const secondFloorH = 2.0;
  const sideWall2W = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, secondFloorH, 15.08)), whiteBrickMat);
  sideWall2W.position.set(-4.6, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH / 2, 1.8);
  const sideWall2E = sideWall2W.clone();
  sideWall2E.position.x = 4.8;
  roofGroup.add(sideWall2W, sideWall2E);

  // Front & back white silicate brick 2nd-floor gable walls (full vertical 2nd floor + pitched gable top, IMG_5515!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.82, 0);
  gableShape.lineTo(4.82, 0);
  gableShape.lineTo(4.82, secondFloorH);
  gableShape.lineTo(3.65, secondFloorH + 0.68);
  gableShape.lineTo(0, secondFloorH + 1.65);
  gableShape.lineTo(-3.65, secondFloorH + 0.68);
  gableShape.lineTo(-4.82, secondFloorH);
  gableShape.closePath();

  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.3, bevelEnabled: false }));
  const frontGable = new THREE.Mesh(gableGeo, whiteBrickMat);
  frontGable.position.set(0.1, HOUSE_FLOOR_Y + WALL_HEIGHT, 9.06);
  const backGable = new THREE.Mesh(gableGeo, whiteBrickMat);
  backGable.position.set(0.1, HOUSE_FLOOR_Y + WALL_HEIGHT, -5.76);
  roofGroup.add(frontGable, backGable);

  // Reusable helper for crisp 2nd-floor windows (dark outer trim + reflective sky glass + white PVC sash)
  const addUpperWindow = (wx: number, wy: number, wz: number, ww: number, wh: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, HOUSE_FLOOR_Y + wy, wz);
    wg.rotation.y = rotY;
    const outer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ww + 0.16, wh + 0.16, 0.08)), trimMat);
    const glassBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ww - 0.04, wh - 0.04, 0.09)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.18, metalness: 0.32 })),
    );
    glassBack.position.z = 0.012;
    const pvcFrameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ww - 0.02, 0.065, 0.105)), whitePvcMat);
    pvcFrameT.position.set(0, wh / 2 - 0.04, 0.018);
    const pvcFrameB = pvcFrameT.clone();
    pvcFrameB.position.y = -wh / 2 + 0.04;
    const pvcFrameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, wh - 0.04, 0.105)), whitePvcMat);
    pvcFrameL.position.set(-ww / 2 + 0.04, 0, 0.018);
    const pvcFrameR = pvcFrameL.clone();
    pvcFrameR.position.x = ww / 2 - 0.04;
    const pvcCenter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, wh - 0.08, 0.105)), whitePvcMat);
    pvcCenter.position.z = 0.018;
    wg.add(outer, glassBack, pvcFrameT, pvcFrameB, pvcFrameL, pvcFrameR, pvcCenter);
    roofGroup.add(wg);
  };
  // 2 front 2nd-floor windows (IMG_5515, image_54ab565f.png!)
  addUpperWindow(-0.8, WALL_HEIGHT + 1.15, 9.365, 1.38, 1.44, 0);
  addUpperWindow(1.9, WALL_HEIGHT + 1.15, 9.365, 1.32, 1.44, 0);
  // 2 BACK (-Z) 2nd-floor windows facing backyard garden (IMG_5533, IMG_5534!)
  addUpperWindow(-0.85, WALL_HEIGHT + 1.18, -5.775, 1.42, 1.46, Math.PI);
  addUpperWindow(1.75, WALL_HEIGHT + 1.08, -5.775, 1.04, 1.22, Math.PI);
  // 2 left-side (-X) 2nd-floor windows directly above 1st-floor side windows (IMG_5518, IMG_5519, image_54ab565f.png!)
  addUpperWindow(-4.745, WALL_HEIGHT + 1.08, 1.0, 1.25, 1.32, -Math.PI / 2);
  addUpperWindow(-4.745, WALL_HEIGHT + 1.08, -0.9, 0.88, 1.28, -Math.PI / 2);

  // Classic Yagi directional TV antenna mast on back roof peak (IMG_5533, IMG_5534!)
  const antMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 1.65, 6)), chromeMat);
  antMast.position.set(-0.05, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 2.15, -4.65);
  const antBoom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6)), chromeMat);
  antBoom.rotation.z = Math.PI / 2;
  antBoom.rotation.y = 0.45;
  antBoom.position.set(-0.05, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 2.85, -4.65);
  roofGroup.add(antMast, antBoom);
  for (let ai = -2; ai <= 2; ai++) {
    const elem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.55 - Math.abs(ai) * 0.07, 5)), chromeMat);
    elem.rotation.x = Math.PI / 2;
    elem.position.set(-0.05 + ai * 0.22, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 2.85, -4.65 - ai * 0.1);
    roofGroup.add(elem);
  }

  // Blue-grey scalloped gable fascia trim along front & back roof edges (IMG_5515, IMG_5533!)
  const fasciaL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.22, 0.16)), fasciaBlueMat);
  fasciaL.position.set(-1.75, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.16, 9.42);
  fasciaL.rotation.z = 0.26;
  const fasciaR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.22, 0.16)), fasciaBlueMat);
  fasciaR.position.set(1.95, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.16, 9.42);
  fasciaR.rotation.z = -0.26;
  const fasciaBL = fasciaL.clone();
  fasciaBL.position.z = -5.82;
  const fasciaBR = fasciaR.clone();
  fasciaBR.position.z = -5.82;
  roofGroup.add(fasciaL, fasciaR, fasciaBL, fasciaBR);

  // Upper half-mansard / pitched roof slopes + left-side transverse dormer gable (extended to z=9.6)
  const roofCheekL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.18, 15.6)), roofMat);
  roofCheekL.position.set(-4.35, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 0.32, 1.8);
  roofCheekL.rotation.z = 0.56;
  const roofCheekR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.18, 15.6)), roofMat);
  roofCheekR.position.set(4.55, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 0.32, 1.8);
  roofCheekR.rotation.z = -0.56;

  const roofUpperL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.18, 15.6)), roofMat);
  roofUpperL.position.set(-1.75, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.22, 1.8);
  roofUpperL.rotation.z = 0.26;
  const roofUpperR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.18, 15.6)), roofMat);
  roofUpperR.position.set(1.95, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.22, 1.8);
  roofUpperR.rotation.z = -0.26;

  // Transverse left-side (-X) roof dormer framing the 2 side upper windows (image_54ab565f.png, IMG_5533!)
  const dormerSlopeF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 2.9)), roofMat);
  dormerSlopeF.position.set(-3.3, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 0.72, 1.35);
  dormerSlopeF.rotation.x = 0.42;
  const dormerSlopeB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 2.9)), roofMat);
  dormerSlopeB.position.set(-3.3, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 0.72, -1.25);
  dormerSlopeB.rotation.x = -0.42;
  const dormerGableShape = new THREE.Shape();
  dormerGableShape.moveTo(-2.5, 0);
  dormerGableShape.lineTo(2.5, 0);
  dormerGableShape.lineTo(0, 1.18);
  dormerGableShape.closePath();
  const dormerGable = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(dormerGableShape, { depth: 0.24, bevelEnabled: false })),
    whiteBrickMat,
  );
  dormerGable.rotation.y = Math.PI / 2;
  dormerGable.position.set(-4.72, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 0.02, 0.05);
  roofGroup.add(roofCheekL, roofCheekR, roofUpperL, roofUpperR, dormerSlopeF, dormerSlopeB, dormerGable);

  // Winter roof snow caps
  const snowUpperL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.08, 0.14, 15.66)), snowMat);
  snowUpperL.position.set(-1.75, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.34, 1.8);
  snowUpperL.rotation.z = 0.26;
  const snowUpperR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.08, 0.14, 15.66)), snowMat);
  snowUpperR.position.set(1.95, HOUSE_FLOOR_Y + WALL_HEIGHT + secondFloorH + 1.34, 1.8);
  snowUpperR.rotation.z = -0.26;
  const snowPorchTambur = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 0.12, 5.44)), snowMat);
  snowPorchTambur.position.set(-5.7, HOUSE_FLOOR_Y + WALL_HEIGHT + 0.3, -3.12);
  snowPorchTambur.rotation.z = 0.14;
  snowRoofGroup.add(snowUpperL, snowUpperR, snowPorchTambur);

  // =========================================================================
  // 5. INTERACTIVE HINGED DOORS (All 7 Doors of House №12!)
  // =========================================================================
  const doorOpenState: Record<string, boolean> = {};
  const doorPivots = new Map<string, { pivot: THREE.Group; targetAngle: number; currentAngle: number }>();
  const hotspots: Record<string, HotspotInfo> = {};
  const hitboxMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const beacons: THREE.Mesh[] = [];

  const registerHotspot = (info: HotspotInfo, boxSize: [number, number, number] = [1.1, 1.8, 1.1]) => {
    hotspots[info.id] = info;
    const hb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(...boxSize)), hitboxMat);
    hb.position.set(info.x, info.y, info.z);
    hb.userData.hotspotId = info.id;
    root.add(hb);
    hotspotHitboxes.push(hb);

    const beacon = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.08, 0)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe6a15c, transparent: true, opacity: 0.78 })),
    );
    beacon.position.set(info.x, info.y + 0.65, info.z);
    beacon.userData.baseY = info.y + 0.65;
    root.add(beacon);
    beacons.push(beacon);
  };

  const carvedWoodDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carvedWoodDoorMap,
      roughness: 0.44,
      metalness: 0.04,
    }),
  );
  const archedWoodDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.archedWoodDoorMap,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );

  const oakArchedDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.oakArchedDoorMap,
      roughness: 0.4,
      metalness: 0.04,
    }),
  );
  const honeyOakFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb66d2a, roughness: 0.44, metalness: 0.04 }),
  );
  const frostedKitchenGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4e6,
      roughness: 0.35,
      metalness: 0.06,
      transparent: true,
      opacity: 0.62,
    }),
  );

  for (const door of blueprint.doors) {
    doorOpenState[door.id] = door.initiallyOpen;
    const isBackVerandaDoor = door.id === 'back_veranda_door';
    const isOakDoor = door.woodTone === 'oak';
    const isArchedInteriorDoor =
      door.id === 'main_house_door' ||
      door.id === 'predbannik_door' ||
      door.id === 'bathroom_door' ||
      door.id === 'toilet_door' ||
      door.id === 'bedroom_grey_door' ||
      door.id === 'bedroom_green_door';
    const doorBaseY = isBackVerandaDoor ? 0.16 : HOUSE_FLOOR_Y;
    const doorGrp = new THREE.Group();
    doorGrp.position.set(door.x, doorBaseY, door.z);
    if (door.rotationY !== undefined) {
      doorGrp.rotation.y = door.rotationY;
    } else if (door.orientation === 'vertical') {
      doorGrp.rotation.y = Math.PI / 2;
    }

    const leafMat = isBackVerandaDoor
      ? whitePvcMat
      : door.isExterior
        ? darkDoorMat
        : isOakDoor
          ? honeyOakFrameMat
          : isArchedInteriorDoor
            ? walnutMat
            : darkWoodMat;
    const frameH = door.id === 'porch_door' ? CUTAWAY_HEIGHT : 2.14;
    const jambDepth = door.id === 'toilet_door' || door.id === 'bathroom_door' ? 0.18 : 0.24;
    const jambL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, frameH, jambDepth)), leafMat);
    jambL.position.set(-door.width / 2, frameH / 2, 0);
    const jambR = jambL.clone();
    jambR.position.x = door.width / 2;
    doorGrp.add(jambL, jambR);
    if (door.id === 'porch_door') {
      const upperFrame = new THREE.Group();
      upperFrame.position.set(door.x, doorBaseY, door.z);
      const uJambL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.14 - CUTAWAY_HEIGHT, 0.24)), leafMat);
      uJambL.position.set(-door.width / 2, CUTAWAY_HEIGHT + (2.14 - CUTAWAY_HEIGHT) / 2, 0);
      const uJambR = uJambL.clone();
      uJambR.position.x = door.width / 2;
      const uLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(door.width + 0.1, 0.08, 0.24)), leafMat);
      uLintel.position.set(0, 2.14, 0);
      upperFrame.add(uJambL, uJambR, uLintel);
      cutawayUpper.south.add(upperFrame);
    } else {
      const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(door.width + 0.1, 0.08, jambDepth)), leafMat);
      lintel.position.set(0, 2.14, 0);
      doorGrp.add(lintel);
    }

    const hingeRight = door.hingeSide === 'right';
    const dir = hingeRight ? -1 : 1;
    const pivot = new THREE.Group();
    // Mount kitchen_door hinges on Hall (-X / local -Z) face of the jamb so 171° open leaf lies flush against the wall with zero clipping!
    const pivotZOffset = door.id === 'kitchen_door' ? -0.125 : 0;
    pivot.position.set(hingeRight ? door.width / 2 - 0.04 : -door.width / 2 + 0.04, 0, pivotZOffset);
    const leafW = door.width - 0.1;

    if (door.isGlazed && door.id === 'kitchen_door') {
      // Authentic 2x4 frosted/patterned glazed wooden kitchen door (IMG_5556, IMG_5558, IMG_5559!)
      const frameDoorMat = walnutMat;
      const botPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.7, 0.052)), frameDoorMat);
      botPanel.position.set(dir * (leafW / 2), 0.35, 0);
      const botInset = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW - 0.16, 0.44, 0.058)), darkWoodMat);
      botInset.position.set(dir * (leafW / 2), 0.35, 0);
      const stL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.08, 0.052)), frameDoorMat);
      stL.position.set(dir * 0.05, 1.04, 0);
      const stR = stL.clone();
      stR.position.x = dir * (leafW - 0.05);
      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.12, 0.052)), frameDoorMat);
      topRail.position.set(dir * (leafW / 2), 2.02, 0);
      const midRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.075, 0.052)), frameDoorMat);
      midRail.position.set(dir * (leafW / 2), 0.72, 0);
      const glassPane = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(leafW - 0.18, 1.24, 0.018)),
        frostedKitchenGlassMat,
      );
      glassPane.position.set(dir * (leafW / 2), 1.36, 0);
      // 2x4 grid muntins (1 central vertical + 3 horizontal dividers)
      const vMuntin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 1.26, 0.034)), frameDoorMat);
      vMuntin.position.set(dir * (leafW / 2), 1.36, 0);
      pivot.add(botPanel, botInset, stL, stR, topRail, midRail, glassPane, vMuntin);
      for (const hy of [1.04, 1.36, 1.68]) {
        const hMuntin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW - 0.18, 0.028, 0.034)), frameDoorMat);
        hMuntin.position.set(dir * (leafW / 2), hy, 0);
        pivot.add(hMuntin);
      }
    } else if (door.isGlazed) {
      // Glazed white PVC back veranda door
      const frameDoorMat = isBackVerandaDoor ? whitePvcMat : darkWoodMat;
      const botPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.78, 0.055)), frameDoorMat);
      botPanel.position.set(dir * (leafW / 2), 0.39, 0);
      const stL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 2.08, 0.055)), frameDoorMat);
      stL.position.set(dir * 0.055, 1.04, 0);
      const stR = stL.clone();
      stR.position.x = dir * (leafW - 0.055);
      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.13, 0.055)), frameDoorMat);
      topRail.position.set(dir * (leafW / 2), 2.01, 0);
      const glassPane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW - 0.22, 1.18, 0.02)), glassMat);
      glassPane.position.set(dir * (leafW / 2), 1.38, 0);
      pivot.add(botPanel, stL, stR, topRail, glassPane);
    } else if (door.twoSidedWoodInner) {
      // Dual-sided entrance door (IMG_5527 & IMG_5529): dark metal on Tambur (-Z local) + carved walnut arched panel on House (+Z local)
      const metalLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 2.08, 0.036)), darkDoorMat);
      metalLeaf.position.set(dir * (leafW / 2), 1.04, -0.012);
      metalLeaf.castShadow = true;
      const woodLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW - 0.02, 2.04, 0.024)), carvedWoodDoorMat);
      woodLeaf.position.set(dir * (leafW / 2), 1.04, 0.018);
      woodLeaf.castShadow = true;
      pivot.add(metalLeaf, woodLeaf);
    } else if (isArchedInteriorDoor) {
      // Warm honey-oak (toilet_door) or reddish-walnut (bathroom/main/predbannik) arched-panel wooden interior door!
      const leaf = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(leafW, 2.08, 0.05)),
        isOakDoor ? oakArchedDoorMat : archedWoodDoorMat,
      );
      leaf.position.set(dir * (leafW / 2), 1.04, 0);
      leaf.castShadow = true;
      pivot.add(leaf);
    } else {
      const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 2.08, 0.055)), leafMat);
      leaf.position.set(dir * (leafW / 2), 1.04, 0);
      leaf.castShadow = true;
      pivot.add(leaf);
    }

    const handleX = dir * (leafW - 0.11);
    if (door.id === 'entry_door' || door.id === 'porch_door') {
      // Realistic chrome lever handles + round upper deadbolt lock (IMG_5526, IMG_5527, IMG_5529)
      for (const zSign of [1, -1]) {
        const rose = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 10)), chromeMat);
        rose.rotation.x = Math.PI / 2;
        rose.position.set(handleX, 1.0, zSign * 0.038);
        const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.022, 0.02)), chromeMat);
        lever.position.set(handleX - dir * 0.04, 1.0, zSign * 0.064);
        const deadbolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 8)), chromeMat);
        deadbolt.rotation.x = Math.PI / 2;
        deadbolt.position.set(handleX, 1.24, zSign * 0.04);
        pivot.add(rose, lever, deadbolt);
      }
    } else if (isArchedInteriorDoor || door.id === 'kitchen_door') {
      // Brass-bronze classic lever handle plates on arched & glazed wooden interior doors
      for (const zSign of [1, -1]) {
        const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.15, 0.014)), brassMat);
        plate.position.set(handleX, 1.0, zSign * 0.032);
        const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.02, 0.02)), brassMat);
        lever.position.set(handleX - dir * 0.04, 1.02, zSign * 0.056);
        pivot.add(plate, lever);
      }
    } else {
      const handleF = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 8, 8)), brassMat);
      handleF.position.set(handleX, 1.0, 0.055);
      const handleB = handleF.clone();
      handleB.position.z = -0.055;
      pivot.add(handleF, handleB);
    }

    // Real-life clothes/cloth draped over top edge of open bedroom doors (IMG_5581, IMG_5584, IMG_5586, IMG_5588!)
    if (door.id === 'bedroom_green_door') {
      const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.92 }));
      const coatTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.08, 0.095)), coatMat);
      coatTop.position.set(dir * (leafW - 0.16), 2.04, 0);
      const coat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.66, 0.04)), coatMat);
      coat.position.set(dir * (leafW - 0.16), 1.69, -0.042);
      const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.5, 0.036)), coatMat);
      sleeve.position.set(dir * (leafW - 0.01), 1.62, -0.048);
      sleeve.rotation.z = dir * 0.14;
      const smallCloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.14, 0.025)), whitePvcMat);
      smallCloth.position.set(dir * (leafW - 0.11), 0.92, -0.056);
      pivot.add(coatTop, coat, sleeve, smallCloth);
    } else if (door.id === 'bedroom_grey_door') {
      const greenClothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265c3a, roughness: 0.88 }));
      const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.11, 0.072)), greenClothMat);
      cloth.position.set(dir * (leafW - 0.14), 2.03, 0);
      cloth.rotation.z = 0.16;
      pivot.add(cloth);
    }

    const openAngle = (door.swingDir ?? 1) * (door.openAngle ?? 1.48);
    const initAngle = door.initiallyOpen ? openAngle : 0;
    pivot.rotation.y = initAngle;
    doorGrp.add(pivot);
    root.add(doorGrp);

    doorPivots.set(door.id, { pivot, targetAngle: initAngle, currentAngle: initAngle });

    registerHotspot(
      {
        id: door.id,
        kind: 'door',
        name: door.name,
        room: door.roomLabel,
        actionLabel: 'Открыть дверь',
        activeLabel: 'Закрыть дверь',
        x: door.x,
        y: HOUSE_FLOOR_Y + 1.15,
        z: door.z,
        active: door.initiallyOpen,
      },
      door.rotationY !== undefined
        ? [0.9, 2.0, 0.9]
        : door.orientation === 'horizontal'
          ? [door.width + 0.2, 2.0, 0.7]
          : [0.7, 2.0, door.width + 0.2],
    );
  }

  // =========================================================================
  // 6. AUTHENTIC FURNISHING OF ALL 10 ROOMS (FROM THE 25 REAL PHOTOS!)
  // =========================================================================
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotY = 0,
    parent: THREE.Object3D = root,
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, HOUSE_FLOOR_Y + y, z);
    m.rotation.y = rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- A. ТАМБУР 1-В-1 (IMG_5526, IMG_5527, IMG_5528, IMG_5529 — clean, no bags/sacks!) ---
  // 1. Layered rugs: burgundy striped entrance mat + large red-orange floral Persian carpet
  const burgundyEntryMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.016, 0.86)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.burgundyMatMap, roughness: 0.94 })),
  );
  burgundyEntryMat.position.set(-5.66, HOUSE_FLOOR_Y + 0.032, -2.98);
  root.add(burgundyEntryMat);

  const redCarpet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 0.018, 1.88)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.redCarpetMap, roughness: 0.94 })),
  );
  redCarpet.position.set(-5.64, HOUSE_FLOOR_Y + 0.028, -4.38);
  root.add(redCarpet);

  // 2. Tall white 2-door refrigerator in back-right corner (IMG_5527, IMG_5529)
  addBox(0.58, 1.82, 0.58, -5.08, 0.91, -5.14, whitePvcMat);
  // Subtle freezer/fridge horizontal split seam + top control strip + neat storage box on top
  addBox(0.59, 0.014, 0.59, -5.08, 0.68, -5.14, darkMetalMat);
  addBox(0.46, 0.055, 0.02, -5.08, 1.76, -4.84, chromeMat);
  addBox(0.02, 0.24, 0.028, -5.32, 0.86, -4.83, chromeMat);
  addBox(0.02, 0.22, 0.028, -5.32, 0.52, -4.83, chromeMat);
  addBox(0.32, 0.16, 0.26, -5.16, 1.9, -5.14, trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.5 })));

  // 3. Long low dark-brown wooden credenza (тумба) along west wall (clean top, no bags!)
  addBox(0.42, 0.72, 1.62, -6.34, 0.36, -4.46, darkWoodMat);
  addBox(0.45, 0.035, 1.66, -6.34, 0.73, -4.46, walnutMat);
  // Subtle cabinet door seams & brass pulls on credenza
  for (const cz of [-4.95, -4.46, -3.97]) {
    addBox(0.02, 0.12, 0.02, -6.12, 0.42, cz, brassMat);
  }

  // 4. Three neatly rolled rugs standing upright between credenza and shoe rack (IMG_5527!)
  for (const [rx, rz, rh, col] of [
    [-6.36, -3.56, 0.92, 0x243347],
    [-6.42, -3.44, 0.76, 0x9c726c],
    [-6.29, -3.48, 0.84, 0x6b563c],
  ] as [number, number, number, number][]) {
    const roll = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, rh, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })),
    );
    roll.position.set(rx, HOUSE_FLOOR_Y + rh / 2 + 0.02, rz);
    roll.castShadow = true;
    root.add(roll);
  }

  // 5. Low grey 2-tier shoe rack + neat pairs of clogs & slippers along front-west wall (IMG_5527, IMG_5528!)
  const shoeRackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.55 }));
  addBox(0.3, 0.035, 0.74, -6.38, 0.38, -2.98, shoeRackMat);
  addBox(0.28, 0.03, 0.7, -6.38, 0.18, -2.98, shoeRackMat);
  addBox(0.3, 0.4, 0.035, -6.38, 0.2, -3.33, shoeRackMat);
  addBox(0.3, 0.4, 0.035, -6.38, 0.2, -2.63, shoeRackMat);
  // Neat pair of dark-green garden clogs by the mat + cream slippers on top shelf
  const clogMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x244734, roughness: 0.75 }));
  addBox(0.22, 0.075, 0.095, -6.12, 0.055, -2.92, clogMat, 0.18);
  addBox(0.22, 0.075, 0.095, -6.12, 0.055, -3.05, clogMat, -0.08);
  addBox(0.2, 0.06, 0.09, -6.36, 0.42, -2.84, trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.85 })));
  addBox(0.2, 0.06, 0.09, -6.36, 0.42, -2.96, trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.85 })));

  // 6. Frameless vertical wall mirror + sculpted dark winter coat on hanger (IMG_5527, IMG_5528!)
  addBox(0.025, 1.12, 0.34, -6.54, 1.38, -2.69, mirrorMat, 0, cutawayUpper.west);
  addBox(0.032, 0.04, 0.36, -6.54, 0.82, -2.69, darkMetalMat, 0, cutawayUpper.west);
  const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.94 }));
  const coatGrp = new THREE.Group();
  coatGrp.position.set(-6.49, HOUSE_FLOOR_Y + 1.56, -3.02);
  // Hanger wire hook touching top wooden window casing
  const hangerHook = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), darkMetalMat);
  hangerHook.position.set(0, 0.56, 0);
  const coatCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.09, 10)), coatMat);
  coatCollar.scale.set(0.55, 1, 1.3);
  coatCollar.position.set(0, 0.44, 0);
  const coatBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.88, 0.28)), coatMat);
  coatBody.position.set(0, -0.02, 0);
  const coatHem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.22, 0.31)), coatMat);
  coatHem.position.set(0, -0.36, 0);
  const sleeveL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.56, 8)), coatMat);
  sleeveL.scale.set(0.7, 1, 1);
  sleeveL.position.set(0.005, 0.12, -0.165);
  sleeveL.rotation.x = 0.08;
  const sleeveR = sleeveL.clone();
  sleeveR.position.z = 0.165;
  sleeveR.rotation.x = -0.08;
  coatGrp.add(hangerHook, coatCollar, coatBody, coatHem, sleeveL, sleeveR);
  cutawayUpper.west.add(coatGrp);

  // 7. Small wooden corner stool/stand in front-right corner (clean, no bags! IMG_5528)
  addBox(0.36, 0.04, 0.34, -5.0, 0.44, -2.76, warmWoodMat);
  for (const [sx, sz] of [
    [-5.14, -2.89],
    [-4.86, -2.89],
    [-5.14, -2.63],
    [-4.86, -2.63],
  ]) {
    addBox(0.04, 0.42, 0.04, sx, 0.21, sz, darkWoodMat);
  }

  // 8. Round glass industrial bulkhead wall lamp (круглый плафон) high on East wall (IMG_5527, IMG_5528, IMG_5529!)
  const tamburLampGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7efe0,
      emissive: 0xffc978,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    }),
  );
  const tamburLampGrp = new THREE.Group();
  tamburLampGrp.position.set(-4.78, HOUSE_FLOOR_Y + 2.34, -3.44);
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.165, 0.175, 0.055, 18)), whitePvcMat);
  lampBase.rotation.z = Math.PI / 2;
  const lampRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.135, 0.012, 8, 20)), walkwayMat);
  lampRing.rotation.y = Math.PI / 2;
  lampRing.position.x = -0.028;
  const lampDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 16, 10)), tamburLampGlassMat);
  lampDome.scale.set(0.55, 1.0, 1.0);
  lampDome.position.x = -0.025;
  tamburLampGrp.add(lampBase, lampRing, lampDome);
  cutawayUpper.west.add(tamburLampGrp);

  const tamburLight = new THREE.PointLight(0xffdfa8, 1.0, 7.2, 1.65);
  tamburLight.position.set(-5.35, HOUSE_FLOOR_Y + 2.25, -3.75);
  root.add(tamburLight);
  registerHotspot(
    {
      id: 'tambur_lamp',
      kind: 'lamp',
      name: 'Плафон в тамбуре',
      room: 'Тамбур (белый кирпич)',
      actionLabel: 'Включить свет',
      activeLabel: 'Выключить свет',
      x: -5.05,
      y: HOUSE_FLOOR_Y + 2.15,
      z: -3.44,
      active: true,
    },
    [0.65, 0.75, 0.65],
  );

  // --- B. ПРИХОЖАЯ 1-В-1 (IMG_5536, IMG_5537, IMG_5538, IMG_5539, IMG_5542 — wider stairs & wardrobe, West-wall radiator/shoe rack!) ---
  const brownRugMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.brownRugMap, roughness: 0.94 }));
  // 1. Two ornate dark-brown & beige traditional carpets on amber plank floor (IMG_5536, IMG_5538, IMG_5542!)
  const entryRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.018, 0.88)), brownRugMat);
  entryRug.position.set(-3.84, HOUSE_FLOOR_Y + 0.032, -4.02);
  const midRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.018, 0.96)), brownRugMat);
  midRug.position.set(-2.65, HOUSE_FLOOR_Y + 0.032, -3.28);
  root.add(entryRug, midRug);

  // 2. WIDER dark varnished wooden staircase rising EAST (+X) along North wall to 2nd floor (width 0.98m, IMG_5537!)
  const stairWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2210, roughness: 0.36, metalness: 0.05 }));
  const stairGrp = new THREE.Group();
  // Bottom landing / starter tread right beneath veranda window
  const stairBasePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.98)), stairWoodMat);
  stairBasePad.position.set(-3.76, HOUSE_FLOOR_Y + 0.07, -5.0);
  stairGrp.add(stairBasePad);
  // 13 ascending wooden steps rising from x = -3.48 up to x = -1.26 (wider 0.98m treads!)
  const stairSteps = 13;
  for (let i = 0; i < stairSteps; i++) {
    const sx = -3.48 + i * 0.185;
    const sy = HOUSE_FLOOR_Y + 0.18 + i * 0.185;
    const tread = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.045, 0.98)), stairWoodMat);
    tread.position.set(sx, sy, -5.0);
    tread.castShadow = true;
    tread.receiveShadow = true;
    const riser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.185, 0.96)), stairWoodMat);
    riser.position.set(sx - 0.095, sy - 0.09, -5.0);
    stairGrp.add(tread, riser);
  }
  // Solid diagonal cream plaster side wall supporting staircase on Прихожая (+Z) face (at z = -4.52!)
  const stairWallShape = new THREE.Shape();
  stairWallShape.moveTo(0, 0);
  stairWallShape.lineTo(2.45, 0);
  stairWallShape.lineTo(2.45, 2.48);
  stairWallShape.lineTo(0, 0.2);
  stairWallShape.closePath();
  const stairSideWall = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(stairWallShape, { depth: 0.09, bevelEnabled: false })),
    hallwayMat,
  );
  stairSideWall.position.set(-3.65, HOUSE_FLOOR_Y, -4.54);
  stairGrp.add(stairSideWall);
  // Carved square wooden newel post (столб) at foot of railing + cap (IMG_5536, IMG_5539!)
  const newelPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 1.08, 0.13)), stairWoodMat);
  newelPost.position.set(-3.6, HOUSE_FLOOR_Y + 0.56, -4.5);
  const newelCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.045, 0.16)), stairWoodMat);
  newelCap.position.set(-3.6, HOUSE_FLOOR_Y + 1.11, -4.5);
  stairGrp.add(newelPost, newelCap);
  // Angled wooden stringer cap, handrail & 14 turned balusters rising gracefully along the stairs (IMG_5536, IMG_5539!)
  const railRunX = 2.38;
  const railRiseY = 2.36;
  const railLen = Math.hypot(railRunX, railRiseY);
  const railAngle = Math.atan2(railRiseY, railRunX);
  const handrail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railLen, 0.065, 0.075)), stairWoodMat);
  handrail.position.set(-3.6 + railRunX / 2, HOUSE_FLOOR_Y + 1.06 + railRiseY / 2, -4.5);
  handrail.rotation.z = railAngle;
  const stringerCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railLen, 0.05, 0.09)), stairWoodMat);
  stringerCap.position.set(-3.6 + railRunX / 2, HOUSE_FLOOR_Y + 0.24 + railRiseY / 2, -4.5);
  stringerCap.rotation.z = railAngle;
  stairGrp.add(handrail, stringerCap);
  for (let b = 1; b <= 14; b++) {
    const t = b / 15;
    const bx = -3.6 + t * railRunX;
    const byBot = HOUSE_FLOOR_Y + 0.24 + t * railRiseY;
    const bal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.022, 0.82, 8)), stairWoodMat);
    bal.position.set(bx, byBot + 0.41, -4.5);
    stairGrp.add(bal);
  }
  // Upper staircase grey pipe handrail + small white radiator high on North wall (visible looking up stairs, IMG_5539!)
  const upperPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 2.2, 8)), walkwayMat);
  upperPipe.position.set(-2.3, HOUSE_FLOOR_Y + 2.7, -5.4);
  upperPipe.rotation.z = railAngle * 0.92;
  const upperRad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.42, 0.09)), whitePvcMat);
  upperRad.position.set(-1.92, HOUSE_FLOOR_Y + 3.05, -5.38);
  roofGroup.add(upperPipe, upperRad);
  root.add(stairGrp);

  // 3. White interior sill + 3 potted green houseplants at the Прихожая veranda window (IMG_5539!)
  addBox(0.96, 0.045, 0.22, -4.05, 0.87, -5.42, whitePvcMat);
  const potTerracottaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3a25, roughness: 0.78 }));
  const indoorLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d5c32, roughness: 0.72 }));
  for (const [px, potH, potR, isWhite, plantH] of [
    [-4.3, 0.14, 0.075, false, 0.22],
    [-4.04, 0.18, 0.095, true, 0.48],
    [-3.78, 0.14, 0.072, false, 0.3],
  ] as [number, number, number, boolean, number][]) {
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(potR, potR * 0.76, potH, 10)),
      isWhite ? whitePvcMat : potTerracottaMat,
    );
    pot.position.set(px, HOUSE_FLOOR_Y + 0.89 + potH / 2, -5.4);
    const foliage = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(plantH * 0.32, 0)), indoorLeafMat);
    foliage.scale.set(0.85, 1.5, 0.85);
    foliage.position.set(px, HOUSE_FLOOR_Y + 0.89 + potH + plantH * 0.38, -5.4);
    root.add(pot, foliage);
  }

  // 4. Small brown upholstered wooden stool tucked beside lower staircase wall (IMG_5536, IMG_5537!)
  addBox(0.36, 0.055, 0.3, -2.02, 0.43, -4.3, trackMat(new THREE.MeshStandardMaterial({ color: 0x4f3b2e, roughness: 0.9 })));
  for (const [sx, sz] of [
    [-2.15, -4.4],
    [-1.89, -4.4],
    [-2.15, -4.2],
    [-1.89, -4.2],
  ]) {
    addBox(0.038, 0.4, 0.038, sx, 0.2, sz, walnutMat);
  }

  // 5. WIDER tall dark-brown wooden hall coat wardrobe (0.94m wide — wider than 0.80m predbannik_door, matching IMG_5537 1-to-1!)
  const hallWardrobeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2b18, roughness: 0.44, metalness: 0.04 }));
  const hallWardrobeBackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2212, roughness: 0.52 }));
  // Spans z in [-3.58, -2.64] (0.94m total: 0.58m open coat/shoe bay + 0.36m arched-mirror cabinet wing!)
  addBox(0.035, 2.08, 0.94, -1.32, 1.04, -3.11, hallWardrobeBackMat);
  addBox(0.38, 2.08, 0.032, -1.5, 1.04, -3.57, hallWardrobeMat);
  addBox(0.38, 2.08, 0.032, -1.5, 1.04, -2.65, hallWardrobeMat);
  addBox(0.38, 0.035, 0.94, -1.5, 2.07, -3.11, hallWardrobeMat);
  // Top hat shelf + 2-tier lower shoe cubby across left open bay (z in [-3.56, -2.98])
  addBox(0.36, 0.03, 0.58, -1.5, 1.78, -3.27, hallWardrobeMat);
  addBox(0.36, 0.03, 0.58, -1.5, 0.44, -3.27, hallWardrobeMat);
  addBox(0.34, 0.025, 0.58, -1.5, 0.22, -3.27, hallWardrobeMat);
  // Right mirror cabinet wing (0.36m wide, z in [-3.0, -2.64]) with tall wide ARCHED-TOP mirror (IMG_5537!)
  addBox(0.38, 2.06, 0.36, -1.5, 1.03, -2.82, hallWardrobeMat);
  addBox(0.018, 1.18, 0.27, -1.7, 1.14, -2.82, mirrorMat);
  const mirrorArch = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.135, 20, 0, Math.PI)), mirrorMat);
  mirrorArch.rotation.y = -Math.PI / 2;
  mirrorArch.position.set(-1.71, HOUSE_FLOOR_Y + 1.73, -2.82);
  root.add(mirrorArch);
  // Draped winter coats (burgundy coat on left, full hooded black winter parka center, warm beige coat below) + neat hats & slippers
  const parkaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.92 }));
  const berryCoatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f2948, roughness: 0.88 }));
  const beigeCoatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbaaa90, roughness: 0.92 }));
  addBox(0.14, 0.66, 0.16, -1.46, 1.24, -3.47, berryCoatMat);
  const parkaBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.21, 0.72, 10)), parkaMat);
  parkaBody.scale.set(0.68, 1.0, 1.32);
  parkaBody.position.set(-1.52, HOUSE_FLOOR_Y + 1.24, -3.25);
  const parkaHood = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 8, 6)), parkaMat);
  parkaHood.position.set(-1.5, HOUSE_FLOOR_Y + 1.64, -3.25);
  root.add(parkaBody, parkaHood);
  addBox(0.15, 0.22, 0.34, -1.5, 0.78, -3.26, beigeCoatMat);
  // Winter cap on upper shelf + neat shoes/slippers on 2-tier cubby
  addBox(0.18, 0.1, 0.24, -1.5, 1.85, -3.24, parkaMat);
  for (const [sy, sz, mat] of [
    [0.27, -3.46, whitePvcMat],
    [0.27, -3.36, whitePvcMat],
    [0.27, -3.22, parkaMat],
    [0.27, -3.12, parkaMat],
    [0.06, -3.38, beigeCoatMat],
    [0.06, -3.28, beigeCoatMat],
    [0.06, -3.14, whitePvcMat],
  ] as [number, number, THREE.Material][]) {
    addBox(0.18, 0.06, 0.075, -1.51, sy, sz, mat);
  }

  // 6. Iconic Gold-on-Dark Arabic Calligraphy Plaque centered ABOVE main_house_door on South wall (z = -2.65, IMG_5537, IMG_5538, IMG_5542!)
  const calPlaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.04, 0.34, 0.04)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.calligraphyMap, roughness: 0.38 })),
  );
  calPlaque.position.set(-2.75, HOUSE_FLOOR_Y + 2.4, -2.65);
  cutawayUpper.interior.add(calPlaque);

  // 7. South-West corner of Прихожая 1-to-1 (IMG_5538!):
  //    - White electrical panel (щиток) flush on SOUTH wall next to SW corner
  //    - Vertical grey heating pipe in the SW corner
  //    - Cast-iron radiator + dark wooden 2-tier shoe rack + boots + rubber boot tray FLUSH AGAINST WEST WALL (x ~ -4.38, right beside entry_door!)
  addBox(0.32, 0.46, 0.12, -3.68, 1.48, -2.7, whitePvcMat, 0, cutawayUpper.interior);
  const prihPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, WALL_HEIGHT, 10)), walkwayMat);
  prihPipe.position.set(-4.38, HOUSE_FLOOR_Y + WALL_HEIGHT / 2, -2.7);
  cutawayUpper.interior.add(prihPipe);
  // Multi-rib cast-iron radiator mounted flush against WEST wall (x = -4.36, z in [-3.40, -2.78])!
  const radMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x868c92, roughness: 0.42, metalness: 0.45 }));
  for (let r = 0; r < 9; r++) {
    addBox(0.11, 0.56, 0.042, -4.36, 0.62, -2.82 - r * 0.072, radMat);
  }
  // Low dark wooden 2-tier shoe rack (обувной шкафчик) flush against WEST wall directly under the radiator (IMG_5538!)
  addBox(0.28, 0.28, 0.78, -4.29, 0.14, -3.12, darkWoodMat);
  addBox(0.26, 0.025, 0.74, -4.29, 0.15, -3.12, walnutMat);
  // Black rubber boot tray directly in front of the West-wall shoe rack (IMG_5538!)
  addBox(0.32, 0.018, 0.68, -3.96, 0.02, -3.12, trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.88 })));
  // Neat winter boots & sneakers lined along the West-wall shoe rack
  const bootMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.82 }));
  const tanBootMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa08868, roughness: 0.85 }));
  addBox(0.2, 0.18, 0.11, -4.28, 0.37, -2.88, tanBootMat);
  addBox(0.2, 0.18, 0.11, -4.28, 0.37, -3.02, tanBootMat);
  addBox(0.2, 0.16, 0.11, -4.28, 0.36, -3.2, bootMat);
  addBox(0.2, 0.16, 0.11, -4.28, 0.36, -3.34, bootMat);
  addBox(0.18, 0.14, 0.1, -3.96, 0.09, -3.32, tanBootMat);
  addBox(0.18, 0.14, 0.1, -3.96, 0.09, -3.2, tanBootMat);

  // 8. Central hanging white glass dome pendant light in Прихожая (lowered cleanly into sightline like IMG_5536, IMG_5537!)
  const prihLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffcf5,
      emissive: 0xffe4b2,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );
  const prihLampGrp = new THREE.Group();
  prihLampGrp.position.set(-2.55, HOUSE_FLOOR_Y + 2.26, -3.72);
  const prihChain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.58, 6)), chromeMat);
  prihChain.position.y = 0.31;
  const prihShade = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    prihLampMat,
  );
  prihShade.position.y = 0.02;
  prihLampGrp.add(prihChain, prihShade);
  roofGroup.add(prihLampGrp);

  const prihLight = new THREE.PointLight(0xffe7bd, 1.35, 8.2, 1.55);
  prihLight.position.set(-2.55, HOUSE_FLOOR_Y + 2.12, -3.72);
  root.add(prihLight);
  registerHotspot(
    {
      id: 'prihozhaya_lamp',
      kind: 'lamp',
      name: 'Люстра в прихожей',
      room: 'Прихожая и лестница',
      actionLabel: 'Включить свет',
      activeLabel: 'Выключить свет',
      x: -2.55,
      y: HOUSE_FLOOR_Y + 2.25,
      z: -3.72,
      active: true,
    },
    [0.7, 0.7, 0.7],
  );

  // --- B2. ПРЕДБАННИК 1-В-1 (IMG_5540, IMG_5541 — exact corner вагонка, shelf & 5 hooks on WEST wall left of door, towel bars & slatted bench on SOUTH wall!) ---
  // 1a. WEST вагонка panel (x = -1.07, z in [-3.58, -2.62], directly LEFT of predbannik_door in IMG_5541!):
  //     Upper wooden shelf + angled brackets + 5 round white-rosette coat hooks + draped jackets!
  addBox(0.26, 0.04, 0.96, -0.94, 1.98, -3.1, warmWoodMat, 0, cutawayUpper.interior);
  addBox(0.22, 0.12, 0.035, -0.96, 1.9, -3.5, warmWoodMat, 0, cutawayUpper.interior);
  addBox(0.22, 0.12, 0.035, -0.96, 1.9, -2.7, warmWoodMat, 0, cutawayUpper.interior);
  addBox(0.025, 0.065, 0.88, -1.06, 1.76, -3.1, whitePvcMat, 0, cutawayUpper.interior);
  for (let h = 0; h < 5; h++) {
    const hz = -3.44 + h * 0.17;
    const rosette = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 10)), whitePvcMat);
    rosette.rotation.z = Math.PI / 2;
    rosette.position.set(-1.055, HOUSE_FLOOR_Y + 1.76, hz);
    const hookPeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.075, 6)), darkMetalMat);
    hookPeg.rotation.z = Math.PI / 2;
    hookPeg.position.set(-1.02, HOUSE_FLOOR_Y + 1.77, hz);
    cutawayUpper.interior.add(rosette, hookPeg);
  }
  // Three neatly draped jackets hanging flush against the West вагонка wall (spaced cleanly with slight depth offset, IMG_5541!)
  addBox(0.11, 0.72, 0.19, -0.99, 1.34, -2.82, trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.92 })), 0, cutawayUpper.interior);
  addBox(0.11, 0.68, 0.19, -0.982, 1.36, -3.03, trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4c40, roughness: 0.9 })), 0, cutawayUpper.interior);
  addBox(0.1, 0.62, 0.18, -0.995, 1.38, -3.23, trackMat(new THREE.MeshStandardMaterial({ color: 0x767c68, roughness: 0.9 })), 0, cutawayUpper.interior);

  // 1b. SOUTH вагонка wall (z = -2.65, x in [-1.08, +1.08]): horizontal chrome towel bars + grey bath towel + warm slatted wooden bench (IMG_5541!)
  for (const ty of [1.54, 1.24]) {
    const towelBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 8)), chromeMat);
    towelBar.rotation.z = Math.PI / 2;
    towelBar.position.set(0.18, HOUSE_FLOOR_Y + ty, -2.72);
    cutawayUpper.interior.add(towelBar);
  }
  addBox(0.36, 0.66, 0.06, 0.22, 1.22, -2.74, trackMat(new THREE.MeshStandardMaterial({ color: 0x7b8085, roughness: 0.94 })), 0, cutawayUpper.interior);
  // Warm slatted wooden bathhouse bench (лавка предбанника, flush against South вагонка wall!)
  addBox(1.88, 0.045, 0.38, -0.06, 0.44, -2.86, warmWoodMat);
  addBox(1.88, 0.085, 0.035, -0.06, 0.88, -2.69, warmWoodMat);
  addBox(1.88, 0.085, 0.035, -0.06, 0.74, -2.69, warmWoodMat);
  addBox(1.88, 0.085, 0.035, -0.06, 0.6, -2.69, warmWoodMat);
  for (const bx of [-0.9, -0.06, 0.78]) {
    addBox(0.05, 0.42, 0.34, bx, 0.21, -2.86, warmWoodMat);
  }

  // 2. Closed arched-panel brown wooden BASEMENT DOOR (спуск в подвал) under angled stair soffit (IMG_5541 right!)
  addBox(0.05, 2.06, 0.82, -1.07, 1.03, -5.02, archedWoodDoorMat, 0, cutawayUpper.interior);
  addBox(0.07, 2.12, 0.06, -1.07, 1.06, -5.44, walnutMat, 0, cutawayUpper.interior);
  addBox(0.07, 2.12, 0.06, -1.07, 1.06, -4.6, walnutMat, 0, cutawayUpper.interior);
  addBox(0.07, 0.07, 0.9, -1.07, 2.12, -5.02, walnutMat, 0, cutawayUpper.interior);
  addBox(0.03, 0.025, 0.11, -1.02, 1.02, -4.69, chromeMat, 0, cutawayUpper.interior);
  // Angled white plaster stair soffit above the basement door (IMG_5541 top-right!)
  const stairSoffitPred = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.08, 1.06)), whitePvcMat);
  stairSoffitPred.position.set(-0.74, HOUSE_FLOOR_Y + 2.38, -5.02);
  stairSoffitPred.rotation.z = 0.24;
  roofGroup.add(stairSoffitPred);

  // 3. White interior window sill on Предбанник north window into Glazed Back Veranda (IMG_5541!)
  addBox(1.22, 0.045, 0.22, -0.3, 0.87, -5.42, whitePvcMat);

  // 4. East back wall of Предбанник (x = +1.05): gas sauna stove firebox + yellow gas hose + neat small dark stool + CLOSED pine sauna door (IMG_5540!)
  // Two-tone darker beige lower plaster band on back wall (IMG_5540)
  addBox(0.02, 1.56, 1.62, 1.055, 0.78, -4.76, trackMat(new THREE.MeshStandardMaterial({ color: 0xcbc0b2, roughness: 0.88 })), 0, cutawayUpper.interior);
  // Gas sauna firebox (печка бани) recessed low on back wall
  addBox(0.06, 0.44, 0.48, 1.03, 0.3, -4.54, darkMetalMat);
  addBox(0.07, 0.26, 0.34, 1.01, 0.34, -4.54, trackMat(new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.55, metalness: 0.6 })));
  addBox(0.08, 0.08, 0.12, 1.0, 0.18, -4.36, chromeMat); // Gas burner control block
  // Iconic curved yellow flexible gas hose (жёлтый газовый шланг, IMG_5540!)
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.0, HOUSE_FLOOR_Y + 0.22, -4.34),
    new THREE.Vector3(0.97, HOUSE_FLOOR_Y + 0.52, -4.92),
    new THREE.Vector3(0.98, HOUSE_FLOOR_Y + 1.18, -5.3),
    new THREE.Vector3(0.99, HOUSE_FLOOR_Y + 1.82, -5.46),
  ]);
  const gasHose = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(hoseCurve, 18, 0.015, 7, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b326, roughness: 0.42 })),
  );
  cutawayUpper.interior.add(gasHose);
  // Neat small dark wooden footstool (clean, no plastic tubs/cardboard boxes per confirmed choice!)
  addBox(0.32, 0.035, 0.42, 0.56, 0.26, -5.18, darkWoodMat);
  for (const [sx, sz] of [
    [0.44, -5.34],
    [0.68, -5.34],
    [0.44, -5.02],
    [0.68, -5.02],
  ]) {
    addBox(0.03, 0.25, 0.03, sx, 0.125, sz, darkWoodMat);
  }
  // CLOSED pine wood-paneled Sauna Door (дверь в баню из вагонки) in right-far corner (IMG_5540!)
  addBox(0.055, 1.98, 0.84, 1.04, 0.99, -3.46, vagonkaMat, 0, cutawayUpper.interior);
  addBox(0.075, 2.06, 0.07, 1.04, 1.03, -3.9, warmWoodMat, 0, cutawayUpper.interior);
  addBox(0.075, 2.06, 0.07, 1.04, 1.03, -3.02, warmWoodMat, 0, cutawayUpper.interior);
  addBox(0.075, 0.42, 0.96, 1.04, 2.22, -3.46, vagonkaMat, 0, cutawayUpper.interior);
  // Curved sauna pull handle + small brown woven mat in front of sauna door (IMG_5540!)
  const saunaHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.014, 6, 12, Math.PI)), brassMat);
  saunaHandle.position.set(1.0, HOUSE_FLOOR_Y + 1.04, -3.72);
  saunaHandle.rotation.y = Math.PI / 2;
  cutawayUpper.interior.add(saunaHandle);
  addBox(0.48, 0.016, 0.74, 0.72, 0.032, -3.46, trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4b34, roughness: 0.95 })));

  // 5. Recessed round LED ceiling spotlight in Предбанник (IMG_5540!)
  const predLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff0d4,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
  );
  const predSpot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 14)), predLampMat);
  predSpot.position.set(-0.05, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.02, -4.08);
  roofGroup.add(predSpot);

  const predLight = new THREE.PointLight(0xfff1d6, 1.25, 7.2, 1.6);
  predLight.position.set(-0.05, HOUSE_FLOOR_Y + 2.45, -4.08);
  root.add(predLight);
  registerHotspot(
    {
      id: 'predbannik_lamp',
      kind: 'lamp',
      name: 'Свет в предбаннике',
      room: 'Предбанник',
      actionLabel: 'Включить свет',
      activeLabel: 'Выключить свет',
      x: -0.05,
      y: HOUSE_FLOOR_Y + 2.35,
      z: -4.08,
      active: true,
    },
    [0.7, 0.7, 0.7],
  );

  // Cozy wooden table inside the Glazed Back Veranda (visible through white PVC windows!)
  addBox(1.45, 0.74, 0.78, -1.6, 0.37 - (HOUSE_FLOOR_Y - 0.16), -7.1, warmWoodMat);

  // --- C. ХОЛЛ 1-В-1 (IMG_5555..IMG_5562 — mirror wardrobe, sofa, carved dresser, ALL real everyday details!) ---
  // 1. Full-height 3-bay dark walnut mirrored шкаф-купе + upper антресоль (x in [-4.44, -3.80], z in [-2.43, -0.76])
  const wardrobeWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x523121, roughness: 0.44, metalness: 0.04 }));
  const hallMirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4dde0, roughness: 0.18, metalness: 0.52 }),
  );
  // Carcass: back, south side, north side, top, bottom plinth, and mid shelf dividing lower doors from upper антресоль
  addBox(0.04, 2.78, 1.67, -4.42, 1.39, -1.595, wardrobeWoodMat);
  addBox(0.64, 2.78, 0.04, -4.12, 1.39, -0.78, wardrobeWoodMat);
  addBox(0.64, 2.78, 0.04, -4.12, 1.39, -2.41, wardrobeWoodMat);
  addBox(0.64, 0.05, 1.67, -4.12, 2.77, -1.595, wardrobeWoodMat);
  addBox(0.64, 0.07, 1.67, -4.12, 0.035, -1.595, wardrobeWoodMat);
  addBox(0.64, 0.05, 1.65, -4.12, 2.12, -1.595, wardrobeWoodMat);
  // Internal divider separating narrow open North coat bay (z in [-2.40, -2.10]) from 2 mirrored bays
  addBox(0.6, 2.06, 0.035, -4.12, 1.07, -2.1, wardrobeWoodMat);
  // Upper антресоль (3 framed walnut doors along East face x = -3.80, y in [2.14, 2.76])
  addBox(0.03, 0.62, 1.63, -3.805, 2.45, -1.595, wardrobeWoodMat);
  for (const seamZ of [-2.1, -1.44]) {
    addBox(0.04, 0.62, 0.018, -3.798, 2.45, seamZ, darkDoorMat);
  }
  // Two tall mirrored sliding doors on South & Center bays (z in [-2.08, -0.80], y in [0.06, 2.10])
  for (const [mCenterZ, mWidth] of [
    [-1.12, 0.62],
    [-1.77, 0.64],
  ]) {
    addBox(0.025, 2.02, mWidth, -3.81, 1.08, mCenterZ, wardrobeWoodMat);
    addBox(0.015, 1.94, mWidth - 0.06, -3.792, 1.08, mCenterZ, hallMirrorMat);
  }
  // Open narrow North coat niche (z in [-2.39, -2.12]): upper shelf + chrome hanging bar + dark coat + patterned scarf (IMG_5561!)
  addBox(0.56, 0.03, 0.28, -4.11, 1.84, -2.25, warmWoodMat);
  const wardCoatRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.27, 8)), chromeMat);
  wardCoatRail.rotation.x = Math.PI / 2;
  wardCoatRail.position.set(-4.08, HOUSE_FLOOR_Y + 1.76, -2.25);
  root.add(wardCoatRail);
  const darkClothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.9 }));
  const scarfCheckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.92 }));
  const wardCoat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.96, 10)), darkClothMat);
  wardCoat.scale.set(0.85, 1, 1.05);
  wardCoat.position.set(-4.08, HOUSE_FLOOR_Y + 1.24, -2.26);
  const wardScarf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.56, 8)), scarfCheckMat);
  wardScarf.position.set(-3.98, HOUSE_FLOOR_Y + 1.44, -2.22);
  root.add(wardCoat, wardScarf);

  // 2. Oval beige woven herringbone rug with burgundy-brown border on warm amber floor (IMG_5555, IMG_5561!)
  const hallOvalRug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 0.014, 28)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.hallOvalRugMap, roughness: 0.94 })),
  );
  hallOvalRug.scale.set(0.74, 1, 1.18);
  hallOvalRug.position.set(-3.16, HOUSE_FLOOR_Y + 0.032, -1.62);
  hallOvalRug.receiveShadow = true;
  root.add(hallOvalRug);

  // 3. West window white sill + everyday sill items + 12-section cast-iron radiator + pipe/rag/stick + sheer cream curtain (IMG_5561!)
  addBox(0.24, 0.04, 1.26, -4.35, 0.895, -0.02, whitePvcMat);
  // Teal-blue upright steam iron (утюг) at South end of sill (z = +0.44)
  const tealIronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0e7c86, roughness: 0.32, metalness: 0.1 }));
  addBox(0.09, 0.16, 0.06, -4.34, 0.99, 0.44, tealIronMat);
  addBox(0.095, 0.02, 0.07, -4.34, 0.92, 0.44, chromeMat);
  // Clutter cluster on North end of sill (z in [-0.52, -0.22]): white bottle, small blue bottle, cream box, clear jar
  const hallCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.44 }));
  const hallGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9fa3a6, roughness: 0.38 }));
  const blueCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c6eb5, roughness: 0.4 }));
  addBox(0.08, 0.15, 0.08, -4.34, 0.99, -0.48, whitePvcMat);
  addBox(0.06, 0.12, 0.06, -4.35, 0.975, -0.37, blueCapMat);
  addBox(0.11, 0.08, 0.12, -4.33, 0.955, -0.26, hallCreamMat);
  const sillBottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.03, 0.14, 10)), glassMat);
  sillBottle.position.set(-4.36, HOUSE_FLOOR_Y + 0.985, -0.43);
  root.add(sillBottle);

  // 12-section white cast-iron radiator directly below West window (z in [-0.54, +0.48])
  const radTubeMat = whitePvcMat;
  for (let ri = 0; ri < 12; ri++) {
    const rz = -0.5 + ri * 0.088;
    addBox(0.11, 0.56, 0.048, -4.36, 0.48, rz, radTubeMat);
  }
  const radPipeTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.06, 8)), radTubeMat);
  radPipeTop.rotation.x = Math.PI / 2;
  radPipeTop.position.set(-4.36, HOUSE_FLOOR_Y + 0.72, -0.02);
  const radPipeBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.62, 8)), radTubeMat);
  radPipeBot.rotation.x = Math.PI / 2;
  radPipeBot.position.set(-4.37, HOUSE_FLOOR_Y + 0.16, -0.04);
  root.add(radPipeTop, radPipeBot);
  // Dark cloth draped over lower heating pipe right at North end of radiator + leaning wooden stick in corner (IMG_5561!)
  addBox(0.07, 0.11, 0.09, -4.35, 0.17, -0.56, darkClothMat);
  const cornerStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.92, 6)), warmWoodMat);
  cornerStick.position.set(-4.35, HOUSE_FLOOR_Y + 0.45, -0.68);
  cornerStick.rotation.x = -0.34;
  root.add(cornerStick);

  // Dark curtain rod spanning widened South wall to wardrobe + long gathered multi-pleated cream curtain on South side of window!
  const hallCurtainRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 2.38, 8)), darkWoodMat);
  hallCurtainRod.rotation.x = Math.PI / 2;
  hallCurtainRod.position.set(-4.31, HOUSE_FLOOR_Y + 2.66, 0.43);
  root.add(hallCurtainRod);
  const hallCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeae2cf,
      roughness: 0.92,
      transparent: true,
      opacity: 0.92,
    }),
  );
  for (let pi = 0; pi < 8; pi++) {
    const pz = 0.56 + pi * 0.132;
    const pleat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.052, 2.58, 8)), hallCurtainMat);
    pleat.position.set(-4.31 + (pi % 2) * 0.022, HOUSE_FLOOR_Y + 1.35, pz);
    pleat.castShadow = true;
    root.add(pleat);
  }

  // 4. Grey geometric folding sofa (диван-книжка) along widened South wall (x in [-4.22, -2.48], z in [+0.92, +1.66])
  const hallSofaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.hallSofaMap, roughness: 0.92 }),
  );
  addBox(1.66, 0.22, 0.66, -3.35, 0.22, 1.32, wardrobeWoodMat);
  for (const [lx, lz] of [
    [-4.12, 1.02],
    [-2.58, 1.02],
    [-4.12, 1.58],
    [-2.58, 1.58],
  ]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.012, 0.14, 8)), chromeMat);
    leg.position.set(lx, HOUSE_FLOOR_Y + 0.07, lz);
    root.add(leg);
  }
  addBox(1.74, 0.14, 0.68, -3.35, 0.4, 1.24, hallSofaMat);
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.52, 0.14)), hallSofaMat);
  sofaBack.position.set(-3.35, HOUSE_FLOOR_Y + 0.66, 1.56);
  sofaBack.rotation.x = 0.18;
  sofaBack.castShadow = true;
  sofaBack.receiveShadow = true;
  root.add(sofaBack);
  // Real items on sofa (IMG_5555, IMG_5560, IMG_5572): soft bundled black hoodie, folded dark blanket, blood-pressure monitor (тонометр) + cuff
  const hoodieMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), darkClothMat);
  hoodieMesh.scale.set(1.15, 0.52, 0.92);
  hoodieMesh.position.set(-2.68, HOUSE_FLOOR_Y + 0.51, 1.18);
  const blanketFoldA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 10)), darkClothMat);
  blanketFoldA.rotation.z = Math.PI / 2;
  blanketFoldA.position.set(-3.84, HOUSE_FLOOR_Y + 0.5, 1.24);
  const blanketFoldB = blanketFoldA.clone();
  blanketFoldB.position.set(-3.84, HOUSE_FLOOR_Y + 0.5, 1.32);
  root.add(hoodieMesh, blanketFoldA, blanketFoldB);
  addBox(0.14, 0.048, 0.1, -3.05, 0.925, 1.57, whitePvcMat, 0.12);
  const cuffMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f757b, roughness: 0.85 }));
  const cuffMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.11, 10)), cuffMat);
  cuffMesh.rotation.z = Math.PI / 2;
  cuffMesh.position.set(-3.72, HOUSE_FLOOR_Y + 0.72, 1.48);
  const cuffTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.68, 6)), cuffMat);
  cuffTube.rotation.z = Math.PI / 2 - 0.25;
  cuffTube.position.set(-3.38, HOUSE_FLOOR_Y + 0.82, 1.52);
  root.add(cuffMesh, cuffTube);

  // 5. Carved warm-brown wooden dresser (комод) right beside sofa (x in [-2.38, -1.24], z in [+1.20, +1.68], IMG_5555, IMG_5572!)
  const dresserMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6e3a20, roughness: 0.44, metalness: 0.04 }));
  const dresserTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x562b16, roughness: 0.48 }));
  addBox(1.12, 0.86, 0.44, -1.81, 0.43, 1.43, dresserMat);
  addBox(1.18, 0.045, 0.48, -1.81, 0.88, 1.43, dresserTrimMat);
  addBox(1.15, 0.06, 0.46, -1.81, 0.03, 1.43, dresserTrimMat);
  for (let di = 0; di < 4; di++) {
    const dy = 0.19 + di * 0.175;
    addBox(0.36, 0.145, 0.024, -1.81, dy, 1.205, dresserTrimMat);
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 8, 8)), brassMat);
    knob.position.set(-1.81, HOUSE_FLOOR_Y + dy, 1.182);
    root.add(knob);
  }
  for (const dx of [-2.19, -1.43]) {
    addBox(0.32, 0.72, 0.024, dx, 0.46, 1.205, dresserTrimMat);
    const doorKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 8, 8)), brassMat);
    doorKnob.position.set(dx + (dx < -1.8 ? 0.1 : -0.1), HOUSE_FLOOR_Y + 0.48, 1.182);
    root.add(doorKnob);
  }
  const garlandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5f2eb, roughness: 0.7 }));
  for (let gi = 0; gi < 7; gi++) {
    const gx = -2.3 + gi * 0.165;
    const gy = 0.82 - Math.abs(Math.sin(gi * 0.9)) * 0.05;
    const tag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.052, 0.008)), garlandMat);
    tag.position.set(gx, HOUSE_FLOOR_Y + gy, 1.178);
    tag.rotation.z = (gi % 2 === 0 ? 1 : -1) * 0.25;
    root.add(tag);
  }

  // ALL real everyday items on top of the dresser (yTop = 0.903, IMG_5560, IMG_5561, IMG_5572!)
  const crystalVase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.075, 0.052, 0.28, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6eef2, roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.72 })),
  );
  crystalVase.position.set(-2.22, HOUSE_FLOOR_Y + 1.04, 1.42);
  const pinkBouquetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe695ad, roughness: 0.8 }));
  const bouquetWrapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a49a, roughness: 0.85 }));
  const redBulbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc93131, roughness: 0.28, metalness: 0.12 }));
  const driedStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a5c3d, roughness: 0.92 }));
  const bouquetWrap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.115, 0.2, 10, 1, true)), bouquetWrapMat);
  bouquetWrap.rotation.x = Math.PI;
  bouquetWrap.position.set(-2.22, HOUSE_FLOOR_Y + 1.2, 1.42);
  const roseCluster = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 1)), pinkBouquetMat);
  roseCluster.position.set(-2.22, HOUSE_FLOOR_Y + 1.28, 1.42);
  const redBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 10)), redBulbMat);
  redBulb.position.set(-2.14, HOUSE_FLOOR_Y + 1.31, 1.36);
  root.add(crystalVase, bouquetWrap, roseCluster, redBulb);
  for (const [sx, sz, tiltX, tiltZ, h, rHead] of [
    [-2.24, 1.45, -0.08, 0.06, 0.42, 0.065],
    [-2.2, 1.47, 0.06, -0.1, 0.38, 0.055],
    [-2.27, 1.41, -0.1, -0.05, 0.34, 0.05],
    [-2.18, 1.44, 0.05, 0.08, 0.36, 0.052],
  ]) {
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.004, 0.005, h, 5)), driedStemMat);
    stem.position.set(sx, HOUSE_FLOOR_Y + 1.12 + h / 2, sz);
    stem.rotation.set(tiltX, 0, tiltZ);
    const puff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(rHead, 1)), driedStemMat);
    puff.position.set(sx - tiltZ * (h * 0.45), HOUSE_FLOOR_Y + 1.12 + h, sz + tiltX * (h * 0.45));
    root.add(stem, puff);
  }

  // b) Leaning pink floral canvas (hallPinkFloralMap) + standing white certificate (hallCertMap) (x = -1.76, z = 1.56)
  const pinkCanvas = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.02)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.hallPinkFloralMap, roughness: 0.55 })),
  );
  pinkCanvas.position.set(-1.76, HOUSE_FLOOR_Y + 1.07, 1.56);
  pinkCanvas.rotation.x = -0.22;
  pinkCanvas.rotation.y = Math.PI;
  const certFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.2, 0.016)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.hallCertMap, roughness: 0.45 })),
  );
  certFrame.position.set(-1.72, HOUSE_FLOOR_Y + 1.0, 1.48);
  certFrame.rotation.x = -0.18;
  certFrame.rotation.y = Math.PI;
  root.add(pinkCanvas, certFrame);

  // c) Vertical shaver/trimmer + small green jar + white charger + coiled USB cord + percussion massage gun + black hair claw clip
  addBox(0.05, 0.15, 0.045, -1.56, 0.98, 1.36, darkMetalMat);
  const greenJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.065, 10)), barrelGreenMat);
  greenJar.position.set(-1.98, HOUSE_FLOOR_Y + 0.935, 1.34);
  root.add(greenJar);
  addBox(0.055, 0.032, 0.045, -1.48, 0.92, 1.32, whitePvcMat);
  const usbLoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.0045, 6, 16)), whitePvcMat);
  usbLoop.rotation.x = Math.PI / 2;
  usbLoop.position.set(-1.54, HOUSE_FLOOR_Y + 0.908, 1.3);
  const gunHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 10)), whitePvcMat);
  gunHandle.rotation.z = Math.PI / 2;
  gunHandle.rotation.y = 0.35;
  gunHandle.position.set(-1.38, HOUSE_FLOOR_Y + 0.925, 1.32);
  const gunHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.1, 10)), hallGreyMat);
  gunHead.rotation.x = Math.PI / 2;
  gunHead.rotation.y = 0.35;
  gunHead.position.set(-1.34, HOUSE_FLOOR_Y + 0.935, 1.26);
  addBox(0.075, 0.042, 0.048, -1.36, 0.922, 1.23, darkClothMat, 0.5);
  root.add(usbLoop, gunHandle, gunHead);

  // 6. White round robot vacuum (робот-пылесос) parked cleanly in the spacious 0.73m NE corner (z in [-0.80, -0.07], IMG_5572!)
  addBox(0.14, 0.1, 0.08, 0.78, 0.05, -0.68, darkMetalMat);
  const roboBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.175, 0.075, 20)), whitePvcMat);
  roboBody.position.set(0.78, HOUSE_FLOOR_Y + 0.055, -0.52);
  const roboTurret = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.025, 14)), hallGreyMat);
  roboTurret.position.set(0.78, HOUSE_FLOOR_Y + 0.105, -0.52);
  root.add(roboBody, roboTurret);

  // 7. Wall light switches & doorbell chime box (IMG_5561, IMG_5566!)
  addBox(0.085, 0.085, 0.022, -1.16, 1.02, -0.71, whitePvcMat);
  addBox(0.085, 0.085, 0.022, -3.55, 1.02, -2.42, whitePvcMat);
  addBox(0.14, 0.09, 0.04, -2.28, 2.28, -2.42, whitePvcMat);

  // 8. Central 3-arm bronze chandelier with 3 white frosted bell shades centered over widened Холл (hall_lamp, IMG_5572!)
  const hallChandelier = new THREE.Group();
  hallChandelier.position.set(-2.05, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.02, 0.15);
  const hallLampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0xffe4b0,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
  );
  const chCanopy = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.055, 0.05, 12)), darkMetalMat);
  chCanopy.position.y = -0.025;
  const chStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.34, 8)), darkMetalMat);
  chStem.position.y = -0.2;
  const chHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 10)), brassMat);
  chHub.position.y = -0.37;
  hallChandelier.add(chCanopy, chStem, chHub);
  for (let ai = 0; ai < 3; ai++) {
    const a = (ai * Math.PI * 2) / 3 + 0.35;
    const armGrp = new THREE.Group();
    armGrp.rotation.y = a;
    const armBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6)), darkMetalMat);
    armBar.rotation.z = Math.PI / 2 - 0.28;
    armBar.position.set(0.13, -0.36, 0);
    const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.095, 0.13, 12, 1, true)), hallLampShadeMat);
    shade.position.set(0.24, -0.44, 0);
    shade.rotation.z = -0.25;
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), hallLampShadeMat);
    bulb.position.set(0.24, -0.46, 0);
    armGrp.add(armBar, shade, bulb);
    hallChandelier.add(armGrp);
  }
  root.add(hallChandelier);

  const hallLight = new THREE.PointLight(0xffe7c2, 1.55, 11.0, 1.4);
  hallLight.position.set(-2.05, HOUSE_FLOOR_Y + 2.28, 0.15);
  root.add(hallLight);
  registerHotspot(
    {
      id: 'hall_lamp',
      kind: 'lamp',
      name: 'Люстра в холле',
      room: 'Холл со шкафом-купе',
      actionLabel: 'Включить люстру',
      activeLabel: 'Выключить люстру',
      x: -2.05,
      y: HOUSE_FLOOR_Y + 2.2,
      z: 0.15,
      active: true,
    },
    [0.8, 0.8, 0.8],
  );

  // --- C2. 1-TO-1 КОРИДОР С АРКАМИ (x in [-0.84, +1.20], z in [1.75, 4.95], IMG_5578, IMG_5579, IMG_5580!) ---
  const addCorridorTrim = (x: number, z: number, w: number, d: number, skipBase = false) => {
    const cr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d)), whitePvcMat);
    cr.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.04, z);
    root.add(cr);
    if (!skipBase) {
      const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d * 0.72)), walnutMat);
      bb.position.set(x, HOUSE_FLOOR_Y + 0.045, z);
      root.add(bb);
    }
  };
  // Continuous white ceiling crown molding & dark-brown wooden baseboards wrapping every corridor wall & the protruding East column!
  // West wall (x = -0.73): full crown from 1st Arch to 2nd Arch + baseboard South of bedroom_green_door (z in [2.85, 4.78])
  addCorridorTrim(-0.73, 3.35, 0.042, 2.89, true);
  const corWestBaseS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.075, 1.93)), walnutMat);
  corWestBaseS.position.set(-0.73, HOUSE_FLOOR_Y + 0.045, 3.815);
  root.add(corWestBaseS);
  // East protruding column (x = 0.81, z in [1.91, 3.13]) & its South step face (z = 3.13, x in [0.81, 1.09])
  addCorridorTrim(0.805, 2.52, 0.042, 1.24);
  addCorridorTrim(0.95, 3.135, 0.3, 0.042);
  // East recessed alcove above bedroom_grey_door (x = 1.08, z in [3.12, 4.78])
  addCorridorTrim(1.075, 3.95, 0.042, 1.66, true);
  // Baseboard on East alcove South pier (z in [4.08, 4.78])
  const corEastBaseS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.075, 0.7)), walnutMat);
  corEastBaseS.position.set(1.075, HOUSE_FLOOR_Y + 0.045, 4.43);
  root.add(corEastBaseS);
  // North & South arch header crown moldings inside Коридор
  addCorridorTrim(0.05, 1.925, 1.58, 0.042, true);
  addCorridorTrim(0.18, 4.775, 1.84, 0.042, true);
  // Warm wooden floor threshold strips at both bedroom doorways
  addBox(0.16, 0.016, 0.86, -0.84, 0.028, 2.42, walnutMat);
  addBox(0.16, 0.016, 0.84, 1.2, 0.028, 3.66, walnutMat);

  // Iconic dried floral / twig bundle (сухоцвет) pinned high on the narrow South step face of the East protruding column (IMG_5579, IMG_5580!)
  const twigMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b8c72, roughness: 0.92 }));
  const twigLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2b69e, roughness: 0.9 }));
  const twigGrp = new THREE.Group();
  twigGrp.position.set(0.95, HOUSE_FLOOR_Y + 2.1, 3.135);
  for (const [txOff, tyOff, rotZ, len] of [
    [-0.02, 0.04, 0.18, 0.34],
    [0.0, 0.06, -0.05, 0.38],
    [0.025, 0.02, -0.22, 0.32],
    [-0.01, -0.04, 0.28, 0.24],
    [0.015, -0.03, -0.3, 0.26],
  ]) {
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.003, 0.004, len, 5)), twigMat);
    stem.position.set(txOff, tyOff, 0.012);
    stem.rotation.z = rotZ;
    const tip = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.016, 0)), twigLightMat);
    tip.position.set(txOff - Math.sin(rotZ) * (len * 0.45), tyOff + Math.cos(rotZ) * (len * 0.45), 0.018);
    twigGrp.add(stem, tip);
  }
  const twigKnot = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.014, 0.004, 5, 10)), walnutMat);
  twigKnot.position.set(0, -0.02, 0.015);
  twigGrp.add(twigKnot);
  cutawayUpper.interior.add(twigGrp);

  // Living-room (Зал) side details right flanking the 2nd Arch (IMG_5580!):
  // Wide sculpted white ceiling crown molding above 2nd Arch, 2-gang white light switch on left, floral decorative plaque on right!
  const livingArchCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.095, 0.055)), whitePvcMat);
  livingArchCrown.position.set(-1.7, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.048, 5.14);
  root.add(livingArchCrown);
  const switchRockerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeae7e0, roughness: 0.38 }));
  addBox(0.088, 0.088, 0.022, -0.98, 0.96, 5.13, whitePvcMat);
  addBox(0.035, 0.052, 0.026, -1.0, 0.96, 5.135, switchRockerMat);
  addBox(0.035, 0.052, 0.026, -0.96, 0.96, 5.135, switchRockerMat);
  // Vertical white floral thermometer/decor plaque on East pier right of 2nd Arch (x = +1.00, y = 1.48, IMG_5580!)
  addBox(0.045, 0.19, 0.018, 1.0, 1.48, 5.13, whitePvcMat);
  addBox(0.022, 0.13, 0.022, 1.0, 1.48, 5.135, trackMat(new THREE.MeshStandardMaterial({ color: 0xa64b3c, roughness: 0.6 })));

  // Soft warm ambient bounce light inside Коридор (no ceiling fixture, mirrors warm light spilling from Холл & Зал per IMG_5579!)
  const corridorLight = new THREE.PointLight(0xffdfb0, 0.85, 6.8, 1.65);
  corridorLight.position.set(0.05, HOUSE_FLOOR_Y + 2.35, 3.35);
  root.add(corridorLight);

  // --- D. 1-TO-1 КУХНЯ-СТОЛОВАЯ (x in [1.20, 4.80], z in [-3.15, +3.10], IMG_5573..IMG_5577!) ---
  const cabWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b4c24, roughness: 0.44, metalness: 0.04 }));
  const cabDarkTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x623115, roughness: 0.48 }));
  const cabCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 0.4 }));
  const frostedCabGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdde4e8,
      roughness: 0.24,
      metalness: 0.12,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const counterGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.kitchenGraniteMap, roughness: 0.36 }),
  );
  const backsplashMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.kitchenBacksplashMap, roughness: 0.24, metalness: 0.05 }),
  );
  const kitchenSheerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6d6ad,
      roughness: 0.88,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const kitchenTableclothMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.kitchenTableclothMap, roughness: 0.45 }),
  );
  const chairTapestryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb2a594, roughness: 0.9 }));
  const chairCushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b7e82, roughness: 0.92 }));
  const worldMapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.worldMapCalendarMap, roughness: 0.55 }),
  );
  const fridgeMagnetsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.fridgeMagnetsMap, roughness: 0.36 }),
  );
  const kitchenTvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.kitchenTvScreenMap,
      emissive: 0xffffff,
      emissiveMap: textures.kitchenTvScreenMap,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    }),
  );
  const kitchenLampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffcf5,
      emissive: 0xffebc2,
      emissiveIntensity: 1.0,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  const kitchenWorkShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffcf5,
      emissive: 0xffebc2,
      emissiveIntensity: 1.0,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  const kitchenRugMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeadde0, roughness: 0.94 }));
  const terracottaPotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b452c, roughness: 0.76 }));
  const zamioLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265c29, roughness: 0.38, metalness: 0.05 }));
  const yellowPackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2c92b, roughness: 0.45 }));
  const pinkTrayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb82d6b, roughness: 0.42 }));
  const orangeTowelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd96126, roughness: 0.92 }));

  // 1. Kitchen ceiling crown molding (continuous across kitchen_door lintel!) & floor baseboards along all 4 walls
  const addKitchenTrim = (x: number, z: number, w: number, d: number, skipBase = false) => {
    const cr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d + 0.02)), whitePvcMat);
    cr.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.04, z);
    root.add(cr);
    if (!skipBase) {
      const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d)), walnutMat);
      bb.position.set(x, HOUSE_FLOOR_Y + 0.045, z);
      root.add(bb);
    }
  };
  addKitchenTrim(3.0, -3.025, 3.4, 0.025, true); // North wall crown
  addKitchenTrim(3.0, 2.96, 3.4, 0.025); // Extended South wall crown + baseboard (z = 2.96)
  addKitchenTrim(1.34, -0.025, 0.025, 6.01, true); // Continuous West wall ceiling crown across kitchen_door lintel
  const westSouthBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.075, 2.17)), walnutMat);
  westSouthBase.position.set(1.34, HOUSE_FLOOR_Y + 0.045, 1.875);
  root.add(westSouthBase);
  addKitchenTrim(4.615, -0.025, 0.025, 6.01, true); // Extended East wall crown
  addKitchenTrim(4.615, 1.85, 0.025, 2.22); // Extended East SE baseboard past window pier

  // 2. Ceramic tile backsplash (фартук, y in [0.86, 1.58]) along North & West kitchen cooking walls
  const northBacksplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.32, 0.72, 0.018)), backsplashMat);
  northBacksplash.position.set(2.98, HOUSE_FLOOR_Y + 1.22, -3.035);
  const westBacksplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.72, 2.94)), backsplashMat);
  westBacksplash.position.set(1.335, HOUSE_FLOOR_Y + 1.22, -1.58);
  root.add(northBacksplash, westBacksplash);

  // 3. L-SHAPED WOOD & CREAM KITCHEN CABINETRY (IMG_5576, IMG_5577!)
  addBox(0.58, 0.84, 2.62, 1.63, 0.42, -1.71, cabWoodMat);
  for (const [dz, dw] of [
    [-0.58, 0.34],
    [-0.96, 0.34],
  ]) {
    addBox(0.022, 0.72, dw, 1.93, 0.44, dz, cabCreamMat);
    addBox(0.028, 0.14, 0.016, 1.945, 0.62, dz + 0.1, chromeMat);
  }
  for (const dy of [0.24, 0.62]) {
    addBox(0.022, 0.32, 0.74, 1.93, dy, -1.56, cabCreamMat);
    addBox(0.026, 0.018, 0.14, 1.945, dy + 0.08, -1.56, chromeMat);
  }
  // Rounded open 3-tier end shelf right beside kitchen_door (z = -0.28, IMG_5576, IMG_5577!)
  for (const sy of [0.06, 0.44, 0.83]) {
    const shelfDisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.032, 16)), cabWoodMat);
    shelfDisk.position.set(1.63, HOUSE_FLOOR_Y + sy, -0.28);
    root.add(shelfDisk);
  }
  addBox(0.28, 0.12, 0.22, 1.62, 0.52, -0.26, cabCreamMat, 0.15);
  addBox(0.32, 0.22, 0.26, 1.62, 0.19, -0.26, whitePvcMat);

  // Lower North arm split cleanly around gas stove (x in [2.80, 3.44])
  addBox(0.86, 0.84, 0.58, 2.37, 0.42, -2.73, cabWoodMat);
  addBox(0.76, 0.72, 0.022, 2.37, 0.44, -2.43, cabCreamMat);
  addBox(1.14, 0.84, 0.58, 4.02, 0.42, -2.73, cabWoodMat);
  for (const dy of [0.24, 0.62]) {
    addBox(0.72, 0.32, 0.022, 3.92, dy, -2.43, cabCreamMat);
    addBox(0.14, 0.018, 0.026, 3.92, dy + 0.08, -2.415, chromeMat);
  }
  addBox(0.16, 0.28, 0.03, 3.92, 0.52, -2.39, orangeTowelMat);

  // Speckled granite countertops (столешница, y = 0.865)
  addBox(0.64, 0.048, 2.9, 1.65, 0.865, -1.58, counterGreyMat);
  addBox(0.88, 0.048, 0.62, 2.38, 0.865, -2.73, counterGreyMat);
  addBox(1.18, 0.048, 0.62, 4.03, 0.865, -2.73, counterGreyMat);

  // Corner stainless steel sink + chrome gooseneck faucet + yellow cloth + enamel pot + cutting board & knife + electric kettle
  addBox(0.52, 0.02, 0.44, 1.88, 0.892, -2.72, chromeMat);
  addBox(0.42, 0.016, 0.34, 1.88, 0.896, -2.72, darkMetalMat);
  const sinkFaucetBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10)), chromeMat);
  sinkFaucetBase.position.set(1.74, HOUSE_FLOOR_Y + 1.0, -2.92);
  const sinkSpout = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.075, 0.01, 8, 14, Math.PI)), chromeMat);
  sinkSpout.position.set(1.81, HOUSE_FLOOR_Y + 1.1, -2.86);
  sinkSpout.rotation.y = Math.PI * 0.25;
  root.add(sinkFaucetBase, sinkSpout);
  addBox(0.09, 0.06, 0.07, 1.72, 0.92, -2.84, yellowPackMat, 0.2);
  const enamelPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.14, 14)), whitePvcMat);
  enamelPot.position.set(2.26, HOUSE_FLOOR_Y + 0.96, -2.64);
  const enamelLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.142, 0.142, 0.02, 14)), blueCapMat);
  enamelLid.position.set(2.26, HOUSE_FLOOR_Y + 1.035, -2.64);
  root.add(enamelPot, enamelLid);
  addBox(0.32, 0.022, 0.22, 2.58, 0.9, -2.62, warmWoodMat, 0.08);
  addBox(0.22, 0.01, 0.028, 2.58, 0.916, -2.64, darkMetalMat, 0.08);
  const elecKettle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 12)), chromeMat);
  elecKettle.position.set(2.68, HOUSE_FLOOR_Y + 1.0, -2.88);
  root.add(elecKettle);

  // Countertop appliances along West arm (black Vitek toaster, white Samsung microwave, yellow PROTEIN pack, filter pitcher, dish rack)
  addBox(0.2, 0.19, 0.26, 1.62, 0.985, -0.32, darkMetalMat);
  addBox(0.03, 0.015, 0.2, 1.62, 1.085, -0.32, chromeMat);
  addBox(0.36, 0.28, 0.48, 1.62, 1.03, -0.78, whitePvcMat);
  addBox(0.018, 0.21, 0.3, 1.805, 1.03, -0.72, darkMetalMat);
  const microDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10)), hallGreyMat);
  microDial.rotation.z = Math.PI / 2;
  microDial.position.set(1.81, HOUSE_FLOOR_Y + 1.04, -0.94);
  root.add(microDial);
  addBox(0.11, 0.24, 0.16, 1.56, 1.01, -1.16, yellowPackMat, 0.15);
  const waterPitcher = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.06, 0.24, 12)), whitePvcMat);
  waterPitcher.position.set(1.62, HOUSE_FLOOR_Y + 1.01, -1.42);
  const metalPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.13, 14)), chromeMat);
  metalPot.position.set(1.68, HOUSE_FLOOR_Y + 0.955, -1.78);
  root.add(waterPitcher, metalPot);
  addBox(0.24, 0.02, 0.56, 1.48, 1.18, -1.84, chromeMat);
  for (let pi = 0; pi < 6; pi++) {
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 14)), whitePvcMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(1.48, HOUSE_FLOOR_Y + 1.28, -2.04 + pi * 0.068);
    root.add(plate);
  }

  // White 4-burner gas stove + interactive steaming kettle (kitchen_stove) + stainless range hood + curved exhaust duct + gas water heater
  addBox(0.62, 0.86, 0.6, 3.12, 0.43, -2.72, whitePvcMat);
  addBox(0.46, 0.42, 0.03, 3.12, 0.39, -2.41, darkMetalMat);
  addBox(0.46, 0.025, 0.04, 3.12, 0.64, -2.39, chromeMat);
  for (const [bx, bz] of [
    [2.97, -2.58],
    [3.27, -2.58],
    [2.97, -2.84],
    [3.27, -2.84],
  ]) {
    const burner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 12)), darkMetalMat);
    burner.position.set(bx, HOUSE_FLOOR_Y + 0.87, bz);
    root.add(burner);
  }
  const kettle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 14)), chromeMat);
  kettle.position.set(3.26, HOUSE_FLOOR_Y + 0.96, -2.62);
  const stovePot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.105, 0.14, 14)), chromeMat);
  stovePot.position.set(2.97, HOUSE_FLOOR_Y + 0.94, -2.82);
  root.add(kettle, stovePot);

  const steamGroup = new THREE.Group();
  const steamMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, depthWrite: false }),
  );
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042 + i * 0.008, 8, 8)), steamMat);
    p.position.set(3.26, HOUSE_FLOOR_Y + 1.1 + i * 0.09, -2.62);
    steamGroup.add(p);
    steamPuffs.push(p);
  }
  steamGroup.visible = false;
  root.add(steamGroup);

  registerHotspot({
    id: 'kitchen_stove',
    kind: 'coffee',
    name: 'Плита и чайник',
    room: 'Кухня-столовая',
    actionLabel: 'Вскипятить чайник',
    activeLabel: 'Выключить плиту',
    x: 3.12,
    y: HOUSE_FLOOR_Y + 1.05,
    z: -2.42,
    active: false,
  });

  // Stainless chimney range hood (вытяжка) + metallic corrugated exhaust duct curving East to wall vent (IMG_5577!)
  addBox(0.64, 0.14, 0.48, 3.12, 1.66, -2.76, chromeMat, 0, cutawayUpper.interior);
  const hoodChimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.72, 0.24)), chromeMat);
  hoodChimney.position.set(3.12, HOUSE_FLOOR_Y + 2.09, -2.86);
  const ductHoriz = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.38, 12)), chromeMat);
  ductHoriz.rotation.z = Math.PI / 2;
  ductHoriz.position.set(3.8, HOUSE_FLOOR_Y + 2.46, -2.86);
  const ductElbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.086, 10, 10)), chromeMat);
  ductElbow.position.set(3.12, HOUSE_FLOOR_Y + 2.46, -2.86);
  const ventBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.26, 0.04)), whitePvcMat);
  ventBox.position.set(4.46, HOUSE_FLOOR_Y + 2.46, -3.02);
  cutawayUpper.interior.add(hoodChimney, ductHoriz, ductElbow, ventBox);

  // White gas water heater (газовая колонка) on North wall right of hood (x = 4.18, y = 1.82, IMG_5575, IMG_5577!)
  addBox(0.38, 0.62, 0.24, 4.18, 1.82, -2.9, whitePvcMat, 0, cutawayUpper.interior);
  addBox(0.12, 0.08, 0.02, 4.18, 1.68, -2.77, darkMetalMat, 0, cutawayUpper.interior);

  // Upper wall cabinets + frosted glass doors + curved wood top cornice canopy + TESS tea box (IMG_5576, IMG_5577!)
  addBox(0.34, 0.74, 2.36, 1.5, 1.92, -1.52, cabWoodMat, 0, cutawayUpper.interior);
  addBox(0.024, 0.64, 0.34, 1.675, 1.92, -0.56, frostedCabGlassMat, 0, cutawayUpper.interior);
  addBox(0.024, 0.64, 0.36, 1.675, 1.92, -0.96, cabCreamMat, 0, cutawayUpper.interior);
  addBox(0.024, 0.38, 0.66, 1.675, 2.06, -1.52, frostedCabGlassMat, 0, cutawayUpper.interior);
  addBox(0.024, 0.64, 0.44, 1.675, 1.92, -2.14, cabCreamMat, 0, cutawayUpper.interior);
  for (const sy of [1.56, 1.92, 2.28]) {
    addBox(0.32, 0.03, 0.22, 1.5, sy, -0.26, cabWoodMat, 0, cutawayUpper.interior);
  }
  addBox(1.06, 0.74, 0.34, 2.22, 1.92, -2.86, cabWoodMat, 0, cutawayUpper.interior);
  addBox(0.42, 0.64, 0.024, 1.94, 1.92, -2.685, frostedCabGlassMat, 0, cutawayUpper.interior);
  addBox(0.46, 0.64, 0.024, 2.46, 1.92, -2.685, cabCreamMat, 0, cutawayUpper.interior);
  addBox(0.52, 0.075, 2.86, 1.58, 2.46, -1.58, cabDarkTrimMat, 0, cutawayUpper.interior);
  addBox(1.52, 0.075, 0.5, 2.34, 2.46, -2.78, cabDarkTrimMat, 0, cutawayUpper.interior);
  const tessRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb82428, roughness: 0.42 }));
  addBox(0.14, 0.18, 0.14, 1.52, 2.36, -2.06, tessRedMat, 0, cutawayUpper.interior);
  addBox(0.18, 0.14, 0.22, 1.52, 2.34, -1.24, cabCreamMat, 0, cutawayUpper.interior);
  addBox(0.96, 0.015, 0.56, 2.48, 0.032, -2.02, kitchenRugMat);

  // 4. EAST WALL: TWO WHITE REFRIGERATORS + DENSE MAGNETS + INTERACTIVE LG TV + VINTAGE WALL CLOCK WITH HANDS + SHEER TULLE CURTAINS & RADIATORS
  addBox(0.6, 1.7, 0.6, 4.3, 0.85, -0.46, whitePvcMat);
  addBox(0.014, 0.014, 0.58, 3.995, 0.88, -0.46, hallGreyMat);
  addBox(0.02, 0.18, 0.02, 3.99, 1.04, -0.7, hallGreyMat);
  const fridgeTopBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.07, 0.08, 12)), hallGreyMat);
  fridgeTopBowl.position.set(4.28, HOUSE_FLOOR_Y + 1.74, -0.46);
  root.add(fridgeTopBowl);

  addBox(0.6, 1.5, 0.6, 4.3, 0.75, 0.2, whitePvcMat);
  addBox(0.012, 0.07, 0.11, 3.994, 1.36, 0.2, brassMat);
  const fridgeHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.012, 8, 16)), whitePvcMat);
  fridgeHandle.rotation.y = Math.PI / 2;
  fridgeHandle.position.set(3.98, HOUSE_FLOOR_Y + 1.24, -0.05);
  root.add(fridgeHandle);
  const fridgeMagnetsMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.58, 1.46)), fridgeMagnetsMat);
  fridgeMagnetsMesh.position.set(4.3, HOUSE_FLOOR_Y + 0.75, 0.506);
  root.add(fridgeMagnetsMesh);

  // Interactive Black LG Flat-Screen TV on top of right fridge facing kitchen_door (-X, IMG_5572, IMG_5573!)
  addBox(0.055, 0.44, 0.74, 4.26, 1.76, 0.2, darkMetalMat);
  addBox(0.18, 0.025, 0.36, 4.26, 1.515, 0.2, darkMetalMat);
  addBox(0.05, 0.08, 0.14, 4.26, 1.545, 0.2, darkMetalMat);
  const kitchenTvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.39)), kitchenTvScreenMat);
  kitchenTvScreen.position.set(4.228, HOUSE_FLOOR_Y + 1.76, 0.2);
  kitchenTvScreen.rotation.y = -Math.PI / 2;
  root.add(kitchenTvScreen);
  registerHotspot(
    {
      id: 'kitchen_tv',
      kind: 'tv',
      name: 'Телевизор на холодильнике',
      room: 'Кухня-столовая',
      actionLabel: 'Включить телевизор',
      activeLabel: 'Выключить телевизор',
      x: 4.18,
      y: HOUSE_FLOOR_Y + 1.76,
      z: 0.2,
      active: true,
    },
    [0.5, 0.55, 0.8],
  );

  // Round ornate vintage dark-wood wall clock centered above fridges with dial hands & center pin (IMG_5573!)
  const wallClockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.032, 18)), darkWoodMat);
  wallClockRim.rotation.z = Math.PI / 2;
  wallClockRim.position.set(4.61, HOUSE_FLOOR_Y + 2.28, -0.1);
  const wallClockFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.038, 16)), cabCreamMat);
  wallClockFace.rotation.z = Math.PI / 2;
  wallClockFace.position.set(4.605, HOUSE_FLOOR_Y + 2.28, -0.1);
  const clockHandH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.052, 0.01)), darkMetalMat);
  clockHandH.position.set(4.582, HOUSE_FLOOR_Y + 2.295, -0.088);
  clockHandH.rotation.x = 0.72;
  const clockHandM = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.074, 0.008)), darkMetalMat);
  clockHandM.position.set(4.581, HOUSE_FLOOR_Y + 2.302, -0.118);
  clockHandM.rotation.x = -0.58;
  const clockPin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.01, 8, 8)), brassMat);
  clockPin.position.set(4.58, HOUSE_FLOOR_Y + 2.28, -0.1);
  cutawayUpper.east.add(wallClockRim, wallClockFace, clockHandH, clockHandM, clockPin);

  // Two East Windows: dark curtain rods, continuous golden-beige sheer tulle curtains + pleats, and cast-iron radiators
  for (const [wz, rodLen] of [
    [1.45, 1.62],
    [-1.6, 1.48],
  ]) {
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, rodLen, 8)), darkWoodMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(4.54, HOUSE_FLOOR_Y + 2.66, wz);
    cutawayUpper.east.add(rod);
    addBox(0.22, 0.038, rodLen - 0.16, 4.58, 0.895, wz, whitePvcMat);
    for (let ri = 0; ri < 9; ri++) {
      addBox(0.1, 0.54, 0.048, 4.54, 0.48, wz - 0.38 + ri * 0.095, whitePvcMat);
    }
  }
  const kitchenTulleBackingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeee0ba,
      roughness: 0.9,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const seTulleBacking = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 2.52)), kitchenTulleBackingMat);
  seTulleBacking.rotation.y = -Math.PI / 2;
  seTulleBacking.position.set(4.535, HOUSE_FLOOR_Y + 1.38, 1.45);
  cutawayUpper.east.add(seTulleBacking);
  for (let pi = 0; pi < 11; pi++) {
    const pz = 0.72 + pi * 0.146;
    const pleat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.034, 2.52, 8)), kitchenSheerMat);
    pleat.position.set(4.515 + (pi % 2) * 0.014, HOUSE_FLOOR_Y + 1.38, pz);
    cutawayUpper.east.add(pleat);
  }
  const neTulleBacking = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 2.46)), kitchenTulleBackingMat);
  neTulleBacking.rotation.y = -Math.PI / 2;
  neTulleBacking.position.set(4.535, HOUSE_FLOOR_Y + 1.4, -1.96);
  cutawayUpper.east.add(neTulleBacking);
  for (let pi = 0; pi < 5; pi++) {
    const pz = -2.22 + pi * 0.115;
    const pleat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.038, 2.46, 8)), kitchenSheerMat);
    pleat.position.set(4.515 + (pi % 2) * 0.014, HOUSE_FLOOR_Y + 1.4, pz);
    cutawayUpper.east.add(pleat);
  }
  // Small dark pan & onion basket tucked on floor left of tall fridge (IMG_5573!)
  const onionBasket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.11, 10)), terracottaPotMat);
  onionBasket.position.set(4.24, HOUSE_FLOOR_Y + 0.075, -0.94);
  const floorTray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 14)), darkMetalMat);
  floorTray.rotation.z = 1.2;
  floorTray.position.set(4.42, HOUSE_FLOOR_Y + 0.16, -1.04);
  root.add(onionBasket, floorTray);

  // 5. WEST WALL SOUTH OF KITCHEN DOOR: «ПОЛИТИЧЕСКАЯ КАРТА МИРА» + MOUNTAIN GOAT CALENDAR + ZAMIOCULCAS ON STOOL (IMG_5574, IMG_5576, IMG_5577!)
  const worldMapMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.28, 0.88)), worldMapMat);
  worldMapMesh.position.set(1.335, HOUSE_FLOOR_Y + 1.54, 1.72);
  worldMapMesh.rotation.y = Math.PI / 2;
  root.add(worldMapMesh);
  addBox(0.02, 0.075, 0.075, 1.335, 0.42, 2.26, whitePvcMat);

  // Lush Zamioculcas houseplant in terracotta pot resting on dark-wood stool in extended SW corner (x = 1.56, z = +2.74, IMG_5574!)
  addBox(0.32, 0.032, 0.32, 1.56, 0.38, 2.74, walnutMat);
  for (const [sx, sz] of [
    [1.43, 2.61],
    [1.69, 2.61],
    [1.43, 2.87],
    [1.69, 2.87],
  ]) {
    addBox(0.032, 0.38, 0.032, sx, 0.19, sz, walnutMat);
  }
  const zamioPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 14)), terracottaPotMat);
  zamioPot.position.set(1.56, HOUSE_FLOOR_Y + 0.5, 2.74);
  root.add(zamioPot);
  for (let zi = 0; zi < 8; zi++) {
    const a = (zi * Math.PI * 2) / 8 + 0.3;
    const stemLen = 0.56 + (zi % 3) * 0.11;
    const stemGrp = new THREE.Group();
    stemGrp.position.set(1.56, HOUSE_FLOOR_Y + 0.58, 2.74);
    stemGrp.rotation.y = a;
    stemGrp.rotation.z = 0.28 + (zi % 2) * 0.16;
    const stemMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.012, stemLen, 6)), zamioLeafMat);
    stemMesh.position.y = stemLen / 2;
    stemGrp.add(stemMesh);
    for (let li = 0; li < 4; li++) {
      const ly = 0.18 + li * (stemLen * 0.21);
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 7, 6)), zamioLeafMat);
        leaf.scale.set(1.4, 0.28, 0.85);
        leaf.position.set(side * 0.045, ly, 0);
        leaf.rotation.z = side * 0.35;
        stemGrp.add(leaf);
      }
    }
    root.add(stemGrp);
  }

  // 6. SOUTH WALL DECOR: Round carved wooden wall plaque with hanging miniature bells/utensils centered above head chair (z = 2.96, IMG_5574!)
  const wallPlaque = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16)), cabWoodMat);
  wallPlaque.rotation.x = Math.PI / 2;
  wallPlaque.position.set(3.38, HOUSE_FLOOR_Y + 1.88, 2.96);
  const wallPlaqueInner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 14)), cabDarkTrimMat);
  wallPlaqueInner.rotation.x = Math.PI / 2;
  wallPlaqueInner.position.set(3.38, HOUSE_FLOOR_Y + 1.88, 2.955);
  const plaqueHangL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.022, 0.22, 8)), cabWoodMat);
  plaqueHangL.position.set(3.34, HOUSE_FLOOR_Y + 1.64, 2.96);
  const plaqueHangC = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.024, 0.28, 8)), brassMat);
  plaqueHangC.position.set(3.38, HOUSE_FLOOR_Y + 1.58, 2.96);
  const plaqueHangR = plaqueHangL.clone();
  plaqueHangR.position.set(3.42, HOUSE_FLOOR_Y + 1.64, 2.96);
  root.add(wallPlaque, wallPlaqueInner, plaqueHangL, plaqueHangC, plaqueHangR);

  // 7. PERPENDICULAR DINING TABLE (LONG AXIS NORTH–SOUTH ALONG Z!) + 5 CARVED CHAIRS + STOOL + REAL DISHES (IMG_5574, IMG_5577!)
  const tx = 3.42;
  const tz = 1.74;
  for (const [lx, lz] of [
    [tx - 0.34, tz - 0.56],
    [tx + 0.34, tz - 0.56],
    [tx - 0.34, tz + 0.56],
    [tx + 0.34, tz + 0.56],
  ]) {
    addBox(0.06, 0.72, 0.06, lx, 0.36, lz, walnutMat);
  }
  addBox(0.88, 0.04, 1.4, tx, 0.74, tz, kitchenTableclothMat);
  addBox(0.88, 0.22, 0.025, tx, 0.62, tz - 0.695, kitchenTableclothMat);
  addBox(0.88, 0.22, 0.025, tx, 0.62, tz + 0.695, kitchenTableclothMat);
  addBox(0.025, 0.22, 1.4, tx - 0.435, 0.62, tz, kitchenTableclothMat);
  addBox(0.025, 0.22, 1.4, tx + 0.435, 0.62, tz, kitchenTableclothMat);

  // 5 Carved wooden chairs arranged 1-to-1 per IMG_5574:
  // 2 along East wall (under window + new pier, facing West), 1 at South head end (under plaque, facing North), 2 along West side (facing East)
  for (const [cx, cz, ry] of [
    [4.1, 1.42, -Math.PI / 2],
    [4.1, 2.08, -Math.PI / 2],
    [3.42, 2.66, Math.PI],
    [2.74, 2.1, Math.PI / 2],
    [2.7, 1.4, Math.PI / 2 - 0.16],
  ]) {
    const ch = new THREE.Group();
    ch.position.set(cx, HOUSE_FLOOR_Y, cz);
    ch.rotation.y = ry;
    for (const [lx, lz] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.44, 0.04)), walnutMat);
      leg.position.set(lx, 0.22, lz);
      ch.add(leg);
    }
    const seatFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.05, 0.42)), walnutMat);
    seatFrame.position.y = 0.45;
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.045, 0.38)), chairCushionMat);
    cushion.position.y = 0.495;
    const backL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.56, 0.045)), walnutMat);
    backL.position.set(-0.18, 0.74, -0.18);
    const backR = backL.clone();
    backR.position.x = 0.18;
    const backTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.065, 0.048)), walnutMat);
    backTop.position.set(0, 1.0, -0.18);
    const backPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.46, 0.028)), chairTapestryMat);
    backPanel.position.set(0, 0.74, -0.18);
    ch.add(seatFrame, cushion, backL, backR, backTop, backPanel);
    root.add(ch);
  }
  // Wooden stool tucked neatly under the North-East corner of the table (IMG_5573, IMG_5574!)
  addBox(0.32, 0.035, 0.32, 3.64, 0.43, 0.96, walnutMat);
  for (const [sx, sz] of [
    [3.51, 0.83],
    [3.77, 0.83],
    [3.51, 1.09],
    [3.77, 1.09],
  ]) {
    addBox(0.032, 0.42, 0.032, sx, 0.21, sz, walnutMat);
  }

  // Real everyday items along the perpendicular North–South dining table (y = 0.76, IMG_5574, IMG_5577!)
  const soupBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.065, 0.065, 14)), whitePvcMat);
  soupBowl.position.set(3.38, HOUSE_FLOOR_Y + 0.79, 1.24);
  const whiteMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 0.09, 12)), whitePvcMat);
  whiteMug.position.set(3.56, HOUSE_FLOOR_Y + 0.805, 1.32);
  addBox(0.048, 0.018, 0.17, 3.62, 0.77, 1.15, darkMetalMat, 0.22);
  const crackerBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.055, 0.055, 12)), cabCreamMat);
  crackerBowl.position.set(3.48, HOUSE_FLOOR_Y + 0.785, 1.66);
  const crackersTop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), orangeTowelMat);
  crackersTop.scale.set(1, 0.42, 1);
  crackersTop.position.set(3.48, HOUSE_FLOOR_Y + 0.815, 1.66);
  const saltShaker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.028, 0.08, 10)), cabCreamMat);
  saltShaker.position.set(3.42, HOUSE_FLOOR_Y + 0.8, 1.48);
  const pinkTray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.13, 0.016, 16)), pinkTrayMat);
  pinkTray.scale.set(0.84, 1, 1.24);
  pinkTray.position.set(3.36, HOUSE_FLOOR_Y + 0.768, 2.08);
  const sugarBowl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 12, 10)), whitePvcMat);
  sugarBowl.position.set(3.38, HOUSE_FLOOR_Y + 0.82, 2.06);
  const darkMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 0.09, 12)), darkMetalMat);
  darkMug.position.set(3.22, HOUSE_FLOOR_Y + 0.805, 2.16);
  addBox(0.22, 0.025, 0.18, 3.22, 0.775, 2.3, orangeTowelMat, 0.25);
  root.add(soupBowl, whiteMug, crackerBowl, crackersTop, pinkTray, sugarBowl, darkMug, saltShaker);

  // 8. TWO INTERACTIVE HANGING IRON-SCROLL WHITE-GLASS DOME PENDANT LAMPS (IMG_5573, IMG_5574, IMG_5576, IMG_5577!)
  const addKitchenPendant = (px: number, pz: number, shadeMat: THREE.MeshStandardMaterial) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.02, pz);
    const canopy = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.05, 12)), darkMetalMat);
    canopy.position.y = -0.025;
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.012, 0.42, 8)), darkMetalMat);
    stem.position.y = -0.23;
    const collar = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 10)), brassMat);
    collar.position.y = -0.44;
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      shadeMat,
    );
    dome.position.y = -0.68;
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), shadeMat);
    bulb.position.y = -0.58;
    pGrp.add(canopy, stem, collar, dome, bulb);
    // Decorative wrought-iron scroll brackets around lamp stem
    for (let si = 0; si < 3; si++) {
      const scroll = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.008, 6, 14, Math.PI * 1.35)), darkMetalMat);
      scroll.rotation.y = (si * Math.PI * 2) / 3;
      scroll.position.y = -0.39;
      pGrp.add(scroll);
    }
    root.add(pGrp);
  };
  addKitchenPendant(3.42, 1.68, kitchenLampShadeMat);
  addKitchenPendant(2.85, -1.55, kitchenWorkShadeMat);

  const kitchenDiningLight = new THREE.PointLight(0xffe7c2, 1.45, 9.5, 1.45);
  kitchenDiningLight.position.set(3.42, HOUSE_FLOOR_Y + 2.15, 1.68);
  const kitchenWorkLight = new THREE.PointLight(0xffedd0, 1.45, 9.5, 1.45);
  kitchenWorkLight.position.set(2.85, HOUSE_FLOOR_Y + 2.15, -1.55);
  root.add(kitchenDiningLight, kitchenWorkLight);

  registerHotspot(
    {
      id: 'kitchen_lamp_dining',
      kind: 'lamp',
      name: 'Люстра над столом',
      room: 'Кухня-столовая',
      actionLabel: 'Включить люстру',
      activeLabel: 'Выключить люстру',
      x: 3.42,
      y: HOUSE_FLOOR_Y + 2.15,
      z: 1.68,
      active: true,
    },
    [0.75, 0.75, 0.75],
  );
  registerHotspot(
    {
      id: 'kitchen_lamp_work',
      kind: 'lamp',
      name: 'Люстра у рабочей зоны',
      room: 'Кухня-столовая',
      actionLabel: 'Включить люстру',
      activeLabel: 'Выключить люстру',
      x: 2.85,
      y: HOUSE_FLOOR_Y + 2.15,
      z: -1.55,
      active: true,
    },
    [0.75, 0.75, 0.75],
  );

  // --- E. 1-TO-1 ЗАЛ / БОЛЬШАЯ ГОСТИНАЯ (x in [-4.60, 1.20], z in [4.95, 9.20], IMG_5592..IMG_5598, NO people!) ---
  const addLivingTrim = (x: number, z: number, w: number, d: number, skipBase = false) => {
    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.085, d)), whitePvcMat);
    crown.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.042, z);
    root.add(crown);
    if (!skipBase) {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.068, d)), walnutMat);
      base.position.set(x, HOUSE_FLOOR_Y + 0.048, z);
      root.add(base);
    }
  };
  // Smooth warm ivory Venetian plaster interior lining on South (z=9.035) and West (x=-4.435) walls
  addCutawayWall('south', -4.02, 9.035, 0.84, 0.03, livingMat);
  addCutawayWall('south', -2.85, 9.035, 1.5, 0.03, livingMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', -2.85, 9.035, 1.5, 0.03, livingMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('south', -1.6, 9.035, 1.0, 0.03, livingMat);
  addCutawayWall('south', -0.35, 9.035, 1.5, 0.03, livingMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', -0.35, 9.035, 1.5, 0.03, livingMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('south', 0.75, 9.035, 0.7, 0.03, livingMat);
  addCutawayWall('west', -4.435, 7.075, 0.03, 3.91, livingMat);

  // White sculpted crown molding & dark-brown wooden baseboards on all 4 walls (North crown already placed above arch)
  addLivingTrim(-1.66, 9.005, 5.52, 0.04, true);
  addLivingTrim(1.075, 7.08, 0.04, 3.92);
  addLivingTrim(-4.405, 7.08, 0.04, 3.92);
  addBox(3.86, 0.068, 0.04, -2.65, 0.048, 5.14, walnutMat);
  addBox(0.36, 0.068, 0.04, 1.0, 0.048, 5.14, walnutMat);
  addBox(5.52, 0.068, 0.04, -1.66, 0.048, 9.005, walnutMat);

  // White ribbed cast-iron radiators behind both front windows (faintly visible through sheer embroidered tulle!)
  for (const rx of [-2.85, -0.35]) {
    for (let i = 0; i < 11; i++) {
      addBox(0.056, 0.56, 0.11, rx - 0.5 + i * 0.1, 0.42, 8.97, whitePvcMat);
    }
  }

  // Full-width dark-brown wooden ceiling curtain cornice rail & pleated sheer cream embroidered tulle (IMG_5592..IMG_5598)
  const livingCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 0.062, 0.09)), walnutMat);
  livingCornice.position.set(-1.67, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.032, 8.89);
  const livingCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.livingCurtainMap,
      color: 0xffffff,
      roughness: 0.88,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    }),
  );
  const curtainGeo = trackGeo(new THREE.PlaneGeometry(5.48, 2.74, 64, 1));
  const cPos = curtainGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    cPos.setZ(i, Math.sin(px * 22.0) * 0.028);
  }
  curtainGeo.computeVertexNormals();
  const livingCurtainMesh = new THREE.Mesh(curtainGeo, livingCurtainMat);
  livingCurtainMesh.position.set(-1.67, HOUSE_FLOOR_Y + 1.41, 8.88);
  cutawayUpper.south.add(livingCornice, livingCurtainMesh);

  // Center-left black flat-screen TV on 3-tier smoked-glass & 4 chrome-pillar stand (IMG_5592, IMG_5593, IMG_5598)
  const smokedGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16191d,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84,
    }),
  );
  const tvStandGrp = new THREE.Group();
  tvStandGrp.position.set(-1.44, HOUSE_FLOOR_Y, 8.56);
  for (const sy of [0.06, 0.28, 0.5]) {
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.018, 0.42)), smokedGlassMat);
    shelf.position.y = sy;
    tvStandGrp.add(shelf);
  }
  for (const [lx, lz] of [
    [-0.38, -0.15],
    [0.38, -0.15],
    [-0.38, 0.15],
    [0.38, 0.15],
  ]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 10)), chromeMat);
    leg.position.set(lx, 0.26, lz);
    tvStandGrp.add(leg);
  }
  // Tiny black set-top box, white coiled power cord & small sage-green decorative figurine on lower shelves
  const stb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.036, 0.14)), darkMetalMat);
  stb.position.set(-0.08, 0.307, 0.02);
  const cordRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.008, 6, 16)), whitePvcMat);
  cordRing.rotation.x = Math.PI / 2;
  cordRing.position.set(-0.2, 0.075, -0.06);
  const powerStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.028, 0.055)), whitePvcMat);
  powerStrip.position.set(-0.18, 0.085, 0.06);
  powerStrip.rotation.y = 0.22;
  const decorOrb = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(0.072, 1)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x737e6d, roughness: 0.45 })),
  );
  decorOrb.position.set(0.14, 0.135, -0.04);
  // Flat-screen black TV (starts OFF per photos, interactive toggle!)
  const tvBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.62, 0.048)), darkMetalMat);
  tvBody.position.set(0, 0.86, 0.02);
  const tvNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.08)), darkMetalMat);
  tvNeck.position.set(0, 0.54, 0.02);
  const tvFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.018, 0.2)), darkMetalMat);
  tvFoot.position.set(0, 0.515, 0.02);
  const tvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0e1013,
      emissive: 0x4b87c4,
      emissiveIntensity: 0.0,
      roughness: 0.16,
      metalness: 0.18,
    }),
  );
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.0, 0.56)), tvScreenMat);
  tvScreen.position.set(0, 0.86, -0.008);
  tvScreen.rotation.y = Math.PI;
  tvStandGrp.add(stb, cordRing, powerStrip, decorOrb, tvBody, tvNeck, tvFoot, tvScreen);
  root.add(tvStandGrp);

  registerHotspot({
    id: 'living_tv',
    kind: 'tv',
    name: 'Телевизор в зале',
    room: 'Зал (Гостиная)',
    actionLabel: 'Включить ТВ',
    activeLabel: 'Выключить ТВ',
    x: -1.44,
    y: HOUSE_FLOOR_Y + 0.96,
    z: 8.42,
    active: false,
  });

  // Materials for Зал sofas, armchairs, throws, pillows & plants
  const livingBurgundyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2720, roughness: 0.88 }));
  const livingTapestryMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.livingTapestryMap, color: 0xffffff, roughness: 0.92 }),
  );
  const livingFloralSofaMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.livingFloralSofaMap, color: 0xffffff, roughness: 0.92 }),
  );
  const livingDaybedThrowMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.livingDaybedThrowMap, color: 0xffffff, roughness: 0.92 }),
  );
  const livingTaupeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x594a44, roughness: 0.9 }));
  const livingPawMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.livingPawBlanketMap, color: 0xffffff, roughness: 0.94 }),
  );
  const livingLavenderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa69eab, roughness: 0.92 }));
  const livingCreamPillowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.9 }));

  // Helper to build plush burgundy armchairs covered with ornate floral tapestry throws (IMG_5592..IMG_5598)
  const buildLivingArmchair = (cx: number, cz: number, rotY: number, variant: 'pillow' | 'toys') => {
    const g = new THREE.Group();
    g.position.set(cx, HOUSE_FLOOR_Y, cz);
    g.rotation.y = rotY;
    // Lower burgundy upholstered base
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.24, 0.78)), livingBurgundyMat);
    base.position.set(0, 0.12, 0);
    // Tapestry-draped seat cushion
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.16, 0.76)), livingTapestryMat);
    seat.position.set(0, 0.31, 0.02);
    // Curved plush backrest with overhanging tapestry throw
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.56, 0.24)), livingTapestryMat);
    back.position.set(0, 0.61, -0.28);
    back.rotation.x = -0.14;
    const armL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.34, 0.78)), livingTapestryMat);
    armL.position.set(-0.36, 0.44, 0.02);
    const armR = armL.clone();
    armR.position.x = 0.36;
    g.add(base, seat, back, armL, armR);
    if (variant === 'pillow') {
      // Tall square taupe-brown pillow resting snugly against backrest cushion (prominent through 2nd Arch in IMG_5592!)
      const tallPillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.44, 0.13)), livingTaupeMat);
      tallPillow.position.set(0.02, 0.72, -0.14);
      tallPillow.rotation.set(-0.22, 0.04, 0.02);
      g.add(tallPillow);
    } else {
      // Folded dark/cream plush cloth & white teddy bear tucked cleanly in Armchair 2 (IMG_5597, IMG_5598)
      const clothDark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.32)), darkClothMat);
      clothDark.position.set(-0.08, 0.44, 0.06);
      clothDark.rotation.y = 0.25;
      const bearBody = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.09, 10, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e2dc, roughness: 0.9 })),
      );
      bearBody.position.set(0.1, 0.5, -0.02);
      bearBody.scale.set(0.85, 1.25, 0.8);
      const bearHead = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.065, 10, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xede9e2, roughness: 0.9 })),
      );
      bearHead.position.set(0.11, 0.64, -0.02);
      const pinkCloth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.18)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a0a6, roughness: 0.9 })),
      );
      pinkCloth.position.set(0.22, 0.44, 0.12);
      pinkCloth.rotation.y = -0.3;
      const orangeToy = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.052, 8, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xd9732b, roughness: 0.8 })),
      );
      orangeToy.position.set(-0.08, 0.44, 0.2);
      g.add(clothDark, bearBody, bearHead, pinkCloth, orangeToy);
    }
    root.add(g);
  };

  // Armchair 1 (shifted South toward window along East wall, wide open arch entry!)
  buildLivingArmchair(0.58, 6.82, -Math.PI * 0.64, 'pillow');
  // Armchair 2 (deeper SE along East wall, cleanly spaced away from Armchair 1!)
  buildLivingArmchair(0.64, 7.88, -Math.PI * 0.5, 'toys');
  // Tiny pair of dark house slippers on floor beside armchairs (IMG_5597, IMG_5598)
  for (const [sx, sz, srot] of [
    [0.06, 7.46, 0.25],
    [0.1, 7.57, 0.1],
  ]) {
    addBox(0.1, 0.032, 0.24, sx, 0.016, sz, darkClothMat, srot);
  }

  // Mini decorated green artificial Christmas tree in SE corner (x = 0.74, z = 8.66, IMG_5593, IMG_5597, IMG_5598!)
  const treeGrp = new THREE.Group();
  treeGrp.position.set(0.74, HOUSE_FLOOR_Y, 8.66);
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d3b22, roughness: 0.9 }));
  const silverBaubleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.2, metalness: 0.85 }));
  const ribbonWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.65 }));
  const treeStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 8)), darkMetalMat);
  treeStand.position.y = 0.03;
  treeGrp.add(treeStand);
  for (let tier = 0; tier < 4; tier++) {
    const r = 0.28 - tier * 0.056;
    const h = 0.32 - tier * 0.03;
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 9)), pineMat);
    cone.position.y = 0.22 + tier * 0.2;
    treeGrp.add(cone);
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + tier * 0.7;
      const bauble = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.022, 8, 8)),
        b % 2 === 0 ? silverBaubleMat : ribbonWhiteMat,
      );
      bauble.position.set(Math.cos(a) * (r * 0.86), 0.14 + tier * 0.2, Math.sin(a) * (r * 0.86));
      treeGrp.add(bauble);
    }
  }
  const treeSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.026, 0.18, 8)), brassMat);
  treeSpire.position.y = 1.06;
  treeGrp.add(treeSpire);
  root.add(treeGrp);

  // Long reddish-wood sofa along West wall with dark-green/cream botanical floral cover (IMG_5593, IMG_5595, IMG_5596)
  const wSofaGrp = new THREE.Group();
  wSofaGrp.position.set(-3.98, HOUSE_FLOOR_Y, 7.02);
  const wSofaBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.2, 1.84)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x6b2f24, roughness: 0.62 })),
  );
  wSofaBase.position.y = 0.1;
  const wSofaSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.22, 1.88)), livingFloralSofaMat);
  wSofaSeat.position.set(0.02, 0.3, 0);
  const wSofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.54, 1.88)), livingFloralSofaMat);
  wSofaBack.position.set(-0.32, 0.6, 0);
  wSofaBack.rotation.z = 0.12;
  const wSofaArmN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.32, 0.12)), livingBurgundyMat);
  wSofaArmN.position.set(-0.02, 0.38, -0.9);
  const wSofaArmS = wSofaArmN.clone();
  wSofaArmS.position.z = 0.9;
  // Folded pale lavender/grey throw blanket on South end + cream patterned pillow on North end
  const lavBlanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.12, 0.44)), livingLavenderMat);
  lavBlanket.position.set(0.08, 0.47, 0.62);
  lavBlanket.rotation.y = -0.14;
  const wCreamPillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.38)), livingCreamPillowMat);
  wCreamPillow.position.set(0.04, 0.47, -0.62);
  wCreamPillow.rotation.set(0.18, 0.22, -0.14);
  wSofaGrp.add(wSofaBase, wSofaSeat, wSofaBack, wSofaArmN, wSofaArmS, lavBlanket, wCreamPillow);
  root.add(wSofaGrp);

  // NW corner exposed white ribbed radiator, wooden stool, leafy broad-leaf plant & tall parlour palm (IMG_5593, IMG_5595, IMG_5596)
  for (let i = 0; i < 6; i++) {
    addBox(0.12, 0.58, 0.052, -4.34, 0.4, 5.28 + i * 0.092, whitePvcMat);
  }
  addBox(0.28, 0.032, 0.24, -3.72, 0.42, 5.48, walnutMat);
  for (const [lx, lz] of [
    [-3.84, 5.38],
    [-3.6, 5.38],
    [-3.84, 5.58],
    [-3.6, 5.58],
  ]) {
    addBox(0.03, 0.41, 0.03, lx, 0.205, lz, darkWoodMat);
  }
  const plantLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x264b27, roughness: 0.72, side: THREE.DoubleSide }));
  const palmLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6332, roughness: 0.76, side: THREE.DoubleSide }));
  const potTerraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c4e36, roughness: 0.78 }));
  // Broad-leaf potted plant (спатифиллум)
  const spathPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.1, 0.24, 12)), potTerraMat);
  spathPot.position.set(-3.9, HOUSE_FLOOR_Y + 0.12, 5.58);
  root.add(spathPot);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tilt = 0.35 + (i % 3) * 0.24;
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.42, 0.01)), plantLeafMat);
    blade.position.set(
      -3.9 + Math.cos(a) * 0.18,
      HOUSE_FLOOR_Y + 0.4 + (i % 3) * 0.08,
      5.58 + Math.sin(a) * 0.18,
    );
    blade.rotation.set(Math.sin(a) * tilt, -a, -Math.cos(a) * tilt);
    root.add(blade);
  }
  // Tall feathery parlour palm reaching toward ceiling with side leaflets
  const palmPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.26, 12)), whitePvcMat);
  palmPot.position.set(-4.14, HOUSE_FLOOR_Y + 0.13, 5.28);
  root.add(palmPot);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    const frondLen = 1.05 + (i % 3) * 0.28;
    const stemGrp = new THREE.Group();
    stemGrp.position.set(-4.14, HOUSE_FLOOR_Y + 0.28, 5.28);
    stemGrp.rotation.set(Math.sin(a) * (0.2 + (i % 3) * 0.14), -a, -Math.cos(a) * (0.2 + (i % 3) * 0.14));
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.014, frondLen, 5)), palmLeafMat);
    stem.position.y = frondLen * 0.5;
    stemGrp.add(stem);
    for (let k = 0; k < 6; k++) {
      const ly = frondLen * (0.38 + k * 0.105);
      const lw = 0.2 - k * 0.018;
      const leafL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lw, 0.012, 0.022)), palmLeafMat);
      leafL.position.set(-lw * 0.48, ly, 0);
      leafL.rotation.z = 0.35;
      const leafR = leafL.clone();
      leafR.position.x = lw * 0.48;
      leafR.rotation.z = -0.35;
      stemGrp.add(leafL, leafR);
    }
    root.add(stemGrp);
  }

  // Modern taupe-brown daybed sofa (тахта) along North wall West of 2nd Arch (IMG_5593, IMG_5595, IMG_5597)
  const dbGrp = new THREE.Group();
  dbGrp.position.set(-2.32, HOUSE_FLOOR_Y, 5.54);
  const dbBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.24, 0.78)), livingTaupeMat);
  dbBase.position.y = 0.16;
  for (const fx of [-0.94, 0.94]) {
    for (const fz of [-0.32, 0.32]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 8)), chromeMat);
      foot.position.set(fx, 0.03, fz);
      dbGrp.add(foot);
    }
  }
  const dbBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.42, 0.16)), livingTaupeMat);
  dbBack.position.set(0, 0.46, -0.32);
  const dbArmE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.76)), livingTaupeMat);
  dbArmE.position.set(0.88, 0.44, 0);
  const dbThrowTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.09, 0.78)), livingDaybedThrowMat);
  dbThrowTop.position.set(-0.14, 0.31, 0.02);
  const dbThrowFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.24, 0.025)), livingDaybedThrowMat);
  dbThrowFront.position.set(-0.14, 0.21, 0.415);
  // Large square taupe back pillow
  const dbPillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.46, 0.16)), livingTaupeMat);
  dbPillow.position.set(0.08, 0.56, -0.18);
  dbPillow.rotation.x = -0.16;
  // Folded black fleece blanket with white paw prints on West end
  const pawBlanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.14, 0.46)), livingPawMat);
  pawBlanket.position.set(-0.68, 0.42, -0.02);
  pawBlanket.rotation.y = 0.08;
  // Small black TV remote resting on East armrest
  const dbRemote = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.05)), darkMetalMat);
  dbRemote.position.set(0.88, 0.635, 0.08);
  dbRemote.rotation.y = 0.24;
  dbGrp.add(dbBase, dbBack, dbArmE, dbThrowTop, dbThrowFront, dbPillow, pawBlanket, dbRemote);
  root.add(dbGrp);

  // Ornate oval bronze-rimmed wall clock centered above the North daybed (IMG_5595, IMG_5596, IMG_5597)
  const clockMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.036, 20)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.livingClockMap, color: 0xffffff, roughness: 0.45 })),
  );
  clockMesh.rotation.x = Math.PI / 2;
  clockMesh.scale.set(0.86, 1, 1.08);
  clockMesh.position.set(-2.28, HOUSE_FLOOR_Y + 1.92, 5.14);
  cutawayUpper.interior.add(clockMesh);

  // 5-arm ornate brushed chrome chandelier with frosted white bell shades & crystal bead fringe (IMG_5595, IMG_5597, IMG_5598!)
  const livingLampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0xffe4b5,
      emissiveIntensity: 1.55,
      roughness: 0.25,
    }),
  );
  const chanGrp = new THREE.Group();
  chanGrp.position.set(-1.65, HOUSE_FLOOR_Y + WALL_HEIGHT, 7.02);
  const chanCanopy = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.04, 0.06, 12)), chromeMat);
  chanCanopy.position.y = -0.03;
  const chanStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8)), chromeMat);
  chanStem.position.y = -0.2;
  const chanHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), chromeMat);
  chanHub.position.y = -0.38;
  chanGrp.add(chanCanopy, chanStem, chanHub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const armGrp = new THREE.Group();
    armGrp.rotation.y = a;
    const armBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6)), chromeMat);
    armBar.rotation.z = Math.PI * 0.42;
    armBar.position.set(0.13, -0.36, 0);
    const shade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.088, 0.115, 12, 1, true)), livingLampShadeMat);
    shade.position.set(0.25, -0.43, 0);
    const fringe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.082, 0.084, 0.042, 12, 1, true)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xeef4fa, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.72, side: THREE.DoubleSide })),
    );
    fringe.position.set(0.25, -0.505, 0);
    armGrp.add(armBar, shade, fringe);
    chanGrp.add(armGrp);
  }
  cutawayUpper.interior.add(chanGrp);

  const livingLight = new THREE.PointLight(0xffe0b2, 0.85, 12.5, 1.55);
  livingLight.position.set(-1.65, HOUSE_FLOOR_Y + 2.22, 7.02);
  root.add(livingLight);
  registerHotspot({
    id: 'living_lamp',
    kind: 'lamp',
    name: 'Люстра в зале',
    room: 'Зал (Гостиная)',
    actionLabel: 'Включить люстру',
    activeLabel: 'Выключить люстру',
    x: -1.65,
    y: HOUSE_FLOOR_Y + 2.15,
    z: 7.02,
    active: true,
  });

  // --- F. 1-TO-1 СЕРАЯ СПАЛЬНЯ / КАБИНЕТ (слева от коридора, x in [1.20, 4.80], z in [3.10, 9.20], evenly spaced!) ---
  const addGreyBedTrim = (x: number, z: number, w: number, d: number, skipBase = false) => {
    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.065, d)), whitePvcMat);
    crown.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.032, z);
    root.add(crown);
    if (!skipBase) {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.065, d)), walnutMat);
      base.position.set(x, HOUSE_FLOOR_Y + 0.048, z);
      root.add(base);
    }
  };
  // Full silvery-grey wallpaper interior linings (East wall x=4.65, South wall z=9.035 clear of window trim, West wall x=1.31)
  addCutawayWall('east', 4.645, 6.14, 0.03, 5.88, greyBedMat);
  addCutawayWall('south', 1.82, 9.035, 0.98, 0.03, greyBedMat);
  addCutawayWall('south', 4.18, 9.035, 0.96, 0.03, greyBedMat);
  addCutawayWall('south', 3.0, 9.035, 1.4, 0.03, greyBedMat, { startY: 0, height: 0.88 });
  addCutawayWall('south', 3.0, 9.035, 1.4, 0.03, greyBedMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('interior', 1.315, 6.56, 0.03, 4.96, greyBedMat);
  addCutawayWall('interior', 1.315, 3.66, 0.03, 0.88, greyBedMat, { startY: 2.12, height: 0.73, noLower: true });
  addCutawayWall('interior', 1.315, 3.21, 0.03, 0.06, greyBedMat);
  // White ceiling crown moldings & dark-brown wooden baseboards around all 4 walls
  addGreyBedTrim(2.98, 3.22, 3.34, 0.035);
  addGreyBedTrim(2.98, 9.025, 3.34, 0.035);
  addGreyBedTrim(4.625, 6.12, 0.035, 5.82);
  addGreyBedTrim(1.335, 6.12, 0.035, 5.82, true);
  addBox(0.035, 0.065, 4.92, 1.335, 0.048, 6.56, walnutMat);
  addBox(0.14, 0.016, 0.84, 1.2, 0.028, 3.66, walnutMat);

  // Materials for Серая спальня
  const greyBedQuiltMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.greyBedQuiltMap, color: 0xffffff, roughness: 0.92 }),
  );
  const greyHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7e858c, roughness: 0.88 }));
  const greyHeadSeamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c636a, roughness: 0.92 }));
  const greyDamaskMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.greyDamaskCurtainMap, color: 0xffffff, roughness: 0.9 }),
  );
  const sheerTulleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f5ef,
      roughness: 0.9,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
    }),
  );
  const honeyCherryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b5a2f, roughness: 0.42, metalness: 0.04 }),
  );
  const lightDeskWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.48 }));
  const greyPcScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.greyPcScreenMap,
      emissive: 0xffc684,
      emissiveMap: textures.greyPcScreenMap,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    }),
  );
  const greyBedLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0xfff0d4,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    }),
  );
  const creamSweaterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.92 }));

  // 1. Dark grey chevron-quilted double bed with diamond-tufted grey headboard against WEST wall (x in [1.32, 3.36], z in [5.40, 7.10], 2.04m x 1.70m!)
  addBox(2.0, 0.42, 1.68, 2.34, 0.22, 6.25, greyBedQuiltMat);
  // Slight rounded duvet pillow ridge at head end
  addBox(0.38, 0.14, 1.62, 1.64, 0.46, 6.25, greyBedQuiltMat);
  addBox(0.11, 1.04, 1.72, 1.38, 0.52, 6.25, greyHeadMat);
  for (let i = 0; i < 4; i++) {
    const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.46, 0.012)), greyHeadSeamMat);
    seam.position.set(1.438, HOUSE_FLOOR_Y + 0.74, 5.65 + i * 0.4);
    seam.rotation.x = i % 2 === 0 ? 0.52 : -0.52;
    root.add(seam);
  }
  // Tiny light tissue pack resting atop headboard (exact IMG_5590 detail!)
  addBox(0.11, 0.04, 0.08, 1.38, 1.09, 5.72, whitePvcMat);

  // 2. Wide speckled-granite table with 2 turned wooden baluster trestle legs & sledge feet, flush against bed (IMG_5600!)
  // x in [1.33, 1.93] (0.60m deep), z in [4.48, 5.40] (0.92m wide along wall!)
  const sideTableTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sideTableGraniteMap,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.05,
    }),
  );
  const trestleWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.6 }));
  addBox(0.6, 0.036, 0.92, 1.63, 0.72, 4.94, sideTableTopMat);
  addBox(0.54, 0.056, 0.84, 1.63, 0.674, 4.94, trestleWoodMat);
  // Two stout turned baluster pedestal legs + perpendicular sledge runner feet + lower stretcher bar
  for (const lz of [4.62, 5.26]) {
    addBox(0.11, 0.14, 0.11, 1.63, 0.59, lz, trestleWoodMat);
    const collarTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.056, 0.08, 12)), trestleWoodMat);
    collarTop.position.set(1.63, HOUSE_FLOOR_Y + 0.49, lz);
    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 14, 12)), trestleWoodMat);
    belly.scale.set(1, 1.9, 1);
    belly.position.set(1.63, HOUSE_FLOOR_Y + 0.34, lz);
    const collarBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.042, 0.08, 12)), trestleWoodMat);
    collarBot.position.set(1.63, HOUSE_FLOOR_Y + 0.19, lz);
    root.add(collarTop, belly, collarBot);
    addBox(0.11, 0.12, 0.11, 1.63, 0.1, lz, trestleWoodMat);
    addBox(0.56, 0.048, 0.068, 1.63, 0.024, lz, trestleWoodMat);
  }
  addBox(0.042, 0.055, 0.64, 1.63, 0.12, 4.94, trestleWoodMat);

  // Yellow 3-socket power strip + white charger (right/North corner) + coiled white cord on floor + trailing wires (IMG_5600)
  addBox(0.18, 0.032, 0.068, 1.48, 0.752, 4.62, trackMat(new THREE.MeshStandardMaterial({ color: 0xe6cf6d, roughness: 0.42 })), 0.18);
  addBox(0.052, 0.044, 0.044, 1.45, 0.785, 4.6, whitePvcMat);
  const floorCord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.007, 6, 18)), whitePvcMat);
  floorCord.rotation.x = Math.PI / 2;
  floorCord.position.set(1.42, HOUSE_FLOOR_Y + 0.012, 4.44);
  root.add(floorCord);
  const cordCurveCharger = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.45, HOUSE_FLOOR_Y + 0.78, 4.58),
    new THREE.Vector3(1.37, HOUSE_FLOOR_Y + 0.56, 4.47),
    new THREE.Vector3(1.38, HOUSE_FLOOR_Y + 0.25, 4.46),
    new THREE.Vector3(1.42, HOUSE_FLOOR_Y + 0.015, 4.45),
  ]);
  const cordMeshCharger = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cordCurveCharger, 12, 0.0045, 6, false)), whitePvcMat);
  root.add(cordMeshCharger);
  const cordCurveOutlet = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.35, HOUSE_FLOOR_Y + 0.44, 4.24),
    new THREE.Vector3(1.36, HOUSE_FLOOR_Y + 0.26, 4.29),
    new THREE.Vector3(1.4, HOUSE_FLOOR_Y + 0.02, 4.4),
  ]);
  const cordMeshOutlet = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cordCurveOutlet, 10, 0.0045, 6, false)), whitePvcMat);
  root.add(cordMeshOutlet);

  // White LED folding desk lamp (left/South bed side) + tiny dark purple wristband ring (IMG_5600!)
  const lampBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.35 }));
  addBox(0.13, 0.02, 0.11, 1.48, 0.748, 5.26, lampBodyMat);
  addBox(0.018, 0.34, 0.018, 1.44, 0.915, 5.28, lampBodyMat);
  addBox(0.038, 0.015, 0.24, 1.46, 1.08, 5.18, lampBodyMat);
  const purpleTie = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.02, 0.0065, 8, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c5e, roughness: 0.85 })),
  );
  purpleTie.rotation.set(0.35, 0.65, 0.15);
  purpleTie.position.set(1.48, HOUSE_FLOOR_Y + 0.758, 5.11);
  root.add(purpleTie);
  const cabinetLampLight = new THREE.PointLight(0xffdda1, 0.36, 4.2, 2.0);
  cabinetLampLight.position.set(1.52, HOUSE_FLOOR_Y + 0.96, 5.14);
  root.add(cabinetLampLight);
  registerHotspot({
    id: 'cabinet_lamp',
    kind: 'lamp',
    name: 'Настольная лампа в кабинете',
    room: 'Серая спальня (Кабинет)',
    actionLabel: 'Включить лампу',
    activeLabel: 'Выключить лампу',
    x: 1.54,
    y: HOUSE_FLOOR_Y + 0.98,
    z: 5.2,
    active: true,
  });

  // Wall light switch & cream/yellow power outlet between side table and doorway (IMG_5600!)
  addBox(0.018, 0.085, 0.085, 1.335, 1.05, 4.24, trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e0cf, roughness: 0.5 })));
  addBox(0.022, 0.055, 0.055, 1.338, 1.05, 4.24, whitePvcMat);
  addBox(0.018, 0.085, 0.085, 1.335, 0.44, 4.24, trackMat(new THREE.MeshStandardMaterial({ color: 0xe8d984, roughness: 0.5 })));
  const outletHole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 12)), darkMetalMat);
  outletHole.rotation.z = Math.PI / 2;
  outletHole.position.set(1.342, HOUSE_FLOOR_Y + 0.44, 4.24);
  root.add(outletHole);

  // Warm walnut chair with crisp black-and-white polka-dot seat & open slatted ladder-back tucked IN FRONT OF the table (IMG_5600!)
  const chairWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f3b1e, roughness: 0.55 }));
  const dotChairMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.polkaDotChairMap, color: 0xffffff, roughness: 0.85 }),
  );
  addBox(0.4, 0.044, 0.42, 1.88, 0.46, 4.94, dotChairMat);
  for (const [lx, lz] of [
    [1.7, 4.75],
    [2.06, 4.75],
    [1.7, 5.13],
    [2.06, 5.13],
  ]) {
    addBox(0.032, 0.45, 0.032, lx, 0.225, lz, chairWoodMat);
  }
  // Open slatted ladder-backrest (2 vertical stiles + 3 horizontal wooden slats)
  addBox(0.032, 0.46, 0.032, 2.06, 0.69, 4.75, chairWoodMat);
  addBox(0.032, 0.46, 0.032, 2.06, 0.69, 5.13, chairWoodMat);
  for (const sy of [0.68, 0.79, 0.895]) {
    addBox(0.026, 0.046, 0.39, 2.06, sy, 4.94, chairWoodMat);
  }

  // 3. Wider light-wood computer desk flush against South edge of bed (x in [1.33, 2.05], z in [7.10, 8.32], 1.22m wide!)
  addBox(0.72, 0.035, 1.22, 1.69, 0.74, 7.71, lightDeskWoodMat);
  // South drawer & cabinet pedestal (IMG_5589!) + brass knobs
  addBox(0.68, 0.72, 0.36, 1.69, 0.36, 8.13, lightDeskWoodMat);
  addBox(0.012, 0.14, 0.32, 2.036, 0.62, 8.13, darkWoodMat);
  addBox(0.012, 0.46, 0.32, 2.036, 0.28, 8.13, darkWoodMat);
  for (const [ky, kz] of [
    [0.62, 8.13],
    [0.42, 8.01],
  ]) {
    const deskKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
    deskKnob.position.set(2.05, HOUSE_FLOOR_Y + ky, kz);
    root.add(deskKnob);
  }
  // North leg panel flush against South side of bed
  addBox(0.68, 0.72, 0.04, 1.69, 0.36, 7.12, lightDeskWoodMat);
  // Back modesty panel against West wall
  addBox(0.03, 0.56, 0.84, 1.36, 0.42, 7.56, lightDeskWoodMat);
  // Wide monitor facing East (+X) with interactive warm amber screen (grey_bed_pc) + black monitor light bar + keyboard/mouse
  addBox(0.038, 0.38, 0.66, 1.56, 1.02, 7.56, darkMetalMat);
  addBox(0.12, 0.02, 0.22, 1.56, 0.765, 7.56, darkMetalMat);
  addBox(0.04, 0.09, 0.06, 1.54, 0.81, 7.56, darkMetalMat);
  addBox(0.02, 0.018, 0.5, 1.57, 1.23, 7.56, darkMetalMat);
  const greyPcScreenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.34)), greyPcScreenMat);
  greyPcScreenMesh.position.set(1.583, HOUSE_FLOOR_Y + 1.02, 7.56);
  greyPcScreenMesh.rotation.y = Math.PI / 2;
  root.add(greyPcScreenMesh);
  addBox(0.18, 0.016, 0.34, 1.8, 0.765, 7.56, darkMetalMat);
  addBox(0.07, 0.028, 0.05, 1.85, 0.765, 7.28, whitePvcMat);
  registerHotspot({
    id: 'grey_bed_pc',
    kind: 'tv',
    name: 'Монитор в кабинете',
    room: 'Серая спальня (Кабинет)',
    actionLabel: 'Включить монитор',
    activeLabel: 'Выключить монитор',
    x: 1.66,
    y: HOUSE_FLOOR_Y + 1.02,
    z: 7.56,
    active: true,
  });
  // White EcoTank printer on South end of desk + small mint mug & bottles (IMG_5589!)
  addBox(0.32, 0.16, 0.28, 1.72, 0.835, 8.11, whitePvcMat);
  addBox(0.08, 0.06, 0.1, 1.88, 0.805, 8.17, darkMetalMat);
  const pcMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.08, 10)), trackMat(new THREE.MeshStandardMaterial({ color: 0x8db298, roughness: 0.4 })));
  pcMug.position.set(1.8, HOUSE_FLOOR_Y + 0.795, 7.88);
  root.add(pcMug);
  // Ornate carved floral wooden chair facing desk kneehole (x = 2.18, z = 7.62, IMG_5589!)
  const floralChairMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.hallSofaMap, color: 0xffffff, roughness: 0.86 }));
  addBox(0.42, 0.05, 0.4, 2.18, 0.46, 7.62, floralChairMat);
  for (const [lx, lz] of [
    [2.0, 7.46],
    [2.36, 7.46],
    [2.0, 7.78],
    [2.36, 7.78],
  ]) {
    addBox(0.036, 0.45, 0.036, lx, 0.225, lz, walnutMat);
  }
  addBox(0.045, 0.56, 0.4, 2.36, 0.74, 7.62, walnutMat);
  addBox(0.05, 0.44, 0.28, 2.34, 0.76, 7.62, floralChairMat);

  // 4. Coat hooks + yellow/black jackets + cardboard box on North wall East of door (x in [1.46, 2.06], z = 3.23, zero clipping!)
  addBox(0.54, 0.06, 0.024, 1.76, 1.68, 3.225, darkWoodMat);
  addBox(0.18, 0.52, 0.08, 1.56, 1.38, 3.26, trackMat(new THREE.MeshStandardMaterial({ color: 0xd9af32, roughness: 0.88 })), 0.06);
  addBox(0.22, 0.4, 0.1, 1.78, 1.44, 3.265, darkClothMat, -0.04);
  addBox(0.2, 0.5, 0.08, 1.98, 1.36, 3.26, darkClothMat, 0.05);
  addBox(0.3, 0.26, 0.3, 2.14, 0.13, 3.38, trackMat(new THREE.MeshStandardMaterial({ color: 0xb68f64, roughness: 0.92 })), 0.18);

  // 5. L-shaped honey-wood corner wardrobe pushed East (x >= 2.68) so doorway entry lane is >= 1.24m wide!
  // North 2-door wing (x in [2.68, 3.60], z in [3.22, 3.80]) + crisp top crown & brass knobs!
  addBox(0.92, 2.16, 0.58, 3.14, 1.08, 3.51, honeyCherryMat);
  addBox(0.96, 0.045, 0.62, 3.14, 2.17, 3.52, darkWoodMat);
  addBox(0.014, 1.56, 0.016, 3.14, 1.38, 3.805, darkWoodMat);
  addBox(0.9, 0.014, 0.016, 3.14, 0.58, 3.805, darkWoodMat);
  addBox(0.9, 0.014, 0.016, 3.14, 0.3, 3.805, darkWoodMat);
  for (const [kx, ky] of [
    [3.04, 1.15],
    [3.24, 1.15],
    [3.14, 0.44],
    [3.14, 0.16],
  ]) {
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), brassMat);
    knob.position.set(kx, HOUSE_FLOOR_Y + ky, 3.812);
    root.add(knob);
  }
  const wTowel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.04)), creamSweaterMat);
  wTowel.position.set(3.26, HOUSE_FLOOR_Y + 0.98, 3.825);
  wTowel.rotation.z = 0.08;
  root.add(wTowel);
  // Corner block & wood-framed 45° tall angled mirror bridging North & East wings cleanly!
  addBox(0.5, 2.16, 0.58, 3.85, 1.08, 3.51, honeyCherryMat);
  addBox(0.54, 0.045, 0.62, 3.85, 2.17, 3.52, darkWoodMat);
  const mirrorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 2.12, 0.048)), darkWoodMat);
  mirrorFrame.position.set(3.86, HOUSE_FLOOR_Y + 1.08, 3.86);
  mirrorFrame.rotation.y = -Math.PI * 0.25;
  const cornerMirror = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.66, 2.02)), mirrorMat);
  cornerMirror.position.set(3.842, HOUSE_FLOOR_Y + 1.08, 3.878);
  cornerMirror.rotation.y = -Math.PI * 0.25;
  root.add(mirrorFrame, cornerMirror);
  // East 2-door wing (x in [4.06, 4.64], z in [3.78, 5.18])
  addBox(0.58, 2.16, 1.4, 4.35, 1.08, 4.48, honeyCherryMat);
  addBox(0.62, 0.045, 1.44, 4.35, 2.17, 4.48, darkWoodMat);
  // Detailed open shelf + 2-drawer side tower attached on South end facing +Z (x in [4.02, 4.62], z in [5.18, 5.48], IMG_5589, IMG_5590!)
  addBox(0.03, 1.66, 0.3, 4.03, 0.83, 5.33, lightDeskWoodMat);
  addBox(0.03, 1.66, 0.3, 4.61, 0.83, 5.33, lightDeskWoodMat);
  addBox(0.6, 1.66, 0.025, 4.32, 0.83, 5.19, darkWoodMat);
  addBox(0.6, 0.03, 0.3, 4.32, 1.65, 5.33, lightDeskWoodMat);
  addBox(0.55, 0.3, 0.025, 4.32, 0.16, 5.47, honeyCherryMat);
  addBox(0.55, 0.16, 0.025, 4.32, 0.42, 5.47, honeyCherryMat);
  addBox(0.55, 0.16, 0.025, 4.32, 0.6, 5.47, honeyCherryMat);
  for (const sy of [0.7, 0.94, 1.18, 1.42]) {
    addBox(0.56, 0.024, 0.28, 4.32, sy, 5.33, lightDeskWoodMat);
  }
  addBox(0.46, 0.14, 0.2, 4.32, 1.26, 5.35, trackMat(new THREE.MeshStandardMaterial({ color: 0xa2c89c, roughness: 0.85 })));
  addBox(0.28, 0.11, 0.2, 4.32, 1.01, 5.35, whitePvcMat);
  addBox(0.18, 0.14, 0.16, 4.2, 0.78, 5.35, trackMat(new THREE.MeshStandardMaterial({ color: 0x627c92, roughness: 0.5 })));
  // Bright red & lime-yellow storage boxes atop the open shelf tower (exact IMG_5589, IMG_5590!)
  addBox(0.22, 0.16, 0.22, 4.16, 1.74, 5.32, trackMat(new THREE.MeshStandardMaterial({ color: 0xc22b32, roughness: 0.6 })));
  addBox(0.32, 0.15, 0.22, 4.46, 1.735, 5.32, trackMat(new THREE.MeshStandardMaterial({ color: 0xd9e838, roughness: 0.55 })));
  // Pair of grey fluffy slippers on floor right beside open shelf!
  const slipperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.95 }));
  addBox(0.11, 0.07, 0.24, 3.86, 0.04, 5.28, slipperMat, 0.2);
  addBox(0.11, 0.07, 0.24, 3.98, 0.04, 5.2, slipperMat, -0.15);

  // 6. East wall cast-iron radiator with black clothes & cream towel draped + yellow bag (x = 4.55, z in [6.84, 7.94], IMG_5590, IMG_5591!)
  for (let i = 0; i < 11; i++) {
    addBox(0.12, 0.62, 0.048, 4.55, 0.42, 6.88 + i * 0.098, whitePvcMat);
  }
  addBox(0.15, 0.42, 0.36, 4.52, 0.56, 7.18, darkClothMat);
  addBox(0.15, 0.34, 0.22, 4.52, 0.58, 7.58, creamSweaterMat);
  addBox(0.26, 0.32, 0.16, 4.46, 0.16, 8.18, trackMat(new THREE.MeshStandardMaterial({ color: 0xe3cf2b, roughness: 0.7 })));

  // 7. South window (x = 3.00, z = 9.05): radiator + sheer white tulle + ornate dark-grey damask curtains + sill plant (IMG_5587, IMG_5591!)
  for (let i = 0; i < 9; i++) {
    addBox(0.055, 0.58, 0.11, 2.52 + i * 0.118, 0.42, 8.98, whitePvcMat);
  }
  const sPlantPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.055, 0.13, 10)), whitePvcMat);
  sPlantPot.position.set(3.02, HOUSE_FLOOR_Y + 0.96, 9.02);
  const sPlantTop = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 0)), trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.9 })));
  sPlantTop.position.set(3.02, HOUSE_FLOOR_Y + 1.12, 9.02);
  root.add(sPlantPot, sPlantTop);
  const sCurtainRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 2.65, 8)), chromeMat);
  sCurtainRod.rotation.z = Math.PI / 2;
  sCurtainRod.position.set(3.15, HOUSE_FLOOR_Y + 2.66, 8.93);
  const sTulle = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 2.58)), sheerTulleMat);
  sTulle.position.set(3.0, HOUSE_FLOOR_Y + 1.35, 8.96);
  const sCurtL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 2.6, 0.065)), greyDamaskMat);
  sCurtL.position.set(2.12, HOUSE_FLOOR_Y + 1.34, 8.91);
  const sCurtR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 2.6, 0.065)), greyDamaskMat);
  sCurtR.position.set(4.1, HOUSE_FLOOR_Y + 1.34, 8.91);
  cutawayUpper.south.add(sCurtainRod, sTulle, sCurtL, sCurtR);

  // 8. White round flush-mount ceiling lamp (grey_bed_lamp, centered in 6.10m room!)
  const greyCeilingLamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.09, 20)), greyBedLampMat);
  greyCeilingLamp.position.set(2.95, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.055, 6.15);
  cutawayUpper.interior.add(greyCeilingLamp);
  const greyBedLight = new THREE.PointLight(0xfff5e4, 1.45, 11.5, 1.55);
  greyBedLight.position.set(2.95, HOUSE_FLOOR_Y + 2.55, 6.15);
  root.add(greyBedLight);
  registerHotspot({
    id: 'grey_bed_lamp',
    kind: 'lamp',
    name: 'Свет в серой спальне',
    room: 'Серая спальня (Кабинет)',
    actionLabel: 'Включить свет',
    activeLabel: 'Выключить свет',
    x: 2.95,
    y: HOUSE_FLOOR_Y + 2.45,
    z: 6.15,
    active: true,
  });

  // --- G. 1-TO-1 СПАЛЬНЯ СПРАВА С ЗЕЛЁНОЙ ШТОРОЙ (x in [-4.60, -0.84], z in [1.75, 4.95], 1.17m North blank grey pier!) ---
  const addGreenBedTrim = (x: number, z: number, w: number, d: number, skipBase = false) => {
    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.065, d)), whitePvcMat);
    crown.position.set(x, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.032, z);
    root.add(crown);
    if (!skipBase) {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.065, d)), walnutMat);
      base.position.set(x, HOUSE_FLOOR_Y + 0.048, z);
      root.add(base);
    }
  };
  // Full cool light-grey patterned wallpaper lining on all 4 walls of bedroom_green (window z=3.78, w=1.32 -> 1.17m North pier!)
  addCutawayWall('interior', -2.7, 1.935, 3.52, 0.03, greenBedMat);
  addCutawayWall('interior', -2.7, 4.765, 3.52, 0.03, greenBedMat);
  addCutawayWall('west', -4.435, 2.535, 0.03, 1.17, greenBedMat);
  addCutawayWall('west', -4.435, 3.78, 0.03, 1.32, greenBedMat, { startY: 0, height: 0.88 });
  addCutawayWall('west', -4.435, 3.78, 0.03, 1.32, greenBedMat, { startY: 2.38, height: 0.47, noLower: true });
  addCutawayWall('west', -4.435, 4.595, 0.03, 0.31, greenBedMat);
  // White ceiling crown molding & dark-brown wooden baseboards around all 4 walls
  addGreenBedTrim(-2.7, 1.955, 3.5, 0.035);
  addGreenBedTrim(-2.7, 4.745, 3.5, 0.035);
  addGreenBedTrim(-4.425, 3.35, 0.035, 2.82);
  addGreenBedTrim(-0.97, 3.35, 0.035, 2.82, true);
  addBox(0.035, 0.065, 1.9, -0.97, 0.048, 3.8, walnutMat);
  // Protruding floor-to-ceiling East wall column/pilaster between doorway & 3-door walnut wardrobe (IMG_5584, IMG_5585!)
  addBox(0.36, WALL_HEIGHT, 0.62, -1.14, WALL_HEIGHT / 2, 3.37, greenBedMat);
  // Crown molding & dark-brown wooden baseboard wrapping the column's 3 exposed sides
  addBox(0.39, 0.065, 0.65, -1.15, WALL_HEIGHT - 0.032, 3.37, whitePvcMat);
  addBox(0.38, 0.065, 0.64, -1.15, 0.048, 3.37, walnutMat);
  // White 1-gang light switch mounted on the column's West face (IMG_5584, IMG_5585!)
  addBox(0.022, 0.088, 0.088, -1.326, 1.05, 3.38, whitePvcMat);

  // Materials for Спальня справа
  const greenBedSpreadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.greenBedSpreadMap, color: 0xffffff, roughness: 0.9 }),
  );
  const greenBagGeoMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.greenBagGeoMap, color: 0xffffff, roughness: 0.86 }),
  );
  const mintCurtainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x73a884, roughness: 0.9 }));
  const pinkPillowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe69ab2, roughness: 0.88 }));
  const lilacPillowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b8fa6, roughness: 0.88 }));
  const lightBlueDuvetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2dce2, roughness: 0.92 }));
  const greyDeskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.62 }));
  const greyHoodieMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7e8388, roughness: 0.9 }));
  const greenBedTvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16191e,
      emissive: 0x2c4a6b,
      emissiveIntensity: 0.0,
      roughness: 0.22,
    }),
  );
  const greenBedLampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffdf9e,
      emissiveIntensity: 1.25,
      roughness: 0.22,
    }),
  );

  // 1. Widened wooden double bed in NW corner tucked cleanly against the wide North grey pier (x in [-4.34, -2.40], z in [1.96, 3.48], IMG_5581..IMG_5585!)
  addBox(1.94, 0.36, 1.52, -3.37, 0.19, 2.72, walnutMat);
  addBox(1.88, 0.14, 1.48, -3.37, 0.42, 2.72, greenBedSpreadMat);
  addBox(0.08, 0.64, 1.54, -4.29, 0.33, 2.72, walnutMat);
  // Rumpled light-blue blanket mound & exact pillows (pink doll pillow + plush + lilac floral + pink floral)
  addBox(0.92, 0.08, 0.68, -3.28, 0.51, 2.74, lightBlueDuvetMat, 0.22);
  addBox(0.42, 0.13, 0.56, -4.02, 0.54, 2.52, pinkPillowMat, 0.08);
  addBox(0.14, 0.08, 0.22, -4.04, 0.62, 2.5, creamSweaterMat, 0.18);
  addBox(0.44, 0.13, 0.48, -3.18, 0.53, 3.16, pinkPillowMat, -0.25);
  addBox(0.4, 0.12, 0.44, -2.68, 0.52, 2.26, lilacPillowMat, 0.32);
  // Black TV remote resting on bed!
  addBox(0.18, 0.022, 0.052, -3.72, 0.51, 3.06, darkMetalMat, 0.18);

  // 2. West window wall (x = -4.44, z = 3.78): wide blank grey pier to the RIGHT/North (z in [1.95, 3.12]), exposed radiator + plant + mint-green curtain LEFT/South!
  for (let i = 0; i < 10; i++) {
    addBox(0.12, 0.58, 0.052, -4.35, 0.44, 3.34 + i * 0.098, whitePvcMat);
  }
  const gPlantPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.075, 0.15, 10)), trackMat(new THREE.MeshStandardMaterial({ color: 0x7a4f34, roughness: 0.7 })));
  gPlantPot.position.set(-4.39, HOUSE_FLOOR_Y + 0.96, 4.02);
  const gPlantLeaves = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.18, 1)), trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6334, roughness: 0.88 })));
  gPlantLeaves.position.set(-4.39, HOUSE_FLOOR_Y + 1.12, 4.02);
  gPlantLeaves.scale.set(0.85, 0.9, 1.35);
  const tinyHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.11, 0.08)), whitePvcMat);
  tinyHouse.position.set(-4.39, HOUSE_FLOOR_Y + 0.94, 3.72);
  root.add(gPlantPot, gPlantLeaves, tinyHouse);
  const gCurtainRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.92, 8)), chromeMat);
  gCurtainRod.rotation.x = Math.PI / 2;
  gCurtainRod.position.set(-4.26, HOUSE_FLOOR_Y + 2.66, 3.88);
  const gTulle = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 2.58)), sheerTulleMat);
  gTulle.rotation.y = Math.PI / 2;
  gTulle.position.set(-4.28, HOUSE_FLOOR_Y + 1.35, 3.78);
  const gGreenCurtain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 2.6, 0.44)), mintCurtainMat);
  gGreenCurtain.position.set(-4.24, HOUSE_FLOOR_Y + 1.34, 4.54);
  cutawayUpper.west.add(gCurtainRod, gTulle, gGreenCurtain);

  // 3. Dark-grey compact desk + wooden stool + clutter + black duffel bag on South wall (z in [4.34, 4.76], IMG_5582!)
  addBox(1.1, 0.036, 0.42, -3.02, 0.72, 4.55, greyDeskMat);
  addBox(0.04, 0.7, 0.4, -3.55, 0.35, 4.55, greyDeskMat);
  addBox(0.42, 0.7, 0.4, -2.68, 0.35, 4.55, greyDeskMat);
  addBox(0.38, 0.24, 0.32, -2.68, 0.56, 4.55, darkWoodMat);
  // Desktop clutter (white folding LED lamp, white notebook paper, stack of books, pen cup + red scissors, black duffel bag)
  addBox(0.18, 0.025, 0.14, -2.64, 0.752, 4.59, trackMat(new THREE.MeshStandardMaterial({ color: 0xa68964, roughness: 0.85 })));
  addBox(0.24, 0.012, 0.18, -3.14, 0.744, 4.51, whitePvcMat, 0.16);
  addBox(0.06, 0.22, 0.016, -2.86, 0.85, 4.61, whitePvcMat);
  addBox(0.08, 0.1, 0.08, -3.0, 0.79, 4.63, darkMetalMat);
  addBox(0.025, 0.11, 0.04, -3.0, 0.86, 4.63, trackMat(new THREE.MeshStandardMaterial({ color: 0xc22b32, roughness: 0.4 })));
  // Wooden stool tucked beneath desk
  addBox(0.28, 0.032, 0.24, -3.26, 0.44, 4.47, warmWoodMat);
  for (const [lx, lz] of [
    [-3.38, 4.37],
    [-3.14, 4.37],
    [-3.38, 4.57],
    [-3.14, 4.57],
  ]) {
    addBox(0.03, 0.43, 0.03, lx, 0.215, lz, walnutMat);
  }
  // Black duffel bag on floor East of desk
  addBox(0.28, 0.22, 0.44, -2.26, 0.11, 4.52, darkClothMat, 0.24);

  // 4. Wall-mounted black flat-screen TV above desk facing North (-Z, green_bed_tv, IMG_5582, IMG_5584!)
  addBox(0.92, 0.54, 0.055, -3.02, 1.48, 4.7, darkMetalMat);
  const gTvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 0.48)), greenBedTvScreenMat);
  gTvScreen.position.set(-3.02, HOUSE_FLOOR_Y + 1.48, 4.67);
  gTvScreen.rotation.y = Math.PI;
  root.add(gTvScreen);
  // White cable trunking dropping down from TV to floor behind desk!
  addBox(0.026, 1.38, 0.022, -2.86, 0.82, 4.73, whitePvcMat);
  registerHotspot({
    id: 'green_bed_tv',
    kind: 'tv',
    name: 'Телевизор в спальне',
    room: 'Спальня (зелёная штора)',
    actionLabel: 'Включить телевизор',
    activeLabel: 'Выключить телевизор',
    x: -3.02,
    y: HOUSE_FLOOR_Y + 1.48,
    z: 4.58,
    active: false,
  });

  // 5. Tall 3-door dark walnut mirrored wardrobe along East wall South of doorway (x in [-1.56, -0.98], z in [3.70, 4.74], IMG_5584, IMG_5585!)
  addBox(0.56, 2.18, 1.04, -1.27, 1.09, 4.22, darkWoodMat);
  addBox(0.028, 1.48, 0.34, -1.558, 1.38, 4.22, mirrorMat);
  // Door seam frames & drawer divider trims + brass knobs
  addBox(0.015, 0.015, 1.02, -1.555, 0.54, 4.22, walnutMat);
  addBox(0.015, 0.015, 1.02, -1.555, 0.3, 4.22, walnutMat);
  addBox(0.015, 1.62, 0.015, -1.555, 1.36, 4.02, walnutMat);
  addBox(0.015, 1.62, 0.015, -1.555, 1.36, 4.42, walnutMat);
  // Grey & navy sweatshirts tucked cleanly on right door knob (not blocking mirror!)
  addBox(0.036, 0.52, 0.28, -1.572, 0.96, 4.56, greyHoodieMat, 0.04);
  // Bright geometric green/yellow/magenta bedding storage bags stacked right atop the wardrobe!
  addBox(0.52, 0.46, 1.0, -1.27, 2.41, 4.22, greenBagGeoMat);

  // 6. Chrome 2-globe ceiling lamp (green_bed_lamp, IMG_5581, IMG_5584, IMG_5585!)
  const gLampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14)), chromeMat);
  gLampBase.position.set(-2.72, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.02, 3.36);
  const gLampBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 8)), chromeMat);
  gLampBar.rotation.z = Math.PI / 2;
  gLampBar.position.set(-2.72, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.14, 3.36);
  const gGlobeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 12)), greenBedLampShadeMat);
  gGlobeL.position.set(-2.95, HOUSE_FLOOR_Y + WALL_HEIGHT - 0.16, 3.36);
  const gGlobeR = gGlobeL.clone();
  gGlobeR.position.x = -2.49;
  cutawayUpper.interior.add(gLampBase, gLampBar, gGlobeL, gGlobeR);
  const greenBedLight = new THREE.PointLight(0xffebc8, 1.4, 8.2, 1.6);
  greenBedLight.position.set(-2.72, HOUSE_FLOOR_Y + 2.5, 3.36);
  root.add(greenBedLight);
  registerHotspot({
    id: 'green_bed_lamp',
    kind: 'lamp',
    name: 'Люстра в спальне',
    room: 'Спальня (зелёная штора)',
    actionLabel: 'Включить люстру',
    activeLabel: 'Выключить люстру',
    x: -2.72,
    y: HOUSE_FLOOR_Y + 2.38,
    z: 3.36,
    active: true,
  });

  // --- H. 1-TO-1 ВАННАЯ КОМНАТА (IMG_5566, IMG_5567, IMG_5568, IMG_5569, IMG_5570!) ---
  const porcelainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.16, metalness: 0.04 }),
  );
  const tubApronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.34, metalness: 0.1 }),
  );
  const basinTealMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26799b, roughness: 0.38, metalness: 0.04 }),
  );
  const detergentRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb82428, roughness: 0.36 }),
  );
  const detergentBagMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.bathDetergentBagMap, color: 0xffffff, roughness: 0.5 }),
  );
  const bathMatRugMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.bathMatMap, color: 0xffffff, roughness: 0.92 }),
  );
  const atlantSilverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbec4c9, roughness: 0.32, metalness: 0.56 }),
  );
  const atlantPanelMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.atlantFrontMap, color: 0xffffff, roughness: 0.35, metalness: 0.3 }),
  );
  const towelCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.92 }));
  const towelLimeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x99b842, roughness: 0.92 }));
  const towelGreyBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f7f8a, roughness: 0.92 }));
  const towelPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99ca0, roughness: 0.92 }));
  const towelGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2e7a52, roughness: 0.92 }));
  const purpleCupMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x913079, roughness: 0.35 }));
  const lightBluePlasticMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8bbbd9, roughness: 0.36 }));
  const turquoiseBottleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b9c8d, roughness: 0.35 }));
  const mustardPouchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb5914a, roughness: 0.85 }));

  // 1. Sculpted white acrylic bathtub along North wall (x in [-0.90, +1.05], z in [-2.42, -1.82]) with dark charcoal front apron!
  // Hollow tub rim walls + recessed basin floor so you see inside the tub cleanly!
  addBox(1.94, 0.08, 0.6, 0.075, 0.16, -2.12, porcelainMat); // Inner basin floor
  addBox(1.94, 0.42, 0.06, 0.075, 0.37, -2.4, porcelainMat); // North back rim wall
  addBox(1.94, 0.42, 0.06, 0.075, 0.37, -1.85, porcelainMat); // South front rim wall
  addBox(0.14, 0.42, 0.58, -0.83, 0.37, -2.12, porcelainMat); // West head rim wall
  addBox(0.08, 0.42, 0.58, 1.01, 0.37, -2.12, porcelainMat); // East foot rim wall
  // Glossy crisp white rolled top lip around tub
  addBox(1.96, 0.035, 0.085, 0.075, 0.585, -1.84, porcelainMat);
  addBox(1.96, 0.035, 0.07, 0.075, 0.585, -2.4, porcelainMat);
  addBox(0.16, 0.035, 0.6, -0.82, 0.585, -2.12, porcelainMat);
  addBox(0.09, 0.035, 0.6, 1.0, 0.585, -2.12, porcelainMat);
  // Chrome drain & overflow disk on East end
  const tubDrain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 12)), chromeMat);
  tubDrain.position.set(0.84, HOUSE_FLOOR_Y + 0.205, -2.12);
  const tubOverflow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12)), chromeMat);
  tubOverflow.rotation.z = Math.PI / 2;
  tubOverflow.position.set(0.965, HOUSE_FLOOR_Y + 0.44, -2.12);
  root.add(tubDrain, tubOverflow);
  // Dark charcoal-black front apron + recessed underside + small blue plastic basin tucked underneath (IMG_5566, IMG_5567!)
  addBox(1.94, 0.36, 0.04, 0.075, 0.39, -1.825, tubApronMat);
  addBox(1.94, 0.04, 0.14, 0.075, 0.21, -1.88, tubApronMat);
  // Chrome support leg visible under dark apron + tucked blue basin
  const tubLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8)), chromeMat);
  tubLeg.position.set(-0.22, HOUSE_FLOOR_Y + 0.11, -1.9);
  const underBasin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.09, 14)), basinTealMat);
  underBasin.position.set(-0.26, HOUSE_FLOOR_Y + 0.065, -1.94);
  root.add(tubLeg, underBasin);

  // West end of bathtub: white slatted board + teal-blue laundry basin filled with white laundry + white jug + purple МЕГА УПАКОВКА bag (IMG_5566, IMG_5567!)
  addBox(0.36, 0.028, 0.58, -0.58, 0.61, -2.11, whitePvcMat); // White bathtub board
  const laundryBasin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.14, 0.18, 16)), basinTealMat);
  laundryBasin.position.set(-0.56, HOUSE_FLOOR_Y + 0.71, -2.06);
  const laundryRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.014, 8, 18)), basinTealMat);
  laundryRim.rotation.x = Math.PI / 2;
  laundryRim.position.set(-0.56, HOUSE_FLOOR_Y + 0.8, -2.06);
  root.add(laundryBasin, laundryRim);
  // Crumpled off-white laundry mound inside teal basin
  for (const [lx, ly, lz, lr] of [
    [-0.58, 0.82, -2.07, 0.085],
    [-0.49, 0.81, -2.03, 0.075],
    [-0.62, 0.81, -2.01, 0.07],
    [-0.53, 0.84, -2.11, 0.075],
    [-0.56, 0.85, -2.04, 0.065],
  ]) {
    const fold = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(lr, 1)), cabCreamMat);
    fold.scale.set(1.2, 0.72, 1.0);
    fold.position.set(lx, HOUSE_FLOOR_Y + ly, lz);
    root.add(fold);
  }
  // White liquid detergent jug with red cap on far-left rim
  addBox(0.11, 0.22, 0.075, -0.82, 0.71, -2.15, whitePvcMat, 0.12);
  const jugCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.032, 10)), detergentRedMat);
  jugCap.position.set(-0.81, HOUSE_FLOOR_Y + 0.835, -2.15);
  root.add(jugCap);
  // Purple & yellow "МЕГА УПАКОВКА" washing powder bag behind the blue basin on North rim
  addBox(0.24, 0.28, 0.085, -0.52, 0.74, -2.33, detergentBagMat, -0.05);

  // East end of bathtub (x = 1.02, z = -2.06): Chrome bath mixer faucet + swivel spout + coiled chrome shower hose + hand shower + white soap dish (IMG_5567, IMG_5568!)
  addBox(0.05, 0.07, 0.18, 1.03, 0.82, -2.06, chromeMat); // Mixer body
  const bathSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.28, 8)), chromeMat);
  bathSpout.rotation.z = Math.PI / 2;
  bathSpout.position.set(0.89, HOUSE_FLOOR_Y + 0.79, -2.06);
  const hoseLoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.008, 8, 18, Math.PI * 1.4)), chromeMat);
  hoseLoop.rotation.y = Math.PI / 2;
  hoseLoop.position.set(0.99, HOUSE_FLOOR_Y + 0.72, -2.06);
  const showerHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.016, 0.14, 10)), chromeMat);
  showerHead.rotation.z = 0.55;
  showerHead.position.set(0.98, HOUSE_FLOOR_Y + 0.92, -2.12);
  // White soap bar on small dish on tub corner
  addBox(0.08, 0.022, 0.11, 0.98, 0.61, -1.9, whitePvcMat);
  root.add(bathSpout, hoseLoop, showerHead);

  // 2. West Wall (x = -0.90, IMG_5567, IMG_5569, IMG_5570): Chrome M-shaped heated towel rail + 3 draped towels + 2 robe hooks with pink & green towels!
  const railGrp = new THREE.Group();
  railGrp.position.set(-0.84, HOUSE_FLOOR_Y + 1.24, -1.78);
  for (const ry of [0.24, 0.08, -0.08, -0.24]) {
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 10)), chromeMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = ry;
    railGrp.add(bar);
  }
  for (const [ry, rz] of [
    [0.16, 0.26],
    [0.0, -0.26],
    [-0.16, 0.26],
  ]) {
    const bend = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08, 0.014, 8, 12, Math.PI)), chromeMat);
    bend.rotation.y = rz > 0 ? Math.PI / 2 : -Math.PI / 2;
    bend.rotation.x = Math.PI / 2;
    bend.position.set(0, ry, rz);
    railGrp.add(bend);
  }
  for (const ry of [0.24, -0.24]) {
    const mount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.08, 8)), chromeMat);
    mount.rotation.z = Math.PI / 2;
    mount.position.set(-0.04, ry, -0.24);
    railGrp.add(mount);
  }
  root.add(railGrp);
  // 3 towels draped on heated towel rail (sleek draped folds with rounded top bends: cream towel, lime washcloth, grey-blue towel)
  const addDrapedTowel = (
    x: number,
    topY: number,
    z: number,
    widthZ: number,
    dropH: number,
    mat: THREE.Material,
  ) => {
    const roll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, widthZ, 10)), mat);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(x, HOUSE_FLOOR_Y + topY, z);
    const frontDrop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, dropH, widthZ)), mat);
    frontDrop.position.set(x + 0.014, HOUSE_FLOOR_Y + topY - dropH / 2, z);
    const backDrop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, dropH * 0.82, widthZ * 0.96)), mat);
    backDrop.position.set(x - 0.012, HOUSE_FLOOR_Y + topY - dropH * 0.41, z);
    root.add(roll, frontDrop, backDrop);
  };
  addDrapedTowel(-0.83, 1.5, -1.74, 0.24, 0.42, towelCreamMat);
  // Subtle dark graphic print stripe on cream towel (matching IMG_5568!)
  addBox(0.005, 0.14, 0.14, -0.805, 1.32, -1.74, darkClothMat);
  addDrapedTowel(-0.83, 1.5, -1.94, 0.13, 0.24, towelLimeMat);
  addDrapedTowel(-0.82, 1.02, -1.66, 0.16, 0.34, towelGreyBlueMat);
  // 2 white wall hooks + sleek hanging blush-pink & emerald-green towels on West wall (IMG_5567, IMG_5570!)
  for (const hz of [-1.36, -1.08]) {
    addBox(0.032, 0.05, 0.036, -0.88, 1.48, hz, whitePvcMat);
  }
  const addHookTowel = (x: number, topY: number, z: number, wZ: number, h: number, mat: THREE.Material) => {
    const fold = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.036, h, 10)), mat);
    fold.scale.set(0.65, 1, wZ / 0.065);
    fold.position.set(x, HOUSE_FLOOR_Y + topY - h / 2, z);
    root.add(fold);
  };
  addHookTowel(-0.86, 1.46, -1.36, 0.15, 0.56, towelPinkMat);
  addHookTowel(-0.86, 0.94, -1.32, 0.16, 0.52, towelGreenMat);

  // 3. North Wall Upper Ventilation Grille with 2 pull cords + ceiling cove molding (IMG_5566, IMG_5567!)
  addBox(0.22, 0.22, 0.022, -0.32, 2.52, -2.415, cabCreamMat);
  for (let vi = 0; vi < 6; vi++) {
    addBox(0.18, 0.012, 0.028, -0.32, 2.45 + vi * 0.028, -2.41, counterGreyMat);
  }
  addBox(0.004, 0.34, 0.004, -0.38, 2.26, -2.41, whitePvcMat);
  addBox(0.004, 0.28, 0.004, -0.26, 2.29, -2.41, whitePvcMat);
  // White ceiling crown molding along top of Bathroom walls
  addBox(1.98, 0.055, 0.045, 0.075, WALL_HEIGHT - 0.03, -2.41, whitePvcMat);
  addBox(0.045, 0.055, 1.62, 1.045, WALL_HEIGHT - 0.03, -1.64, whitePvcMat);
  addBox(0.045, 0.055, 1.62, -0.875, WALL_HEIGHT - 0.03, -1.64, whitePvcMat);

  // 4. East Wall (x in [+0.50, +1.05], z in [-1.81, -0.86], IMG_5568, IMG_5570!):
  const fluteGrooveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.55 }));
  // Continuous crisp white countertop spanning BOTH the white vertically-fluted vanity cabinet & silver ATLANT washing machine!
  addBox(0.54, 0.038, 0.96, 0.78, 0.855, -1.34, porcelainMat);
  // North half (z in [-1.80, -1.34]): White vertically-fluted sink vanity cabinet (тумба)
  addBox(0.49, 0.68, 0.45, 0.8, 0.49, -1.57, whitePvcMat);
  // 10 crisp vertical flutes with subtle shadow grooves along the West (-X) face of the vanity cabinet!
  for (let fi = 0; fi < 10; fi++) {
    const fz = -1.78 + fi * 0.046;
    addBox(0.022, 0.66, 0.028, 0.546, 0.49, fz, porcelainMat);
    if (fi < 9) {
      addBox(0.012, 0.65, 0.008, 0.552, 0.49, fz + 0.023, fluteGrooveMat);
    }
  }
  // Horizontal drawer seam across middle of fluted vanity (IMG_5568!)
  addBox(0.026, 0.008, 0.45, 0.544, 0.62, -1.57, fluteGrooveMat);
  // White cabinet support foot underneath
  const cabFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.15, 10)), whitePvcMat);
  cabFoot.position.set(0.62, HOUSE_FLOOR_Y + 0.075, -1.38);
  root.add(cabFoot);
  // Recessed white rectangular sink basin + chrome drain + chrome dual-handle swan-neck faucet
  addBox(0.32, 0.018, 0.36, 0.77, 0.876, -1.58, counterGreyMat);
  addBox(0.28, 0.022, 0.32, 0.77, 0.872, -1.58, porcelainMat);
  const sinkDrain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10)), chromeMat);
  sinkDrain.position.set(0.77, HOUSE_FLOOR_Y + 0.885, -1.58);
  const faucetStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.14, 8)), chromeMat);
  faucetStem.position.set(0.96, HOUSE_FLOOR_Y + 0.94, -1.58);
  const faucetArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.009, 8, 14, Math.PI)), chromeMat);
  faucetArc.position.set(0.905, HOUSE_FLOOR_Y + 1.0, -1.58);
  const faucetBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8)), chromeMat);
  faucetBase.rotation.x = Math.PI / 2;
  faucetBase.position.set(0.96, HOUSE_FLOOR_Y + 0.895, -1.58);
  root.add(sinkDrain, faucetStem, faucetArc, faucetBase);

  // South half (z in [-1.34, -0.86]): Silver-grey ATLANT Smart Action front-loading washing machine (IMG_5568!)
  addBox(0.48, 0.82, 0.46, 0.8, 0.42, -1.1, atlantSilverMat);
  // Top control panel with ATLANT logo, program dial & black LED screen facing West (-X)
  const atlantPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.45, 0.15)), atlantPanelMat);
  atlantPanel.rotation.y = -Math.PI / 2;
  atlantPanel.position.set(0.556, HOUSE_FLOOR_Y + 0.745, -1.1);
  // Circular chrome/silver outer porthole ring + deep dark-glass drum window facing West (-X)
  const drumRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.026, 12, 24)), atlantSilverMat);
  drumRing.rotation.y = -Math.PI / 2;
  drumRing.position.set(0.552, HOUSE_FLOOR_Y + 0.43, -1.1);
  const drumGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.03, 22)), darkMetalMat);
  drumGlass.rotation.z = Math.PI / 2;
  drumGlass.position.set(0.558, HOUSE_FLOOR_Y + 0.43, -1.1);
  root.add(atlantPanel, drumRing, drumGlass);

  // Everyday countertop items (IMG_5568!):
  // White liquid soap dispenser with gold pump (North-back corner)
  const soapBottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.12, 12)), porcelainMat);
  soapBottle.position.set(0.95, HOUSE_FLOOR_Y + 0.935, -1.74);
  const soapPump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.01, 0.04, 8)), brassMat);
  soapPump.position.set(0.95, HOUSE_FLOOR_Y + 1.01, -1.74);
  // Purple toothbrush cup
  const purpleCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.026, 0.095, 12)), purpleCupMat);
  purpleCup.position.set(0.94, HOUSE_FLOOR_Y + 0.92, -1.39);
  // Light-blue oval tabletop mirror
  const tableMirrorBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.016, 14)), lightBluePlasticMat);
  tableMirrorBase.position.set(0.84, HOUSE_FLOOR_Y + 0.885, -1.32);
  const tableMirrorHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.016, 16)), lightBluePlasticMat);
  tableMirrorHead.scale.set(0.8, 1, 1.15);
  tableMirrorHead.rotation.z = Math.PI / 2 - 0.18;
  tableMirrorHead.position.set(0.85, HOUSE_FLOOR_Y + 0.975, -1.32);
  // Brushes, black spray bottle, turquoise bottle, mustard pouch on South end of counter
  const blackSpray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.03, 0.16, 10)), darkMetalMat);
  blackSpray.position.set(0.68, HOUSE_FLOOR_Y + 0.955, -1.03);
  const turqBottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.17, 10)), turquoiseBottleMat);
  turqBottle.position.set(0.74, HOUSE_FLOOR_Y + 0.96, -0.97);
  const brushCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.034, 0.11, 12)), cabCreamMat);
  brushCup.position.set(0.92, HOUSE_FLOOR_Y + 0.93, -1.11);
  addBox(0.14, 0.12, 0.035, 0.72, 0.935, -0.9, mustardPouchMat, 0.18);
  root.add(soapBottle, soapPump, purpleCup, tableMirrorBase, tableMirrorHead, blackSpray, turqBottle, brushCup);

  // Upper East Wall (x = 1.045, IMG_5568!):
  // Sculpted single-piece frameless mirror with softly arched top edge lying perfectly flush against East wall!
  const bathMirrorShape = new THREE.Shape();
  bathMirrorShape.moveTo(-0.25, -0.37);
  bathMirrorShape.lineTo(0.25, -0.37);
  bathMirrorShape.lineTo(0.25, 0.35);
  bathMirrorShape.quadraticCurveTo(0, 0.42, -0.25, 0.35);
  bathMirrorShape.closePath();
  const bathMirrorGeo = trackGeo(new THREE.ExtrudeGeometry(bathMirrorShape, { depth: 0.018, bevelEnabled: false }));
  const bathMirrorMesh = new THREE.Mesh(bathMirrorGeo, hallMirrorMat);
  bathMirrorMesh.rotation.y = -Math.PI / 2;
  bathMirrorMesh.position.set(1.055, HOUSE_FLOOR_Y + 1.62, -1.58);
  root.add(bathMirrorMesh);
  // Tall white vertically-fluted hanging wall cabinet with crisp vertical groove lines + red-white cardboard box on top!
  addBox(0.22, 0.84, 0.42, 0.94, 1.68, -1.06, whitePvcMat);
  for (let fi = 0; fi < 9; fi++) {
    const fz = -1.25 + fi * 0.047;
    addBox(0.02, 0.82, 0.028, 0.826, 1.68, fz, porcelainMat);
    if (fi < 8) {
      addBox(0.01, 0.81, 0.008, 0.832, 1.68, fz + 0.0235, fluteGrooveMat);
    }
  }
  addBox(0.18, 0.095, 0.28, 0.94, 2.148, -1.06, detergentRedMat); // Red appliance box on top
  addBox(0.008, 0.06, 0.12, 0.848, 2.15, -1.04, porcelainMat); // Crisp white photo label on red box

  // 5. South Interior Wall beside bathroom_door (z = -0.89, IMG_5569!):
  // White wall power outlet (розетка) + looped white washer cord
  addBox(0.085, 0.095, 0.045, 0.62, 0.88, -0.895, whitePvcMat);
  const washerCord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.008, 6, 16, Math.PI * 1.25)), whitePvcMat);
  washerCord.rotation.z = Math.PI * 0.85;
  washerCord.position.set(0.66, HOUSE_FLOOR_Y + 0.66, -0.9);
  root.add(washerCord);
  // Hanging white/green/purple "bella" cotton pads pack
  const bellaPack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.26, 12)), whitePvcMat);
  bellaPack.position.set(0.56, HOUSE_FLOOR_Y + 1.18, -0.92);
  const bellaBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12)), towelLimeMat);
  bellaBand.position.set(0.56, HOUSE_FLOOR_Y + 1.22, -0.92);
  root.add(bellaPack, bellaBand);
  // Sculpted open chrome wire basket shelf holding black oval hairbrush (IMG_5568, IMG_5569!)
  addBox(0.22, 0.01, 0.01, 0.56, 1.57, -0.97, chromeMat); // Front top wire
  addBox(0.22, 0.01, 0.01, 0.56, 1.52, -0.97, chromeMat); // Front bottom wire
  addBox(0.01, 0.01, 0.08, 0.455, 1.57, -0.93, chromeMat); // Left side top wire
  addBox(0.01, 0.01, 0.08, 0.665, 1.57, -0.93, chromeMat); // Right side top wire
  addBox(0.22, 0.008, 0.08, 0.56, 1.52, -0.93, chromeMat); // Bottom grate
  for (const mx of [0.47, 0.65]) {
    const wallDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12)), chromeMat);
    wallDisc.rotation.x = Math.PI / 2;
    wallDisc.position.set(mx, HOUSE_FLOOR_Y + 1.58, -0.89);
    root.add(wallDisc);
  }
  const hairbrush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.16, 10)), darkMetalMat);
  hairbrush.rotation.z = Math.PI / 2 - 0.14;
  hairbrush.position.set(0.56, HOUSE_FLOOR_Y + 1.555, -0.93);
  root.add(hairbrush);
  // Square white-and-blue floral ceramic hook tile right beside walnut door trim
  addBox(0.11, 0.12, 0.018, 0.24, 1.38, -0.89, whitePvcMat);
  addBox(0.055, 0.06, 0.022, 0.24, 1.38, -0.892, lightBluePlasticMat);
  addBox(0.014, 0.04, 0.045, 0.24, 1.36, -0.915, chromeMat); // Metal robe hook

  // 6. Beige-grey geometric woven bath mat with dark-brown double border centered on diagonal floor (IMG_5566, IMG_5567, IMG_5570!)
  addBox(0.76, 0.016, 0.52, -0.24, 0.044, -1.34, bathMatRugMat);

  // 7. Chrome & frosted-glass round wall sconce above inside of bathroom_door (bathroom_lamp, IMG_5569!)
  const bathLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffdf7,
      emissive: 0xffecc8,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
  );
  const bathSconceRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.024, 20)), chromeMat);
  bathSconceRing.rotation.x = Math.PI / 2;
  bathSconceRing.position.set(-0.14, HOUSE_FLOOR_Y + 2.36, -0.892);
  const bathSconceShade = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.105, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    bathLampMat,
  );
  bathSconceShade.rotation.x = -Math.PI / 2;
  bathSconceShade.position.set(-0.14, HOUSE_FLOOR_Y + 2.36, -0.902);
  root.add(bathSconceRing, bathSconceShade);

  const bathLight = new THREE.PointLight(0xfff5e4, 1.25, 5.2, 1.45);
  bathLight.position.set(-0.08, HOUSE_FLOOR_Y + 2.32, -1.48);
  root.add(bathLight);
  registerHotspot(
    {
      id: 'bathroom_lamp',
      kind: 'lamp',
      name: 'Светильник в ванной',
      room: 'Ванная комната',
      actionLabel: 'Включить свет',
      activeLabel: 'Выключить свет',
      x: -0.14,
      y: HOUSE_FLOOR_Y + 2.3,
      z: -0.98,
      active: true,
    },
    [0.55, 0.55, 0.55],
  );

  // --- I. 1-TO-1 ТУАЛЕТ (IMG_5563, IMG_5564, IMG_5565!) ---
  const toiletRugMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.toiletRugMap, color: 0xffffff, roughness: 0.92 }),
  );
  const toiletLedgeTileMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.toiletFloorMap, color: 0xffffff, roughness: 0.34 }),
  );
  const toiletColTex = textures.toiletTileMap.clone();
  toiletColTex.needsUpdate = true;
  toiletColTex.repeat.set(0.18, 1);
  ownedTextures.push(toiletColTex);
  const toiletColumnMat = trackMat(
    new THREE.MeshStandardMaterial({ map: toiletColTex, color: 0xffffff, roughness: 0.3 }),
  );
  const jugCeramicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbfb5a6, roughness: 0.65 }),
  );
  const toiletStripedTowelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa66942, roughness: 0.92 }),
  );
  const toiletBeigeTowelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6c7b4, roughness: 0.94 }),
  );
  const airFreshGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b8f55, roughness: 0.4 }),
  );

  // 1. Back-left (NW) vertical tiled corner pipe chase (стояк) & low tiled plumbing ledge (IMG_5563, IMG_5564!)
  addFullInteriorWall(-2.03, -2.35, 0.18, 0.18, toiletColumnMat);
  addBox(1.12, 0.34, 0.22, -1.56, 0.17, -2.32, toiletLedgeTileMat);

  // 2. Sculpted white porcelain toilet (унитаз, x = -1.54, z = -2.02, IMG_5563, IMG_5564!)
  const tGrp = new THREE.Group();
  tGrp.position.set(-1.54, HOUSE_FLOOR_Y + 0.03, -2.02);
  // Pedestal base
  const tPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.145, 0.26, 16)), porcelainMat);
  tPedestal.position.set(0, 0.13, 0.04);
  // Bowl outer shell + subtle recessed inner basin + glossy rim
  const tBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.185, 0.125, 0.16, 20)), porcelainMat);
  tBowl.scale.set(0.95, 1, 1.18);
  tBowl.position.set(0, 0.32, 0.06);
  const tRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.024, 10, 22)), porcelainMat);
  tRim.rotation.x = Math.PI / 2;
  tRim.scale.set(0.95, 1.18, 1);
  tRim.position.set(0, 0.4, 0.06);
  const tInnerShadow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.08, 0.08, 16)), counterGreyMat);
  tInnerShadow.scale.set(0.9, 1, 1.12);
  tInnerShadow.position.set(0, 0.355, 0.06);
  // Ceramic cistern tank behind bowl + chrome flush button on top
  const tTank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.38, 0.18)), porcelainMat);
  tTank.position.set(0, 0.62, -0.17);
  const tTankLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.035, 0.2)), porcelainMat);
  tTankLid.position.set(0, 0.825, -0.17);
  const tFlushBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 12)), chromeMat);
  tFlushBtn.position.set(0, 0.848, -0.17);
  // Raised open upright toilet seat & lid resting back against cistern (with 2 beige bumper pads, IMG_5564!)
  const tSeatUp = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.022, 10, 22)), porcelainMat);
  tSeatUp.scale.set(0.94, 1.14, 1);
  tSeatUp.position.set(0, 0.62, -0.065);
  tSeatUp.rotation.x = -0.12;
  const tLidUp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.175, 0.016, 20)), porcelainMat);
  tLidUp.rotation.x = Math.PI / 2 - 0.12;
  tLidUp.scale.set(0.94, 1, 1.14);
  tLidUp.position.set(0, 0.62, -0.085);
  for (const bx of [-0.11, 0.11]) {
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.038, 0.014)), cabCreamMat);
    pad.position.set(bx, 0.62, -0.048);
    tGrp.add(pad);
  }
  tGrp.add(tPedestal, tBowl, tRim, tInnerShadow, tTank, tTankLid, tFlushBtn, tSeatUp, tLidUp);
  root.add(tGrp);

  // 3. Right of toilet on tiled ledge: curved supply hose, white cleaner bottle with red cap & green air freshener (IMG_5563, IMG_5564!)
  const supplyPipe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.011, 8, 14, Math.PI * 0.9)), chromeMat);
  supplyPipe.position.set(-1.31, HOUSE_FLOOR_Y + 0.44, -2.26);
  const cleanerBottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.19, 10)), whitePvcMat);
  cleanerBottle.position.set(-1.12, HOUSE_FLOOR_Y + 0.44, -2.28);
  const cleanerCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.03, 10)), detergentRedMat);
  cleanerCap.position.set(-1.12, HOUSE_FLOOR_Y + 0.55, -2.28);
  const freshCan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.17, 10)), airFreshGreenMat);
  freshCan.position.set(-1.2, HOUSE_FLOOR_Y + 0.43, -2.27);
  // Right of toilet on floor: light-blue round toilet brush cup (ёршик) with vertical white handle!
  const brushCupT = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.12, 14)), lightBluePlasticMat);
  brushCupT.position.set(-1.16, HOUSE_FLOOR_Y + 0.09, -1.94);
  const brushStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 8)), whitePvcMat);
  brushStick.position.set(-1.16, HOUSE_FLOOR_Y + 0.24, -1.94);
  // Left of toilet on floor: small beige ceramic jug (кумган) with spout & handle!
  const jugBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 12, 10)), jugCeramicMat);
  jugBody.scale.set(1, 1.15, 1);
  jugBody.position.set(-1.96, HOUSE_FLOOR_Y + 0.12, -2.02);
  const jugNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.042, 0.06, 10)), jugCeramicMat);
  jugNeck.position.set(-1.96, HOUSE_FLOOR_Y + 0.21, -2.02);
  root.add(supplyPipe, cleanerBottle, cleanerCap, freshCan, brushCupT, brushStick, jugBody, jugNeck);

  // 4. Left (West) wall (x = -2.10, IMG_5564, IMG_5565!):
  // Chrome hygienic shower (гигиенический душ) + curved dark hose looping down
  addBox(0.04, 0.1, 0.045, -2.09, 0.72, -1.9, chromeMat);
  const bidetHose = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.008, 6, 16, Math.PI * 1.15)), darkMetalMat);
  bidetHose.rotation.y = Math.PI / 2;
  bidetHose.rotation.z = Math.PI;
  bidetHose.position.set(-2.06, HOUSE_FLOOR_Y + 0.56, -1.94);
  root.add(bidetHose);
  // Striped brown-cream small towel hanging on hook near corner
  addHookTowel(-2.085, 1.15, -2.06, 0.14, 0.34, toiletStripedTowelMat);
  // Chrome hooded toilet paper holder + white roll + beige waffle hand towel near doorway (IMG_5565!)
  addBox(0.06, 0.08, 0.14, -2.08, 0.64, -1.64, chromeMat);
  const tpRoll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.105, 14)), whitePvcMat);
  tpRoll.rotation.x = Math.PI / 2;
  tpRoll.position.set(-2.05, HOUSE_FLOOR_Y + 0.6, -1.64);
  addHookTowel(-2.085, 1.08, -1.62, 0.13, 0.32, toiletBeigeTowelMat);
  root.add(tpRoll);

  // 5. Dark olive-brown & cream ornate floral medallion rug on sky-blue floor (IMG_5563, IMG_5564, IMG_5565!)
  addBox(0.76, 0.014, 0.68, -1.48, 0.044, -1.36, toiletRugMat);

  // 6. Interactive toilet_lamp point light & hotspot (sconce mesh mounted flush on bevelGrp above!)
  const toiletLight = new THREE.PointLight(0xf6f9ff, 1.05, 4.2, 1.5);
  toiletLight.position.set(-1.54, HOUSE_FLOOR_Y + 2.38, -1.68);
  root.add(toiletLight);
  registerHotspot(
    {
      id: 'toilet_lamp',
      kind: 'lamp',
      name: 'Светильник в туалете',
      room: 'Туалет',
      actionLabel: 'Включить свет',
      activeLabel: 'Выключить свет',
      x: -1.72,
      y: HOUSE_FLOOR_Y + 2.35,
      z: -1.24,
      active: true,
    },
    [0.5, 0.5, 0.5],
  );

  // =========================================================================
  // 7. REAL PAINTINGS & REPLACEABLE PHOTO FRAMES (blueprint.photoFrames)
  // =========================================================================
  const loader = new THREE.TextureLoader();
  for (const frame of blueprint.photoFrames) {
    let artTex: THREE.Texture =
      frame.id === 'frame_living_river'
        ? textures.paintingRiverMap
        : frame.id === 'frame_living_bridge'
          ? textures.paintingBridgeMap
          : textures.paintingForestMap;

    if (frame.imageDataUrl) {
      const customTex = loader.load(frame.imageDataUrl);
      customTex.colorSpace = THREE.SRGBColorSpace;
      ownedTextures.push(customTex);
      artTex = customTex;
    }

    const fGrp = new THREE.Group();
    fGrp.position.set(frame.x, frame.y, frame.z);
    fGrp.rotation.y = frame.rotationY;

    const border = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(frame.width + 0.1, frame.height + 0.1, 0.05)),
      brassMat,
    );
    const canvasMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(frame.width, frame.height)),
      trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.55 })),
    );
    canvasMesh.position.z = 0.028;
    fGrp.add(border, canvasMesh);

    // Mount on the right cutaway wall group so frames never float when walls slice!
    const side: WallSide = frame.x < -4.0 ? 'west' : 'interior';
    cutawayUpper[side].add(fGrp);
  }

  // =========================================================================
  // 8. WINTER FALLING SNOWFLAKES (150 Pooled Instances, Outdoors Only)
  // =========================================================================
  const snowCount = 150;
  const snowFlakes = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.055, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })),
    snowCount,
  );
  const snowSeeds: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < snowCount; i++) {
    let x = ((i * 19.3) % 30) - 15;
    let z = ((i * 23.7) % 30) - 14;
    if (x > -7.0 && x < 5.2 && z > -7.6 && z < 7.0) {
      z = z > 0 ? 7.4 + (i % 7) : -8.0 - (i % 6);
    }
    const y = 0.6 + ((i * 1.7) % 9.5);
    snowSeeds.push({ x, y, z, speed: 0.95 + (i % 5) * 0.25, phase: i * 0.6 });
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    snowFlakes.setMatrixAt(i, dummy.matrix);
  }
  snowFlakes.instanceMatrix.needsUpdate = true;
  snowFlakes.frustumCulled = false;
  root.add(snowFlakes);

  // =========================================================================
  // 9. DYNAMIC LIGHTING, SEASON, CUTAWAY & ANIMATION STATE
  // =========================================================================
  let currentTod: TimeOfDay = 'day';
  let currentSeason: Season = 'winter';

  const syncLights = () => {
    const isEve = currentTod === 'evening';
    const tamburOn = Boolean(hotspots.tambur_lamp?.active);
    tamburLight.intensity = tamburOn ? (isEve ? 3.8 : 1.05) : 0;
    tamburLampGlassMat.emissiveIntensity = tamburOn ? (isEve ? 1.8 : 0.55) : 0.0;
    const prihOn = Boolean(hotspots.prihozhaya_lamp?.active);
    prihLight.intensity = prihOn ? (isEve ? 4.2 : 1.35) : 0;
    prihLampMat.emissiveIntensity = prihOn ? (isEve ? 2.0 : 0.85) : 0.0;
    const predOn = Boolean(hotspots.predbannik_lamp?.active);
    predLight.intensity = predOn ? (isEve ? 3.8 : 1.25) : 0;
    predLampMat.emissiveIntensity = predOn ? (isEve ? 2.0 : 0.95) : 0.0;
    const hallOn = Boolean(hotspots.hall_lamp?.active);
    hallLight.intensity = hallOn ? (isEve ? 4.6 : 1.55) : 0;
    hallLampShadeMat.emissiveIntensity = hallOn ? (isEve ? 2.2 : 1.0) : 0.0;
    const bathOn = Boolean(hotspots.bathroom_lamp?.active);
    bathLight.intensity = bathOn ? (isEve ? 3.8 : 1.3) : 0;
    bathLampMat.emissiveIntensity = bathOn ? (isEve ? 2.0 : 1.0) : 0.0;
    const toiletOn = Boolean(hotspots.toilet_lamp?.active);
    toiletLight.intensity = toiletOn ? (isEve ? 3.2 : 1.1) : 0;
    toiletLampMat.emissiveIntensity = toiletOn ? (isEve ? 1.9 : 1.0) : 0.0;
    const livingOn = Boolean(hotspots.living_lamp?.active);
    livingLight.intensity = livingOn ? (isEve ? 4.6 : 0.85) : 0;
    livingLampShadeMat.emissiveIntensity = livingOn ? (isEve ? 2.2 : 1.35) : 0.0;
    const corridorLit = Boolean(hallOn || livingOn);
    corridorLight.intensity = corridorLit ? (isEve ? 1.85 : 0.85) : 0.15;
    const kDiningOn = Boolean(hotspots.kitchen_lamp_dining?.active);
    kitchenDiningLight.intensity = kDiningOn ? (isEve ? 4.2 : 1.45) : 0;
    kitchenLampShadeMat.emissiveIntensity = kDiningOn ? (isEve ? 2.1 : 1.0) : 0.0;
    const kWorkOn = Boolean(hotspots.kitchen_lamp_work?.active);
    kitchenWorkLight.intensity = kWorkOn ? (isEve ? 4.2 : 1.45) : 0;
    kitchenWorkShadeMat.emissiveIntensity = kWorkOn ? (isEve ? 2.1 : 1.0) : 0.0;
    cabinetLampLight.intensity = hotspots.cabinet_lamp?.active ? (isEve ? 2.4 : 0.36) : 0;
    const greyBedOn = Boolean(hotspots.grey_bed_lamp?.active);
    greyBedLight.intensity = greyBedOn ? (isEve ? 4.4 : 1.35) : 0;
    greyBedLampMat.emissiveIntensity = greyBedOn ? (isEve ? 2.0 : 1.15) : 0.0;
    const greenBedOn = Boolean(hotspots.green_bed_lamp?.active);
    greenBedLight.intensity = greenBedOn ? (isEve ? 4.4 : 1.35) : 0;
    greenBedLampShadeMat.emissiveIntensity = greenBedOn ? (isEve ? 2.1 : 1.25) : 0.0;
    porchLight.intensity = isEve ? 3.2 : 0.12;

    const tvOn = Boolean(hotspots.living_tv?.active);
    tvScreenMat.emissiveIntensity = tvOn ? (isEve ? 1.45 : 0.6) : 0.0;
    tvScreenMat.color.setHex(tvOn ? 0x22384e : 0x111214);

    const kTvOn = Boolean(hotspots.kitchen_tv?.active);
    kitchenTvScreenMat.emissiveIntensity = kTvOn ? (isEve ? 1.35 : 0.85) : 0.0;
    kitchenTvScreenMat.color.setHex(kTvOn ? 0xffffff : 0x121417);

    const gTvOn = Boolean(hotspots.green_bed_tv?.active);
    greenBedTvScreenMat.emissiveIntensity = gTvOn ? (isEve ? 1.4 : 0.7) : 0.0;
    greenBedTvScreenMat.color.setHex(gTvOn ? 0x2a4663 : 0x16191e);

    const greyPcOn = Boolean(hotspots.grey_bed_pc?.active);
    greyPcScreenMat.emissiveIntensity = greyPcOn ? (isEve ? 1.25 : 0.72) : 0.0;
    greyPcScreenMat.color.setHex(greyPcOn ? 0xffffff : 0x14171c);
  };

  const setHotspotActive = (id: string, active: boolean, snap = false) => {
    if (!hotspots[id]) return;
    hotspots[id].active = active;

    if (hotspots[id].kind === 'door') {
      doorOpenState[id] = active;
      const entry = doorPivots.get(id);
      const bpDoor = blueprint.doors.find((d) => d.id === id);
      if (entry) {
        entry.targetAngle = active ? (bpDoor?.swingDir ?? 1) * (bpDoor?.openAngle ?? 1.48) : 0;
        if (snap) {
          entry.currentAngle = entry.targetAngle;
          entry.pivot.rotation.y = entry.currentAngle;
        }
      }
      return;
    }
    if (id === 'kitchen_stove') {
      steamGroup.visible = active;
      return;
    }
    syncLights();
  };

  const setCutawayVisibility = (vis: CutawayVisibility) => {
    roofGroup.visible = vis.roof;
    cutawayUpper.north.visible = vis.north;
    cutawayUpper.south.visible = vis.south;
    cutawayUpper.east.visible = vis.east;
    cutawayUpper.west.visible = vis.west;
    cutawayUpper.interior.visible = true;

    cutawayCaps.north.visible = !vis.north;
    cutawayCaps.south.visible = !vis.south;
    cutawayCaps.east.visible = !vis.east;
    cutawayCaps.west.visible = !vis.west;
    cutawayCaps.interior.visible = false;
  };

  const setSeason = (season: Season) => {
    currentSeason = season;
    const isWinter = season === 'winter';
    ground.material = isWinter ? snowMat : grassGroundMat;
    hillMat.color.setHex(isWinter ? 0xdbe6f2 : 0x557b42);
    leafDarkMat.color.setHex(isWinter ? 0xc2d5e3 : 0x3e6e3b);
    leafLightMat.color.setHex(isWinter ? 0xe4eef7 : 0x5c8e4b);
    pineLowerMat.color.setHex(isWinter ? 0x4b6e66 : 0x3b6639);
    pineUpperMat.color.setHex(isWinter ? 0xdce8f2 : 0x4f7f48);
    snowRoofGroup.visible = isWinter;
    yardSnowGroup.visible = isWinter;
    snowFlakes.visible = isWinter;
    syncLights();
  };

  const setTimeOfDay = (tod: TimeOfDay) => {
    currentTod = tod;
    syncLights();
  };

  setSeason('winter');
  syncLights();

  const update = (elapsed: number, dt: number) => {
    const damp = 1 - Math.exp(-10 * dt);

    doorPivots.forEach((d) => {
      if (Math.abs(d.currentAngle - d.targetAngle) > 0.002) {
        d.currentAngle = THREE.MathUtils.lerp(d.currentAngle, d.targetAngle, damp);
        d.pivot.rotation.y = d.currentAngle;
      }
    });

    for (let i = 0; i < swayTrees.length; i++) {
      swayTrees[i].rotation.z = Math.sin(elapsed * 0.9 + i * 1.4) * 0.022;
    }

    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      b.rotation.y = elapsed * 1.3 + i;
      b.position.y = (b.userData.baseY as number) + Math.sin(elapsed * 2.2 + i) * 0.045;
    }

    if (steamGroup.visible) {
      for (let i = 0; i < steamPuffs.length; i++) {
        const phase = (elapsed * 0.95 + i * 0.2) % 1;
        const puff = steamPuffs[i];
        puff.position.y = HOUSE_FLOOR_Y + 1.05 + phase * 0.45;
        puff.position.x = 3.26 + Math.sin(elapsed * 3.2 + i) * 0.035;
        puff.scale.setScalar(0.65 + phase * 0.9);
      }
    }

    if (snowFlakes.visible && currentSeason === 'winter') {
      for (let i = 0; i < snowCount; i++) {
        const s = snowSeeds[i];
        s.y -= s.speed * dt;
        if (s.y < 0.15) s.y = 9.8 + (i % 3);
        const sx = s.x + Math.sin(elapsed * 0.9 + s.phase) * 0.42;
        const sz = s.z + Math.cos(elapsed * 0.7 + s.phase) * 0.32;
        dummy.position.set(sx, s.y, sz);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
        dummy.rotation.set(elapsed + i, elapsed * 0.6, 0);
        dummy.updateMatrix();
        snowFlakes.setMatrixAt(i, dummy.matrix);
      }
      snowFlakes.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    ownedGeometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    ownedTextures.forEach((t) => t.dispose());
  };

  return {
    root,
    walkableMeshes,
    wallOcclusionMeshes,
    hotspotHitboxes,
    hotspots,
    doorOpenState,
    setHotspotActive,
    setCutawayVisibility,
    setSeason,
    setTimeOfDay,
    update,
    dispose,
  };
}

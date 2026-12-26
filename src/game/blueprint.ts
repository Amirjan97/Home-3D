import type {
  AABB2D,
  FloorStyle,
  HouseBlueprint,
  RoomBlueprint,
} from './types';

export const HOUSE_FLOOR_Y = 0.62;
export const WALL_HEIGHT = 2.85;
export const CUTAWAY_HEIGHT = 0.52;

/**
 * Exact 1st-floor architectural blueprint of the user's real private home:
 * ул. Центральная 2-я, д. 12
 *
 * Orientation:
 *   +Z (South) = Street-facing white silicate brick facade (3 windows: 2 Зал + 1 Серая спальня)
 *   -Z (North) = Back of house (Холл window, Кухня L-counter, Предбанник)
 *   -X (West)  = Left side walkway, Красное кирпичное крыльцо, Веранда, Красный гараж
 *   +X (East)  = Right side facing neighbor's tan brick wall (Кухня windows + Серая спальня)
 */
export const DEFAULT_HOUSE_BLUEPRINT: HouseBlueprint = {
  name: 'ул. Центральная 2-я, 12',
  exteriorWallColor: '#e4e5e0',
  roofColor: '#3a414a',
  trimColor: '#35261e',
  yardNote: 'Белый силикатный фасад с тёмным цоколем, красное кирпичное крыльцо и гараж, дорожка вдоль дома',
  rooms: [
    {
      id: 'living',
      name: 'Зал (Гостиная)',
      role: 'living',
      minX: -4.6,
      maxX: 1.2,
      minZ: 4.95,
      maxZ: 9.2,
      wallColor: '#e4e2dc',
      floorStyle: 'amber_plank',
    },
    {
      id: 'bedroom_grey',
      name: 'Серая спальня (Кабинет)',
      role: 'bedroom',
      minX: 1.2,
      maxX: 4.8,
      minZ: 3.1,
      maxZ: 9.2,
      wallColor: '#c2c8ce',
      floorStyle: 'amber_plank',
    },
    {
      id: 'bedroom_green',
      name: 'Спальня (зелёная штора)',
      role: 'bedroom',
      minX: -4.6,
      maxX: -0.84,
      minZ: 1.75,
      maxZ: 4.95,
      wallColor: '#d7d9db',
      floorStyle: 'amber_plank',
    },
    {
      id: 'corridor',
      name: 'Коридор с арками',
      role: 'hall',
      minX: -0.84,
      maxX: 1.2,
      minZ: 1.75,
      maxZ: 4.95,
      wallColor: '#c8be9f',
      floorStyle: 'amber_plank',
    },
    {
      id: 'kitchen',
      name: 'Кухня-столовая',
      role: 'kitchen',
      minX: 1.2,
      maxX: 4.8,
      minZ: -3.15,
      maxZ: 3.1,
      wallColor: '#dcd9c9',
      floorStyle: 'amber_plank',
    },
    {
      id: 'toilet',
      name: 'Туалет',
      role: 'bathroom',
      minX: -2.18,
      maxX: -0.95,
      minZ: -2.55,
      maxZ: -0.8,
      wallColor: '#cfe4f2',
      floorStyle: 'tile',
    },
    {
      id: 'bathroom',
      name: 'Ванная комната',
      role: 'bathroom',
      minX: -0.95,
      maxX: 1.2,
      minZ: -2.55,
      maxZ: -0.8,
      wallColor: '#efeae0',
      floorStyle: 'tile',
    },
    {
      id: 'hall',
      name: 'Холл со шкафом-купе',
      role: 'hall',
      minX: -4.6,
      maxX: 1.2,
      minZ: -2.55,
      maxZ: 1.75,
      wallColor: '#c5ba9b',
      floorStyle: 'amber_plank',
    },
    {
      id: 'hallway',
      name: 'Прихожая и лестница',
      role: 'hall',
      minX: -4.6,
      maxX: -1.2,
      minZ: -5.6,
      maxZ: -2.55,
      wallColor: '#e2dac8',
      floorStyle: 'amber_plank',
    },
    {
      id: 'predbannik',
      name: 'Предбанник',
      role: 'utility',
      minX: -1.2,
      maxX: 1.2,
      minZ: -5.6,
      maxZ: -2.55,
      wallColor: '#d9cbb8',
      floorStyle: 'tile',
    },
    {
      id: 'veranda',
      name: 'Тамбур (белый кирпич)',
      role: 'veranda',
      minX: -6.7,
      maxX: -4.6,
      minZ: -5.6,
      maxZ: -2.4,
      wallColor: '#d2d4d6',
      floorStyle: 'parquet',
    },
    {
      id: 'back_veranda',
      name: 'Застеклённая веранда',
      role: 'veranda',
      minX: -4.6,
      maxX: 4.8,
      minZ: -8.3,
      maxZ: -5.6,
      wallColor: '#e9ecef',
      floorStyle: 'tile',
    },
  ],
  doors: [
    {
      id: 'porch_door',
      name: 'Вход с крыльца в тамбур',
      roomLabel: 'Крыльцо / Тамбур',
      x: -5.65,
      z: -2.4,
      width: 1.05,
      orientation: 'horizontal',
      initiallyOpen: false,
      isExterior: true,
      hingeSide: 'right',
      swingDir: 1,
    },
    {
      id: 'entry_door',
      name: 'Входная дверь в дом',
      roomLabel: 'Тамбур / Прихожая',
      x: -4.6,
      z: -4.02,
      width: 0.9,
      orientation: 'vertical',
      initiallyOpen: false,
      isExterior: true,
      hingeSide: 'right',
      swingDir: -1,
      twoSidedWoodInner: true,
    },
    {
      id: 'main_house_door',
      name: 'Дверь в основной дом',
      roomLabel: 'Прихожая / Холл',
      x: -2.75,
      z: -2.55,
      width: 0.9,
      orientation: 'horizontal',
      initiallyOpen: false,
      hingeSide: 'left',
      swingDir: 1,
    },
    {
      id: 'predbannik_door',
      name: 'Дверь в предбанник',
      roomLabel: 'Прихожая / Предбанник',
      x: -1.2,
      z: -4.02,
      width: 0.8,
      orientation: 'vertical',
      initiallyOpen: false,
      hingeSide: 'left',
      swingDir: -1,
    },
    {
      id: 'back_veranda_door',
      name: 'Дверь на веранду в сад',
      roomLabel: 'Задний двор / Веранда',
      x: -4.6,
      z: -6.95,
      width: 1.0,
      orientation: 'vertical',
      initiallyOpen: false,
      isGlazed: true,
      swingDir: -1,
    },
    {
      id: 'kitchen_door',
      name: 'Дверь на кухню',
      roomLabel: 'Холл / Кухня-столовая',
      x: 1.2,
      z: 0.36,
      width: 0.86,
      orientation: 'vertical',
      initiallyOpen: true,
      isGlazed: true,
      hingeSide: 'left',
      swingDir: 1,
      openAngle: 2.98,
    },
    {
      id: 'bedroom_grey_door',
      name: 'Дверь в серую спальню',
      roomLabel: 'Коридор / Серая спальня',
      x: 1.2,
      z: 3.66,
      width: 0.84,
      orientation: 'vertical',
      initiallyOpen: true,
      hingeSide: 'right',
      swingDir: 1,
      openAngle: 1.05,
      woodTone: 'walnut',
    },
    {
      id: 'bedroom_green_door',
      name: 'Дверь в спальню (зелёная)',
      roomLabel: 'Коридор / Спальня',
      x: -0.84,
      z: 2.42,
      width: 0.86,
      orientation: 'vertical',
      initiallyOpen: true,
      hingeSide: 'right',
      swingDir: -1,
      openAngle: 1.58,
      woodTone: 'walnut',
    },
    {
      id: 'bathroom_door',
      name: 'Дверь в ванную',
      roomLabel: 'Холл / Ванная',
      x: -0.36,
      z: -0.8,
      width: 0.82,
      orientation: 'horizontal',
      initiallyOpen: false,
      hingeSide: 'right',
      swingDir: 1,
      woodTone: 'walnut',
    },
    {
      id: 'toilet_door',
      name: 'Дверь в туалет',
      roomLabel: 'Холл / Туалет',
      x: -1.79,
      z: -1.15,
      width: 0.72,
      orientation: 'horizontal',
      rotationY: -Math.atan2(0.7, 0.78),
      initiallyOpen: false,
      hingeSide: 'left',
      swingDir: -1,
      woodTone: 'oak',
    },
  ],
  furniture: [],
  photoFrames: [
    {
      id: 'frame_living_bridge',
      label: 'Картина в зале (мост)',
      roomId: 'living',
      x: 1.07,
      y: HOUSE_FLOOR_Y + 1.88,
      z: 7.36,
      rotationY: -Math.PI / 2,
      width: 1.18,
      height: 0.78,
    },
    {
      id: 'frame_living_river',
      label: 'Картина в зале (река)',
      roomId: 'living',
      x: -4.39,
      y: HOUSE_FLOOR_Y + 1.86,
      z: 6.8,
      rotationY: Math.PI / 2,
      width: 1.24,
      height: 0.8,
    },
    {
      id: 'frame_hall_forest',
      label: 'Картина в холле (лес)',
      roomId: 'hall',
      x: -2.85,
      y: HOUSE_FLOOR_Y + 1.84,
      z: 1.62,
      rotationY: Math.PI,
      width: 0.98,
      height: 0.66,
    },
  ],
};

/**
 * Computes which exterior wall directions should be sliced down to cutaway height (0.52m)
 * when viewing from a given Isometric camera azimuth angle (`isoYaw`).
 */
export function getCutawaySidesForAzimuth(isoYaw: number): {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
} {
  const sx = Math.sin(isoYaw);
  const cz = Math.cos(isoYaw);
  return {
    south: cz > -0.18,
    north: cz < -0.25,
    east: sx > 0.22,
    west: sx < -0.22,
  };
}

/**
 * Builds deterministic 2D AABB colliders for all 10 rooms of House №12:
 * exterior white-brick walls, interior room partitions, double arches,
 * dynamic doors (blocking ONLY when closed!), major furniture, porch railings,
 * brick stack, red-brick garage, and neighbor brick wall.
 */
export function buildCollidersFromBlueprint(
  blueprint: HouseBlueprint,
  doorOpenState: Record<string, boolean>,
): AABB2D[] {
  const c: AABB2D[] = [];
  const t = 0.14; // half-thickness of walls

  // 1. Exterior shell walls of main house (X: [-4.6, 4.8], Z: [-5.6, 9.2])
  c.push(
    // Front street wall (z = 9.2)
    { id: 'ext-south', minX: -4.75, maxX: 4.95, minZ: 9.2 - t, maxZ: 9.2 + t },
    // East wall (x = 4.8, z in [-5.6, 9.2])
    { id: 'ext-east', minX: 4.8 - t, maxX: 4.8 + t, minZ: -5.75, maxZ: 9.35 },
    // North back wall of original main house (z = -5.6)
    { id: 'ext-north-main', minX: -4.75, maxX: 4.95, minZ: -5.6 - t, maxZ: -5.6 + t },
    // West exterior wall (x = -4.6): continuous except entry_door at z in [-4.47, -3.57]
    { id: 'ext-west-front', minX: -4.6 - t, maxX: -4.6 + t, minZ: -3.57, maxZ: 9.35 },
    { id: 'ext-west-back', minX: -4.6 - t, maxX: -4.6 + t, minZ: -5.75, maxZ: -4.47 },
  );

  // 2. White-Brick Tambur (z in [-5.6, -2.4]) & Open Red-Brick Porch (z in [-2.4, -0.7])
  c.push(
    // Tambur west wall (z in [-5.6, -2.4]) & north back wall (z = -5.6, flush with main house!)
    { id: 'tambur-west', minX: -6.7 - t, maxX: -6.7 + t, minZ: -5.7, maxZ: -2.4 },
    { id: 'tambur-north', minX: -6.8, maxX: -4.6, minZ: -5.6 - t, maxZ: -5.6 + t },
    // Front wall of tambur (z = -2.4) with porch_door at x in [-6.18, -5.12]
    { id: 'tambur-south-l', minX: -6.8, maxX: -6.18, minZ: -2.4 - t, maxZ: -2.4 + t },
    { id: 'tambur-south-r', minX: -5.12, maxX: -4.6, minZ: -2.4 - t, maxZ: -2.4 + t },
    // Porch front-left red pillar & handrail along west edge + green CONSOL barrel
    { id: 'porch-pillar-l', minX: -6.74, maxX: -6.34, minZ: -1.0, maxZ: -0.58 },
    { id: 'porch-rail-w', minX: -6.72, maxX: -6.54, minZ: -2.4, maxZ: -0.95 },
    { id: 'porch-barrel', minX: -7.15, maxX: -6.58, minZ: -2.65, maxZ: -2.1 },
  );

  // 2b. Glazed Back Veranda attached to back of original house (X: [-4.6, 4.8], Z: [-8.3, -5.6])
  // Entrance door (back_veranda_door) on -X face (x = -4.6) at z in [-7.45, -6.45] facing yellow swing!
  c.push(
    { id: 'bver-north', minX: -4.72, maxX: 4.92, minZ: -8.3 - t, maxZ: -8.3 + t },
    { id: 'bver-east', minX: 4.8 - t, maxX: 4.8 + t, minZ: -8.4, maxZ: -5.6 },
    { id: 'bver-west-n', minX: -4.6 - t, maxX: -4.6 + t, minZ: -8.4, maxZ: -7.45 },
    { id: 'bver-west-s', minX: -4.6 - t, maxX: -4.6 + t, minZ: -6.45, maxZ: -5.6 },
  );

  // 3. Interior room partitions
  // 3a. Wall between Зал (z > 4.95) and Коридор / Спальня №1 (z < 4.95), with 2nd Deep Arch at x in [-0.72, +0.82]
  c.push(
    { id: 'int-living-back-l', minX: -4.6, maxX: -0.72, minZ: 4.95 - 0.17, maxZ: 4.95 + 0.17 },
    { id: 'int-living-back-r', minX: 0.82, maxX: 1.2, minZ: 4.95 - 0.17, maxZ: 4.95 + 0.17 },
  );

  // 3b. Wall along x = +1.2 separating (Зал / Коридор / Холл / Ванная) from (Серая спальня / Кухня)
  // Openings: bedroom_grey_door at z in [3.24, 4.08], kitchen_door at z in [-0.07, +0.79]
  // Plus 1-to-1 protruding East column/pilaster inside Коридор (x in [0.80, 1.20], z in [1.75, 3.12], IMG_5579, IMG_5580!)
  c.push(
    { id: 'int-east-living', minX: 1.2 - 0.11, maxX: 1.2 + 0.11, minZ: 4.08, maxZ: 9.2 },
    { id: 'int-east-mid', minX: 1.2 - 0.11, maxX: 1.2 + 0.11, minZ: 0.79, maxZ: 3.24 },
    { id: 'int-corridor-pilaster', minX: 0.8, maxX: 1.2, minZ: 1.75, maxZ: 3.12 },
    { id: 'int-east-back', minX: 1.2 - 0.11, maxX: 1.2 + 0.11, minZ: -5.6, maxZ: -0.07 },
  );

  // 3c. Wall separating Серая спальня (z > 3.10) and extended Кухня (z < 3.10), plus Kitchen North back wall (z = -3.15)
  c.push(
    { id: 'int-grey-kitchen', minX: 1.2, maxX: 4.8, minZ: 3.1 - 0.11, maxZ: 3.1 + 0.11 },
    { id: 'int-kitchen-north', minX: 1.2, maxX: 4.8, minZ: -3.15 - 0.11, maxZ: -3.15 + 0.11 },
  );

  // 3d. Wall separating Коридор (x > -0.84) and Спальня №1 (x < -0.84), door in North half at z in [1.99, 2.85] (IMG_5579!)
  c.push(
    { id: 'int-green-cor-n', minX: -0.84 - 0.11, maxX: -0.84 + 0.11, minZ: 1.75, maxZ: 1.99 },
    { id: 'int-green-cor-s', minX: -0.84 - 0.11, maxX: -0.84 + 0.11, minZ: 2.85, maxZ: 4.95 },
  );

  // 3e. Wall along z = +1.75 separating (Спальня №1 / Коридор) from widened Холл, with 1st Deep Arch at x in [-0.72, +0.82]
  c.push(
    { id: 'int-arch1-l', minX: -4.6, maxX: -0.72, minZ: 1.75 - 0.17, maxZ: 1.75 + 0.17 },
    { id: 'int-arch1-r', minX: 0.82, maxX: 1.2, minZ: 1.75 - 0.17, maxZ: 1.75 + 0.17 },
  );

  // 3f. Прихожая / Предбанник / Холл / 45° Beveled Туалет & Ванная partitions (1-to-1 from IMG_5536..IMG_5562!)
  // Прихожая south wall (z = -2.55, x in [-4.6, -1.2]) with main_house_door at x in [-3.2, -2.3]
  c.push(
    { id: 'int-prih-south-w', minX: -4.6, maxX: -3.2, minZ: -2.55 - 0.1, maxZ: -2.55 + 0.1 },
    { id: 'int-prih-south-e', minX: -2.3, maxX: -1.2, minZ: -2.55 - 0.1, maxZ: -2.55 + 0.1 },
    // Прихожая / Предбанник wall (x = -1.2, z in [-5.6, -2.55]) with predbannik_door at z in [-4.42, -3.62]
    { id: 'int-prih-pred-n', minX: -1.2 - 0.1, maxX: -1.2 + 0.1, minZ: -5.6, maxZ: -4.42 },
    { id: 'int-prih-pred-s', minX: -1.2 - 0.1, maxX: -1.2 + 0.1, minZ: -3.62, maxZ: -2.55 },
    // Предбанник south wall (z = -2.55, x in [-1.2, +1.2]) separating Предбанник from Туалет / Ванная
    { id: 'int-pred-south', minX: -1.2, maxX: 1.2, minZ: -2.55 - 0.1, maxZ: -2.55 + 0.1 },
    // Projecting North-East Туалет & Ванная box inside Холл (IMG_5555..IMG_5570):
    // West blank alcove wall of Toilet (x = -2.18, z in [-2.55, -1.48])
    { id: 'int-toilet-west', minX: -2.26, maxX: -2.1, minZ: -2.55, maxZ: -1.48 },
    // Internal dividing wall between Туалет & Ванная (x = -0.95, z in [-2.55, -0.80])
    { id: 'int-toilet-bath-div', minX: -1.02, maxX: -0.88, minZ: -2.55, maxZ: -0.8 },
    // South wall pier carrying light switch west of bathroom_door (z = -0.80, x in [-1.42, -0.77])
    { id: 'int-bath-south-w', minX: -1.42, maxX: -0.77, minZ: -0.89, maxZ: -0.71 },
    // South wall east of bathroom_door (z = -0.80, x in [+0.05, +1.20])
    { id: 'int-bath-south-e', minX: 0.05, maxX: 1.2, minZ: -0.89, maxZ: -0.71 },
  );

  // 4. Dynamic closed doors block passage honestly until opened!
  for (const door of blueprint.doors) {
    const isOpen = doorOpenState[door.id] ?? door.initiallyOpen;
    if (!isOpen) {
      if (door.rotationY !== undefined) {
        // Angled 45° door collider (e.g. beveled toilet_door)
        const r = door.width * 0.44;
        c.push({
          id: `door-closed-${door.id}`,
          minX: door.x - r,
          maxX: door.x + r,
          minZ: door.z - r,
          maxZ: door.z + r,
        });
      } else if (door.orientation === 'horizontal') {
        c.push({
          id: `door-closed-${door.id}`,
          minX: door.x - door.width / 2,
          maxX: door.x + door.width / 2,
          minZ: door.z - 0.12,
          maxZ: door.z + 0.12,
        });
      } else {
        c.push({
          id: `door-closed-${door.id}`,
          minX: door.x - 0.12,
          maxX: door.x + 0.12,
          minZ: door.z - door.width / 2,
          maxZ: door.z + door.width / 2,
        });
      }
    }
  }

  // 5. Key furniture footprints (generous walking lanes everywhere!)
  c.push(
    // 1-to-1 Зал (x in [-4.60, 1.20], z in [4.95, 9.20], clear entry lane through 2nd Arch!)
    { id: 'f-living-daybed', minX: -3.38, maxX: -1.26, minZ: 5.12, maxZ: 5.96 },
    { id: 'f-living-plants', minX: -4.42, maxX: -3.52, minZ: 5.12, maxZ: 5.9 },
    { id: 'f-living-sofa-long', minX: -4.42, maxX: -3.5, minZ: 6.08, maxZ: 7.96 },
    { id: 'f-living-tv', minX: -1.96, maxX: -0.92, minZ: 8.36, maxZ: 8.9 },
    { id: 'f-living-armchair1', minX: 0.18, maxX: 1.06, minZ: 6.4, maxZ: 7.22 },
    { id: 'f-living-armchair2', minX: 0.22, maxX: 1.08, minZ: 7.46, maxZ: 8.28 },
    { id: 'f-living-tree', minX: 0.48, maxX: 1.04, minZ: 8.42, maxZ: 8.92 },
    // 1-to-1 Серая спальня (слева от коридора, x in [1.20, 4.80], z in [3.10, 9.20], both tables flush against widened bed!)
    { id: 'f-grey-side-table', minX: 1.32, maxX: 2.14, minZ: 4.48, maxZ: 5.4 },
    { id: 'f-grey-bed', minX: 1.32, maxX: 3.36, minZ: 5.4, maxZ: 7.1 },
    { id: 'f-grey-desk-pc', minX: 1.32, maxX: 2.08, minZ: 7.1, maxZ: 8.34 },
    { id: 'f-grey-wardrobe-n', minX: 2.68, maxX: 4.1, minZ: 3.22, maxZ: 3.82 },
    { id: 'f-grey-wardrobe-e', minX: 4.02, maxX: 4.64, minZ: 3.22, maxZ: 5.48 },
    { id: 'f-grey-radiator-e', minX: 4.46, maxX: 4.66, minZ: 6.8, maxZ: 7.94 },
    // 1-to-1 Спальня справа с зелёной шторой (x in [-4.60, -0.84], z in [1.75, 4.95], wide ~1.17m North pier!)
    { id: 'f-green-bed', minX: -4.34, maxX: -2.38, minZ: 1.94, maxZ: 3.48 },
    { id: 'f-green-desk', minX: -3.58, maxX: -2.44, minZ: 4.32, maxZ: 4.76 },
    { id: 'f-green-column', minX: -1.33, maxX: -0.96, minZ: 3.06, maxZ: 3.68 },
    { id: 'f-green-wardrobe', minX: -1.56, maxX: -0.96, minZ: 3.68, maxZ: 4.76 },
    // 1-to-1 Кухня-столовая (x in [1.20, 4.80], z in [-3.15, +3.10], IMG_5573..IMG_5577!)
    { id: 'f-kitchen-north-cab', minX: 1.32, maxX: 4.65, minZ: -3.05, maxZ: -2.4 },
    { id: 'f-kitchen-west-cab', minX: 1.32, maxX: 1.98, minZ: -2.45, maxZ: -0.14 },
    { id: 'f-kitchen-fridges', minX: 3.96, maxX: 4.65, minZ: -0.82, maxZ: 0.56 },
    { id: 'f-kitchen-table', minX: 2.94, maxX: 3.9, minZ: 1.0, maxZ: 2.48 },
    { id: 'f-kitchen-plant', minX: 1.32, maxX: 1.82, minZ: 2.52, maxZ: 2.96 },
    // Widened Холл 1-в-1 (z in [-2.55, +1.75], spacious walking lanes around dresser, sofa & robot vacuum!)
    { id: 'f-hall-wardrobe', minX: -4.55, maxX: -3.76, minZ: -2.52, maxZ: -0.74 },
    { id: 'f-hall-radiator', minX: -4.55, maxX: -4.2, minZ: -0.62, maxZ: 0.56 },
    { id: 'f-hall-sofa', minX: -4.26, maxX: -2.46, minZ: 0.92, maxZ: 1.68 },
    { id: 'f-hall-dresser', minX: -2.4, maxX: -1.22, minZ: 1.18, maxZ: 1.68 },
    // Туалет & Ванная 1-to-1 fixtures (clear walking floor inside both rooms!)
    { id: 'f-bath-tub', minX: -0.92, maxX: 1.08, minZ: -2.46, maxZ: -1.8 },
    { id: 'f-bath-vanity', minX: 0.48, maxX: 1.1, minZ: -1.8, maxZ: -0.84 },
    { id: 'f-toilet-bowl', minX: -1.78, maxX: -1.32, minZ: -2.48, maxZ: -1.76 },
    // Прихожая (wider wooden staircase along north wall, wider coat wardrobe with arched mirror, West-wall radiator & shoe rack!)
    { id: 'f-prih-stairs', minX: -3.65, maxX: -1.25, minZ: -5.55, maxZ: -4.48 },
    { id: 'f-prih-wardrobe', minX: -1.72, maxX: -1.24, minZ: -3.58, maxZ: -2.62 },
    { id: 'f-prih-radiator', minX: -4.55, maxX: -4.16, minZ: -3.48, maxZ: -2.62 },
    // Предбанник (warm slatted wood bench along south вагонка wall)
    { id: 'f-pred-bench', minX: -1.04, maxX: 0.88, minZ: -3.04, maxZ: -2.58 },
    // Тамбур (white fridge in back-right corner + low dark credenza & shoe rack along west wall)
    { id: 'f-veranda-fridge', minX: -5.4, maxX: -4.74, minZ: -5.46, maxZ: -4.84 },
    { id: 'f-tambur-credenza', minX: -6.62, maxX: -6.14, minZ: -5.28, maxZ: -2.64 },
    // Real Yard Outbuildings, Landmarks & Perimeter Fences (IMG_5515..IMG_5535 + Street View)
    // Full-length red-brick garage flush with front fence (X: [-13.4, -9.6], Z: [-1.2, +12.8])
    { id: 'yard-garage', minX: -13.45, maxX: -9.55, minZ: -1.25, maxZ: 12.85 },
    // Silver metal storage box, pipes & snow-covered tarp along garage driveway wall
    { id: 'yard-garage-tarp', minX: -9.6, maxX: -8.85, minZ: 0.2, maxZ: 8.6 },
    // Iconic front brick pallet stack with snow cap & shovel (shifted South for z=9.20 facade)
    { id: 'yard-brick-stack', minX: -4.5, maxX: -3.15, minZ: 10.32, maxZ: 11.38 },
    // Left backyard polycarbonate greenhouse (парник) moved back to start near swing/veranda level!
    { id: 'yard-greenhouse-left', minX: -13.25, maxX: -9.75, minZ: -14.85, maxZ: -8.15 },
    // Reoriented along LEFT wrought-iron fence (x ~ -13.6): horizontal rusty water tank rack + grey outdoor toilet facing +X!
    { id: 'yard-water-tank', minX: -13.45, maxX: -12.0, minZ: -18.15, maxZ: -14.9 },
    // Right backyard greenhouse / shed (правый парник) along +X fence behind glazed veranda
    { id: 'yard-greenhouse-right', minX: 3.45, maxX: 6.35, minZ: -14.3, maxZ: -8.85 },
    // Yellow A-frame metal swing shifted closer to garden (IMG_5535!) so white veranda door (z=-6.95) is 100% clear!
    { id: 'yard-swing-fl', minX: -6.62, maxX: -6.46, minZ: -7.56, maxZ: -7.4 },
    { id: 'yard-swing-bl', minX: -6.62, maxX: -6.46, minZ: -8.84, maxZ: -8.68 },
    { id: 'yard-swing-fr', minX: -5.18, maxX: -5.02, minZ: -7.56, maxZ: -7.4 },
    { id: 'yard-swing-br', minX: -5.18, maxX: -5.02, minZ: -8.84, maxZ: -8.68 },
    // Front red-brick fence & wide double gates (z = 12.8) — solid boundary so player stays inside yard
    { id: 'fence-front-red', minX: -13.9, maxX: 6.9, minZ: 12.55, maxZ: 13.1 },
    // Left wrought-iron / brick fence (x = -13.6)
    { id: 'fence-left', minX: -13.85, maxX: -13.35, minZ: -18.5, maxZ: 13.0 },
    // Back grey corrugated metal fence (z = -18.2)
    { id: 'fence-back-grey', minX: -13.9, maxX: 6.9, minZ: -18.45, maxZ: -17.95 },
    // Right boundary fence next to neighbor's house (x = 6.5)
    { id: 'fence-right', minX: 6.3, maxX: 6.8, minZ: -18.5, maxZ: 13.0 },
  );

  return c;
}

const VALID_FLOORS = new Set<FloorStyle>(['amber_plank', 'parquet', 'tile', 'laminate', 'carpet']);
const VALID_ROLES = new Set<RoomBlueprint['role']>([
  'living',
  'kitchen',
  'bedroom',
  'hall',
  'bathroom',
  'veranda',
  'utility',
]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim()) ? val.trim() : fallback;
}

export function normalizeBlueprint(raw: unknown): HouseBlueprint {
  const base: HouseBlueprint = JSON.parse(JSON.stringify(DEFAULT_HOUSE_BLUEPRINT));
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.name === 'string' && obj.name.trim()) {
    base.name = obj.name.trim().slice(0, 60);
  }
  base.exteriorWallColor = sanitizeHex(obj.exteriorWallColor, base.exteriorWallColor);
  base.roofColor = sanitizeHex(obj.roofColor, base.roofColor);
  base.trimColor = sanitizeHex(obj.trimColor, base.trimColor);
  if (typeof obj.yardNote === 'string' && obj.yardNote.trim()) {
    base.yardNote = obj.yardNote.trim().slice(0, 160);
  }
  if (typeof obj.windowViewPhotoUrl === 'string' && obj.windowViewPhotoUrl.startsWith('data:image/')) {
    base.windowViewPhotoUrl = obj.windowViewPhotoUrl;
  }

  if (Array.isArray(obj.rooms)) {
    obj.rooms.forEach((rawRoom, idx) => {
      if (!rawRoom || typeof rawRoom !== 'object') return;
      const r = rawRoom as Record<string, unknown>;
      const target =
        base.rooms.find((br) => br.id === r.id) ??
        base.rooms.find((br) => br.role === r.role) ??
        base.rooms[idx];
      if (!target) return;

      if (typeof r.name === 'string' && r.name.trim()) {
        target.name = r.name.trim().slice(0, 40);
      }
      if (typeof r.role === 'string' && VALID_ROLES.has(r.role as RoomBlueprint['role'])) {
        target.role = r.role as RoomBlueprint['role'];
      }
      target.wallColor = sanitizeHex(r.wallColor, target.wallColor);
      if (typeof r.floorStyle === 'string' && VALID_FLOORS.has(r.floorStyle as FloorStyle)) {
        target.floorStyle = r.floorStyle as FloorStyle;
      }
      if (r.rugColor) {
        target.rugColor = sanitizeHex(r.rugColor, target.rugColor ?? '#b89468');
      }
    });
  }

  if (Array.isArray(obj.photoFrames)) {
    obj.photoFrames.forEach((rawFrame) => {
      if (!rawFrame || typeof rawFrame !== 'object') return;
      const pf = rawFrame as Record<string, unknown>;
      const target = base.photoFrames.find((bf) => bf.id === pf.id);
      if (!target) return;
      if (typeof pf.imageDataUrl === 'string' && pf.imageDataUrl.startsWith('data:image/')) {
        target.imageDataUrl = pf.imageDataUrl;
      } else if (pf.imageDataUrl === undefined || pf.imageDataUrl === '') {
        delete target.imageDataUrl;
      }
    });
  }

  return base;
}

export function detectZoneInBlueprint(
  x: number,
  z: number,
  blueprint: HouseBlueprint,
): { id: string; name: string; isIndoor: boolean } {
  for (const room of blueprint.rooms) {
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      if (room.id === 'toilet' && (x + 2.18) * 0.7 + (z + 1.5) * -0.78 < 0) {
        continue;
      }
      return { id: room.id, name: room.name, isIndoor: true };
    }
  }
  if (x >= -6.75 && x <= -4.55 && z > -2.4 && z <= -0.65) {
    return { id: 'porch', name: 'Красное крыльцо', isIndoor: false };
  }
  if (z < -5.6) {
    return { id: 'garden', name: 'Задний двор · Сад и парник', isIndoor: false };
  }
  if (z > 9.2) {
    return { id: 'front_yard', name: 'Двор у красного забора и ворот', isIndoor: false };
  }
  return { id: 'yard', name: 'Двор · ул. Центральная 2-я, 12', isIndoor: false };
}

export function getBlueprintFloorHeight(x: number, z: number): number {
  const insideMain = x >= -4.7 && x <= 4.85 && z >= -5.65 && z <= 9.25;
  const insideTamburAndPorch = x >= -6.75 && x <= -4.55 && z >= -5.65 && z <= -0.65;
  if (insideMain || insideTamburAndPorch) {
    return HOUSE_FLOOR_Y;
  }
  const insideBackVeranda = x >= -4.65 && x <= 4.85 && z >= -8.35 && z < -5.65;
  if (insideBackVeranda) {
    return 0.16;
  }
  // Red-brick porch stairs descending from z = -0.65 to z = +0.55
  if (x >= -6.55 && x <= -4.7 && z > -0.65 && z <= 0.55) {
    const t = (z - -0.65) / 1.2;
    return HOUSE_FLOOR_Y * Math.max(0, Math.min(1, 1 - t));
  }
  return 0;
}

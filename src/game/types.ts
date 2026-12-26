export type CameraMode = 'first' | 'third' | 'isometric';

export type TimeOfDay = 'day' | 'evening';

export type Season = 'summer' | 'winter';

export type WallCutawayMode = 'auto' | 'full';

export type GamePhase = 'title' | 'playing' | 'paused';

export type FloorStyle = 'amber_plank' | 'parquet' | 'tile' | 'laminate' | 'carpet';

export interface AABB2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomBlueprint {
  id: string;
  name: string;
  role: 'living' | 'kitchen' | 'bedroom' | 'hall' | 'bathroom' | 'veranda' | 'utility';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  wallColor: string;
  floorStyle: FloorStyle;
  rugColor?: string;
}

export interface DoorBlueprint {
  id: string;
  name: string;
  roomLabel: string;
  x: number;
  z: number;
  width: number;
  orientation: 'horizontal' | 'vertical';
  initiallyOpen: boolean;
  isGlazed?: boolean;
  isExterior?: boolean;
  swingDir?: 1 | -1;
  openAngle?: number;
  hingeSide?: 'left' | 'right';
  twoSidedWoodInner?: boolean;
  rotationY?: number;
  woodTone?: 'walnut' | 'oak';
}

export interface FurnitureBlueprint {
  id: string;
  kind: string;
  roomId: string;
  name?: string;
  x: number;
  z: number;
  rotationY: number;
  color?: string;
  accentColor?: string;
}

export interface PhotoFrameSlot {
  id: string;
  label: string;
  roomId: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  width: number;
  height: number;
  imageDataUrl?: string;
}

export interface HouseBlueprint {
  name: string;
  exteriorWallColor: string;
  roofColor: string;
  trimColor: string;
  yardNote?: string;
  windowViewPhotoUrl?: string;
  rooms: RoomBlueprint[];
  doors: DoorBlueprint[];
  furniture: FurnitureBlueprint[];
  photoFrames: PhotoFrameSlot[];
}

export interface HotspotInfo {
  id: string;
  kind: 'door' | 'lamp' | 'coffee' | 'tv' | 'fountain' | 'fireplace';
  name: string;
  room: string;
  actionLabel: string;
  activeLabel: string;
  x: number;
  y: number;
  z: number;
  active: boolean;
}

export interface HudSnapshot {
  zoneId: string;
  zoneName: string;
  isIndoor: boolean;
  nearbyHotspot: HotspotInfo | null;
  hoveredHotspot: HotspotInfo | null;
  hotspots: HotspotInfo[];
  playerX: number;
  playerZ: number;
}

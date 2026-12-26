import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOUSE_BLUEPRINT,
  HOUSE_FLOOR_Y,
  buildCollidersFromBlueprint,
  detectZoneInBlueprint,
  getBlueprintFloorHeight,
  getCutawaySidesForAzimuth,
  normalizeBlueprint,
} from './blueprint.ts';
import { PLAYER_RADIUS, WORLD_BOUNDS, resolvePlayerMovement } from './collision.ts';

test('wider driveway & gates stay inside yard, while garden path reaches backyard past open lawn, left/right greenhouses & water tank', () => {
  const colliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {});

  // Trying to walk out past the red-brick front fence & wide gates (z = 12.8) is blocked
  const blockedAtGate = resolvePlayerMovement(
    { x: -7.1, z: 9.0 },
    { x: -7.1, z: 15.0 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtGate.z < 12.55, `Expected front red fence to block exit, got z=${blockedAtGate.z}`);

  // Walking straight down the wider driveway past garage & porch into backyard garden reaches z = -15.5 cleanly
  const inGarden = resolvePlayerMovement(
    { x: -7.8, z: 8.0 },
    { x: -7.8, z: -15.5 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(inGarden.z < -14.5, `Expected clear walkway deep into backyard garden, got z=${inGarden.z}`);
  assert.equal(detectZoneInBlueprint(inGarden.x, inGarden.z, DEFAULT_HOUSE_BLUEPRINT).id, 'garden');

  // Open snowy lawn behind garage (z = -5.5, x = -11.0) is now unobstructed since left greenhouse moved back to z <= -8.15!
  const openLawn = resolvePlayerMovement(
    { x: -8.0, z: -5.5 },
    { x: -11.2, z: -5.5 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(openLawn.x < -10.5, `Expected open lawn behind garage before greenhouse, got x=${openLawn.x}`);

  // Rusty water tank & outdoor toilet aligned along LEFT wrought-iron fence (x in [-13.45, -12.0]) block honestly
  const blockedAtTank = resolvePlayerMovement(
    { x: -9.5, z: -16.2 },
    { x: -13.0, z: -16.2 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtTank.x > -12.05, `Expected left-fence water tank/toilet to block walking through, got x=${blockedAtTank.x}`);

  // Space between white-brick tambur back wall (z=-5.6) and shifted yellow A-frame swing (z=-7.48..-8.76) leaves veranda door (z=-6.95) 100% clear!
  const verandaDoorApproach = resolvePlayerMovement(
    { x: -7.5, z: -6.95 },
    { x: -5.3, z: -6.95 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(verandaDoorApproach.x > -5.5, `Expected shifted yellow swing to leave white veranda door approach clear, got x=${verandaDoorApproach.x}`);

  // Right backyard greenhouse (+X side) blocks honestly
  const blockedAtRightGh = resolvePlayerMovement(
    { x: 1.5, z: -11.5 },
    { x: 5.0, z: -11.5 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtRightGh.x < 3.45, `Expected right backyard greenhouse to block entry, got x=${blockedAtRightGh.x}`);
});

test('back glazed veranda door blocks when closed and opens into Застеклённая веранда', () => {
  const closedColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {
    back_veranda_door: false,
  });
  const blocked = resolvePlayerMovement(
    { x: -5.6, z: -6.95 },
    { x: -3.2, z: -6.95 },
    PLAYER_RADIUS,
    closedColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blocked.x < -4.6, `Expected closed veranda door to block entry, got x=${blocked.x}`);

  const openColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {
    back_veranda_door: true,
  });
  const entered = resolvePlayerMovement(
    { x: -5.6, z: -6.95 },
    { x: -3.2, z: -6.95 },
    PLAYER_RADIUS,
    openColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(entered.x, entered.z, DEFAULT_HOUSE_BLUEPRINT).id, 'back_veranda');
  assert.equal(getBlueprintFloorHeight(entered.x, entered.z), 0.16);
});

test('porch_door, entry_door, main_house_door and predbannik_door start closed by default with exact hinges and block until opened', () => {
  const defaultColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {});

  // Closed porch_door blocks walking from porch into Tambur
  const blockedAtPorch = resolvePlayerMovement(
    { x: -5.65, z: -1.5 },
    { x: -5.65, z: -3.2 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtPorch.z > -2.4, `Expected closed porch_door to block entry, got z=${blockedAtPorch.z}`);

  // Closed entry_door blocks walking from Tambur into Прихожая
  const blockedAtEntry = resolvePlayerMovement(
    { x: -5.3, z: -4.02 },
    { x: -3.6, z: -4.02 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtEntry.x < -4.6, `Expected closed entry_door to block house entry, got x=${blockedAtEntry.x}`);

  // Closed main_house_door blocks walking from Прихожая into Холл (z = -2.55)
  const blockedAtMainDoor = resolvePlayerMovement(
    { x: -2.75, z: -3.4 },
    { x: -2.75, z: -1.8 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtMainDoor.z < -2.55, `Expected closed main_house_door to block Холл entry, got z=${blockedAtMainDoor.z}`);

  // Closed predbannik_door blocks walking from Прихожая into Предбанник (z = -4.02)
  const blockedAtPredbannik = resolvePlayerMovement(
    { x: -2.2, z: -4.02 },
    { x: 0.2, z: -4.02 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtPredbannik.x < -1.2, `Expected closed predbannik_door to block Предбанник entry, got x=${blockedAtPredbannik.x}`);

  const porchDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'porch_door');
  const entryDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'entry_door');
  const mainHouseDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'main_house_door');
  const predbannikDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'predbannik_door');
  assert.equal(porchDoor?.initiallyOpen, false);
  assert.equal(porchDoor?.hingeSide, 'right');
  assert.equal(porchDoor?.swingDir, 1);
  assert.equal(entryDoor?.initiallyOpen, false);
  assert.equal(entryDoor?.hingeSide, 'right');
  assert.equal(entryDoor?.swingDir, -1);
  assert.equal(entryDoor?.twoSidedWoodInner, true);
  // Main house door under Arabic plaque opens INTO Прихожая (-Z), hinged on West jamb
  assert.equal(mainHouseDoor?.initiallyOpen, false);
  assert.equal(mainHouseDoor?.hingeSide, 'left');
  assert.equal(mainHouseDoor?.swingDir, 1);
  // Предбанник door opens INTO Предбанник (+X), hinged on South (вагонка) jamb
  assert.equal(predbannikDoor?.initiallyOpen, false);
  assert.equal(predbannikDoor?.hingeSide, 'left');
  assert.equal(predbannikDoor?.swingDir, -1);
});

test('full route from porch through Тамбур, Прихожая into Предбанник AND through main_house_door into Холл and Зал works cleanly', () => {
  const openDoors: Record<string, boolean> = {
    porch_door: true,
    entry_door: true,
    main_house_door: true,
    predbannik_door: true,
    kitchen_door: true,
    bedroom_grey_door: true,
    bedroom_green_door: true,
    bathroom_door: true,
    toilet_door: true,
  };
  const colliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, openDoors);

  // Porch -> White-brick Tambur (across z=-2.4 at x=-5.65)
  const inTambur = resolvePlayerMovement(
    { x: -5.65, z: -1.4 },
    { x: -5.65, z: -3.4 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inTambur.x, inTambur.z, DEFAULT_HOUSE_BLUEPRINT).id, 'veranda');

  // Tambur -> Прихожая -> Предбанник straight across x=-1.2 at z=-4.02
  const inPrihozhaya = resolvePlayerMovement(
    { x: -5.3, z: -4.02 },
    { x: -2.8, z: -4.02 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inPrihozhaya.x, inPrihozhaya.z, DEFAULT_HOUSE_BLUEPRINT).id, 'hallway');

  const inPredbannik = resolvePlayerMovement(
    { x: -2.6, z: -4.02 },
    { x: 0.2, z: -4.02 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inPredbannik.x, inPredbannik.z, DEFAULT_HOUSE_BLUEPRINT).id, 'predbannik');

  // Прихожая -> main_house_door (x=-2.75, z=-2.55) -> Холл
  const inHall = resolvePlayerMovement(
    { x: -2.75, z: -3.4 },
    { x: -2.75, z: -1.8 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inHall.x, inHall.z, DEFAULT_HOUSE_BLUEPRINT).id, 'hall');

  // Холл -> Коридор -> Зал straight through both aligned deep rounded arches (center x = +0.05)
  const inCorridor = resolvePlayerMovement(
    { x: 0.05, z: 0.2 },
    { x: 0.05, z: 3.0 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inCorridor.x, inCorridor.z, DEFAULT_HOUSE_BLUEPRINT).id, 'corridor');

  const inLiving = resolvePlayerMovement(
    { x: 0.05, z: 3.0 },
    { x: 0.05, z: 5.8 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inLiving.x, inLiving.z, DEFAULT_HOUSE_BLUEPRINT).id, 'living');

  // Deep walkthrough inside 1-to-1 Зал: straight from arch center toward TV & across to West floral sofa
  const livingCenter = resolvePlayerMovement(
    { x: -0.2, z: 5.8 },
    { x: -1.4, z: 6.7 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(livingCenter.x, livingCenter.z, DEFAULT_HOUSE_BLUEPRINT).id, 'living');
  assert.ok(livingCenter.z > 6.5 && livingCenter.x < -1.2, `Expected wide clear center in Зал, got (${livingCenter.x}, ${livingCenter.z})`);

  // Зал furniture blocks honestly (East armchairs, West floral sofa, North daybed, TV stand)
  const blockedLivingTv = resolvePlayerMovement(
    { x: -1.44, z: 7.4 },
    { x: -1.44, z: 8.7 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedLivingTv.z < 8.36, `Expected Зал TV stand to block walking, got z=${blockedLivingTv.z}`);

  const blockedWestSofa = resolvePlayerMovement(
    { x: -2.4, z: 6.8 },
    { x: -4.1, z: 6.8 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedWestSofa.x > -3.5, `Expected Зал West floral sofa to block walking, got x=${blockedWestSofa.x}`);

  const blockedDaybed = resolvePlayerMovement(
    { x: -2.3, z: 6.5 },
    { x: -2.3, z: 5.3 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedDaybed.z > 5.96, `Expected Зал North daybed to block walking, got z=${blockedDaybed.z}`);

  // Protruding East corridor column/pilaster (x >= 0.80, z in [1.75, 3.12]) blocks honestly, while recessed East bedroom_grey_door (z = 3.66) & West bedroom_green_door (z = 2.42) open cleanly!
  const blockedPilaster = resolvePlayerMovement(
    { x: 0.15, z: 2.5 },
    { x: 1.05, z: 2.5 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedPilaster.x < 0.8, `Expected corridor East pilaster to block walking, got x=${blockedPilaster.x}`);

  // Walking straight through bedroom_grey_door (z = 3.66) lands comfortably inside with >= 1.2m clear entry lane!
  const inGreyBedroom = resolvePlayerMovement(
    { x: 0.15, z: 3.66 },
    { x: 2.1, z: 3.66 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inGreyBedroom.x, inGreyBedroom.z, DEFAULT_HOUSE_BLUEPRINT).id, 'bedroom_grey');
  assert.ok(inGreyBedroom.x > 1.9, `Expected completely unobstructed entry past grey bedroom doorway, got x=${inGreyBedroom.x}`);

  // Deep walkthrough inside expanded 5.1m grey bedroom: doorway -> gap past wardrobe-n & granite table -> room aisle -> South window
  const greyIntoAisle = resolvePlayerMovement(
    { x: 2.1, z: 3.66 },
    { x: 2.1, z: 4.16 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(greyIntoAisle.z > 4.1, `Expected clear entry lane past grey doorway toward aisle, got z=${greyIntoAisle.z}`);

  const greyMid = resolvePlayerMovement(
    { x: 2.1, z: 4.16 },
    { x: 2.75, z: 4.16 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(greyMid.x > 2.6, `Expected clear passage between wardrobe and granite side table, got x=${greyMid.x}`);

  const greyAisle = resolvePlayerMovement(
    { x: 2.75, z: 4.16 },
    { x: 3.68, z: 4.35 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(greyAisle.x > 3.55, `Expected wide clear aisle past side table and L-wardrobe, got x=${greyAisle.x}`);

  const greyWindow = resolvePlayerMovement(
    { x: 3.68, z: 4.35 },
    { x: 3.68, z: 8.45 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(greyWindow.z > 8.2, `Expected clear walking lane all the way to grey bedroom South window, got z=${greyWindow.z}`);

  const blockedGreyBed = resolvePlayerMovement(
    { x: 3.7, z: 6.25 },
    { x: 2.2, z: 6.25 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedGreyBed.x > 3.36, `Expected expanded grey bedroom bed to block walking through, got x=${blockedGreyBed.x}`);

  // Verify both PC desk and granite side table sit flush against the widened bed
  const greyBedCol = colliders.find((c) => c.id === 'f-grey-bed');
  const greyDeskCol = colliders.find((c) => c.id === 'f-grey-desk-pc');
  const greySideCol = colliders.find((c) => c.id === 'f-grey-side-table');
  assert.ok(greyBedCol && greyDeskCol && greySideCol);
  assert.equal(greySideCol.maxZ, greyBedCol.minZ);
  assert.equal(greyDeskCol.minZ, greyBedCol.maxZ);
  assert.ok(greyDeskCol.maxZ - greyDeskCol.minZ >= 1.2, 'Expected wider PC desk in grey bedroom');
  assert.ok(greySideCol.maxZ - greySideCol.minZ >= 0.9, 'Expected wider granite side table along wall in grey bedroom');

  const livingRoom = DEFAULT_HOUSE_BLUEPRINT.rooms.find((r) => r.id === 'living');
  const greyRoom = DEFAULT_HOUSE_BLUEPRINT.rooms.find((r) => r.id === 'bedroom_grey');
  const greenRoom = DEFAULT_HOUSE_BLUEPRINT.rooms.find((r) => r.id === 'bedroom_green');
  assert.equal(livingRoom?.maxZ, 9.2);
  assert.equal(greyRoom?.maxZ, 9.2);
  assert.equal(greenRoom?.maxZ, 4.95);

  const inGreenBedroom = resolvePlayerMovement(
    { x: 0.15, z: 2.42 },
    { x: -1.65, z: 2.42 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inGreenBedroom.x, inGreenBedroom.z, DEFAULT_HOUSE_BLUEPRINT).id, 'bedroom_green');
  // East column beside wardrobe and widened NW bed in green bedroom block honestly while doorway entry lane stays wide open
  const blockedGreenBed = resolvePlayerMovement(
    { x: -1.9, z: 2.55 },
    { x: -3.4, z: 2.55 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedGreenBed.x > -2.38, `Expected widened green bedroom bed to block walking through, got x=${blockedGreenBed.x}`);

  const blockedGreenCol = resolvePlayerMovement(
    { x: -2.0, z: 3.36 },
    { x: -1.05, z: 3.36 },
    PLAYER_RADIUS,
    colliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedGreenCol.x < -1.33, `Expected green bedroom column beside wardrobe to block walking through, got x=${blockedGreenCol.x}`);

  // Paintings swapped to match IMG_5592..IMG_5598 (bridge on East, river on West)
  const bridgeFrame = DEFAULT_HOUSE_BLUEPRINT.photoFrames.find((f) => f.id === 'frame_living_bridge');
  const riverFrame = DEFAULT_HOUSE_BLUEPRINT.photoFrames.find((f) => f.id === 'frame_living_river');
  assert.ok(bridgeFrame && bridgeFrame.x > 0.5, 'Expected stone bridge painting on East wall of Зал');
  assert.ok(riverFrame && riverFrame.x < -4.0, 'Expected river painting on West wall of Зал');
});

test('hall doors: toilet_door & bathroom_door start closed (block until opened) and kitchen_door starts open', () => {
  const defaultColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {});

  const toiletDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'toilet_door');
  const bathroomDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'bathroom_door');
  const kitchenDoor = DEFAULT_HOUSE_BLUEPRINT.doors.find((d) => d.id === 'kitchen_door');
  assert.equal(toiletDoor?.initiallyOpen, false);
  assert.equal(toiletDoor?.woodTone, 'oak');
  assert.ok(typeof toiletDoor?.rotationY === 'number' && toiletDoor.rotationY < -0.5);
  assert.equal(bathroomDoor?.initiallyOpen, false);
  assert.equal(bathroomDoor?.woodTone, 'walnut');
  assert.equal(kitchenDoor?.initiallyOpen, true);
  assert.equal(kitchenDoor?.isGlazed, true);
  assert.equal(kitchenDoor?.z, 0.36);
  assert.ok((kitchenDoor?.openAngle ?? 0) >= 2.9, `Expected kitchen_door openAngle >= 2.9 rad, got ${kitchenDoor?.openAngle}`);

  // Widened Холл spans cleanly from z = -2.55 to z = +1.75 (giving spacious width between dresser & bathroom/toilet!)
  const hallRoom = DEFAULT_HOUSE_BLUEPRINT.rooms.find((r) => r.id === 'hall');
  assert.equal(hallRoom?.maxZ, 1.75);
  assert.equal(detectZoneInBlueprint(-1.6, 0.6, DEFAULT_HOUSE_BLUEPRINT).id, 'hall');

  // Closed bathroom_door (z = -0.80) blocks walking from Холл (z = -0.2) into Ванная (z = -1.4)
  const blockedBath = resolvePlayerMovement(
    { x: -0.36, z: -0.2 },
    { x: -0.36, z: -1.4 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedBath.z > -0.8, `Expected closed bathroom_door to block entry, got z=${blockedBath.z}`);

  // Closed angled toilet_door (-1.79, -1.15) blocks walking diagonally from Холл (-2.4, -0.6) into Туалет (-1.5, -1.6)
  const blockedToilet = resolvePlayerMovement(
    { x: -2.4, z: -0.6 },
    { x: -1.5, z: -1.6 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.notEqual(detectZoneInBlueprint(blockedToilet.x, blockedToilet.z, DEFAULT_HOUSE_BLUEPRINT).id, 'toilet');

  // Exact 45° beveled zone detection: just outside beveled toilet wall detects 'hall', inside detects 'toilet'
  assert.equal(detectZoneInBlueprint(-2.05, -0.95, DEFAULT_HOUSE_BLUEPRINT).id, 'hall');
  assert.equal(detectZoneInBlueprint(-1.45, -1.45, DEFAULT_HOUSE_BLUEPRINT).id, 'toilet');

  // Default-open kitchen_door (z = +0.36) allows walking straight from Холл into Кухня-столовая and deep into the cooking zone
  const inKitchen = resolvePlayerMovement(
    { x: 0.4, z: 0.36 },
    { x: 2.5, z: 0.36 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inKitchen.x, inKitchen.z, DEFAULT_HOUSE_BLUEPRINT).id, 'kitchen');

  const inKitchenWork = resolvePlayerMovement(
    { x: 2.5, z: 0.36 },
    { x: 2.65, z: -1.65 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inKitchenWork.x, inKitchenWork.z, DEFAULT_HOUSE_BLUEPRINT).id, 'kitchen');

  // Extended Кухня-столовая spans cleanly to z = +3.10 (~0.85m pier after SE window) with perpendicular North–South dining table
  const kitchenRoom = DEFAULT_HOUSE_BLUEPRINT.rooms.find((r) => r.id === 'kitchen');
  assert.equal(kitchenRoom?.maxZ, 3.1);
  const tableCollider = defaultColliders.find((c) => c.id === 'f-kitchen-table');
  assert.ok(tableCollider, 'Expected f-kitchen-table collider');
  assert.ok(
    tableCollider.maxZ - tableCollider.minZ > tableCollider.maxX - tableCollider.minX,
    'Expected dining table long axis to run North–South (perpendicular to South wall)',
  );

  // Walking along West aisle past World Map into the extended South dining zone (z = +2.55) works cleanly
  const inKitchenSouthAisle = resolvePlayerMovement(
    { x: 2.35, z: 0.36 },
    { x: 2.35, z: 2.55 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inKitchenSouthAisle.x, inKitchenSouthAisle.z, DEFAULT_HOUSE_BLUEPRINT).id, 'kitchen');
  assert.ok(inKitchenSouthAisle.z > 2.3, `Expected clear aisle into extended kitchen South area, got z=${inKitchenSouthAisle.z}`);

  // Trying to walk through the 2 refrigerators (x >= 3.96) or perpendicular dining table (z in [1.00, 2.48]) stops honestly
  const blockedFridges = resolvePlayerMovement(
    { x: 2.8, z: -0.1 },
    { x: 4.5, z: -0.1 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedFridges.x < 3.96, `Expected kitchen fridges collider to stop walking, got x=${blockedFridges.x}`);

  const blockedTable = resolvePlayerMovement(
    { x: 3.42, z: 0.35 },
    { x: 3.42, z: 1.65 },
    PLAYER_RADIUS,
    defaultColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedTable.z < 1.0, `Expected perpendicular kitchen dining table collider to stop walking, got z=${blockedTable.z}`);

  // Closing kitchen_door blocks passage back into Кухня
  const closedKitchenColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, { kitchen_door: false });
  const blockedKitchen = resolvePlayerMovement(
    { x: 0.4, z: 0.36 },
    { x: 2.2, z: 0.36 },
    PLAYER_RADIUS,
    closedKitchenColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedKitchen.x < 1.2, `Expected closed kitchen_door to block entry, got x=${blockedKitchen.x}`);

  // Opening bathroom_door & toilet_door allows walking cleanly into both rooms and collides honestly with tub & vanity
  const openedColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {
    bathroom_door: true,
    toilet_door: true,
  });
  const inBath = resolvePlayerMovement(
    { x: -0.36, z: -0.2 },
    { x: -0.25, z: -1.35 },
    PLAYER_RADIUS,
    openedColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inBath.x, inBath.z, DEFAULT_HOUSE_BLUEPRINT).id, 'bathroom');

  // Trying to walk through the bathtub (z <= -1.80) or East sink/washer vanity (x >= 0.48) stops honestly
  const blockedAtTub = resolvePlayerMovement(
    { x: -0.25, z: -1.35 },
    { x: -0.25, z: -2.2 },
    PLAYER_RADIUS,
    openedColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtTub.z > -1.8, `Expected bathtub collider to stop walking into tub, got z=${blockedAtTub.z}`);

  const blockedAtVanity = resolvePlayerMovement(
    { x: -0.25, z: -1.35 },
    { x: 0.85, z: -1.35 },
    PLAYER_RADIUS,
    openedColliders,
    WORLD_BOUNDS,
  );
  assert.ok(blockedAtVanity.x < 0.48, `Expected vanity/washer collider to block walking through East wall, got x=${blockedAtVanity.x}`);

  const inToilet = resolvePlayerMovement(
    { x: -2.25, z: -0.65 },
    { x: -1.48, z: -1.48 },
    PLAYER_RADIUS,
    openedColliders,
    WORLD_BOUNDS,
  );
  assert.equal(detectZoneInBlueprint(inToilet.x, inToilet.z, DEFAULT_HOUSE_BLUEPRINT).id, 'toilet');
});

test('isometric cutaway slices only camera-facing walls across azimuth angles', () => {
  const southWestView = getCutawaySidesForAzimuth(-Math.PI * 0.25);
  assert.equal(southWestView.south, true);
  assert.equal(southWestView.west, true);
  assert.equal(southWestView.north, false);

  const northEastView = getCutawaySidesForAzimuth(Math.PI * 0.78);
  assert.equal(northEastView.north, true);
  assert.equal(northEastView.east, true);
  assert.equal(northEastView.south, false);
});

test('blueprint sanitizer preserves valid hex colors and rejects invalid ones', () => {
  const bp = normalizeBlueprint({
    name: 'Мой дом 12',
    exteriorWallColor: '#f0f0f0',
    roofColor: 'not-a-color',
    rooms: [{ id: 'living', wallColor: '#ebe6dc', floorStyle: 'amber_plank' }],
  });
  assert.equal(bp.name, 'Мой дом 12');
  assert.equal(bp.exteriorWallColor, '#f0f0f0');
  assert.equal(bp.roofColor, DEFAULT_HOUSE_BLUEPRINT.roofColor);
  assert.equal(bp.rooms.find((r) => r.id === 'living')?.wallColor, '#ebe6dc');
});

test('zone detection and floor heights cover yard gates, porch steps, glazed veranda, and garden', () => {
  assert.equal(detectZoneInBlueprint(-6.1, 10.0, DEFAULT_HOUSE_BLUEPRINT).id, 'front_yard');
  assert.equal(detectZoneInBlueprint(-5.65, -1.4, DEFAULT_HOUSE_BLUEPRINT).id, 'porch');
  assert.equal(detectZoneInBlueprint(-2.0, -7.0, DEFAULT_HOUSE_BLUEPRINT).id, 'back_veranda');
  assert.equal(detectZoneInBlueprint(-6.0, -11.0, DEFAULT_HOUSE_BLUEPRINT).id, 'garden');

  assert.equal(getBlueprintFloorHeight(-2.0, 6.0), HOUSE_FLOOR_Y);
  assert.equal(getBlueprintFloorHeight(-2.0, 8.8), HOUSE_FLOOR_Y);
  assert.equal(getBlueprintFloorHeight(-2.0, -7.0), 0.16);
  assert.equal(getBlueprintFloorHeight(-6.1, 10.0), 0);
  const midStep = getBlueprintFloorHeight(-5.65, 0.0);
  assert.ok(midStep > 0.1 && midStep < HOUSE_FLOOR_Y);
});

test('sub-stepping prevents tunneling through closed doors and thin interior walls on large moves', () => {
  const closedColliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {});
  const attemptThroughMain = resolvePlayerMovement(
    { x: -2.9, z: -4.2 },
    { x: -2.9, z: -0.5 },
    PLAYER_RADIUS,
    closedColliders,
    WORLD_BOUNDS,
  );
  assert.ok(attemptThroughMain.z < -2.55, `Player tunneled past closed main_house_door to z=${attemptThroughMain.z}`);

  const attemptThroughBedroomWall = resolvePlayerMovement(
    { x: 0.4, z: 6.2 },
    { x: 3.6, z: 6.2 },
    PLAYER_RADIUS,
    closedColliders,
    WORLD_BOUNDS,
  );
  assert.ok(attemptThroughBedroomWall.x < 1.2, `Player tunneled past living/bedroom wall to x=${attemptThroughBedroomWall.x}`);
});

test('world bounds and outer fences clamp extreme diagonal moves on all four sides', () => {
  const colliders = buildCollidersFromBlueprint(DEFAULT_HOUSE_BLUEPRINT, {});
  const probes = [
    { from: { x: -7.1, z: 7.6 }, to: { x: -30, z: 30 } },
    { from: { x: -7.1, z: 7.6 }, to: { x: 25, z: 30 } },
    { from: { x: -6.0, z: -11.0 }, to: { x: -30, z: -35 } },
    { from: { x: -6.0, z: -11.0 }, to: { x: 25, z: -35 } },
  ];
  for (const p of probes) {
    const res = resolvePlayerMovement(p.from, p.to, PLAYER_RADIUS, colliders, WORLD_BOUNDS);
    assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
    assert.ok(res.x >= WORLD_BOUNDS.minX + PLAYER_RADIUS - 1e-6);
    assert.ok(res.x <= WORLD_BOUNDS.maxX - PLAYER_RADIUS + 1e-6);
    assert.ok(res.z >= WORLD_BOUNDS.minZ + PLAYER_RADIUS - 1e-6);
    assert.ok(res.z <= WORLD_BOUNDS.maxZ - PLAYER_RADIUS + 1e-6);
  }
});

test('floor height transect stays finite and non-negative across porch, house, and glazed veranda', () => {
  for (let z = -14; z <= 12; z += 0.25) {
    const h = getBlueprintFloorHeight(-5.65, z);
    assert.ok(Number.isFinite(h) && h >= 0 && h <= HOUSE_FLOOR_Y + 0.01, `Unexpected floor height ${h} at z=${z}`);
  }
  for (let a = -Math.PI; a <= Math.PI; a += Math.PI / 6) {
    const cut = getCutawaySidesForAzimuth(a);
    const hiddenCount = Number(cut.north) + Number(cut.south) + Number(cut.east) + Number(cut.west);
    assert.ok(hiddenCount >= 1 && hiddenCount <= 2, `Expected 1-2 cutaway walls at azimuth ${a.toFixed(2)}, got ${hiddenCount}`);
  }
});


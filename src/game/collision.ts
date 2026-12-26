import type { AABB2D } from './types';

export interface Vec2 {
  x: number;
  z: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const WORLD_BOUNDS: WorldBounds = {
  minX: -13.8,
  maxX: 6.7,
  minZ: -18.5,
  maxZ: 13.0,
};

export const PLAYER_RADIUS = 0.28;

/**
 * Resolves a 2D circle against a single AABB using minimum penetration vector.
 */
export function resolveCircleVsAABB(pos: Vec2, radius: number, box: AABB2D): Vec2 {
  const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));

  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return pos;
  }

  if (distSq < 1e-8) {
    const pushLeft = pos.x - box.minX;
    const pushRight = box.maxX - pos.x;
    const pushTop = pos.z - box.minZ;
    const pushBottom = box.maxZ - pos.z;
    const minPush = Math.min(pushLeft, pushRight, pushTop, pushBottom);

    if (minPush === pushLeft) return { x: box.minX - radius, z: pos.z };
    if (minPush === pushRight) return { x: box.maxX + radius, z: pos.z };
    if (minPush === pushTop) return { x: pos.x, z: box.minZ - radius };
    return { x: pos.x, z: box.maxZ + radius };
  }

  const dist = Math.sqrt(distSq);
  const overlap = radius - dist;
  return {
    x: pos.x + (dx / dist) * overlap,
    z: pos.z + (dz / dist) * overlap,
  };
}

/**
 * Iteratively resolves circle collisions against all AABBs and clamps to world bounds.
 * Uses incremental sub-stepping so fast frames never tunnel through thin walls or closed doors.
 */
export function resolvePlayerMovement(
  current: Vec2,
  desired: Vec2,
  radius: number = PLAYER_RADIUS,
  colliders: AABB2D[] = [],
  bounds: WorldBounds = WORLD_BOUNDS,
): Vec2 {
  const dx = desired.x - current.x;
  const dz = desired.z - current.z;
  const totalDist = Math.hypot(dx, dz);
  const maxStep = Math.max(0.12, radius * 0.45);
  const steps = Math.max(1, Math.ceil(totalDist / maxStep));

  const stepX = dx / steps;
  const stepZ = dz / steps;
  let pos: Vec2 = { x: current.x, z: current.z };

  for (let s = 0; s < steps; s++) {
    pos = {
      x: pos.x + stepX,
      z: pos.z + stepZ,
    };

    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < colliders.length; i++) {
        pos = resolveCircleVsAABB(pos, radius, colliders[i]);
      }
      pos.x = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, pos.x));
      pos.z = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, pos.z));
    }
  }

  return pos;
}

export function isPointInsideAnyCollider(
  x: number,
  z: number,
  padding: number,
  colliders: AABB2D[],
): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    if (
      x >= b.minX - padding &&
      x <= b.maxX + padding &&
      z >= b.minZ - padding &&
      z <= b.maxZ + padding
    ) {
      return true;
    }
  }
  return false;
}

export const ASTEROID_GARDEN_TARGET_COUNT = 10;

export type CircleShape = Readonly<{ x: number; y: number; radius: number }>;

export function circlesOverlap(first: CircleShape, second: CircleShape): boolean {
  if (![first.x, first.y, first.radius, second.x, second.y, second.radius].every(Number.isFinite)) return false;
  if (first.radius < 0 || second.radius < 0) return false;
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  const combinedRadius = first.radius + second.radius;
  return dx * dx + dy * dy <= combinedRadius * combinedRadius;
}

export function clampShipX(x: number, width: number, halfShipWidth: number): number {
  if (![x, width, halfShipWidth].every(Number.isFinite) || width <= 0) return 0;
  const safeHalfWidth = Math.min(Math.max(0, halfShipWidth), width / 2);
  return Math.max(safeHalfWidth, Math.min(width - safeHalfWidth, x));
}

export function wrapAsteroidY(y: number, height: number, radius: number): number {
  if (![y, height, radius].every(Number.isFinite) || height <= 0 || radius < 0) return y;
  return y - radius > height ? -radius : y;
}

export function isAsteroidGardenComplete(targetsCleared: number): boolean {
  return Number.isFinite(targetsCleared) && targetsCleared >= ASTEROID_GARDEN_TARGET_COUNT;
}

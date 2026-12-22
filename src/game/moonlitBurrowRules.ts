export const MOONLIT_BURROW_COUNT = 9;
export const MOONLIT_BURROW_TARGET_COUNT = 10;

export function chooseNextBurrow(previousIndex: number, randomValue: number, count = MOONLIT_BURROW_COUNT): number {
  if (!Number.isInteger(count) || count <= 1) return 0;
  const random = Number.isFinite(randomValue) ? Math.min(0.999999, Math.max(0, randomValue)) : 0;
  const hasPrevious = Number.isInteger(previousIndex) && previousIndex >= 0 && previousIndex < count;
  if (!hasPrevious) return Math.floor(random * count);

  const slot = Math.floor(random * (count - 1));
  return slot >= previousIndex ? slot + 1 : slot;
}

export function isBurrowTargetHit(activeIndex: number, tappedIndex: number): boolean {
  return Number.isInteger(activeIndex) && activeIndex >= 0 && activeIndex < MOONLIT_BURROW_COUNT
    && Number.isInteger(tappedIndex) && tappedIndex === activeIndex;
}

export function isMoonlitBurrowComplete(targetsHelped: number): boolean {
  return targetsHelped >= MOONLIT_BURROW_TARGET_COUNT;
}

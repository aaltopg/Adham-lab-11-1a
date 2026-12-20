export const REQUIRED_SHARDS = 10;

export function isGateUnlocked(shards: number): boolean {
  return shards >= REQUIRED_SHARDS;
}

export function updateBestShards(currentBest: number, currentRun: number): number {
  return Math.max(currentBest, currentRun);
}

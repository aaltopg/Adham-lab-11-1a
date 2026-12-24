export const GALAXY_STAGE_ID = "1-1";
export const GALAXY_STAGE_WAVE_COUNT = 4;
export const GALAXY_WAVE_ENEMY_COUNTS = [4, 6, 8, 10] as const;
export const GALAXY_BOSS_MAX_HEALTH = 40;
export const GALAXY_PLAYER_MAX_HEALTH = 10;
export const GALAXY_SHIELD_DURATION_MS = 10_000;

export type GalaxyPhase = "waves" | "boss" | "victory" | "defeat";

export type GalaxyMissionSnapshot = Readonly<{
  stage: string;
  phase: GalaxyPhase;
  wave: number;
  waveCount: number;
  score: number;
  targetsCleared: number;
  enemiesDefeated: number;
  bossHealth: number;
  bossMaxHealth: number;
  playerHealth: number;
  playerMaxHealth: number;
  shieldRemainingMs: number;
}>;

export function getGalaxyWaveEnemyCount(waveNumber: number): number {
  const safeWave = Number.isFinite(waveNumber) ? Math.floor(waveNumber) : 1;
  const index = Math.max(0, Math.min(GALAXY_WAVE_ENEMY_COUNTS.length - 1, safeWave - 1));
  return GALAXY_WAVE_ENEMY_COUNTS[index];
}

export function getGalaxyNextPhase(waveNumber: number, waveCount = GALAXY_STAGE_WAVE_COUNT): { phase: "waves"; wave: number } | { phase: "boss"; wave: number } {
  const safeCount = Math.max(1, Math.floor(Number.isFinite(waveCount) ? waveCount : GALAXY_STAGE_WAVE_COUNT));
  const safeWave = Math.max(1, Math.floor(Number.isFinite(waveNumber) ? waveNumber : 1));
  return safeWave >= safeCount
    ? { phase: "boss", wave: safeCount }
    : { phase: "waves", wave: safeWave + 1 };
}

export function getShieldRemaining(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs)) return GALAXY_SHIELD_DURATION_MS;
  return Math.max(0, GALAXY_SHIELD_DURATION_MS - Math.max(0, elapsedMs));
}

export function getShieldRatio(remainingMs: number): number {
  if (!Number.isFinite(remainingMs)) return 0;
  return Math.max(0, Math.min(1, remainingMs / GALAXY_SHIELD_DURATION_MS));
}

export function getGalaxyViewport(viewWidth: number, viewHeight: number): { width: number; height: number } {
  const width = 540;
  const defaultPortraitRatio = 19.5 / 9;
  const hasValidSize = Number.isFinite(viewWidth) && viewWidth > 0 && Number.isFinite(viewHeight) && viewHeight > 0;
  const ratio = hasValidSize && viewHeight > viewWidth
    ? Math.max(1.55, Math.min(2.5, viewHeight / viewWidth))
    : defaultPortraitRatio;
  return { width, height: Math.round(width * ratio) };
}

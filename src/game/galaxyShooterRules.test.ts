import { describe, expect, it } from "vitest";
import {
  GALAXY_BOSS_MAX_HEALTH,
  GALAXY_PLAYER_MAX_HEALTH,
  GALAXY_SHIELD_DURATION_MS,
  GALAXY_STAGE_WAVE_COUNT,
  getGalaxyNextPhase,
  getGalaxyViewport,
  getGalaxyWaveEnemyCount,
  getShieldRatio,
  getShieldRemaining,
} from "./galaxyShooterRules";

describe("Galaxy Shooter stage rules", () => {
  it("defines a four-wave opening stage with a boss after the last wave", () => {
    expect(GALAXY_STAGE_WAVE_COUNT).toBe(4);
    expect([1, 2, 3, 4].map(getGalaxyWaveEnemyCount)).toEqual([4, 6, 8, 10]);
    expect(getGalaxyNextPhase(1)).toEqual({ phase: "waves", wave: 2 });
    expect(getGalaxyNextPhase(4)).toEqual({ phase: "boss", wave: 4 });
  });

  it("keeps wave enemy counts bounded for unexpected input", () => {
    expect(getGalaxyWaveEnemyCount(0)).toBe(4);
    expect(getGalaxyWaveEnemyCount(99)).toBe(10);
    expect(getGalaxyWaveEnemyCount(Number.NaN)).toBe(4);
  });

  it("uses a portrait game world matching the target 1080×2340 screen", () => {
    expect(getGalaxyViewport(1080, 2340)).toEqual({ width: 540, height: 1170 });
    expect(getGalaxyViewport(2340, 1080)).toEqual({ width: 540, height: 1170 });
  });

  it("keeps a ten-second shield countdown clamped and fading from full to empty", () => {
    expect(GALAXY_SHIELD_DURATION_MS).toBe(10_000);
    expect(getShieldRemaining(0)).toBe(10_000);
    expect(getShieldRemaining(4_000)).toBe(6_000);
    expect(getShieldRemaining(12_000)).toBe(0);
    expect(getShieldRatio(5_000)).toBe(0.5);
    expect(getShieldRatio(-100)).toBe(0);
    expect(GALAXY_PLAYER_MAX_HEALTH).toBe(10);
    expect(GALAXY_BOSS_MAX_HEALTH).toBe(40);
  });
});

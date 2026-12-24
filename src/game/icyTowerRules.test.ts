import { describe, expect, it } from "vitest";
import {
  ICY_TOWER_DEFAULTS,
  generatePlatforms,
  recordJump,
  recordLanding,
  requestJump,
  stepPlayer,
  updateCameraFollow,
  updateCombo,
  updateHorizontalVelocity,
  type IcyTowerPlayer,
  type IcyTowerStats,
} from "./icyTowerRules";

const testConfig = {
  ...ICY_TOWER_DEFAULTS,
  horizontalAcceleration: 10,
  horizontalFriction: 4,
  maxHorizontalSpeed: 12,
  jumpVelocity: -10,
  gravity: 20,
  maxFallSpeed: 30,
  cameraStartThreshold: 10,
  cameraBaseSpeed: 5,
  cameraSpeedUpPerUnit: 1,
};

const player: IcyTowerPlayer = {
  x: 0,
  y: 0,
  width: 10,
  height: 10,
  vx: 0,
  vy: 0,
  grounded: true,
  floor: 0,
};

describe("icyTowerRules", () => {
  it("accelerates toward input and caps horizontal speed", () => {
    expect(updateHorizontalVelocity(0, 1, 1, testConfig)).toBe(10);
    expect(updateHorizontalVelocity(0, 1, 2, testConfig)).toBe(12);
    expect(updateHorizontalVelocity(12, -1, 0.5, testConfig)).toBe(7);
  });

  it("uses friction to bring released horizontal movement to rest", () => {
    expect(updateHorizontalVelocity(3, 0, 0.5, testConfig)).toBe(1);
    expect(updateHorizontalVelocity(1, 0, 0.5, testConfig)).toBe(0);
    expect(updateHorizontalVelocity(-3, 0, 0.5, testConfig)).toBe(-1);
  });

  it("only force-jumps while grounded", () => {
    expect(requestJump(player, testConfig)).toMatchObject({ vy: -10, grounded: false });
    expect(requestJump({ ...player, grounded: false, vy: 3 }, testConfig)).toEqual({
      ...player,
      grounded: false,
      vy: 3,
    });
  });

  it("keeps a grounded player on the platform until jump is pressed", () => {
    const result = stepPlayer(player, 1, false, 0.5, [{ id: 0, floor: 0, x: 0, y: 10, width: 30 }], testConfig);
    expect(result.player).toMatchObject({ x: 2.5, y: 0, vx: 5, vy: 0, grounded: true });
  });

  it("falls when movement takes a grounded player beyond a platform edge", () => {
    const result = stepPlayer({ ...player, x: 20 }, 1, false, 1, [{ id: 0, floor: 0, x: 0, y: 10, width: 30 }], testConfig);
    expect(result.player).toMatchObject({ x: 30, y: 20, grounded: false, vy: 20 });
  });

  it("applies gravity while airborne and clamps terminal falling speed", () => {
    const result = stepPlayer({ ...player, grounded: false, vy: 25 }, 0, false, 1, [], testConfig);
    expect(result.player.vy).toBe(30);
    expect(result.player.y).toBe(30);
    expect(result.player.grounded).toBe(false);
  });

  it("lands on an overlapping platform and advances the numbered floor", () => {
    const platform = { id: 7, floor: 3, x: 0, y: 20, width: 30 };
    const result = stepPlayer({ ...player, y: 0, vy: 15, grounded: false, floor: 2 }, 0, false, 0.5, [platform], testConfig);
    expect(result.landedPlatform).toEqual(platform);
    expect(result.player).toMatchObject({ y: 10, vy: 0, grounded: true, floor: 3 });
  });

  it("does not land when horizontal overlap is absent", () => {
    const result = stepPlayer(
      { ...player, x: 40, y: 0, vy: 15, grounded: false },
      0,
      false,
      0.5,
      [{ id: 1, floor: 1, x: 0, y: 20, width: 30 }],
      testConfig,
    );
    expect(result.landedPlatform).toBeUndefined();
    expect(result.player.grounded).toBe(false);
  });

  it("continues a combo on landing and preserves the best score", () => {
    expect(updateCombo({ count: 2, best: 4 }, "land")).toEqual({ count: 3, best: 4 });
    expect(updateCombo({ count: 3, best: 4 }, "land")).toEqual({ count: 4, best: 4 });
  });

  it("loses combo continuity on a miss without losing the best combo", () => {
    expect(updateCombo({ count: 4, best: 4 }, "miss")).toEqual({ count: 0, best: 4 });
  });

  it("waits below the threshold, then follows upward and speeds up with overshoot", () => {
    expect(updateCameraFollow(100, 115, 1, testConfig)).toEqual({ y: 100, speed: 0, scrolling: false });
    const result = updateCameraFollow(100, 80, 1, testConfig);
    expect(result.scrolling).toBe(true);
    expect(result.speed).toBe(35);
    expect(result.y).toBe(70);
  });


  it("generates a deterministic alternating staircase for requested floors", () => {
    const platforms = generatePlatforms(1, 3, 400, 100, 140);
    expect(platforms.map(({ floor, x, y }) => ({ floor, x, y }))).toEqual([
      { floor: 1, x: 28, y: -100 },
      { floor: 2, x: 232, y: -200 },
      { floor: 3, x: 28, y: -300 },
    ]);
  });

  it("records jump count and landing score/statistics without claiming APK values", () => {
    const stats: IcyTowerStats = { score: 0, highestFloor: 0, longestCombo: 0, timesJumped: 0, accumulatedFloors: 0 };
    const afterJump = recordJump(stats);
    const afterLanding = recordLanding(afterJump, 4, { count: 3, best: 3 });
    expect(afterLanding).toEqual({ score: 80, highestFloor: 4, longestCombo: 3, timesJumped: 1, accumulatedFloors: 1 });
  });

  it("keeps camera movement deterministic for invalid or zero frame time", () => {
    expect(updateCameraFollow(100, 80, Number.NaN, testConfig)).toEqual({ y: 100, speed: 35, scrolling: false });
    expect(updateCameraFollow(100, 80, 0, testConfig)).toEqual({ y: 100, speed: 35, scrolling: false });
  });
});

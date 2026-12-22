import { describe, expect, it } from "vitest";
import {
  ASTEROID_GARDEN_TARGET_COUNT,
  clampShipX,
  circlesOverlap,
  isAsteroidGardenComplete,
  wrapAsteroidY,
} from "./spaceShooterRules";

describe("Asteroid Garden rules", () => {
  it("opens the route after clearing the target set, without a failure threshold", () => {
    expect(ASTEROID_GARDEN_TARGET_COUNT).toBe(10);
    expect(isAsteroidGardenComplete(9)).toBe(false);
    expect(isAsteroidGardenComplete(10)).toBe(true);
    expect(isAsteroidGardenComplete(12)).toBe(true);
  });

  it("detects energy-shot and asteroid overlap with circular hit areas", () => {
    expect(circlesOverlap({ x: 20, y: 20, radius: 6 }, { x: 31, y: 20, radius: 6 })).toBe(true);
    expect(circlesOverlap({ x: 20, y: 20, radius: 5 }, { x: 33, y: 20, radius: 6 })).toBe(false);
    expect(circlesOverlap({ x: Number.NaN, y: 0, radius: 1 }, { x: 0, y: 0, radius: 1 })).toBe(false);
  });

  it("keeps the ship inside the horizontal playfield, including narrow screens", () => {
    expect(clampShipX(-30, 540, 55)).toBe(55);
    expect(clampShipX(900, 540, 55)).toBe(485);
    expect(clampShipX(50, 80, 55)).toBe(40);
  });

  it("recycles missed asteroids to the top without changing mission progress", () => {
    expect(wrapAsteroidY(500, 420, 30)).toBe(-30);
    expect(wrapAsteroidY(350, 420, 30)).toBe(350);
    expect(isAsteroidGardenComplete(0)).toBe(false);
  });
});

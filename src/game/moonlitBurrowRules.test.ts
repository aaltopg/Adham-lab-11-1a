import { describe, expect, it } from "vitest";
import {
  chooseNextBurrow,
  isBurrowTargetHit,
  isMoonlitBurrowComplete,
  MOONLIT_BURROW_COUNT,
  MOONLIT_BURROW_TARGET_COUNT,
} from "./moonlitBurrowRules";

describe("moonlit burrow rules", () => {
  it("chooses a valid burrow and never repeats the previous one", () => {
    for (let previous = 0; previous < MOONLIT_BURROW_COUNT; previous++) {
      for (const random of [0, 0.1, 0.5, 0.99, 1]) {
        const next = chooseNextBurrow(previous, random);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(MOONLIT_BURROW_COUNT);
        expect(next).not.toBe(previous);
      }
    }
  });

  it("handles invalid random values and an unavailable previous burrow safely", () => {
    expect(chooseNextBurrow(-1, 0)).toBe(0);
    expect(chooseNextBurrow(50, 0.99)).toBeLessThan(MOONLIT_BURROW_COUNT);
    expect(chooseNextBurrow(1, Number.NaN)).toBe(0);
    expect(chooseNextBurrow(1, 0.5, 1)).toBe(0);
  });

  it("counts only a tap on the currently active burrow", () => {
    expect(isBurrowTargetHit(4, 4)).toBe(true);
    expect(isBurrowTargetHit(4, 3)).toBe(false);
    expect(isBurrowTargetHit(-1, 0)).toBe(false);
    expect(isBurrowTargetHit(9, 9)).toBe(false);
  });

  it("completes after ten friendly visitors without defining a failure state", () => {
    expect(isMoonlitBurrowComplete(MOONLIT_BURROW_TARGET_COUNT - 1)).toBe(false);
    expect(isMoonlitBurrowComplete(MOONLIT_BURROW_TARGET_COUNT)).toBe(true);
    expect(isMoonlitBurrowComplete(MOONLIT_BURROW_TARGET_COUNT + 1)).toBe(true);
  });
});

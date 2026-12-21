import { describe, expect, it } from "vitest";
import { getSolvedPatternAction } from "./PatternMiniGame";

describe("PatternMiniGame progression", () => {
  it("offers another pattern after solving an early round, not completion", () => {
    expect(getSolvedPatternAction(0, 3, true)).toBe("next");
    expect(getSolvedPatternAction(1, 3, true)).toBe("next");
  });

  it("allows completion only after the final solved round", () => {
    expect(getSolvedPatternAction(2, 3, true)).toBe("complete");
    expect(getSolvedPatternAction(2, 3, false)).toBeNull();
    expect(getSolvedPatternAction(3, 3, true)).toBeNull();
  });
});

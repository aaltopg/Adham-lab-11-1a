import { describe, expect, it } from "vitest";
import { crystalPatterns } from "./crystalPatterns";

describe("crystal practice patterns", () => {
  it("uses valid crystal choices", () => {
    for (const round of crystalPatterns) {
      expect([...round.sequence, round.answer].every(n => n >= 0 && n < 3)).toBe(true);
    }
  });
  it("continues each repeating sequence", () => {
    const cycles = [[0, 1], [1, 1, 2], [0, 1, 2]];
    crystalPatterns.forEach((round, i) => {
      const cycle = cycles[i];
      round.sequence.forEach((n, j) => expect(n).toBe(cycle[j % cycle.length]));
      expect(round.answer).toBe(cycle[round.sequence.length % cycle.length]);
    });
  });
});

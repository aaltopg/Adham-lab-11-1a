import { describe, expect, it } from "vitest";
import { canOpenFamilyMessage, shouldClearAdventureCheckpointForPortal } from "./adventureRules";

describe("family message unlock", () => {
  it("requires an explicitly completed ending checkpoint", () => {
    expect(canOpenFamilyMessage(null)).toBe(false);
    expect(canOpenFamilyMessage({ screen: "playing" })).toBe(false);
    expect(canOpenFamilyMessage({ screen: "ending" })).toBe(false);
    expect(canOpenFamilyMessage({ screen: "ending", completed: true })).toBe(true);
  });
});

describe("portal checkpoint handling", () => {
  it("clears the main adventure only when starting its first three chapters", () => {
    expect([0, 1, 2].map(shouldClearAdventureCheckpointForPortal)).toEqual([true, true, true]);
    expect([3, 4, 5].map(shouldClearAdventureCheckpointForPortal)).toEqual([false, false, false]);
    expect(shouldClearAdventureCheckpointForPortal(-1)).toBe(false);
  });
});

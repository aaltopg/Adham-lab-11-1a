import { describe, expect, it } from "vitest";
import { isGateUnlocked, REQUIRED_SHARDS, updateBestShards } from "../rules";

describe("game progression rules", () => {
  it("keeps the exit locked until all ten shards are collected", () => {
    expect(REQUIRED_SHARDS).toBe(10);
    expect(isGateUnlocked(9)).toBe(false);
    expect(isGateUnlocked(10)).toBe(true);
    expect(isGateUnlocked(11)).toBe(true);
  });

  it("never lowers the saved personal best", () => {
    expect(updateBestShards(7, 4)).toBe(7);
    expect(updateBestShards(4, 9)).toBe(9);
  });
});

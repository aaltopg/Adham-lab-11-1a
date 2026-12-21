import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  openDB: vi.fn(),
}));

vi.mock("idb", () => ({
  openDB: mocks.openDB,
}));

import { loadCheckpoint, loadProgress } from "./progress";

describe("loadProgress", () => {
  beforeEach(() => {
    mocks.get.mockReset();
    mocks.openDB.mockReset();
    mocks.openDB.mockResolvedValue({ get: mocks.get });
  });

  it("returns a valid saved progress record", async () => {
    mocks.get.mockResolvedValue({ bestShards: 7, completed: true });

    await expect(loadProgress()).resolves.toEqual({
      status: "ok",
      progress: { bestShards: 7, completed: true },
    });
  });

  it("returns the current defaults when the record is missing", async () => {
    mocks.get.mockResolvedValue(undefined);

    await expect(loadProgress()).resolves.toEqual({
      status: "ok",
      progress: { bestShards: 0, completed: false },
    });
  });

  it.each([
    null,
    [],
    "invalid",
    {},
    { bestShards: "7", completed: true },
    { bestShards: 7, completed: "true" },
    { bestShards: 7.5, completed: true },
  ])("returns an error for invalid value types: %j", async (stored) => {
    mocks.get.mockResolvedValue(stored);

    await expect(loadProgress()).resolves.toEqual({ status: "error" });
  });

  it.each([-1, 11])("returns an error for bestShards outside the allowed range: %s", async (bestShards) => {
    mocks.get.mockResolvedValue({ bestShards, completed: false });

    await expect(loadProgress()).resolves.toEqual({ status: "error" });
  });

  it.each([0, 10])("accepts bestShards at the allowed boundaries: %s", async (bestShards) => {
    mocks.get.mockResolvedValue({ bestShards, completed: false });

    await expect(loadProgress()).resolves.toEqual({
      status: "ok",
      progress: { bestShards, completed: false },
    });
  });
});

describe("loadCheckpoint scene snapshots", () => {
  const checkpoint = {
    screen: "playing",
    nodeId: "shared",
    strengthBadge: null,
    windRoute: "watch",
    bridgeApproach: "wide-base",
    sceneSnapshot: { shards: 7, collectedShardIndices: [0, 2, 3, 5, 6, 8, 9], xRatio: 0.63, yRatio: 0.52, velocityX: 0, velocityY: 12, facingLeft: false },
  };

  it("accepts a saved player snapshot with collected shard progress", async () => {
    mocks.get.mockResolvedValue(checkpoint);
    await expect(loadCheckpoint()).resolves.toMatchObject(checkpoint);
  });

  it.each([
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, shards: 11 } },
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, collectedShardIndices: [0, 2, 3, 5, 6, 8, 8] } },
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, collectedShardIndices: [0, 2] } },
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, collectedShardIndices: [0, 2, 3, 5, 6, 8, 10] } },
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, xRatio: 1.5 } },
    { ...checkpoint, sceneSnapshot: { ...checkpoint.sceneSnapshot, velocityY: Number.NaN } },
    { ...checkpoint, completed: "yes" },
  ])("rejects malformed checkpoint data: %j", async (stored) => {
    mocks.get.mockResolvedValue(stored);
    await expect(loadCheckpoint()).resolves.toBeNull();
  });
});

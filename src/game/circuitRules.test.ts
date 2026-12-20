import { describe, expect, it } from "vitest";
import { INITIAL_CIRCUIT, isCircuitSolved, rotateCircuitTile, type CircuitTile } from "./circuitRules";

describe("circuit connectivity", () => {
  it("does not accept a visually rotated but disconnected board", () => {
    expect(isCircuitSolved(INITIAL_CIRCUIT)).toBe(false);
  });

  it("detects a complete source-to-output route through neighboring connectors", () => {
    const solved: CircuitTile[] = [
      { kind: "elbow", rotation: 180 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 0 },
      { kind: "straight", rotation: 90 },
    ];
    expect(isCircuitSolved(solved)).toBe(true);
  });

  it("requires a west-facing source connector", () => {
    const noSource: CircuitTile[] = [
      { kind: "elbow", rotation: 0 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 0 },
      { kind: "straight", rotation: 90 },
    ];
    expect(isCircuitSolved(noSource)).toBe(false);
  });

  it("rotates a tile by one quarter-turn", () => {
    expect(rotateCircuitTile({ kind: "straight", rotation: 270 })).toEqual({ kind: "straight", rotation: 0 });
  });
});

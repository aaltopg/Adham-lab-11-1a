import { describe, expect, it } from "vitest";
import {
  BRIDGE_BLUEPRINTS,
  BRIDGE_PIECES,
  canPassWindGate,
  getShuffledBridgePieceIds,
  isBridgeSlotMatch,
  isBridgeSolved,
  placeBridgePiece,
  removeBridgePiece,
  WIND_PASS_TOLERANCE,
  WIND_ROUTE_TARGETS,
  type BridgePieceRole,
} from "./gameplayRules";

function countRoles(roles: BridgePieceRole[]) {
  return roles.reduce<Record<BridgePieceRole, number>>(
    (acc, role) => ({ ...acc, [role]: acc[role] + 1 }),
    { anchor: 0, brace: 0, keystone: 0 }
  );
}

describe("stage two and three gameplay rules", () => {
  it("keeps both wind choices at four gates with equal pass tolerance", () => {
    expect(WIND_ROUTE_TARGETS.watch).toHaveLength(4);
    expect(WIND_ROUTE_TARGETS.gust).toHaveLength(4);
    expect(WIND_PASS_TOLERANCE).toBe(18);
    expect(canPassWindGate(60, 42)).toBe(true);
    expect(canPassWindGate(61, 42)).toBe(false);
  });

  it("places each bridge piece once without changing the original slots", () => {
    const empty = Array<string | null>(5).fill(null);
    const placed = placeBridgePiece(empty, "piece-a", 2);

    expect(placed).toEqual([null, null, "piece-a", null, null]);
    expect(empty).toEqual([null, null, null, null, null]);
    expect(placeBridgePiece(placed!, "piece-b", 2)).toBeNull();
    expect(placeBridgePiece(placed!, "piece-a", 1)).toBeNull();
  });

  it("returns a bridge piece to inventory when its slot is tapped", () => {
    expect(removeBridgePiece([null, "piece-b", null], 1)).toEqual([null, null, null]);
    expect(removeBridgePiece([null, null], 1)).toBeNull();
  });

  it("matches blueprint role counts with available bridge pieces for both approaches", () => {
    const available = countRoles(BRIDGE_PIECES.map((piece) => piece.role));
    expect(countRoles(BRIDGE_BLUEPRINTS["wide-base"])).toEqual(available);
    expect(countRoles(BRIDGE_BLUEPRINTS["side-brace"])).toEqual(available);
    expect([...getShuffledBridgePieceIds("wide-base")].sort()).toEqual(["a", "b", "c", "d", "e"]);
    expect([...getShuffledBridgePieceIds("side-brace")].sort()).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("validates bridge slot roles and marks the bridge solved only when all slots match", () => {
    expect(isBridgeSlotMatch("wide-base", 0, "a")).toBe(true);
    expect(isBridgeSlotMatch("wide-base", 0, "b")).toBe(false);
    expect(isBridgeSlotMatch("wide-base", 2, "c")).toBe(true);
    expect(isBridgeSlotMatch("side-brace", 0, "b")).toBe(true);
    expect(isBridgeSlotMatch("side-brace", 0, "a")).toBe(false);

    expect(isBridgeSolved("wide-base", ["a", "b", "c", "d", "e"])).toBe(true);
    expect(isBridgeSolved("wide-base", ["b", "a", "c", "d", "e"])).toBe(false);
    expect(isBridgeSolved("side-brace", ["b", "a", "c", "e", "d"])).toBe(true);
    expect(isBridgeSolved("side-brace", ["a", "b", "c", "d", "e"])).toBe(false);
  });
});

